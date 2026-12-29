// Kontrol: node tools/ogrenci-yoklama-test.js — öğrencinin kendi yoklaması (o_yoklama) sunucu kuralları (sahte Firestore, ağ gerekmez)
// Beklenen değerler KURALDAN türetilir: yalnız oturumdaki öğrenci, yalnız bugün, yalnız kayıtlı+aktif+dondurulmamış, ders saatinden 60 dk önce - 120 dk sonra, ikinci okutma yeni kayıt açmaz.
// Saat sabit: bugün 14:00 (Türkiye). Gerçek saatle, gece yarısına yakın 'dersten 10 dk önce' sınıfı ertesi güne taşıyordu.
{ const G = Date, tr = new G(G.now() + 3 * 36e5), fark = G.UTC(tr.getUTCFullYear(), tr.getUTCMonth(), tr.getUTCDate(), 11) - G.now();
  global.Date = class extends G { constructor(...a) { if (a.length) super(...a); else super(G.now() + fark); } static now() { return G.now() + fark; } }; }
const assert = require('assert');
const crypto = require('crypto');
const Module = require('module');

// ── Bellek içi sahte Firestore ──
const DB = {};
let oto = 0;
const kol = (n) => (DB[n] = DB[n] || {});
// Gerçek veritabanı alan sırasını her okumada değiştirebilir: bir düz bir ters verilir
let tur = 0; const ters = (v) => (!v || typeof v !== 'object' ? v : Array.isArray(v) ? v.map(ters) : Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, ters(x)])));
const karis = (v) => (++tur % 2 ? ters(v) : v);
function snapDoc(c, id) { const v = kol(c)[id]; return { id, exists: v !== undefined, data: () => (v === undefined ? undefined : karis(JSON.parse(JSON.stringify(v)))), ref: docRef(c, id) }; }
function docRef(c, id) {
  return {
    id,
    get: async () => snapDoc(c, id),
    set: async (v) => { kol(c)[id] = JSON.parse(JSON.stringify(v)); },
    create: async (v) => { if (kol(c)[id] !== undefined) { const e = new Error('ALREADY_EXISTS'); e.code = 6; throw e; } kol(c)[id] = JSON.parse(JSON.stringify(v)); },
    update: async (v) => { kol(c)[id] = Object.assign(kol(c)[id] || {}, v); },
    delete: async () => { delete kol(c)[id]; },
  };
}
function sorgu(c, filtreler, lim) {
  const q = {
    where: (f, op, v) => sorgu(c, filtreler.concat([[f, v]]), lim),
    limit: (n) => sorgu(c, filtreler, n),
    get: async () => {
      let ids = Object.keys(kol(c)).filter((id) => filtreler.every(([f, v]) => kol(c)[id][f] === v));
      if (lim) ids = ids.slice(0, lim);
      const docs = ids.map((id) => snapDoc(c, id));
      return { docs, empty: docs.length === 0 };
    },
  };
  return q;
}
const fakeDb = {
  collection: (c) => Object.assign(sorgu(c, [], 0), { doc: (id) => docRef(c, id || 'oto' + (++oto)), add: async (v) => { const id = 'oto' + (++oto); kol(c)[id] = JSON.parse(JSON.stringify(v)); return { id }; } }),
  batch: () => { const is = []; return { set: (r, v) => is.push(() => r.set(v)), delete: (r) => is.push(() => r.delete()), update: (r, v) => is.push(() => r.update(v)), create: (r, v) => is.push(() => r.create(v)), commit: async () => { for (const f of is) await f(); } }; },
  runTransaction: async (fn) => fn({ get: (r) => r.get(), set: (r, v) => r.set(v) }),
};
const orig = Module._load;
Module._load = function (req, ...a) {
  if (req === 'firebase-admin') return { initializeApp() {}, firestore: () => fakeDb };
  if (req === 'firebase-functions/v2/https') return { onRequest: (o, h) => h };
  return orig.call(this, req, ...a);
};
const { portal } = require('../functions/index.js');

