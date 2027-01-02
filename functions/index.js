/**
 * Can & Irina Studio — Öğrenci portalı sunucu fonksiyonu
 *
 * Öğrenci artık veritabanına doğrudan bağlanmaz. Tüm işlemler bu fonksiyondan geçer:
 *   giris   : telefon + şifre → oturum anahtarı (şifreler scrypt ile özetlenmiş tutulur, yanlış denemede kilit)
 *   veri    : yalnızca o öğrencinin kendi bilgileri (başkasının kaydı asla dönmez)
 *   sifre   : şifre değiştir
 *   not     : stüdyoya not gönder
 *   cikis   : oturumu kapat
 * Oturumlar Firestore'da `portal_oturum` koleksiyonunda (anahtarın SHA-256 özetiyle) tutulur.
 * Bu koleksiyonlara istemci erişemez (Firestore kuralları yalnız yöneticilere izin verir; Admin SDK kuralları aşar).
 */
const { onRequest } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
const { hareketHesapla } = require('./hesap');
const { subeliGelirHesapla } = require('./sube-gelir'); // hesap.js (yönetici uygulamasından otomatik üretilir) + şube ayrımı
const { odemeDurumEkle, ozelPayAlirMi } = require('./eg-odeme'); // ödeme durumu / özel ders komisyonu (yöneticiyle aynı kural)
const crypto = require('crypto');
const IK = require('./islem-kaydi'); // İşlem Kayıtları (silinemez kayıt)

admin.initializeApp();
const db = admin.firestore();

const OTURUM_SURESI_MS = 12 * 60 * 60 * 1000;      // 12 saat
const KALICI_OTURUM_MS = 60 * 24 * 60 * 60 * 1000; // "Beni hatırla": 60 gün (her kullanımda uzar)
const KILIT_ESIK = 5;                               // 5 hatalı denemede kilit
const KILIT_SURELERI_DK = [5, 15, 60, 240];         // artan kilit süreleri
const IP_ESIK = 40;                                // ortak ağlarda (stüdyo Wi-Fi'ı, operatör) herkesi kilitlememek için yüksek
const NOT_GUNLUK_LIMIT = 5;

const son10 = (t) => String(t || '').replace(/\D/g, '').slice(-10);
const son4 = (t) => String(t || '').replace(/\D/g, '').slice(-4);
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');