async function cagir(govde, ip) {
  let kod = 200, cevap;
  const res = { status(k) { kod = k; return this; }, json(v) { cevap = v; return this; } };
  await portal({ method: 'POST', body: govde, ip: ip || '1.1.1.1', headers: {} }, res);
  return { kod, v: cevap };
}


const trSimdi = new Date(Date.now() + 3 * 3600 * 1000);
const trBugun = trSimdi.toISOString().slice(0, 10);
const dk = trSimdi.getUTCHours() * 60 + trSimdi.getUTCMinutes();
const saatYaz = (m) => { m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const GUN = ['pazar', 'pazartesi', 'sali', 'carsamba', 'persembe', 'cuma', 'cumartesi'];
const g0 = new Date(trBugun + 'T00:00:00Z').getUTCDay();
const kay = (id) => ({ ogrenciId: id });
const tokenYap = (ogId, ilk) => { const t = (ogId + 'x'.repeat(64)).slice(0, 64); kol('portal_oturum')[crypto.createHash('sha256').update(t).digest('hex')] = { ogrenciId: ogId, ilkGiris: !!ilk, exp: Date.now() + 1e6 }; return t; };

kol('ogrenciler').o1 = { ad: 'Ali', soyad: 'Veli', durum: 'aktif' };
kol('ogrenciler').o2 = { ad: 'Ayşe', soyad: 'Kaya', durum: 'aktif' };
kol('ogrenciler').o3 = { ad: 'Pasif', soyad: 'Kişi', durum: 'pasif' };
kol('ogrenciler').o4 = { ad: 'Donuk', soyad: 'Kişi', durum: 'aktif' };
kol('ogrenciler').o5 = { ad: 'Kayıtsız', soyad: 'Kişi', durum: 'aktif' };
const sinif = (ad, gun, saat, ek) => Object.assign({ ad, gun, saat, egitmenId: 'e1', durum: 'aktif', kayitlar: [kay('o1'), kay('o2'), kay('o3'), kay('o4')] }, ek || {});
kol('siniflar').s1 = sinif('Şimdi', GUN[g0], saatYaz(dk + 10));          // pencerede
kol('siniflar').s2 = sinif('Başka gün', GUN[(g0 + 2) % 7], saatYaz(dk + 10));
kol('siniflar').s3 = sinif('Pasif sınıf', GUN[g0], saatYaz(dk + 10), { durum: 'pasif' });
kol('siniflar').s4 = sinif('Çok erken', GUN[g0], saatYaz(dk + 300));    // 5 saat sonra: pencere açılmadı
kol('siniflar').s5 = sinif('Çok geç', GUN[g0], saatYaz(dk - 300));      // 5 saat önce başladı: pencere kapandı
kol('ogrenciGecmisi').g1 = { ogrenciId: 'o3', olay: 'pasif', tarih: '2020-01-01' };
kol('ogrenciGecmisi').g2 = { ogrenciId: 'o4', sinifId: 's1', olay: 'dondur', tarih: '2020-01-01' };
const yoklamaSayi = () => Object.keys(kol('yoklamalar')).length;

(async () => {
  const t1 = tokenYap('o1');
  // 1) Normal okutma
  let r = await cagir({ islem: 'o_yoklama', token: t1, sinifId: 's1', ogrenciId: 'o2', tarih: '2020-01-01' }); // istemci kimlik/tarih gönderemez
  assert.strictEqual(r.kod, 200); assert.strictEqual(r.v.zatenVar, false); assert.strictEqual(r.v.sinifAdi, 'Şimdi');
  const yk = Object.values(kol('yoklamalar'));
  assert.strictEqual(yk.length, 1);
  assert.deepStrictEqual([yk[0].ogrenciId, yk[0].tarih, yk[0].kaydeden, yk[0].kaydedenAd, yk[0].sinifId], ['o1', trBugun, 'ogrenci', 'Ali Veli', 's1']);
  const log = Object.values(kol('yoklama_log'));
  assert.strictEqual(log.length, 1); assert.strictEqual(log[0].kaydeden, 'ogrenci'); assert.strictEqual(log[0].ekle, 1);
  // 2) Aynı gün ikinci okutma yeni kayıt açmaz
  r = await cagir({ islem: 'o_yoklama', token: t1, sinifId: 's1' });
  assert.strictEqual(r.kod, 200); assert.strictEqual(r.v.zatenVar, true); assert.strictEqual(yoklamaSayi(), 1);
  // 3) Reddedilenler: yoklama sayısı değişmez
  assert.strictEqual((await cagir({ islem: 'o_yoklama', token: t1, sinifId: 's2' })).kod, 400);    // bugün ders günü değil
  assert.strictEqual((await cagir({ islem: 'o_yoklama', token: t1, sinifId: 's3' })).kod, 404);    // pasif sınıf
  assert.strictEqual((await cagir({ islem: 'o_yoklama', token: t1, sinifId: 'yok' })).kod, 404);   // olmayan sınıf
  r = await cagir({ islem: 'o_yoklama', token: t1, sinifId: 's4' }); assert.strictEqual(r.kod, 400); assert.ok(/saat/.test(r.v.hata)); // çok erken
  r = await cagir({ islem: 'o_yoklama', token: t1, sinifId: 's5' }); assert.strictEqual(r.kod, 400); assert.ok(/saat/.test(r.v.hata)); // çok geç
  assert.strictEqual((await cagir({ islem: 'o_yoklama', token: tokenYap('o5'), sinifId: 's1' })).kod, 403);   // sınıfa kayıtlı değil
  assert.strictEqual((await cagir({ islem: 'o_yoklama', token: tokenYap('o3'), sinifId: 's1' })).kod, 403);   // pasif öğrenci
  assert.strictEqual((await cagir({ islem: 'o_yoklama', token: tokenYap('o4'), sinifId: 's1' })).kod, 403);   // dondurulmuş kayıt
  assert.strictEqual((await cagir({ islem: 'o_yoklama', token: tokenYap('o2', true), sinifId: 's1' })).kod, 403); // şifresini hâlâ değiştirmemiş
  assert.strictEqual(yoklamaSayi(), 1);
  // 4) Tatil ve sınıf iptali
  kol('tatiller').t1 = { tarih: trBugun };
  assert.strictEqual((await cagir({ islem: 'o_yoklama', token: tokenYap('o2'), sinifId: 's1' })).kod, 400);
  delete kol('tatiller').t1;
  kol('siniflar').s1.iptalTarihleri = [trBugun];
  assert.strictEqual((await cagir({ islem: 'o_yoklama', token: tokenYap('o2'), sinifId: 's1' })).kod, 400);
  delete kol('siniflar').s1.iptalTarihleri;
  assert.strictEqual(yoklamaSayi(), 1);
  // 4b) Telafi (Fatih 25 Aralık 15:43): başka güne konan telafide kendi saatinde okutulur
  const s2 = kol('siniflar').s2;
  s2.telafiler = [{ id: 't', tarih: trBugun, saat: saatYaz(dk + 300), tur: 'ayri' }];
  r = await cagir({ islem: 'o_yoklama', token: t1, sinifId: 's2' }); assert.strictEqual(r.kod, 400); assert.ok(/saat/.test(r.v.hata));
  s2.telafiler[0].saat = saatYaz(dk + 10);
  assert.strictEqual((await cagir({ islem: 'o_yoklama', token: t1, sinifId: 's2' })).kod, 200);
  assert.strictEqual(yoklamaSayi(), 2);
  kol('yoklamalar') && Object.keys(kol('yoklamalar')).filter((k) => kol('yoklamalar')[k].sinifId === 's2').forEach((k) => delete kol('yoklamalar')[k]); delete s2.telafiler;
  // 4c) Aynı gün normal ders + telafi: her ders için ayrı okutulur (Fatih 25 Aralık 17:16). Ders 65 dk önce başladı, telafi 5 dk önce
  {
    const s1 = kol('siniflar').s1, eski = s1.saat, temiz = () => Object.keys(kol('yoklamalar')).forEach((k) => { if (kol('yoklamalar')[k].sinifId.startsWith('s1~')) delete kol('yoklamalar')[k]; });
    s1.saat = saatYaz(dk - 65); s1.telafiler = [{ id: 'b', tarih: trBugun, saat: saatYaz(dk - 5), tur: 'blok' }];
    r = await cagir({ islem: 'o_yoklama', token: t1, sinifId: 's1' }); assert.deepStrictEqual([r.kod, r.v.zatenVar, r.v.saat], [200, false, saatYaz(dk - 5)]);
    assert.strictEqual(yoklamaSayi(), 2); assert.ok(Object.values(kol('yoklamalar')).some((y) => y.sinifId === 's1~' + saatYaz(dk - 5) && y.anaSinifId === 's1' && y.telafi));
    r = await cagir({ islem: 'o_yoklama', token: t1, sinifId: 's1' }); assert.strictEqual(r.v.zatenVar, true); assert.strictEqual(yoklamaSayi(), 2);
    temiz(); s1.telafiler[0].saat = saatYaz(dk + 55); s1.saat = saatYaz(dk - 5); // telafiye 55 dk var: hâlâ normal ders
    r = await cagir({ islem: 'o_yoklama', token: t1, sinifId: 's1' }); assert.deepStrictEqual([r.v.zatenVar, r.v.saat], [true, saatYaz(dk - 5)]);
    s1.saat = eski; delete s1.telafiler; assert.strictEqual(yoklamaSayi(), 1);
  }
  // 5) İkinci öğrenci kendi adına ayrı kayıt açar
  r = await cagir({ islem: 'o_yoklama', token: tokenYap('o2'), sinifId: 's1' });
  assert.strictEqual(r.kod, 200); assert.strictEqual(yoklamaSayi(), 2);
  assert.ok(Object.values(kol('yoklamalar')).every((y) => y.kaydeden === 'ogrenci'));
  // 6) Oturumsuz / başka rol
  assert.strictEqual((await cagir({ islem: 'o_yoklama', sinifId: 's1' })).kod, 401);
  kol('portal_oturum')[crypto.createHash('sha256').update('e'.repeat(64)).digest('hex')] = { egitmenId: 'e1', exp: Date.now() + 1e6 };
  assert.strictEqual((await cagir({ islem: 'o_yoklama', token: 'e'.repeat(64), sinifId: 's1' })).kod, 403);   // eğitmen oturumu öğrenci işlemi yapamaz
  // 7) Portal verisi: iç notlar gitmez; tatil/telafi gider (Fatih 24 Aralık 20:28)
  Object.assign(kol('ogrenciler').o1, { not: 'GIZLI1', tel: '555' });
  kol('siniflar').s1.iptalTarihleri = ['2026-12-30']; kol('siniflar').s1.telafiler = [{ id: 't', tarih: '2027-01-08', saat: '19:00', tur: 'ayri', ekleyen: 'GIZLI2' }];
  kol('siniflar').s1.kayitlar[0] = { id: 'k', ogrenciId: 'o1', tip: 'paket', donduruldu: false, manuelGecmis: [{ kim: 'GIZLI3' }] };
  kol('odemeler').p1 = { ogrenciId: 'o1', sinifId: 's1', tarih: '2026-12-09', tutar: 1500, yontem: 'Nakit', aylar: ['d1'], odTip: 'aylik', olusturma: 1, not: 'GIZLI4', dersDusum: [{ neden: 'GIZLI5' }], ekleyen: 'GIZLI6' };
  kol('ogrenciGecmisi').g9 = { ogrenciId: 'o1', olay: 'pasif', kullanici: 'GIZLI7', pasifHak: { hakedis: 'GIZLI8' } };
  kol('ozelPaketler').z1 = { ogrenciId: 'o1', not: 'GIZLI9' }; kol('ozelSeanslar').z2 = { ogrenciId: 'o1', not: 'GIZLI10' };
  r = await cagir({ islem: 'veri', token: t1 }); assert.strictEqual(r.kod, 200);
  assert.ok(!/GIZLI/.test(JSON.stringify(r.v)), 'iç bilgi portala gidiyor: ' + (JSON.stringify(r.v).match(/GIZLI\d+/g) || []).join());
  assert.ok(!r.v.siniflar.some((x) => x.kayitlar.some((k) => k.ogrenciId !== 'o1')));
  const v1 = r.v.siniflar.find((x) => x.id === 's1');
  assert.deepStrictEqual([v1.iptalTarihleri, v1.telafiler, v1.kayitlar], [['2026-12-30'], [{ id: 't', tarih: '2027-01-08', saat: '19:00', tur: 'ayri' }], [{ id: 'k', ogrenciId: 'o1', tip: 'paket', donduruldu: false }]]);
  assert.deepStrictEqual(r.v.odemeler, [{ id: 'p1', ogrenciId: 'o1', sinifId: 's1', tarih: '2026-12-09', tutar: 1500, yontem: 'Nakit', odTip: 'aylik', aylar: ['d1'], olusturma: 1 }]);
  // 8) Ders Hareketleri (Fatih 25 Aralık 23:06): hazır satırlar gider, iç not/başka öğrenci gitmez; yoklama yoksa 'yok' (belirsiz)
  const gunler = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'], geri = (n) => { const x = new Date(trBugun + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - n); return x.toISOString().slice(0, 10); };
  ['siniflar', 'odemeler', 'ogrenciGecmisi', 'tatiller', 'yoklamalar', 'yoklama_log'].forEach((c) => { DB[c] = {}; });
  kol('siniflar').h = { ad: 'H', gun: gunler[new Date(trBugun + 'T12:00:00Z').getUTCDay()], saat: '20:00', durum: 'aktif', donemBaslangic: geri(28), kayitlar: [{ id: 'k', ogrenciId: 'o1', tip: 'paket' }, { id: 'k2', ogrenciId: 'o2', tip: 'paket' }], telafiler: [{ id: 'b', tarih: geri(7), saat: '21:00', tur: 'blok' }] };
  kol('odemeler').a = { ogrenciId: 'o1', sinifId: 'h', tarih: geri(28), tutar: 2000, odTip: 'aylik', aylar: ['a'], dersSayisiOzel: 5, dersDusum: [{ adet: 1, tarih: geri(27), neden: 'GIZLI11' }], zincirDevam: true, olusturma: 1 };
  kol('yoklama_log').l1 = { sinifId: 'h', tarih: geri(28), telafi: false, saat: '20:00', kaydeden: 'yonetici', kaydedenAd: 'GIZLI12', gelenSayisi: 3 };
  kol('yoklama_log').l2 = { sinifId: 'h', tarih: geri(21), telafi: false, saat: '20:00', kaydeden: 'ogrenci', gelenSayisi: 1 };
  kol('yoklama_log').l3 = { sinifId: 'h', tarih: geri(7), telafi: true, saat: '21:00', kaydeden: 'asistan', gelenSayisi: 2 };
  kol('yoklamalar').y1 = { ogrenciId: 'o1', sinifId: 'h', tarih: geri(14), kaydeden: 'egitmen' };
  r = await cagir({ islem: 'veri', token: t1 }); assert.strictEqual(r.kod, 200); assert.ok(!/GIZLI|"o2"/.test(JSON.stringify(r.v)), 'iç bilgi: ' + JSON.stringify(r.v.hareketler));
  assert.deepStrictEqual(Object.keys(r.v.hareketler), ['h']);
  assert.deepStrictEqual(r.v.hareketler.h.satirlar.map((x) => [x.t, x.tur, x.n, x.b, x.y || '']), [[geri(28), 'odeme', 6, 6, ''], [geri(28), 'ders', -1, 5, 'gelmedi'], [geri(27), 'dusum', -1, 4, ''],
    [geri(21), 'ders', -1, 3, 'yok'], [geri(14), 'ders', -1, 2, 'geldi'], [geri(7), 'ders', -1, 1, 'yok'], [geri(7), 'telafi', -1, 0, 'gelmedi']]);
  assert.deepStrictEqual([r.v.hareketler.h.bakiye, r.v.hareketler.h.fark], [0, 0]);
  // 9) Özel ders saat hareketleri (Fatih 28 Aralık 00:34): yalnız kendi paketi/dersi, yalnız gösterilen alanlar
  ['ozelPaketler', 'ozelSeanslar', 'ogrenciGecmisi', 'ayarlar'].forEach((c) => { DB[c] = {}; });
  kol('ayarlar').ozelStudyolar = { liste: [{ id: 1, ad: 'Moda' }] }; kol('ayarlar').subeler = { liste: [{ id: 'k', ad: 'Kadıköy', studyolar: [{ id: 2, ad: 'Salon 2' }] }] };
  kol('ozelPaketler').p = { ogrenciId: 'o1', toplamSaat: 12, yapilanSaat: 1, tutar: 9000, tarih: '2026-12-01', egitmenIds: ['e1'], bazSaat: 0, not: 'GIZLI13', odemeler: [{ id: 'x', tarih: '2026-12-01', tutar: 4000, yontem: 'Nakit', ekleyen: 'GIZLI14' }], saatGecmis: [{ tur: 'toplam', n: 2, tarih: '2026-12-05', olusturma: 3, kullanici: 'GIZLI15' }] };
  kol('ozelPaketler').b = { ogrenciId: 'o2', toplamSaat: 5, not: 'GIZLI16' };
  kol('ozelSeanslar').s = { ogrenciId: 'o1', paketId: 'p', egitmenId: 'e1', tarih: '2026-12-10', saat: '19:00', sure: 1, studyo: 1, dusuldu: true, dusumler: [{ paketId: 'p', saat: 1 }], kaynak: 'GIZLI17' };
  kol('ozelSeanslar').t = { ogrenciId: 'o2', paketId: 'b', tarih: '2026-12-10', not: 'GIZLI18' };
  kol('ogrenciGecmisi').g = { ogrenciId: 'o1', olay: 'ozel_ders_iptal', ozet: 'GIZLI19', kullanici: 'GIZLI20', tarih: '2026-12-21', olusturma: 9, iptal: { tur: 'ozel_ders', paketId: 'p', neden: 'GIZLI21', veri: { id: 'q', ogrenciId: 'o1', paketId: 'p', tarih: '2026-12-18', saat: '20:00', sure: 1, studyo: 'b2', dusuldu: true, dusumler: [{ paketId: 'p', saat: 1 }], not: 'GIZLI22' } } };
  kol('ogrenciGecmisi').h = { ogrenciId: 'o1', olay: 'odeme_iptal', tarih: '2026-12-21', iptal: { tur: 'odeme', neden: 'GIZLI23', veri: { not: 'GIZLI24' } } };
  r = await cagir({ islem: 'veri', token: t1 }); assert.strictEqual(r.kod, 200); assert.ok(!/GIZLI|"o2"/.test(JSON.stringify(r.v)), 'özel ders iç bilgi: ' + JSON.stringify(r.v.ozel));
  assert.deepStrictEqual(r.v.ozel, {
    paketler: [{ id: 'p', ogrenciId: 'o1', tarih: '2026-12-01', toplamSaat: 12, yapilanSaat: 1, tutar: 9000, egitmenIds: ['e1'], odemeler: [{ tarih: '2026-12-01', tutar: 4000 }], saatGecmis: [{ tur: 'toplam', n: 2, tarih: '2026-12-05', olusturma: 3 }] }],
    seanslar: [{ id: 's', ogrenciId: 'o1', paketId: 'p', egitmenId: 'e1', tarih: '2026-12-10', saat: '19:00', sure: 1, dusuldu: true, studyo: 1, studyoAd: 'Moda', dusumler: [{ paketId: 'p', saat: 1 }] }],
    iptaller: [{ id: 'g', ogrenciId: 'o1', tarih: '2026-12-21', olusturma: 9, iptal: { tur: 'ozel_ders', veri: { id: 'q', ogrenciId: 'o1', paketId: 'p', tarih: '2026-12-18', saat: '20:00', sure: 1, dusuldu: true, studyo: 'b2', studyoAd: 'Salon 2', dusumler: [{ paketId: 'p', saat: 1 }] } } }] });
  console.log('ogrenci-yoklama: tüm kontroller geçti');
})().catch((e) => { console.error(e); process.exit(1); });