function sifreOzetle(sifre, tuz) {
  tuz = tuz || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(sifre), tuz, 32).toString('hex');
  return { hash, tuz };
}
function sifreDogruMu(sifre, kayit) {
  // `iter` varsa geçici şifredir: yönetici tarayıcıda PBKDF2 ile özetler (şifre sıfırlama talebi); yoksa scrypt
  const hash = kayit.iter ? asistanOzet(sifre, kayit.tuz, kayit.iter) : sifreOzetle(sifre, kayit.tuz).hash;
  const a = Buffer.from(hash, 'hex'), b = Buffer.from(kayit.hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function metinTemizle(s, max) {
  return String(s == null ? '' : s).replace(/[<>"`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}
function hata(res, kod, mesaj, ekstra) {
  res.status(kod).json(Object.assign({ hata: mesaj }, ekstra || {}));
}

// ── Kilit (kaba kuvvet koruması): hem telefon hem IP için ──
async function kilitKontrol(anahtar) {
  const snap = await db.collection('portal_kilit').doc(anahtar).get();
  if (!snap.exists) return 0;
  const d = snap.data();
  const kalan = Math.ceil(((d.kilitBitis || 0) - Date.now()) / 1000);
  return kalan > 0 ? kalan : 0;
}
async function hataKaydet(anahtar, esik) {
  esik = esik || KILIT_ESIK;
  const ref = db.collection('portal_kilit').doc(anahtar);
  await db.runTransaction(async (tx) => {
    const s = await tx.get(ref);
    const d = s.exists ? s.data() : { sayac: 0, seviye: 0 };
    const simdi = Date.now();
    // 24 saatten eski hataları unut
    if (d.son && simdi - d.son > 24 * 3600 * 1000) { d.sayac = 0; d.seviye = 0; }
    d.sayac = (d.sayac || 0) + 1;
    d.son = simdi;
    if (d.sayac >= esik) {
      const dk = KILIT_SURELERI_DK[Math.min(d.seviye || 0, KILIT_SURELERI_DK.length - 1)];
      d.kilitBitis = simdi + dk * 60 * 1000;
      d.seviye = (d.seviye || 0) + 1;
      d.sayac = 0;
    }
    tx.set(ref, d);
  });
}
async function kilitSifirla(anahtar) {
  await db.collection('portal_kilit').doc(anahtar).delete().catch(() => {});
}
const kilitMesaj = (sn) => `Çok fazla hatalı deneme. ${sn > 90 ? Math.ceil(sn / 60) + ' dakika' : sn + ' saniye'} sonra tekrar deneyin.`;

// ── Oturum ──
async function oturumAc(ogrenciId, ilkGiris, kalici, egitmenId, asistan) {
  const anahtar = crypto.randomBytes(32).toString('hex');
  await db.collection('portal_oturum').doc(sha(anahtar)).set({
    ...(asistan ? { asistanId: asistan.id, surum: asistan.surum || 0 } : egitmenId ? { egitmenId } : { ogrenciId }), ilkGiris: !!ilkGiris, kalici: !!kalici, exp: Date.now() + (kalici ? KALICI_OTURUM_MS : OTURUM_SURESI_MS), olusturma: Date.now(),
  });
  return anahtar;
}
async function oturumBul(anahtar) {
  if (!anahtar || typeof anahtar !== 'string' || anahtar.length !== 64) return null;
  const ref = db.collection('portal_oturum').doc(sha(anahtar));
  const snap = await ref.get();
  if (!snap.exists) return null;
  const d = snap.data();
  if ((d.exp || 0) < Date.now()) { await ref.delete().catch(() => {}); return null; }
  // Kalıcı oturum her kullanımda yeniden uzar (günde en fazla bir kez yazılır)
  if (d.kalici && (d.exp - Date.now()) < KALICI_OTURUM_MS - 24 * 3600 * 1000) {
    d.exp = Date.now() + KALICI_OTURUM_MS;
    await ref.update({ exp: d.exp }).catch(() => {});
  }
  return { ref, ...d };
}

// ── İşlemler ──
async function giris(req, res) {
  const tel = son10(req.body.tel);
  const sifre = String(req.body.sifre || '').trim();
  if (!tel || tel.length < 10 || !sifre || sifre.length > 100) return hata(res, 400, 'Telefon ve şifre zorunludur.');

  const ipAnahtar = 'ip_' + sha(req.ip || 'bilinmiyor').slice(0, 24);
  const telAnahtar = 'tel_' + tel;
  const k1 = await kilitKontrol(ipAnahtar), k2 = await kilitKontrol(telAnahtar);
  const kilit = Math.max(k1, k2);
  if (kilit > 0) return hata(res, 429, kilitMesaj(kilit), { kilit });

  const ogSnap = await db.collection('ogrenciler').get();
  // Aynı telefonu paylaşan öğrenciler olabilir (kardeş/aile): şifresi uyan kayıt seçilir
  const adaylar = ogSnap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((o) => son10(o.tel) === tel);
  // Kullanıcı var/yok bilgisini sızdırmamak için aynı hata
  const GENEL = 'Telefon numarası veya şifre hatalı.';
  if (!adaylar.length) { await hataKaydet(ipAnahtar, IP_ESIK); return hata(res, 401, GENEL); }

  let og = null, dogru = false, ilkGiris = false;
  for (const aday of adaylar) {
    const hesapRef = db.collection('ogrenci_hesaplar').doc(aday.id);
    const hesap = await hesapRef.get();
    const h = hesap.exists ? hesap.data() : {};
    let ok = false, ilk = false;
    if (h.hash && h.tuz) {
      ok = sifreDogruMu(sifre, h);
      ilk = !!h.gecici; // yönetimin verdiği geçici şifre: girişte değiştirilmek zorunda
    } else if (h.sifre) {
      // Eski düz metin şifre: doğrulanırsa özetli forma çevir, düz metni sil
      ok = String(h.sifre) === sifre;
      if (ok) {
        const o = sifreOzetle(sifre);
        await hesapRef.set({ hash: o.hash, tuz: o.tuz, guncelleme: Date.now() });
      }
    } else {
      // Hiç şifre belirlenmemiş: ilk şifre telefonun son 4 hanesi, ilk girişte değiştirilmek zorunda
      ok = sifre === son4(aday.tel);
      ilk = true;
    }
    if (ok) { og = aday; dogru = true; ilkGiris = ilk; break; }
  }

  if (!dogru) {
    await hataKaydet(ipAnahtar, IP_ESIK); await hataKaydet(telAnahtar);
    return hata(res, 401, GENEL);
  }
  await kilitSifirla(telAnahtar);
  const anahtar = await oturumAc(og.id, ilkGiris, !!req.body.hatirla);
  await IK.olay(db, 'giris', { tip: 'ogrenci', id: og.id });
  res.json({ ok: true, token: anahtar, ilkGiris, ad: og.ad || '', soyad: og.soyad || '' });
}

// Portala YALNIZCA ekranda gösterilen alanlar gider (iç notlar, işlemi yapan, neden, hak ediş, elle düzeltme kayıtları gitmez)
const sec = (o, alanlar) => { const r = {}; alanlar.forEach((a) => { if (o[a] !== undefined) r[a] = o[a]; }); return r; };
const PORTAL_ODEME = ['id', 'ogrenciId', 'sinifId', 'tarih', 'tutar', 'yontem', 'odTip', 'aylar', 'hediye', 'dersSayisiOzel', 'olusturma'];
const PORTAL_KAYIT = ['id', 'ogrenciId', 'tip', 'donduruldu'];
// Süreli dondurma: tarihleri kayıtta duruyorsa bugüne bakılır (yönetici uygulamayı açmasa da süresi dolan çözülmüş görünür)
const kayitDonukMu = (k) => (k.donmaSon ? trBugun() >= (k.donmaBas || '') && trBugun() <= k.donmaSon : !!k.donduruldu);
const PORTAL_YOKLAMA = ['id', 'ogrenciId', 'sinifId', 'tarih'];
// Özel ders saat hareketleri: yalnız öğrencinin kendi paketi/dersi; not, neden, işlemi yapan GİTMEZ
const ozelPaketSec = (p) => ({ ...sec(p, ['id', 'ogrenciId', 'tarih', 'toplamSaat', 'yapilanSaat', 'tutar', 'egitmenIds']),
  ...(Array.isArray(p.odemeler) ? { odemeler: p.odemeler.map((x) => sec(x, ['tarih', 'tutar'])) } : {}),
  ...(Array.isArray(p.saatGecmis) ? { saatGecmis: p.saatGecmis.map((x) => sec(x, ['tur', 'n', 'tarih', 'olusturma'])) } : {}) });
const ozelSeansSec = (s, studyoAd) => ({ ...sec(s, ['id', 'ogrenciId', 'paketId', 'egitmenId', 'tarih', 'saat', 'sure', 'dusuldu', 'fazla', 'studyo']), ...(s.studyo && studyoAd(s.studyo) ? { studyoAd: studyoAd(s.studyo) } : {}),
  ...(Array.isArray(s.dusumler) ? { dusumler: s.dusumler.map((x) => sec(x, ['paketId', 'saat'])) } : {}) });

async function veri(req, res, ot) {
  if (ot.ilkGiris) return res.json({ ilkGiris: true });
  const id = ot.ogrenciId;
  const ogDoc = await db.collection('ogrenciler').doc(id).get();
  if (!ogDoc.exists) return hata(res, 404, 'Kayıt bulunamadı.');
  const o = ogDoc.data();
  const ogrenci = { id, ad: o.ad, soyad: o.soyad || '', cinsiyet: o.cinsiyet || '', durum: o.durum || 'aktif', tel: o.tel || '' };

  const q = (kol) => db.collection(kol).where('ogrenciId', '==', id).get().then((s) => s.docs.map((d) => ({ id: d.id, ...d.data() })));
  const [siniflarSnap, odemeler, yoklamalar, tatillerSnap, egitSnap] = await Promise.all([
    db.collection('siniflar').get(), q('odemeler'), q('yoklamalar'),
    db.collection('tatiller').get(), db.collection('egitmenler').get(),
  ]);

  // Sınıflar: yalnızca kayıtlı olduğu sınıflar; diğer öğrencilerin kayıtları ve kira/eğitmen payı alanları çıkarılır
  const siniflar = siniflarSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
    .filter((s) => (s.kayitlar || []).some((k) => k.ogrenciId === id))
    .map((s) => ({
      id: s.id, ad: s.ad, gun: s.gun, saat: s.saat, durum: s.durum || 'aktif', paket: s.paket, tekders: s.tekders,
      donemBaslangic: s.donemBaslangic || null, acilisTarihi: s.acilisTarihi || null,
      egitmenId: s.egitmenId || null, egitmen2Id: s.egitmen2Id || null,
      iptalTarihleri: s.iptalTarihleri || [], gunGecmisi: s.gunGecmisi || [],
      telafiler: (s.telafiler || []).filter((x) => x && x.tarih).map((x) => ({ id: x.id || '', tarih: x.tarih, saat: x.saat || '', tur: x.tur || 'ayri' })),
      kayitlar: (s.kayitlar || []).filter((k) => k.ogrenciId === id).map((k) => ({ ...sec(k, PORTAL_KAYIT), donduruldu: kayitDonukMu(k) })),
    }));
  const egitmenler = egitSnap.docs.map((d) => ({ id: d.id, ad: d.data().ad }));
  // Ders Hareketleri: ham veri tarayıcıya gitmez, yalnız hazır satırlar. 'Gelmedi' için o dersin yoklaması alınmış mı: yoklama_log
  // (yoklama başına tek belge; sınıfın bütün yoklamalarını okumak pahalı). Hesap hata verirse portal yine açılır, bölüm çıkmaz.
  let hareketler = null;
  try {
    const ham = siniflarSnap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((s) => (s.kayitlar || []).some((k) => k.ogrenciId === id));
    const tatiller = tatillerSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const [gecmis, ...loglar] = await Promise.all([q('ogrenciGecmisi'), ...ham.map((s) => db.collection('yoklama_log').where('sinifId', '==', s.id).get())]);
    const alinan = [], tatilGun = new Set(tatiller.map((t) => t.tarih));
    loglar.forEach((l, i) => l.docs.forEach((d) => {
      const g = d.data(); if (g.kaydeden === 'ogrenci' || !(g.gelenSayisi > 0)) return;
      const oturum = g.telafi ? gunOturumlari(ham[i], g.tarih, normalDersVar({ si: ham[i], tatiller: tatilGun }, g.tarih)).find((x) => x.telafi && x.saat === g.saat) : null;
      if (!g.telafi || oturum) alinan.push({ sinifId: oturum ? oturum.id : ham[i].id, tarih: g.tarih, ogrenciId: '', kaydeden: g.kaydeden });
    }));
    hareketler = hareketHesapla(id, { ogrenciler: [{ ...o, id }], siniflar: ham, odemeler, tatiller, ogrenciGecmisi: gecmis, yoklamalar: yoklamalar.concat(alinan) });
  } catch (e) { console.error('Ders hareketleri', e); }
  let ozel = null; // hata verirse portal yine açılır, bölüm çıkmaz
  try {
    const [paketler, seanslar, gecmis, stdDoc, subeDoc] = await Promise.all([q('ozelPaketler'), q('ozelSeanslar'), q('ogrenciGecmisi'),
      db.collection('ayarlar').doc('ozelStudyolar').get(), db.collection('ayarlar').doc('subeler').get()]);
    const std = {}; (((stdDoc.exists && stdDoc.data().liste) || [])).forEach((x) => { if (x) std[x.id] = String(x.ad || ''); });
    ((subeDoc.exists && subeDoc.data().liste) || []).forEach((b) => ((b && b.studyolar) || []).forEach((x) => { if (x) std['b' + x.id] = String(x.ad || ''); }));
    const ad = (s) => std[s] || '';
    ozel = { paketler: paketler.map(ozelPaketSec), seanslar: seanslar.map((s) => ozelSeansSec(s, ad)),
      iptaller: gecmis.filter((g) => g.iptal && (g.iptal.tur === 'ozel_ders' || g.iptal.tur === 'ozel_paket')).map((g) => ({ ...sec(g, ['id', 'ogrenciId', 'tarih', 'olusturma']),
        iptal: { tur: g.iptal.tur, veri: g.iptal.tur === 'ozel_ders' ? ozelSeansSec(g.iptal.veri || {}, ad) : ozelPaketSec(g.iptal.veri || {}) } })) };
  } catch (e) { console.error('Özel ders hareketleri', e); }
  const notlarim = (await q('ogrenci_notlar')).sort((a, b) => (b.olusturma || 0) - (a.olusturma || 0)).slice(0, 10)
    .map((n) => ({ id: n.id, ogrenciId: id, mesaj: n.mesaj, tarih: n.tarih, olusturma: n.olusturma }));
  res.json({
    ogrenciler: [ogrenci], siniflar, odemeler: odemeler.map((x) => sec(x, PORTAL_ODEME)), yoklamalar: yoklamalar.map((x) => sec(x, PORTAL_YOKLAMA)),
    ozelPaketler: [], ozelSeanslar: [], ogrenciGecmisi: [], // portal ekranlarında kullanılmıyor
    tatiller: tatillerSnap.docs.map((d) => ({ id: d.id, tarih: d.data().tarih || '', ad: d.data().ad || '' })),
    egitmenler, notlarim, ...(hareketler ? { hareketler } : {}), ...(ozel ? { ozel } : {}),
  });
}

async function sifreDegistir(req, res, ot) {
  const yeni = String(req.body.yeni || '');
  const eski = String(req.body.eski || '');
  if (yeni.length < 6 || yeni.length > 60) return hata(res, 400, 'Yeni şifre en az 6 karakter olmalı.');
  const hesapRef = db.collection('ogrenci_hesaplar').doc(ot.ogrenciId);
  if (!ot.ilkGiris) {
    const h = (await hesapRef.get()).data() || {};
    const telAnahtar = 'sf_' + ot.ogrenciId;
    const kilit = await kilitKontrol(telAnahtar);
    if (kilit > 0) return hata(res, 429, kilitMesaj(kilit));
    const dogru = h.hash ? sifreDogruMu(eski, h) : String(h.sifre || '') === eski;
    if (!dogru) { await hataKaydet(telAnahtar); return hata(res, 401, 'Mevcut şifre hatalı.'); }
    await kilitSifirla(telAnahtar);
  } else {
    const ogDoc = await db.collection('ogrenciler').doc(ot.ogrenciId).get();
    if (yeni === son4((ogDoc.data() || {}).tel)) return hata(res, 400, 'Yeni şifre telefon numaranızın son 4 hanesi olamaz.');
    const gh = (await hesapRef.get()).data() || {};
    if (gh.gecici && sifreDogruMu(yeni, gh)) return hata(res, 400, 'Yeni şifre geçici şifreyle aynı olamaz.');
  }
  const o = sifreOzetle(yeni);
  await hesapRef.set({ hash: o.hash, tuz: o.tuz, guncelleme: Date.now() });
  await ot.ref.update({ ilkGiris: false });
  // Diğer açık oturumları kapat (bu oturum kalsın)
  await IK.olay(db, 'sifre', { tip: 'ogrenci', id: ot.ogrenciId });
  const digerleri = await db.collection('portal_oturum').where('ogrenciId', '==', ot.ogrenciId).get();
  await Promise.all(digerleri.docs.filter((d) => d.id !== ot.ref.id).map((d) => d.ref.delete()));
  res.json({ ok: true });
}

async function notGonder(req, res, ot) {
  if (ot.ilkGiris) return hata(res, 403, 'Önce şifrenizi değiştirin.');
  const mesaj = metinTemizle(req.body.mesaj, 500);
  if (!mesaj) return hata(res, 400, 'Mesaj boş olamaz.');
  const bugun = new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
  const sayacRef = db.collection('portal_kilit').doc(`not_${ot.ogrenciId}_${bugun}`);
  const s = await sayacRef.get();
  if (s.exists && s.data().sayi >= NOT_GUNLUK_LIMIT) return hata(res, 429, 'Bugün için mesaj sınırına ulaştınız.');
  const ogDoc = await db.collection('ogrenciler').doc(ot.ogrenciId).get();
  const og = ogDoc.data() || {};
  await db.collection('ogrenci_notlar').add({
    ogrenciId: ot.ogrenciId, ad: metinTemizle(`${og.ad || ''} ${og.soyad || ''}`, 80),
    mesaj, tarih: bugun, olusturma: Date.now(), okundu: false,
  });
  await sayacRef.set({ sayi: (s.exists ? s.data().sayi : 0) + 1, son: Date.now() });
  res.json({ ok: true });
}


// ════════════════════════════════════════════════════════════
// EĞİTMEN PANELİ
// Eğitmen yalnızca kendi sınıflarını/öğrencilerini ve kendi özel ders paketlerini (ücret bilgisi OLMADAN) görür.
// Ödeme, gelir-gider ve başka eğitmenlerin verisi sunucudan hiç gönderilmez.
// Özel derste yalnızca takvim planlaması yapabilir (paket oluşturma/düşme yok).
// ════════════════════════════════════════════════════════════
const kalanSaat = (p) => (Number(p.toplamSaat) || 0) - (Number(p.yapilanSaat) || 0);
const paketAktif = (p) => kalanSaat(p) > 0.0001;
const TARIH_RE = /^\d{4}-\d{2}-\d{2}$/, SAAT_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

// Saati geçmiş özel dersi eğitmen değiştiremez/silemez (silme kilidi)
const GECMIS_OZEL_KILIT = true;
// Pasife alınan eğitmen giriş yapamaz, açık oturumu da kapanır (Fatih 26 Aralık 01:47)
const egitmenPasifMi = async (id) => ((await db.collection('egitmenler').doc(id).get()).data() || {}).durum === 'pasif';
async function egitmenGiris(req, res) {
  const tel = son10(req.body.tel);
  const sifre = String(req.body.sifre || '').trim();
  if (!tel || tel.length < 10 || !sifre || sifre.length > 100) return hata(res, 400, 'Telefon ve şifre zorunludur.');
  const ipAnahtar = 'ip_' + sha(req.ip || 'bilinmiyor').slice(0, 24);
  const telAnahtar = 'etel_' + tel;
  const kilit = Math.max(await kilitKontrol(ipAnahtar), await kilitKontrol(telAnahtar));
  if (kilit > 0) return hata(res, 429, kilitMesaj(kilit), { kilit });

  const snap = await db.collection('egitmenler').get();
  const adaylar = snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((e) => son10(e.tel) === tel);
  const GENEL = 'Telefon numarası veya şifre hatalı.';
  if (!adaylar.length) { await hataKaydet(ipAnahtar, IP_ESIK); return hata(res, 401, GENEL); }

  let eg = null, ilkGiris = false;
  for (const aday of adaylar) {
    const h = ((await db.collection('egitmen_hesaplar').doc(aday.id).get()).data()) || {};
    let ok = false, ilk = false;
    if (h.hash && h.tuz) { ok = sifreDogruMu(sifre, h); ilk = !!h.gecici; }
    else { ok = sifre === son4(aday.tel); ilk = true; } // ilk şifre: telefonun son 4 hanesi, ilk girişte değiştirilir
    if (ok) { eg = aday; ilkGiris = ilk; break; }
  }
  if (!eg) { await hataKaydet(ipAnahtar, IP_ESIK); await hataKaydet(telAnahtar); return hata(res, 401, GENEL); }
  if (eg.durum === 'pasif') return hata(res, 403, 'Bu hesap kapalı. Stüdyo yönetimiyle iletişime geçin.');
  await kilitSifirla(telAnahtar);
  const anahtar = await oturumAc(null, ilkGiris, !!req.body.hatirla, eg.id);
  await IK.olay(db, 'giris', { tip: 'egitmen', id: eg.id, ad: eg.ad });
  res.json({ ok: true, token: anahtar, ilkGiris, ad: eg.ad || '' });
}


// ── Gelir özeti: yönetici uygulamasıyla AYNI hesap (hesap.js), yalnızca eğitmenin kendi payı ──
// Hesap tüm koleksiyonları okur, o yüzden sonuç eğitmen başına `egitmen_gelir/{id}` belgesinde GELIR_TTL_MS süreyle saklanır.
const GELIR_TTL_MS = 10 * 60 * 1000;
async function gelirBul(E) {
  const ref = db.collection('egitmen_gelir').doc(E);
  const onbellek = await ref.get();
  if (onbellek.exists && Date.now() - (onbellek.data().guncelleme || 0) < GELIR_TTL_MS) {
    return { siniflar: onbellek.data().siniflar || [], guncelleme: onbellek.data().guncelleme };
  }
  const liste = async (k) => (await db.collection(k).get()).docs.map((d) => ({ id: d.id, ...d.data() }));
  const [siniflar, ogrenciler, odemeler, egitmenler, tatiller, ogrenciGecmisi, ozelPaketler, gSnap, eskiSnap, subeSnap] = await Promise.all([
    liste('siniflar'), liste('ogrenciler'), liste('odemeler'), liste('egitmenler'), liste('tatiller'), liste('ogrenciGecmisi'), liste('ozelPaketler'),
    db.collection('ayarlar').doc('giderAyarlari').get(), db.collection('gider_ayarlari').doc('ayarlar').get(),
    db.collection('ayarlar').doc('subeler').get(),
  ]);
  const giderAyarlari = gSnap.exists ? gSnap.data() : (eskiSnap.exists ? eskiSnap.data() : {});
  // Şubeler: 2+ şube varsa her şube kendi gider ayarlarıyla hesaplanır (ilk şube = ayarlar/giderAyarlari)
  const subeListe = ((subeSnap.exists && subeSnap.data().liste) || []).filter((s) => s && s.id);
  const subeGiderleri = {};
  if (subeListe.length >= 2) {
    await Promise.all(subeListe.slice(1).map(async ({ id }) => {
      const d = await db.collection('ayarlar').doc('giderAyarlari_' + id).get();
      if (d.exists) subeGiderleri[id] = d.data();
    }));
  }
  const harita = subeliGelirHesapla({ siniflar, ogrenciler, odemeler, egitmenler, tatiller, ogrenciGecmisi, ozelPaketler }, subeListe, giderAyarlari, subeGiderleri);
  const simdi = Date.now();
  const batch = db.batch();
  egitmenler.forEach((e) => batch.set(db.collection('egitmen_gelir').doc(e.id), { siniflar: harita[e.id] || [], guncelleme: simdi }));
  await batch.commit();
  return { siniflar: harita[E] || [], guncelleme: simdi };
}

async function egitmenVeri(req, res, ot) {
  if (ot.ilkGiris) return res.json({ ilkGiris: true });
  const E = ot.egitmenId;
  const egDoc = await db.collection('egitmenler').doc(E).get();
  if (!egDoc.exists) return hata(res, 404, 'Eğitmen kaydı bulunamadı.');
  const [siniflarSnap, ogSnap, paketSnap, seansSnap, egSnap, gecSnap, gelir, tatSnap, studyoSnap, subeSnap, tumSeansSnap] = await Promise.all([
    db.collection('siniflar').get(), db.collection('ogrenciler').get(), db.collection('ozelPaketler').get(),
    db.collection('ozelSeanslar').where('egitmenId', '==', E).get(), db.collection('egitmenler').get(),
    db.collection('ogrenciGecmisi').where('olay', '==', 'cikis').get(),
    gelirBul(E), db.collection('tatiller').get(),
    db.collection('ayarlar').doc('ozelStudyolar').get(), db.collection('ayarlar').doc('subeler').get(),
    db.collection('ozelSeanslar').where('tarih', '>=', tarihEkle(trBugun(), -7)).get(),
  ]);
  const tatilEsik = tarihEkle(trBugun(), -7); // panelde yalnızca yakın geçmiş ve gelecek tatil/telafi gösterilir
  const egAd = {}; egSnap.docs.forEach((d) => { egAd[d.id] = d.data().ad || ''; });
  const egMap = {}; egSnap.docs.forEach((d) => { egMap[d.id] = { id: d.id, ...d.data() }; });
  const ogMap = {}; ogSnap.docs.forEach((d) => { ogMap[d.id] = { id: d.id, ...d.data() }; });
  const ogGoster = (o) => ({ id: o.id, ad: o.ad || '', soyad: o.soyad || '', cinsiyet: o.cinsiyet || '', tel: String(o.tel || '').replace(/\D/g, ''), durum: o.durum || 'aktif', asistan: !!o.asistan });

  const benimSiniflar = siniflarSnap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((s) => s.egitmenId === E || s.egitmen2Id === E);
  const sinifIdler = new Set(benimSiniflar.map((s) => s.id));
  const ogSiniflar = {}; // öğrenci -> {sinifId: {ad, aktifKayit}}
  const ekle = (ogId, sId, ad, kayitli, dondu) => { (ogSiniflar[ogId] = ogSiniflar[ogId] || {})[sId] = { id: sId, ad, kayitli, dondu: !!dondu }; };
  const siniflar = benimSiniflar.map((s) => {
    const kayitlar = (s.kayitlar || []).filter((k) => ogMap[k.ogrenciId]);
    kayitlar.forEach((k) => ekle(k.ogrenciId, s.id, s.ad, true, k.dondu || kayitDonukMu(k)));
    return {
      id: s.id, ad: s.ad, gun: s.gun, saat: s.saat, durum: s.durum || 'aktif', paket: s.paket, tekders: s.tekders,
      egitmenId: s.egitmenId || null, egitmen2Id: s.egitmen2Id || null,
      egitmenAdlari: [s.egitmenId, s.egitmen2Id].filter(Boolean).map((i) => egAd[i]).filter(Boolean),
      ogrenciIdler: [...new Set(kayitlar.map((k) => k.ogrenciId))],
      // Sınıfa özel ders iptali (tatil) ve telafi dersleri: yalnızca gösterim, eğitmen hak edişini etkilemez
      iptalTarihleri: (s.iptalTarihleri || []).filter((t) => t >= tatilEsik),
      telafiler: (s.telafiler || []).filter((x) => x && x.tarih >= tatilEsik).map((x) => ({ id: x.id || '', tarih: x.tarih, saat: x.saat || '', tur: x.tur || 'ayri' })),
    };
  });
  // Sınıftan ayrılmış (pasif) öğrenciler: çıkış günlüğünden
  gecSnap.docs.map((d) => d.data()).filter((g) => sinifIdler.has(g.sinifId) && ogMap[g.ogrenciId])
    .forEach((g) => { const o = ogSiniflar[g.ogrenciId] || {}; if (!o[g.sinifId]) ekle(g.ogrenciId, g.sinifId, g.sinifAdi || '', false); });
  const ogrenciler = Object.keys(ogSiniflar).map((id) => ({ ...ogGoster(ogMap[id]), siniflar: Object.values(ogSiniflar[id]) }));

  // Özel ders: yalnızca bu eğitmenin paketleri; ÜCRET/ÖDEME alanları gönderilmez
  const paketler = paketSnap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((p) => (p.egitmenIds || []).includes(E) && ogMap[p.ogrenciId])
    .map((p) => ({ id: p.id, ogrenciId: p.ogrenciId, toplamSaat: p.toplamSaat || 0, yapilanSaat: p.yapilanSaat || 0, tarih: p.tarih || '', aktif: paketAktif(p) }));
  const seanslar = seansSnap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((x) => ogMap[x.ogrenciId])
    .map((x) => ({ id: x.id, ogrenciId: x.ogrenciId, paketId: x.paketId || null, tarih: x.tarih, saat: x.saat, sure: x.sure || 1, dusuldu: !!x.dusuldu, studyo: x.studyo || 1 }));
  // Başka eğitmenlerin dersleri: YALNIZCA dolu saat bilgisi (kim/öğrenci/eğitmen adı yok): tarih, saat, süre, stüdyo
  const doluSeanslar = tumSeansSnap.docs.map((d) => d.data()).filter((x) => x.egitmenId !== E && x.tarih && x.saat)
    .map((x) => ({ tarih: x.tarih, saat: x.saat, sure: x.sure || 1, studyo: x.studyo || 1 }));
  const ozelStd = studyoSnap.exists && Array.isArray(studyoSnap.data().liste) ? studyoSnap.data().liste.filter((x) => x && x.ad) : null;
  const studyolar = (ozelStd && ozelStd.length ? ozelStd : [{ id: 1, ad: 'Stüdyo 1' }, { id: 2, ad: 'Stüdyo 2' }, { id: 3, ad: 'Stüdyo 3' }])
    .map((x) => ({ id: String(x.id), ad: String(x.ad), grup: '' }));
  ((subeSnap.exists && subeSnap.data().liste) || []).filter((b) => b && !b.pasif).slice(0, 1).forEach((b) => {
    (Array.isArray(b.studyolar) && b.studyolar.length ? b.studyolar : [{ id: 1, ad: 'Stüdyo 1' }]).filter((x) => x && x.ad && !x.pasif)
      .forEach((x) => studyolar.push({ id: 'b' + x.id, ad: String(x.ad), grup: String(b.ad || '') }));
  });
  const ozelOgIdler = new Set([...paketler.map((p) => p.ogrenciId), ...seanslar.map((x) => x.ogrenciId)]);
  const ozelOgrenciler = [...ozelOgIdler].map((id) => ogGoster(ogMap[id]));
    // Özel ders payı (komisyon): yalnızca bu eğitmenin KENDİ paketleri, ödeme tarihine göre aylık. Başka eğitmenin verisi yok.
  const egBilgi = egDoc.data() || {};
  const ozelPct = egBilgi.basEgitmen ? 100
    : (egBilgi.ozelPayPct === undefined || egBilgi.ozelPayPct === null || egBilgi.ozelPayPct === '' ? null
      : Math.max(0, Math.min(100, Number(egBilgi.ozelPayPct))));
  let ozelGelir = null;
  if (ozelPct !== null && Number.isFinite(ozelPct)) {
    const ayHarita = {};
    paketSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
      .filter((p) => (p.egitmenIds || []).includes(E) && ogMap[p.ogrenciId])
      .filter((p) => ozelPayAlirMi(p, E, egMap)) // yöneticiyle aynı: baş eğitmen varsa onun; yoksa yüzdesi tanımlı ilk eğitmenin
      .forEach((p) => {
        const odemeler = Array.isArray(p.odemeler) ? p.odemeler
          : ((Number(p.tutar) || 0) > 0 ? [{ tarih: p.tarih, tutar: Number(p.tutar) || 0 }] : []);
        const og = ogMap[p.ogrenciId];
        odemeler.forEach((o) => {
          const tutar = Number(o.tutar) || 0;
          if (!o.tarih || !tutar) return;
          const ay = String(o.tarih).slice(0, 7);
          const pay = Math.round(tutar * ozelPct / 100);
          const g = ayHarita[ay] || (ayHarita[ay] = { ay, tutar: 0, pay: 0, satirlar: [] });
          g.tutar += tutar; g.pay += pay;
          g.satirlar.push({ ogrenci: ((og.ad || '') + ' ' + (og.soyad || '')).trim(), tarih: o.tarih, tutar, pay });
        });
      });
    ozelGelir = { pct: ozelPct, aylar: Object.values(ayHarita).sort((a, b) => b.ay.localeCompare(a.ay)) };
  }
  // Dönem ödeme durumu (ödendi / bekliyor / ödendikten sonra değişen tutar): önbellekten bağımsız, her seferinde güncel
  let gelirDurumlu = gelir;
  try {
    const subeD = await db.collection('ayarlar').doc('subeler').get();
    const sl = ((subeD.exists && subeD.data().liste) || []).filter((x) => x && x.id);
    const docIdler = ['giderAyarlari', ...sl.slice(1).map((x) => 'giderAyarlari_' + x.id)];
    const gd = (await Promise.all(docIdler.map((id) => db.collection('ayarlar').doc(id).get()))).filter((d) => d.exists).map((d) => d.data());
    const n = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Istanbul' }));
    const bugun = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0');
    gelirDurumlu = { ...gelir, siniflar: odemeDurumEkle(gelir.siniflar, E, !!egBilgi.basEgitmen, gd, bugun) };
  } catch (e) { console.error('odemeDurumEkle', e); }
  const tatiller = tatSnap.docs.map((d) => d.data()).filter((t) => t.tarih && t.tarih >= tatilEsik).map((t) => ({ tarih: t.tarih, ad: t.ad || '' })).sort((a, b) => a.tarih.localeCompare(b.tarih));
  res.json({ egitmen: { id: E, ad: egBilgi.ad || '', basEgitmen: !!egBilgi.basEgitmen }, siniflar, ogrenciler, paketler, seanslar, ozelOgrenciler, gelir: gelirDurumlu, ozelGelir, tatiller, studyolar, doluSeanslar });
}

async function egitmenSifre(req, res, ot) {
  const yeni = String(req.body.yeni || ''), eski = String(req.body.eski || '');
  if (yeni.length < 6 || yeni.length > 60) return hata(res, 400, 'Yeni şifre en az 6 karakter olmalı.');
  const ref = db.collection('egitmen_hesaplar').doc(ot.egitmenId);
  if (!ot.ilkGiris) {
    const h = (await ref.get()).data() || {};
    const k = 'esf_' + ot.egitmenId;
    const kilit = await kilitKontrol(k);
    if (kilit > 0) return hata(res, 429, kilitMesaj(kilit));
    if (!(h.hash && sifreDogruMu(eski, h))) { await hataKaydet(k); return hata(res, 401, 'Mevcut şifre hatalı.'); }
    await kilitSifirla(k);
  } else {
    const eg = (await db.collection('egitmenler').doc(ot.egitmenId).get()).data() || {};
    if (yeni === son4(eg.tel)) return hata(res, 400, 'Yeni şifre telefon numaranızın son 4 hanesi olamaz.');
    const gh = (await ref.get()).data() || {};
    if (gh.gecici && sifreDogruMu(yeni, gh)) return hata(res, 400, 'Yeni şifre geçici şifreyle aynı olamaz.');
  }
  const o = sifreOzetle(yeni);
  await ref.set({ hash: o.hash, tuz: o.tuz, guncelleme: Date.now() });
  await ot.ref.update({ ilkGiris: false });
  await IK.olay(db, 'sifre', { tip: 'egitmen', id: ot.egitmenId, ad: ((await db.collection('egitmenler').doc(ot.egitmenId).get()).data() || {}).ad });
  const digerleri = await db.collection('portal_oturum').where('egitmenId', '==', ot.egitmenId).get();
  await Promise.all(digerleri.docs.filter((d) => d.id !== ot.ref.id).map((d) => d.ref.delete()));
  res.json({ ok: true });
}

function planAlanlari(b) {
  const tarih = String(b.tarih || ''), saat = String(b.saat || ''), sure = Number(b.sure);
  if (!TARIH_RE.test(tarih) || !SAAT_RE.test(saat)) return { hata: 'Tarih ve saat geçerli olmalı.' };
  if (!(sure >= 0.5 && sure <= 4) || (sure * 2) % 1 !== 0) return { hata: 'Süre 0,5 ile 4 saat arasında, yarım saat adımlarıyla olmalı.' };
  const bugun = new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
  if (tarih < bugun) return { hata: 'Geçmiş bir tarihe ders planlanamaz.' };
  // Eski istemci stüdyo göndermez: yönetici tarafındaki gibi Stüdyo 1 sayılır
  const studyo = String(b.studyo === undefined || b.studyo === null || b.studyo === '' ? (b.studyo === '' ? '' : '1') : b.studyo);
  if (!/^(b?\d{1,3})$/.test(studyo)) return { hata: 'Stüdyo seçin.' };
  return { tarih, saat, sure, studyo: studyo[0] === 'b' ? studyo : Number(studyo) };
}
const dk = (saat) => Number(saat.slice(0, 2)) * 60 + Number(saat.slice(3));
// Çakışma: (1) eğitmenin kendi başka dersi, (2) aynı gün aynı stüdyoda (hangi eğitmen olursa olsun) saat aralığı kesişen ders
async function cakisma(E, tarih, saat, sure, haricId, studyo) {
  const s = await db.collection('ozelSeanslar').where('tarih', '==', tarih).get();
  const a1 = dk(saat), a2 = a1 + sure * 60;
  let kendi = false, studyoDolu = false;
  s.docs.forEach((d) => {
    if (d.id === haricId) return;
    const x = d.data(); if (!x.saat) return;
    const b1 = dk(x.saat), b2 = b1 + (x.sure || 1) * 60;
    if (!(a1 < b2 && b1 < a2)) return;
    if (x.egitmenId === E) kendi = true;
    if (String(x.studyo || 1) === String(studyo)) studyoDolu = true;
  });
  return kendi ? 'kendi' : (studyoDolu ? 'studyo' : null);
}
const cakismaMesaj = (c) => (c === 'studyo' ? 'Bu saatte seçtiğiniz stüdyo dolu. Başka bir stüdyo ya da saat seçin.' : 'Bu saatte başka bir dersiniz var.');
// Öğrencinin kalan paket saati bu derse ve henüz düşülmemiş diğer planlı derslerine yetmiyorsa nedeni döner (yönetimdeki ozelSaatDurumu ile aynı kural)
async function saatYetmez(ogrenciId, sure, haricId) {
  const [pk, se] = await Promise.all(['ozelPaketler', 'ozelSeanslar'].map((k) => db.collection(k).where('ogrenciId', '==', ogrenciId).get()));
  const y = (n) => Math.round(n * 10) / 10;
  const kalan = y(pk.docs.map((d) => d.data()).filter(paketAktif).reduce((n, p) => n + kalanSaat(p), 0));
  const diger = y(se.docs.filter((d) => d.id !== haricId && !d.data().dusuldu).reduce((n, d) => n + (Number(d.data().sure) || 1), 0));
  if (y(sure + diger) <= kalan) return null;
  return `Pakette ${kalan} saat kaldı, bu ${diger ? 'dersle birlikte planlı dersler' : 'ders'} ${y(sure + diger)} saat. Önce yönetimin yeni paket girmesi gerekir.`;
}
const egitmenKim = async (id) => ({ tip: 'egitmen', id, ad: ((await db.collection('egitmenler').doc(id).get()).data() || {}).ad });
async function egitmenPlanla(req, res, ot) {
  if (ot.ilkGiris) return hata(res, 403, 'Önce şifrenizi değiştirin.');
  const E = ot.egitmenId, b = req.body;
  const f = planAlanlari(b); if (f.hata) return hata(res, 400, f.hata);
  const ogrenciId = String(b.ogrenciId || '');
  const paketler = (await db.collection('ozelPaketler').where('ogrenciId', '==', ogrenciId).get()).docs.map((d) => ({ id: d.id, ...d.data() }))
    .filter((p) => (p.egitmenIds || []).includes(E) && paketAktif(p))
    .sort((a, c) => (a.tarih || '').localeCompare(c.tarih || '') || (a.olusturma || 0) - (c.olusturma || 0));
  const paket = paketler[0];
  if (!paket) return hata(res, 400, 'Bu öğrencinin sizinle aktif bir özel ders paketi yok.');
  { const c = await cakisma(E, f.tarih, f.saat, f.sure, null, f.studyo); if (c) return hata(res, 409, cakismaMesaj(c)); }
  { const y = await saatYetmez(ogrenciId, f.sure, null); if (y) return hata(res, 409, y); }
  const ref = db.collection('ozelSeanslar').doc(), yeni = {
    ogrenciId, egitmenId: E, paketId: paket.id, tarih: f.tarih, saat: f.saat, sure: f.sure, studyo: f.studyo,
    dusuldu: false, olusturma: Date.now(), kaynak: 'takvim', planlayan: 'egitmen',
  };
  const batch = db.batch(); batch.set(ref, yeni);
  IK.ekle(db, batch, 'ozel', await egitmenKim(E), IK.seansFarki(ref.id, null, yeni), paket.subeId);
  await batch.commit();
  res.json({ ok: true, id: ref.id });
}
async function benimPlanSeansi(req, res, ot) {
  const ref = db.collection('ozelSeanslar').doc(String(req.body.id || '_yok'));
  const snap = await ref.get();
  if (!snap.exists || snap.data().egitmenId !== ot.egitmenId) { hata(res, 404, 'Ders bulunamadı.'); return null; }
  if (snap.data().dusuldu) { hata(res, 400, 'Paketten düşülmüş ders değiştirilemez.'); return null; }
  if (GECMIS_OZEL_KILIT) { const s = snap.data(), z = new Date(Date.now() + 3 * 3600 * 1000).toISOString(); // saati geçen ders değişmez: yapılmadıysa yönetim iptal eder
    if (String(s.tarih || '') + 'T' + String(s.saat || '00:00').padStart(5, '0') <= z.slice(0, 16)) { hata(res, 400, 'Saati geçmiş ders değiştirilemez. Ders yapılmadıysa yönetime bildirin.'); return null; } }
  return { ref, d: snap.data() };
}
async function egitmenPlanDuzenle(req, res, ot) {
  if (ot.ilkGiris) return hata(res, 403, 'Önce şifrenizi değiştirin.');
  const s = await benimPlanSeansi(req, res, ot); if (!s) return;
  const f = planAlanlari(req.body); if (f.hata) return hata(res, 400, f.hata);
  { const c = await cakisma(ot.egitmenId, f.tarih, f.saat, f.sure, s.ref.id, f.studyo); if (c) return hata(res, 409, cakismaMesaj(c)); }
  // Erteleme serbest; yalnız süre uzuyorsa bakılır
  if (f.sure > (Number(s.d.sure) || 1)) { const y = await saatYetmez(s.d.ogrenciId, f.sure, s.ref.id); if (y) return hata(res, 409, y); }
  const yeni = { tarih: f.tarih, saat: f.saat, sure: f.sure, studyo: f.studyo }, fark = IK.seansFarki(s.ref.id, s.d, { ...s.d, ...yeni });
  const batch = db.batch(); batch.update(s.ref, yeni);
  if (fark[0].a.length) IK.ekle(db, batch, 'ozel', await egitmenKim(ot.egitmenId), fark, s.d.subeId);
  await batch.commit();
  res.json({ ok: true });
}
async function egitmenPlanSil(req, res, ot) {
  if (ot.ilkGiris) return hata(res, 403, 'Önce şifrenizi değiştirin.');
  const s = await benimPlanSeansi(req, res, ot); if (!s) return;
  const batch = db.batch(); batch.delete(s.ref);
  IK.ekle(db, batch, 'ozel', await egitmenKim(ot.egitmenId), IK.seansFarki(s.ref.id, s.d, null), s.d.subeId);
  await batch.commit();
  res.json({ ok: true });
}


// ── Eğitmen yoklaması (yönetim panelindeki yoklama mantığının sunucu karşılığı) ──
const GUN_ESLE = { pazartesi: 1, monday: 1, sali: 2, 'salı': 2, tuesday: 2, carsamba: 3, 'çarşamba': 3, wednesday: 3, persembe: 4, 'perşembe': 4, thursday: 4, cuma: 5, friday: 5, cumartesi: 6, saturday: 6, pazar: 0, sunday: 0 };
const sinifGunNo = (si) => { const g = String(si.gun || '').trim().normalize('NFC').toLowerCase(); return Object.prototype.hasOwnProperty.call(GUN_ESLE, g) ? GUN_ESLE[g] : -1; };
const trBugun = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
const tarihGun = (ts) => new Date(ts + 'T00:00:00Z').getUTCDay();
const tarihEkle = (ts, gun) => new Date(new Date(ts + 'T00:00:00Z').getTime() + gun * 86400000).toISOString().slice(0, 10);
const YOKLAMA_HAFTA = 12;

async function yoklamaBaglam(E, sinifId, sahiplikAtla) {
  const sDoc = await db.collection('siniflar').doc(String(sinifId || '_yok')).get();
  if (!sDoc.exists) return { hata: 'Sınıf bulunamadı.' };
  const si = { id: sDoc.id, ...sDoc.data() };
  if (!sahiplikAtla && si.egitmenId !== E && si.egitmen2Id !== E) return { hata: 'Bu sınıf size ait değil.' };
  if ((si.durum || 'aktif') === 'pasif') return { hata: 'Sınıf aktif değil.' };
  const [ogSnap, gecSnap, yokSnap, telSnap, tatSnap] = await Promise.all([
    db.collection('ogrenciler').get(), db.collection('ogrenciGecmisi').get(),
    db.collection('yoklamalar').where('sinifId', '==', si.id).get(), db.collection('yoklamalar').where('anaSinifId', '==', si.id).get(), db.collection('tatiller').get(),
  ]);
  const ogMap = {}; ogSnap.docs.forEach((d) => { ogMap[d.id] = { id: d.id, ...d.data() }; });
  return {
    si, ogMap, gecmis: gecSnap.docs.map((d) => d.data()),
    yoklamalar: [...yokSnap.docs, ...telSnap.docs].map((d) => ({ id: d.id, ...d.data() })),
    tatiller: new Set(tatSnap.docs.map((d) => d.data().tarih)),
  };
}
// Aynı gün birden çok olay olabilir: önce tarih, sonra kayıt saati (index.html olaySirala ile aynı)
const olaySirala = (a, b) => (a.tarih || '').localeCompare(b.tarih || '') || (a.olusturma || 0) - (b.olusturma || 0);
function ogOTarihteAktif(B, ogId, tarih) {
  const ol = B.gecmis.filter((g) => g.ogrenciId === ogId && g.tarih && (g.olay === 'aktif' || g.olay === 'pasif')).sort(olaySirala), sn = ol[ol.length - 1];
  // Hiç kayıt yok, bugünün dersi ya da saati kayıtlı olmayan aynı gün olayları: şu anki durum esas
  if (!ol.length || tarih >= trBugun() || (sn.tarih <= tarih && ol.some((o) => o !== sn && o.tarih === sn.tarih && (o.olusturma || 0) === (sn.olusturma || 0)))) return ((B.ogMap[ogId] || {}).durum || 'aktif') === 'aktif';
  const gecerli = ol.filter((o) => o.tarih <= tarih);
  if (gecerli.length) return gecerli[gecerli.length - 1].olay === 'aktif';
  return ol[0].olay === 'pasif';
}
function kayitOTarihteDonuk(B, ogId, tarih) {
  const ol = B.gecmis.filter((g) => g.sinifId === B.si.id && g.ogrenciId === ogId && (g.olay === 'dondur' || g.olay === 'coz') && g.tarih <= tarih).sort(olaySirala);
  const son = ol[ol.length - 1];
  return !!son && son.olay === 'dondur' && !(son.donma && son.donma.son && son.donma.son < tarih); // süreli dondurmada son günden sonra donuk değil
}
function yoklamaOgrenciIdleri(B, tarih, yokId) {
  const set = new Set();
  (B.si.kayitlar || []).forEach((k) => {
    if (!B.ogMap[k.ogrenciId]) return;
    if (k.basTarih && k.basTarih > tarih) return;
    if (kayitOTarihteDonuk(B, k.ogrenciId, tarih)) return;
    if (!ogOTarihteAktif(B, k.ogrenciId, tarih)) return;
    set.add(k.ogrenciId);
  });
  B.gecmis.filter((g) => g.sinifId === B.si.id && g.olay === 'cikis' && g.tarih > tarih).forEach((g) => {
    if (set.has(g.ogrenciId) || (B.si.kayitlar || []).some((k) => k.ogrenciId === g.ogrenciId)) return;
    if (!B.ogMap[g.ogrenciId] || !ogOTarihteAktif(B, g.ogrenciId, tarih)) return;
    set.add(g.ogrenciId);
  });
  B.yoklamalar.filter((y) => y.tarih === tarih && y.sinifId === (yokId || B.si.id) && B.ogMap[y.ogrenciId]).forEach((y) => set.add(y.ogrenciId));
  return set;
}
// O gün sınıfın normal dersi var mı (tatil/iptal değil)
const normalDersVar = (B, tarih) => tarihGun(tarih) === sinifGunNo(B.si) && !B.tatiller.has(tarih) && !(B.si.iptalTarihleri || []).includes(tarih);
// O güne konmuş telafi dersleri (başka gün ya da aynı gün 2. saat); telafi günü de yoklama alınır (Fatih 25 Aralık 15:43)
const telafiler = (si, tarih) => (si.telafiler || []).filter((x) => x && x.tarih === tarih).sort((a, b) => String(a.saat || '').localeCompare(String(b.saat || '')));
// O günün yoklaması ayrı alınan dersleri (Fatih 25 Aralık 17:16: telafi ayrı ders olarak görünsün). İlk dersin yoklama numarası sınıfın kendisi;
// aynı gün ikinci ders (2. saat telafi) `sınıf~saat` numarasıyla AYRI tutulur, böylece normal dersin yoklamasını okuyan hiçbir yer değişmez.
function gunOturumlari(si, tarih, normal) {
  const L = normal ? [{ id: si.id, saat: si.saat || '', telafi: false }] : [];
  telafiler(si, tarih).forEach((x) => L.push({ id: L.length ? si.id + '~' + (x.saat || 'telafi') : si.id, saat: x.saat || si.saat || '', telafi: true }));
  return L;
}
const oturumAlan = (o, si) => (o.id === si.id ? { sinifId: si.id } : { sinifId: o.id, anaSinifId: si.id, telafi: true });
const gunDersiBul = (B, tarih, ek) => gunOturumlari(B.si, tarih, normalDersVar(B, tarih)).find((o) => o.id === B.si.id + (ek ? '~' + ek : ''));
const yoklamaTarihiGecerli = (B, tarih) => TARIH_RE.test(tarih) && tarih <= trBugun() && (normalDersVar(B, tarih) || telafiler(B.si, tarih).length > 0);

async function egitmenYoklamaListe(req, res, ot) {
  if (ot.ilkGiris) return hata(res, 403, 'Önce şifrenizi değiştirin.');
  const B = await yoklamaBaglam(ot.egitmenId, req.body.sinifId); if (B.hata) return hata(res, 404, B.hata);
  const gn = sinifGunNo(B.si), bugun = trBugun(), gunler = new Set();
  if (gn >= 0) { let g = bugun; while (tarihGun(g) !== gn) g = tarihEkle(g, -1); for (let i = 0; i < YOKLAMA_HAFTA; i++, g = tarihEkle(g, -7)) gunler.add(g); }
  const enEski = tarihEkle(bugun, -7 * YOKLAMA_HAFTA);
  (B.si.telafiler || []).forEach((x) => { if (x && x.tarih > enEski && x.tarih <= bugun) gunler.add(x.tarih); });
  const tarihler = [];
  for (const d of [...gunler].sort().reverse()) {
    if (!yoklamaTarihiGecerli(B, d)) continue;
    for (const o of gunOturumlari(B.si, d, normalDersVar(B, d)).reverse()) {
    const idler = [...yoklamaOgrenciIdleri(B, d, o.id)];
    if (!idler.length) continue;
    const kayit = B.yoklamalar.filter((y) => y.tarih === d && y.sinifId === o.id);
    const kaydeden = kayit.map((y) => y.kaydedenAd).filter(Boolean);
    tarihler.push({
      tarih: d, ders: o.id.slice(B.si.id.length + 1), saat: o.saat, telafi: o.telafi, alindi: kayit.length > 0, kaydeden: kaydeden.length ? kaydeden[kaydeden.length - 1] : '',
      gelenler: kayit.map((y) => y.ogrenciId),
      ogrenciler: idler.map((id) => { const o = B.ogMap[id]; return { id, ad: o.ad || '', soyad: o.soyad || '', cinsiyet: o.cinsiyet || '' }; })
        .sort((a, b) => (a.ad + a.soyad).localeCompare(b.ad + b.soyad, 'tr')),
    });
    }
  }
  res.json({ tarihler });
}
async function egitmenYoklamaKaydet(req, res, ot) {
  if (ot.ilkGiris) return hata(res, 403, 'Önce şifrenizi değiştirin.');
  const E = ot.egitmenId, tarih = String(req.body.tarih || '');
  const B = await yoklamaBaglam(E, req.body.sinifId); if (B.hata) return hata(res, 404, B.hata);
  if (TARIH_RE.test(tarih) && tarih > trBugun()) return hata(res, 400, 'Gelecek tarih için yoklama alınamaz.');
  const o = yoklamaTarihiGecerli(B, tarih) && gunDersiBul(B, tarih, String(req.body.ders || ''));
  if (!o) return hata(res, 400, 'Bu tarihte bu sınıfın dersi yok.');
  const izinli = yoklamaOgrenciIdleri(B, tarih, o.id);
  const secilen = new Set((Array.isArray(req.body.gelenler) ? req.body.gelenler : []).map(String));
  for (const id of secilen) if (!izinli.has(id)) return hata(res, 400, 'Listede olmayan öğrenci seçildi.');
  const eg = (await db.collection('egitmenler').doc(E).get()).data() || {};
  const ad = eg.ad || 'Eğitmen';
  const mevcut = B.yoklamalar.filter((y) => y.tarih === tarih && y.sinifId === o.id);
  const batch = db.batch(), eklenen = [], cikan = []; let ekle = 0, cikar = 0;
  secilen.forEach((id) => { if (!mevcut.some((y) => y.ogrenciId === id)) { const ref = db.collection('yoklamalar').doc(); batch.set(ref, { ...oturumAlan(o, B.si), ogrenciId: id, tarih, olusturma: Date.now(), kaydeden: 'egitmen', kaydedenAd: ad, kaydedenId: E }); eklenen.push({ id: ref.id, og: id }); ekle++; } });
  mevcut.forEach((y) => { if (!secilen.has(y.ogrenciId)) { batch.delete(db.collection('yoklamalar').doc(y.id)); cikan.push({ id: y.id, og: y.ogrenciId }); cikar++; } });
  if (ekle || cikar) {
    batch.set(db.collection('yoklama_log').doc(), { sinifId: B.si.id, sinifAdi: B.si.ad || '', tarih, telafi: o.telafi, saat: o.saat, kaydeden: 'egitmen', kaydedenAd: ad, kaydedenId: E, ekle, cikar, gelenSayisi: secilen.size, ilk: mevcut.length === 0, zaman: Date.now() });
    IK.ekle(db, batch, 'yoklama', { tip: 'egitmen', id: E, ad }, IK.yoklamaFarki(B.si.id, tarih, eklenen, cikan), B.si.subeId);
    await batch.commit();
  }
  res.json({ ok: true, ekle, cikar });
}

// ════════════════════════════════════════════════════════════════════
// Asistan paneli: yalnızca BUGÜNÜN derslerinin yoklaması
//   Hesaplar `asistan_hesaplar/{id}` = {ad, kullanici, hash, tuz, iter, aktif, surum}; kullanıcı adı ve şifreyi sahip
//   yönetim panelinden belirler (şifre tarayıcıda PBKDF2-SHA256 ile özetlenir, düz şifre hiçbir yerde saklanmaz).
//   a_bugun   : bugünün sınıfları + öğrenci listesi + alınmış yoklama
//   a_kaydet  : yalnızca BUGÜN için yoklama yazar/günceller (tarih sunucudan alınır, istemci tarih gönderemez)
//   Şifre değişince / hesap kapanınca `surum` artar ya da `aktif` false olur: eski oturumlar anında düşer.
// ════════════════════════════════════════════════════════════════════
const ASISTAN_ITER = 100000;
const asistanOzet = (sifre, tuz, iter) => crypto.pbkdf2Sync(String(sifre), String(tuz), iter || ASISTAN_ITER, 32, 'sha256').toString('hex');
const kullaniciNorm = (s) => String(s || '').toLowerCase().replace(/\s+/g, '').slice(0, 40);
async function asistanGiris(req, res) {
  const kullanici = kullaniciNorm(req.body.kullanici);
  const sifre = String(req.body.sifre || '');
  if (!kullanici || !sifre || sifre.length > 100) return hata(res, 400, 'Kullanıcı adı ve şifre zorunludur.');
  const ipAnahtar = 'ip_' + sha(req.ip || 'bilinmiyor').slice(0, 24);
  const kAnahtar = 'akul_' + sha(kullanici).slice(0, 24);
  const kilit = Math.max(await kilitKontrol(ipAnahtar), await kilitKontrol(kAnahtar));
  if (kilit > 0) return hata(res, 429, kilitMesaj(kilit), { kilit });
  const GENEL = 'Kullanıcı adı veya şifre hatalı.';
  const snap = await db.collection('asistan_hesaplar').where('kullanici', '==', kullanici).limit(1).get();
  if (snap.empty) { asistanOzet(sifre, 'yok', ASISTAN_ITER); await hataKaydet(ipAnahtar, IP_ESIK); await hataKaydet(kAnahtar); return hata(res, 401, GENEL); }
  const doc = snap.docs[0], h = doc.data();
  const hash = asistanOzet(sifre, h.tuz, h.iter);
  const a = Buffer.from(hash, 'hex'), b = Buffer.from(String(h.hash || ''), 'hex');
  if (!(a.length === b.length && crypto.timingSafeEqual(a, b))) { await hataKaydet(ipAnahtar, IP_ESIK); await hataKaydet(kAnahtar); return hata(res, 401, GENEL); }
  if (h.aktif === false) return hata(res, 403, 'Bu hesap devre dışı. Stüdyo yönetimiyle iletişime geçin.');
  await kilitSifirla(kAnahtar);
  await doc.ref.update({ sonGiris: Date.now() }).catch(() => {});
  const anahtar = await oturumAc(null, false, !!req.body.hatirla, null, { id: doc.id, surum: h.surum || 0 });
  await IK.olay(db, 'giris', { tip: 'asistan', id: doc.id, ad: h.ad });
  res.json({ ok: true, token: anahtar, ad: h.ad || '' });
}
// Oturumun hesabı hâlâ geçerli mi (silinmiş, kapatılmış ya da şifresi değişmişse oturum düşer)
async function asistanHesap(res, ot) {
  const d = await db.collection('asistan_hesaplar').doc(String(ot.asistanId || '_yok')).get();
  const h = d.exists ? d.data() : null;
  if (!h || h.aktif === false || (h.surum || 0) !== (ot.surum || 0)) {
    await ot.ref.delete().catch(() => {});
    hata(res, 401, 'Oturum süresi doldu. Lütfen tekrar giriş yapın.', { oturum: false });
    return null;
  }
  return { id: d.id, ad: h.ad || '', gecici: !!h.gecici };
}
// Asistan kendi şifresini değiştirir (Fatih 25 Aralık 15:44): eski şifre doğrulanır, `surum` artar → diğer cihazlardaki oturumlar düşer, bu oturum kalır
async function asistanSifre(req, res, ot) {
  const h = await asistanHesap(res, ot); if (!h) return;
  const eski = String(req.body.eski || ''), yeni = String(req.body.yeni || '');
  if (yeni.length < 6 || yeni.length > 60) return hata(res, 400, 'Yeni şifre en az 6 karakter olmalı.');
  const k = 'asf_' + h.id, kilit = await kilitKontrol(k);
  if (kilit > 0) return hata(res, 429, kilitMesaj(kilit));
  const ref = db.collection('asistan_hesaplar').doc(h.id), v = (await ref.get()).data() || {};
  const uyar = (x) => { const a = Buffer.from(asistanOzet(x.slice(0, 100), v.tuz, v.iter), 'hex'), b = Buffer.from(String(v.hash || ''), 'hex'); return a.length === b.length && crypto.timingSafeEqual(a, b); };
  // Geçici şifreyle girişte eskisi sorulmaz (az önce girdi) ama yenisi ondan farklı olmalı
  if (h.gecici) { if (uyar(yeni)) return hata(res, 400, 'Yeni şifre geçici şifreyle aynı olamaz.'); } else if (!uyar(eski)) { await hataKaydet(k); return hata(res, 401, 'Mevcut şifre hatalı.'); }
  await kilitSifirla(k);
  const tuz = crypto.randomBytes(16).toString('hex'), surum = (v.surum || 0) + 1;
  await ref.update({ hash: asistanOzet(yeni, tuz, ASISTAN_ITER), tuz, iter: ASISTAN_ITER, surum, gecici: false });
  await ot.ref.update({ surum });
  await IK.olay(db, 'sifre', { tip: 'asistan', id: h.id, ad: h.ad });
  res.json({ ok: true });
}
// ── Şifremi Unuttum (giriş ekranı; Fatih 25 Aralık 15:47–15:48) ──
// Talep `sifre_talepleri/{tip}_{id}` olarak yazılır, sahibin çanına düşer; onaylarsa geçici şifre belirler (`gecici: true` → girişte değiştirmek zorunlu).
// Kayıtlı olmayan kullanıcı adı/telefonla talep GİTMEZ, uyarı döner (Fatih 25 Aralık 16:33). Deneyerek numara aranmasın diye ağ başına TALEP_ESIK denemede kilit var.
// Bekleyen talep varsa ikincisi açılmaz.
const TALEP_ESIK = 10;
async function sifreTalep(req, res) {
  const tip = String(req.body.tip || ''), kimlik = String(req.body.kimlik || '').slice(0, 60);
  if (!['ogrenci', 'egitmen', 'asistan'].includes(tip)) return hata(res, 400, 'Geçersiz istek.');
  const k = 'talep_' + sha(req.ip || 'bilinmiyor').slice(0, 24), kilit = await kilitKontrol(k);
  if (kilit > 0) return hata(res, 429, kilitMesaj(kilit), { kilit });
  let bulunan = [];
  if (tip === 'asistan') {
    const ku = kullaniciNorm(kimlik); if (!ku) return hata(res, 400, 'Kullanıcı adınızı yazın.');
    bulunan = (await db.collection('asistan_hesaplar').where('kullanici', '==', ku).limit(1).get()).docs.map((x) => ({ id: x.id, ...x.data() })).filter((x) => x.aktif !== false);
  } else {
    const tel = son10(kimlik); if (tel.length < 10) return hata(res, 400, 'Telefon numaranızı yazın.');
    bulunan = (await db.collection(tip === 'ogrenci' ? 'ogrenciler' : 'egitmenler').get()).docs.map((x) => ({ id: x.id, ...x.data() })).filter((x) => son10(x.tel) === tel && !(tip === 'egitmen' && x.durum === 'pasif'));
  }
  await hataKaydet(k, TALEP_ESIK);
  if (!bulunan.length) return hata(res, 404, tip === 'asistan' ? 'Bu kullanıcı adı kayıtlı değil.' : 'Bu telefon numarası kayıtlı değil.');
  for (const x of bulunan.slice(0, 5)) { // aynı telefonu paylaşan aile üyeleri ayrı talep olur; yanlış olan reddedilir
    const ref = db.collection('sifre_talepleri').doc(tip + '_' + x.id), v = await ref.get();
    if (v.exists && v.data().durum === 'bekliyor') continue;
    await ref.set({ tip, hedefId: x.id, ad: metinTemizle(`${x.ad || ''} ${x.soyad || ''}`, 80), kimlik: tip === 'asistan' ? '@' + x.kullanici : son10(x.tel), durum: 'bekliyor', zaman: Date.now() });
  }
  res.json({ ok: true });
}
async function asistanBugun(req, res, ot) {
  const h = await asistanHesap(res, ot); if (!h) return;
  if (h.gecici) return res.json({ ilkGiris: true, ad: h.ad });
  const tarih = trBugun();
  const [siSnap, ogSnap, gecSnap, yokSnap, tatSnap, egSnap] = await Promise.all([
    db.collection('siniflar').get(), db.collection('ogrenciler').get(), db.collection('ogrenciGecmisi').get(),
    db.collection('yoklamalar').where('tarih', '==', tarih).get(), db.collection('tatiller').get(), db.collection('egitmenler').get(),
  ]);
  const ogMap = {}; ogSnap.docs.forEach((d) => { ogMap[d.id] = { id: d.id, ...d.data() }; });
  const egAd = {}; egSnap.docs.forEach((d) => { egAd[d.id] = d.data().ad || ''; });
  const gecmis = gecSnap.docs.map((d) => d.data());
  const yoklamalar = yokSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const tatil = tatSnap.docs.some((d) => d.data().tarih === tarih);
  const gun = tarihGun(tarih);
  const siniflar = siSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
    .filter((si) => (si.durum || 'aktif') !== 'pasif' && (sinifGunNo(si) === gun || telafiler(si, tarih).length))
    .flatMap((si) => {
      const L = gunOturumlari(si, tarih, sinifGunNo(si) === gun && !tatil && !(si.iptalTarihleri || []).includes(tarih));
      return (L.length ? L : [{ id: si.id, saat: si.saat || '', yok: true }]).map((o) => ({ si, o, saat: o.saat })); // her ders ayrı kart; tatil/iptal tek kart
    })
    .sort((a, b) => String(a.saat).localeCompare(String(b.saat)) || String(a.si.ad || '').localeCompare(String(b.si.ad || ''), 'tr'))
    .map(({ si, o, saat }) => {
      const baz = { id: o.id, ad: si.ad || '', saat, telafi: o.telafi ? { ek: false, saat } : null, egitmenler: [si.egitmenId, si.egitmen2Id].filter(Boolean).map((i) => egAd[i]).filter(Boolean) };
      if (o.yok) return { ...baz, durum: tatil ? 'tatil' : 'iptal' };
      const B = { si, ogMap, gecmis, yoklamalar: yoklamalar.filter((y) => y.sinifId === o.id), tatiller: new Set() };
      const idler = [...yoklamaOgrenciIdleri(B, tarih, o.id)];
      if (!idler.length) return { ...baz, durum: 'bos' };
      const ky = B.yoklamalar.slice().sort((x, y) => (x.olusturma || 0) - (y.olusturma || 0));
      const son = ky[ky.length - 1];
      return {
        ...baz, durum: 'acik', alindi: ky.length > 0, gelenler: ky.map((y) => y.ogrenciId),
        kaydeden: son ? (son.kaydedenAd || '') : '', zaman: son ? (son.olusturma || 0) : 0,
        ogrenciler: idler.map((id) => { const o = ogMap[id]; return { id, ad: o.ad || '', soyad: o.soyad || '', cinsiyet: o.cinsiyet || '' }; })
          .sort((a, b) => (a.ad + a.soyad).localeCompare(b.ad + b.soyad, 'tr')),
      };
    });
  res.json({ tarih, ad: h.ad, simdi: Date.now(), siniflar });
}
async function asistanKaydet(req, res, ot) {
  const h = await asistanHesap(res, ot); if (!h) return;
  if (h.gecici) return hata(res, 403, 'Önce şifrenizi değiştirin.');
  const tarih = trBugun(); // yalnızca bugün: tarihi istemci belirleyemez
  const [ana, ek] = String(req.body.sinifId || '').split('~'); // kart numarası: sınıf ya da sınıf~saat (telafi)
  const B = await yoklamaBaglam(null, ana, true); if (B.hata) return hata(res, 404, B.hata);
  const o = yoklamaTarihiGecerli(B, tarih) && gunDersiBul(B, tarih, ek);
  if (!o) return hata(res, 400, 'Bugün bu sınıfın dersi yok.');
  const izinli = yoklamaOgrenciIdleri(B, tarih, o.id);
  const secilen = new Set((Array.isArray(req.body.gelenler) ? req.body.gelenler : []).map(String));
  for (const id of secilen) if (!izinli.has(id)) return hata(res, 400, 'Listede olmayan öğrenci seçildi.');
  const mevcut = B.yoklamalar.filter((y) => y.tarih === tarih && y.sinifId === o.id);
  const batch = db.batch(), eklenen = [], cikan = []; let ekle = 0, cikar = 0;
  secilen.forEach((id) => { if (!mevcut.some((y) => y.ogrenciId === id)) { const ref = db.collection('yoklamalar').doc(); batch.set(ref, { ...oturumAlan(o, B.si), ogrenciId: id, tarih, olusturma: Date.now(), kaydeden: 'asistan', kaydedenAd: h.ad, kaydedenId: h.id }); eklenen.push({ id: ref.id, og: id }); ekle++; } });
  mevcut.forEach((y) => { if (!secilen.has(y.ogrenciId)) { batch.delete(db.collection('yoklamalar').doc(y.id)); cikan.push({ id: y.id, og: y.ogrenciId }); cikar++; } });
  if (ekle || cikar) {
    batch.set(db.collection('yoklama_log').doc(), { sinifId: B.si.id, sinifAdi: B.si.ad || '', tarih, telafi: o.telafi, saat: o.saat, kaydeden: 'asistan', kaydedenAd: h.ad, kaydedenId: h.id, ekle, cikar, gelenSayisi: secilen.size, ilk: mevcut.length === 0, zaman: Date.now() });
    IK.ekle(db, batch, 'yoklama', { tip: 'asistan', id: h.id, ad: h.ad }, IK.yoklamaFarki(B.si.id, tarih, eklenen, cikan), B.si.subeId);
    await batch.commit();
  }
  res.json({ ok: true, ekle, cikar });
}


// ════════════════════════════════════════════════════════════════════
// Öğrencinin kendi yoklaması (portal → kamera → sınıf QR'ı)
//   o_yoklama: öğrenci portalda giriş yapmıştır (oturum = kimlik); sınıf QR'ını okutunca yalnızca KENDİ adına, yalnızca BUGÜN
//   için yoklama yazar. Tarihi ve öğrenciyi sunucu belirler (istemci sinifId dışında bir şey gönderemez).
//   Denetimler: sınıf aktif, bugün ders günü (tatil/iptal değil), öğrenci sınıfa kayıtlı ve o gün aktif/dondurulmamış,
//   ders saatinden 1 saat önce ile 2 saat sonra arasında. Aynı gün ikinci okutma yeni kayıt açmaz (idempotent).
// ════════════════════════════════════════════════════════════════════
const YOKLAMA_ONCE_DK = 60, YOKLAMA_SONRA_DK = 120;
async function ogrenciYoklama(req, res, ot) {
  if (ot.ilkGiris) return hata(res, 403, 'Önce şifrenizi değiştirin.');
  const ogId = ot.ogrenciId;
  const tarih = trBugun();
  const B = await yoklamaBaglam(null, req.body.sinifId, true); if (B.hata) return hata(res, 404, B.hata);
  if (!yoklamaTarihiGecerli(B, tarih)) return hata(res, 400, 'Bugün bu sınıfın dersi yok.');
  const og = B.ogMap[ogId];
  if (!og) return hata(res, 404, 'Kayıt bulunamadı.');
  const kayitli = (B.si.kayitlar || []).some((k) => k.ogrenciId === ogId);
  // Aynı gün iki ders varsa (normal + telafi) hangisi: saati açık olanlardan, başlamasına 15 dk kalan ya da başlamış SON ders; henüz yoksa ilki
  const t = new Date(Date.now() + 3 * 3600 * 1000), simdi = t.getUTCHours() * 60 + t.getUTCMinutes();
  const acik = gunOturumlari(B.si, tarih, normalDersVar(B, tarih)).map((x) => { const m = /^(\d{1,2}):(\d{2})/.exec(String(x.saat)); return { ...x, dk: m ? +m[1] * 60 + +m[2] : null }; })
    .filter((x) => x.dk === null || (simdi >= x.dk - YOKLAMA_ONCE_DK && simdi <= x.dk + YOKLAMA_SONRA_DK));
  const o = acik.filter((x) => x.dk === null || simdi >= x.dk - 15).pop() || acik[0];
  const bizimki = B.yoklamalar.filter((y) => y.tarih === tarih && y.ogrenciId === ogId && (!o || y.sinifId === o.id));
  if (bizimki.length) return res.json({ ok: true, zatenVar: true, sinifAdi: B.si.ad || '', saat: (o && o.saat) || B.si.saat || '' });
  if (!kayitli || !yoklamaOgrenciIdleri(B, tarih).has(ogId)) return hata(res, 403, 'Bu sınıfa kayıtlı görünmüyorsunuz.');
  if (!o) return hata(res, 400, 'Yoklama, ders saatinden 1 saat önce açılır ve 2 saat sonra kapanır.');
  const ad = ((og.ad || '') + ' ' + (og.soyad || '')).trim();
  const bugunSayi = B.yoklamalar.filter((y) => y.tarih === tarih && y.sinifId === o.id).length;
  // Sabit belge numarası: çift dokunuş / iki cihaz aynı öğrenci için ikinci kayıt açamaz
  const docRef = db.collection('yoklamalar').doc('oy_' + o.id + '_' + tarih + '_' + ogId);
  try {
    const batch = db.batch();
    batch.create(docRef, { ...oturumAlan(o, B.si), ogrenciId: ogId, tarih, olusturma: Date.now(), kaydeden: 'ogrenci', kaydedenAd: ad, kaydedenId: ogId });
    IK.ekle(db, batch, 'yoklama', { tip: 'ogrenci', id: ogId }, IK.yoklamaFarki(B.si.id, tarih, [{ id: docRef.id, og: ogId }], []), B.si.subeId);
    await batch.commit();
  } catch (e) {
    if (e && (e.code === 6 || /ALREADY_EXISTS/.test(String(e.message)))) return res.json({ ok: true, zatenVar: true, sinifAdi: B.si.ad || '', saat: o.saat });
    throw e;
  }
  await db.collection('yoklama_log').add({ sinifId: B.si.id, sinifAdi: B.si.ad || '', tarih, telafi: o.telafi, saat: o.saat, kaydeden: 'ogrenci', kaydedenAd: ad, kaydedenId: ogId, ekle: 1, cikar: 0, gelenSayisi: bugunSayi + 1, ilk: bugunSayi === 0, zaman: Date.now() });
  res.json({ ok: true, zatenVar: false, sinifAdi: B.si.ad || '', saat: o.saat });
}


exports.portal = onRequest({ region: 'europe-west1', cors: true, maxInstances: 10, timeoutSeconds: 30 }, async (req, res) => {
  try {
    if (req.method !== 'POST') return hata(res, 405, 'Yalnızca POST.');
    const b = req.body || {};
    if (typeof b !== 'object') return hata(res, 400, 'Geçersiz istek.');
    if (b.islem === 'giris') return await giris(req, res);
    if (b.islem === 'egitmen_giris') return await egitmenGiris(req, res);
    if (b.islem === 'asistan_giris') return await asistanGiris(req, res);
    if (b.islem === 'sifre_talep') return await sifreTalep(req, res);

    const ot = await oturumBul(b.token);
    if (!ot) return hata(res, 401, 'Oturum süresi doldu. Lütfen tekrar giriş yapın.', { oturum: false });
    // Eğitmen oturumu yalnızca eğitmen işlemlerine, öğrenci oturumu yalnızca öğrenci işlemlerine izin verir
    const egIslem = { e_veri: egitmenVeri, e_sifre: egitmenSifre, e_planla: egitmenPlanla, e_plan_duzenle: egitmenPlanDuzenle, e_plan_sil: egitmenPlanSil, e_yoklama_liste: egitmenYoklamaListe, e_yoklama_kaydet: egitmenYoklamaKaydet };
    const asIslem = { a_bugun: asistanBugun, a_kaydet: asistanKaydet, a_sifre: asistanSifre };
    if (asIslem[b.islem]) { if (!ot.asistanId) return hata(res, 403, 'Yetkisiz.'); return await asIslem[b.islem](req, res, ot); }
    if (egIslem[b.islem]) { if (!ot.egitmenId) return hata(res, 403, 'Yetkisiz.'); if (await egitmenPasifMi(ot.egitmenId)) { await ot.ref.delete().catch(() => {}); return hata(res, 401, 'Bu hesap kapalı. Stüdyo yönetimiyle iletişime geçin.', { oturum: false }); } return await egIslem[b.islem](req, res, ot); }
    if (b.islem !== 'cikis' && !ot.ogrenciId) return hata(res, 403, 'Yetkisiz.');
    if (b.islem === 'veri') return await veri(req, res, ot);
    if (b.islem === 'sifre') return await sifreDegistir(req, res, ot);
    if (b.islem === 'not') return await notGonder(req, res, ot);
    if (b.islem === 'o_yoklama') return await ogrenciYoklama(req, res, ot);
    if (b.islem === 'cikis') { await ot.ref.delete(); return res.json({ ok: true }); }
    return hata(res, 400, 'Bilinmeyen işlem.');
  } catch (e) {
    console.error(e);
    return hata(res, 500, 'Sunucu hatası. Lütfen tekrar deneyin.');
  }
});

// ════════════════════════════════════════════════════════════════════
// Öğrenci kayıt formu (herkese açık sayfa: kayit.html)
//   Her bağlantı TEK KULLANIMLIKTIR: kayit_linkleri/{kod}. Kod tahmin edilemez (128 bit).
//   bilgi  : bağlantı geçerliyse form metinlerini döndürür (kod 'onizleme' ise yalnız önizleme)
//   gonder : doğrular, bağlantıyı işlemde "kullanıldı" yapıp başvuruyu yazar, onay kanıtını sunucu tarafında üretir
//   Başvuru `kayit_basvurulari`na "beklemede" yazılır; yönetici uygulamadan onaylar. İstemci bu koleksiyonlara yazamaz.
// ════════════════════════════════════════════════════════════════════
const KAYIT_MAX = { ad: 60, tel: 25, eposta: 120, acil: 160, kisa: 80 };
function ipAl(req) {
  // İlk değer istemci tarafından sahte yazılabilir; Google'ın eklediği son değer güvenilirdir
  const parcalar = String(req.headers['x-forwarded-for'] || '').split(',').map((x) => x.trim()).filter(Boolean);
  return (parcalar[parcalar.length - 1] || req.ip || '').slice(0, 64);
}
function yasHesapla(dogum) {
  const [y, m, g] = dogum.split('-').map(Number);
  const tr = new Date(Date.now() + 3 * 3600 * 1000); // Türkiye saati
  let yas = tr.getUTCFullYear() - y;
  const ay = tr.getUTCMonth() + 1 - m;
  if (ay < 0 || (ay === 0 && tr.getUTCDate() < g)) yas--;
  return yas;
}
function kayitMetinleri(d) {
  return {
    surum: d.surum || 1,
    aydinlatma: { baslik: String(d.aydinlatma && d.aydinlatma.baslik || ''), metin: String(d.aydinlatma && d.aydinlatma.metin || '') },
    rizalar: (Array.isArray(d.rizalar) ? d.rizalar : []).filter((r) => r && r.aktif !== false).map((r) => ({ id: String(r.id), baslik: String(r.baslik || ''), metin: String(r.metin || ''), kutu: String(r.kutu || '') })),
    kurallar: { baslik: String(d.kurallar && d.kurallar.baslik || ''), metin: String(d.kurallar && d.kurallar.metin || '') },
    veli: { metin: String(d.veli && d.veli.metin || '') },
  };
}
const KAYIT_DILLER = ['tr', 'en', 'ru'];
const KAYIT_MSG = {
  tr: { sadecePost: 'Yalnızca POST.', formHazirDegil: 'Form henüz hazırlanmadı.', cokDeneme: 'Çok fazla deneme. Lütfen biraz sonra tekrar deneyin.', linkGecersiz: 'Bağlantı geçersiz.', linkKullanilmis: 'Bu bağlantı daha önce kullanılmış. Yeni bir bağlantı için stüdyoyla iletişime geçin.', linkSuresi: 'Bu bağlantının süresi dolmuş. Yeni bir bağlantı için stüdyoyla iletişime geçin.', onizleme: 'Bu bir önizlemedir, gönderim yapılamaz.', bilinmeyen: 'Bilinmeyen işlem.', adSoyad: 'Ad ve soyad zorunludur.', dogum: 'Doğum tarihi geçerli olmalı.', tel: 'Geçerli bir telefon numarası girin.', eposta: 'E-posta geçerli değil.', dogumGecersiz: 'Doğum tarihi geçerli değil.', veli: 'Öğrenci 18 yaşından küçük: veli/vasi adı, yakınlığı ve telefonu zorunludur.', aydOnay: 'Aydınlatma metnini okuduğunuzu onaylamalısınız.', kuralOnay: 'Okul kurallarını kabul etmelisiniz.', veliOnay: 'Veli/vasi beyanını onaylamalısınız.', sunucu: 'Sunucu hatası. Lütfen tekrar deneyin.', kullanilmis: 'Bu bağlantı daha önce kullanılmış.' },
  en: { sadecePost: 'POST only.', formHazirDegil: 'The form is not ready yet.', cokDeneme: 'Too many attempts. Please try again in a little while.', linkGecersiz: 'This link is not valid.', linkKullanilmis: 'This link has already been used. Please contact the studio for a new link.', linkSuresi: 'This link has expired. Please contact the studio for a new link.', onizleme: 'This is a preview; nothing can be submitted.', bilinmeyen: 'Unknown request.', adSoyad: 'First name and last name are required.', dogum: 'Please enter a valid date of birth.', tel: 'Please enter a valid phone number.', eposta: 'The e-mail address is not valid.', dogumGecersiz: 'The date of birth is not valid.', veli: 'The student is under 18: the parent/guardian’s name, relationship and phone number are required.', aydOnay: 'You must confirm that you have read the privacy notice.', kuralOnay: 'You must accept the studio rules.', veliOnay: 'You must confirm the parent/guardian declaration.', sunucu: 'Server error. Please try again.', kullanilmis: 'This link has already been used.' },
  ru: { sadecePost: 'Только POST.', formHazirDegil: 'Форма пока не готова.', cokDeneme: 'Слишком много попыток. Пожалуйста, повторите немного позже.', linkGecersiz: 'Ссылка недействительна.', linkKullanilmis: 'Эта ссылка уже использована. Пожалуйста, обратитесь в студию за новой ссылкой.', linkSuresi: 'Срок действия ссылки истёк. Пожалуйста, обратитесь в студию за новой ссылкой.', onizleme: 'Это предварительный просмотр, отправка невозможна.', bilinmeyen: 'Неизвестный запрос.', adSoyad: 'Имя и фамилия обязательны.', dogum: 'Укажите корректную дату рождения.', tel: 'Укажите корректный номер телефона.', eposta: 'Адрес электронной почты указан неверно.', dogumGecersiz: 'Дата рождения указана неверно.', veli: 'Ученику нет 18 лет: необходимо указать имя, степень родства и телефон родителя/опекуна.', aydOnay: 'Необходимо подтвердить, что вы ознакомились с уведомлением о персональных данных.', kuralOnay: 'Необходимо принять правила студии.', veliOnay: 'Необходимо подтвердить заявление родителя/опекуна.', sunucu: 'Ошибка сервера. Пожалуйста, попробуйте ещё раз.', kullanilmis: 'Эта ссылка уже использована.' },
};
const kMsg = (dil, k) => (KAYIT_MSG[dil] || KAYIT_MSG.tr)[k] || KAYIT_MSG.tr[k] || '';
const kDil = (x) => (KAYIT_DILLER.includes(x) ? x : 'tr');
// Türkçe metnin düz anahtar haritası (çeviriler bu anahtarlarla eşleşir)
function kayitTrAnahtarlar(m) {
  const k = { ayd_baslik: m.aydinlatma.baslik, ayd_metin: m.aydinlatma.metin, kur_baslik: m.kurallar.baslik, kur_metin: m.kurallar.metin, veli_metin: m.veli.metin };
  m.rizalar.forEach((r) => { k['r_' + r.id + '_baslik'] = r.baslik; k['r_' + r.id + '_metin'] = r.metin; k['r_' + r.id + '_kutu'] = r.kutu; });
  return k;
}
// Seçilen dil için metni üretir. Bir bölümün TÜM çevirisi güncel (kaynak Türkçe metinle aynı) değilse o bölüm Türkçe gösterilir.
function kayitMetinDil(d, dil) {
  const tr = kayitMetinleri(d);
  dil = kDil(dil);
  const diller = { aydinlatma: 'tr', kurallar: 'tr', veli: 'tr' };
  tr.rizalar.forEach((r) => { diller['r_' + r.id] = 'tr'; });
  if (dil === 'tr') return { metin: tr, tr, diller };
  const cv = (d.ceviri && d.ceviri[dil]) || {};
  const src = kayitTrAnahtarlar(tr);
  const gecerli = (anahtarlar) => anahtarlar.every((a) => {
    if (!src[a]) return true; // Türkçesi boş alanın çevirisi gerekmez
    const c = cv[a];
    return c && typeof c.m === 'string' && c.m.trim() && c.k === src[a];
  });
  const al = (a) => (src[a] ? String(cv[a].m) : '');
  const metin = JSON.parse(JSON.stringify(tr));
  if (gecerli(['ayd_baslik', 'ayd_metin'])) { metin.aydinlatma = { baslik: al('ayd_baslik'), metin: al('ayd_metin') }; diller.aydinlatma = dil; }
  if (gecerli(['kur_baslik', 'kur_metin'])) { metin.kurallar = { baslik: al('kur_baslik'), metin: al('kur_metin') }; diller.kurallar = dil; }
  if (gecerli(['veli_metin'])) { metin.veli = { metin: al('veli_metin') }; diller.veli = dil; }
  metin.rizalar = tr.rizalar.map((r) => {
    const ks = ['r_' + r.id + '_baslik', 'r_' + r.id + '_metin', 'r_' + r.id + '_kutu'];
    if (!gecerli(ks)) return r;
    diller['r_' + r.id] = dil;
    return { id: r.id, baslik: al(ks[0]), metin: al(ks[1]), kutu: al(ks[2]) };
  });
  return { metin, tr, diller };
}
async function kayitMetinOku(dil) {
  const s = await db.collection('ayarlar').doc('kayitFormu').get();
  if (!s.exists) return null;
  return kayitMetinDil(s.data(), dil);
}
async function kayitLinkDurum(kod, dil) {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(kod)) return { hata: kMsg(dil, 'linkGecersiz'), kod: 404 };
  const ref = db.collection('kayit_linkleri').doc(kod);
  const s = await ref.get();
  if (!s.exists) return { hata: kMsg(dil, 'linkGecersiz'), kod: 404 };
  const d = s.data();
  if (d.kullanildi) return { hata: kMsg(dil, 'linkKullanilmis'), kod: 410 };
  if ((d.bitis || 0) < Date.now()) return { hata: kMsg(dil, 'linkSuresi'), kod: 410 };
  return { ref, d };
}
const kTemiz = (s, n) => metinTemizle(s, n);
function cihazTemizle(c) {
  const o = {};
  if (!c || typeof c !== 'object') return o;
  Object.keys(c).slice(0, 50).forEach((k) => {
    if (!/^[A-Za-z0-9]{1,24}$/.test(k)) return;
    const v = c[k];
    if (typeof v === 'string') o[k] = v.slice(0, 300);
    else if (typeof v === 'number' && isFinite(v)) o[k] = v;
    else if (typeof v === 'boolean') o[k] = v;
  });
  return o;
}

exports.kayit = onRequest({ region: 'europe-west1', cors: true, maxInstances: 5, timeoutSeconds: 30 }, async (req, res) => {
  let dil = 'tr';
  try {
    const b = req.body || {};
    dil = kDil(b.dil);
    if (req.method !== 'POST') return hata(res, 405, kMsg(dil, 'sadecePost'));
    const ipAnahtar = 'kayitip_' + sha(ipAl(req) || 'bilinmiyor').slice(0, 24);
    if (b.islem === 'bilgi') {
      const mo = await kayitMetinOku(dil);
      if (!mo) return hata(res, 503, kMsg(dil, 'formHazirDegil'));
      if (b.k === 'onizleme') return res.json({ ok: true, onizleme: true, metin: mo.metin, diller: mo.diller });
      const k1 = await kilitKontrol(ipAnahtar);
      if (k1 > 0) return hata(res, 429, kMsg(dil, 'cokDeneme'));
      const L = await kayitLinkDurum(String(b.k || ''), dil);
      if (L.hata) { await hataKaydet(ipAnahtar, 30); return hata(res, L.kod, L.hata); }
      return res.json({ ok: true, not: L.d.not || '', metin: mo.metin, diller: mo.diller });
    }
    if (b.islem !== 'gonder') return hata(res, 400, kMsg(dil, 'bilinmeyen'));
    if (b.k === 'onizleme') return hata(res, 400, kMsg(dil, 'onizleme'));
    if (typeof b.hp === 'string' && b.hp) return res.json({ ok: true }); // bot tuzağı (gizli alan)

    if ((await kilitKontrol(ipAnahtar)) > 0) return hata(res, 429, kMsg(dil, 'cokDeneme'));
    const L = await kayitLinkDurum(String(b.k || ''), dil);
    if (L.hata) { await hataKaydet(ipAnahtar, 30); return hata(res, L.kod, L.hata); }
    const mo = await kayitMetinOku(dil);
    if (!mo) return hata(res, 503, kMsg(dil, 'formHazirDegil'));
    const metin = mo.metin;

    const o = b.ogrenci || {};
    const ogr = {
      ad: kTemiz(o.ad, KAYIT_MAX.ad), soyad: kTemiz(o.soyad, KAYIT_MAX.ad), cinsiyet: o.cinsiyet === 'e' ? 'e' : 'k',
      dogum: String(o.dogum || ''), tel: String(o.tel || '').replace(/[^\d+ ]/g, '').slice(0, KAYIT_MAX.tel),
      eposta: kTemiz(o.eposta, KAYIT_MAX.eposta), acil: kTemiz(o.acil, KAYIT_MAX.acil),
    };
    if (!ogr.ad || !ogr.soyad) return hata(res, 400, kMsg(dil, 'adSoyad'));
    if (!TARIH_RE.test(ogr.dogum)) return hata(res, 400, kMsg(dil, 'dogum'));
    if (ogr.tel.replace(/\D/g, '').length < 10) return hata(res, 400, kMsg(dil, 'tel'));
    if (ogr.eposta && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(ogr.eposta)) return hata(res, 400, kMsg(dil, 'eposta'));
    const yas = yasHesapla(ogr.dogum);
    if (!(yas >= 0 && yas < 110)) return hata(res, 400, kMsg(dil, 'dogumGecersiz'));
    const kucuk = yas < 18;
    let veli = null;
    if (kucuk) {
      const v = b.veli || {};
      veli = { ad: kTemiz(v.ad, KAYIT_MAX.ad), yakinlik: kTemiz(v.yakinlik, KAYIT_MAX.kisa), tel: String(v.tel || '').replace(/[^\d+ ]/g, '').slice(0, KAYIT_MAX.tel) };
      if (!veli.ad || !veli.yakinlik || veli.tel.replace(/\D/g, '').length < 10) return hata(res, 400, kMsg(dil, 'veli'));
    }
    const on = b.onaylar || {};
    if (on.aydinlatma !== true) return hata(res, 400, kMsg(dil, 'aydOnay'));
    if (on.kural !== true) return hata(res, 400, kMsg(dil, 'kuralOnay'));
    if (kucuk && on.veli !== true) return hata(res, 400, kMsg(dil, 'veliOnay'));
    const rizaDurum = {}, rizaOzet = {};
    metin.rizalar.forEach((r) => { rizaDurum[r.id] = !!(on.rizalar && on.rizalar[r.id] === true); rizaOzet[r.id] = sha(r.baslik + '\n' + r.metin + '\n' + r.kutu); });
    const cz = b.cihaz || {};
    const simdi = Date.now();
    const kanit = {
      sunucuZamani: simdi, sunucuZamaniISO: new Date(simdi).toISOString(),
      ip: ipAl(req), ipZinciri: String(req.headers['x-forwarded-for'] || '').slice(0, 200), userAgent: String(req.headers['user-agent'] || '').slice(0, 300),
      dil: kTemiz(cz.dil, 20), saatDilimi: kTemiz(cz.tz, 50), ekran: kTemiz(cz.ekran, 20), istemciSaati: kTemiz(cz.saat, 40),
      cihaz: cihazTemizle(cz),
      basliklar: ['accept-language', 'sec-ch-ua', 'sec-ch-ua-mobile', 'sec-ch-ua-platform', 'sec-ch-ua-model', 'referer', 'origin', 'accept-encoding'].reduce((a, h) => { if (req.headers[h]) a[h] = String(req.headers[h]).slice(0, 200); return a; }, {}),
      metinSurum: metin.surum,
      ozetler: { aydinlatma: sha(metin.aydinlatma.baslik + '\n' + metin.aydinlatma.metin), kurallar: sha(metin.kurallar.baslik + '\n' + metin.kurallar.metin), veli: sha(metin.veli.metin), rizalar: rizaOzet },
      linkOzet: sha(String(b.k)).slice(0, 16),
      formDili: dil, metinDilleri: mo.diller,
    };
    kanit.kanitOzeti = sha(JSON.stringify(kanit)); // kayıt anındaki kanıt bütünlüğü özeti
    const bas = db.collection('kayit_basvurulari').doc();
    await db.runTransaction(async (tx) => {
      const s = await tx.get(L.ref);
      const d = s.data() || {};
      if (!s.exists || d.kullanildi || (d.bitis || 0) < simdi) { const e = new Error('KULLANILMIS'); e.kullanilmis = true; throw e; }
      tx.update(L.ref, { kullanildi: true, kullanimZamani: simdi, basvuruId: bas.id });
      tx.set(bas, {
        durum: 'beklemede', olusturma: simdi, linkNot: d.not || '',
        ogrenci: ogr, kucuk, veli,
        onaylar: { aydinlatma: true, kural: true, veli: kucuk ? true : null, rizalar: rizaDurum },
        metinKopya: metin, metinKopyaTR: mo.tr, kanit,
      });
    });
    return res.json({ ok: true });
  } catch (e) {
    if (e && e.kullanilmis) return hata(res, 410, kMsg(dil, 'kullanilmis'));
    console.error(e);
    return hata(res, 500, kMsg(dil, 'sunucu'));
  }
});
