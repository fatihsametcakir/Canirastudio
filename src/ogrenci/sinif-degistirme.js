import { CUR_KAYIT, CUR_OG_DETAY, CUR_SINIF, S, S_RAW } from '../cekirdek/durum.js';
import { addDays, bugunTarih } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { txCevir } from '../dil/otomatik-ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { dersSiniri } from '../hesap/ders-saati.js';
import { donmaAktif, donmaDersSay, donmaKullanim, donmaSonu } from '../hesap/dondurma-kurallari.js';
import { ogrenciSinifDegistirOdemeleriBol } from '../hesap/sinif-degisikligi.js';
import { renderOgDetay } from './ogrenci-detayi.js';
import { ogrenciOlayEkle } from './ogrenci-gecmisi.js';
import { sinifCikarOnayaGonder, sinifCikarUyariMetni } from './siniftan-cikarma.js';
import { onayAciklama } from '../onay/onay-ayarlari.js';
import { ONAY_ISLEM, OnayGecersiz } from '../onay/onay-islemleri.js';
import { onayIste, onayMesaji } from '../onay/onay-talebi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { hakGoster } from '../ortak/hak-metni.js';
import { closeModal, confirm_, openModal } from '../ortak/pencere.js';
import { waHtmlEsc } from '../ortak/whatsapp.js';
import { SUBE } from '../sube/sube.js';
import { sinifBulTum, sinifSubeIdsi, subeAdiSinif } from '../sube/sube-siniflari.js';
import { renderAll, setSyncing } from '../uygulama/veri-akisi.js';

// Sınıf içi "Taşı": hedef sınıf seçilir, öğrenci detayındaki taşıma ile aynı
// uyarı metni ve aynı mantık çalışır. Tek fark: "Ek sınıf olarak ekle"
// seçeneği yoktur, sadece taşıma vardır.
export function tasiKayit() {
  const hId = document.getElementById('ki-sinif').value;
  if (!hId) {
    showToast('Önce taşınacak sınıfı seçin', 'error');
    return;
  }
  const k = S.siniflar.find(s => s.id === CUR_SINIF);
  const kayit = k && (k.kayitlar || []).find(x => x.id === CUR_KAYIT);
  if (!k || !kayit) return;
  tasimaOnayAc(
    { kaynak: 'sinif', ogId: kayit.ogrenciId, hedefId: hId, eskiSiId: CUR_SINIF, eskiKayitId: CUR_KAYIT },
    [k],
    false
  );
}
/** @param {string} ogId @param {string} yeniSiId */
async function ogrenciTasiOnayaGonder(ogId, eskiSiId, yeniSiId, eskiKayitId) {
  const og = S.ogrenciler.find(o => o.id === ogId),
    e = sinifBulTum(eskiSiId),
    y = sinifBulTum(yeniSiId);
  const ad = og ? (og.ad + ' ' + (og.soyad || '')).trim() : '?';
  return onayIste(
    'ogrenci_tasi',
    ogId + ':' + eskiSiId + '>' + yeniSiId,
    ad,
    [(e ? e.ad : '?') + ' → ' + (y ? y.ad : '?'), 'Kalan dersler ve ödemenin kalan kısmı yeni sınıfa geçer'],
    [],
    { ogId, eskiSiId, yeniSiId, eskiKayitId: eskiKayitId || null }
  );
}
async function tasiKayitYap(c) {
  setSyncing(true);
  const ok = await ogrenciTasiOnayaGonder(c.ogId, c.eskiSiId, c.hedefId, c.eskiKayitId);
  setSyncing(false);
  if (ok) closeModal('m-kayit-islem');
}
export let SO_MUSAIT = [],
  SO_SECILEN = [];
// ── ORTAK TAŞIMA MANTIĞI ───────────────────────────────
// Hem "Öğrenciler > detay > Sınıfa ekle" hem de "Sınıf > öğrenci > Taşı"
// aynı akışı kullanır: öğrenci eski sınıftan çıkarılır, kaydı yeni sınıfa
// kopyalanır, ödemeler verilmiş/verilmemiş derslere göre eski ve yeni sınıfa
// (eski ve yeni eğitmene) bölünür.
let _TASI_CTX = null;
const TASI_UYARI_METNI =
  ' zaten başka bir sınıfta kayıtlı. Taşırsan kalan dersler ve ödemenin o kısmı yeni sınıfa (yeni eğitmene) geçer; verilmiş derslerin payı eski sınıfta kalır.';
// Öğrenci bu sınıfa başka bir sınıftan taşınmış mı? (aynı gün başka sınıftan çıkış + bu sınıfa giriş kaydı; eski kayıtlarda giriş kaydı yoksa çıkış yeter)
/** @param {string} ogId @param {string} siId */
export function ogTasinmisMi(ogId, siId) {
  try {
    const g = (S.ogrenciGecmisi || []).filter(e => e.ogrenciId === ogId);
    const cik = g.filter(e => e.olay === 'cikis' && e.sinifId && e.sinifId !== siId);
    if (!cik.length) return false;
    const gir = g.filter(e => e.olay === 'giris' && e.sinifId === siId);
    return gir.length ? gir.some(e => cik.some(c => c.tarih === e.tarih)) : false;
  } catch (e) {
    return false;
  }
}
function tuAdimlar() {
  return '<div class="tu-adim"><div><b>1.</b> Yeni sınıftaki kalan ders sayısını kontrol edin.</div><div><b>2.</b> Yanlışsa ödemeyi düzenleyip ödeme tarihini güncelleyin.</div></div>';
}
/** @param {string} solEt @param {string} solSinif @param {string} sagEt @param {string} sagSinif */
function tuKiyas(solEt, solSayi, solSinif, sagEt, sagSayi, sagSinif) {
  return (
    '<div class="tu-kiyas"><div class="tu-kart"><div class="tu-et">' +
    solEt +
    '</div><div class="tu-sayi">' +
    solSayi +
    '</div><div class="tu-ders">ders</div><div class="tu-sinif">' +
    waHtmlEsc(solSinif) +
    '</div></div>' +
    '<div class="tu-ok">→</div><div class="tu-kart yeni"><div class="tu-et">' +
    sagEt +
    '</div><div class="tu-sayi">' +
    sagSayi +
    '</div><div class="tu-ders">ders</div><div class="tu-sinif">' +
    waHtmlEsc(sagSinif) +
    '</div></div></div>'
  );
}
/** @param {string} renk @param {string} ikon @param {string} baslik @param {string} alt @param {string} govde */
function tuGoster(renk, ikon, baslik, alt, govde) {
  const sh = document.getElementById('tu-sheet');
  sh.style.setProperty('--tu-c', renk);
  document.getElementById('tu-icerik').innerHTML =
    '<div class="tu-hero"><div class="tu-ikon">' +
    ikon +
    '</div><div style="min-width:0;"><div class="tu-baslik">' +
    baslik +
    '</div><div class="tu-alt">' +
    alt +
    '</div></div></div>' +
    govde;
  openModal('m-tasima-uyari');
}
/** @param {string} ogAd @param {string} eskiAd @param {string} yeniAd @param {number} eskiHak @param {number} yeniHak */
export function tasimaUyariAc(ogAd, eskiAd, yeniAd, eskiHak, yeniHak) {
  const fark = eskiHak !== yeniHak,
    d = yeniHak - eskiHak;
  tuGoster(
    fark ? '#ff4d4d' : '#d9ac52',
    fark ? '⚠' : '🔎',
    fark ? 'Kalan ders sayısı değişti' : 'Ders sayısını kontrol edin',
    waHtmlEsc(ogAd),
    tuKiyas('Taşımadan önce', eskiHak, eskiAd, 'Şimdi', yeniHak, yeniAd) +
      '<div class="tu-fark">' +
      (fark ? (d > 0 ? '+' : '−') + Math.abs(d) + ' ders fark var' : 'Kalan ders sayısı aynı ✓') +
      '</div>' +
      tuAdimlar()
  );
}
// Yeni sınıftaki taşınmış ödemenin ℹ düğmesi: uyarıyı tekrar gösterir (veriye dokunmaz)
export function tasimaBilgiAc(odId) {
  const od = S.odemeler.find(o => o.id === odId);
  if (!od) return;
  const og = S.ogrenciler.find(o => o.id === od.ogrenciId),
    si = S.siniflar.find(s => s.id === od.sinifId);
  let h = null;
  try {
    h = hesaplaKayit(od.ogrenciId, od.sinifId);
  } catch (e) {}
  tuGoster(
    '#d9ac52',
    'ℹ',
    'Taşınmış ödeme',
    waHtmlEsc(og ? (og.ad + ' ' + (og.soyad || '')).trim() : ''),
    tuKiyas(
      'Taşımayla geçen',
      od.dersSayisiOzel != null ? od.dersSayisiOzel : '—',
      si ? si.ad : '',
      'Şu an kalan',
      h ? hakGoster(h, h.hak) : '—',
      si ? si.ad : ''
    ) +
      (od.not
        ? '<div style="font-size:12px;color:var(--text3);margin-bottom:10px;line-height:1.4;">' +
          waHtmlEsc(od.not) +
          '</div>'
        : '') +
      tuAdimlar()
  );
}
/** @param {string} ogId */
export async function ogrenciSinifTasiOrtak(ogId, eskiSiId, yeniSiId, eskiKayitId, ek) {
  const eski = S.siniflar.find(s => s.id === eskiSiId);
  const yeni = sinifBulTum(yeniSiId);
  const _subeArasi = SUBE.liste.length >= 2 && !!eski && !!yeni && sinifSubeIdsi(eski) !== sinifSubeIdsi(yeni);
  let eskiKayit = /** @type {Kayit} */ (
    eski && (eski.kayitlar || []).find(k => (eskiKayitId ? k.id === eskiKayitId : k.ogrenciId === ogId))
  );
  if (!eski || !yeni || !eskiKayit) throw new Error('Eski sınıf kaydı bulunamadı');
  let _eskiHak = null;
  try {
    const _h0 = hesaplaKayit(ogId, eskiSiId);
    _eskiHak = _h0 ? _h0.hak : null;
    if (
      eskiKayit.tip === 'paket' &&
      /** @type {number} */ (eskiKayit.manuelHak) > 0 &&
      _h0 &&
      /** @type {number} */ (_h0.manuel) >= 0 &&
      /** @type {number} */ (_h0.manuel) < /** @type {number} */ (eskiKayit.manuelHak)
    ) {
      // günü geçmiş manueller yeni sınıfta yeniden canlanmasın
      const _kul = /** @type {number} */ (eskiKayit.manuelHak) - /** @type {number} */ (_h0.manuel);
      eskiKayit = {
        ...eskiKayit,
        manuelHak: _h0.manuel,
        manuelGecmis: [
          ...(eskiKayit.manuelGecmis || []),
          {
            tur: 'kullanildi',
            adet: -_kul,
            tarih: bugunTarih(),
            zaman: Date.now(),
            sinifId: eskiSiId,
            sinifAdi: eski.ad
          }
        ]
      };
    }
  } catch (e) {}
  // Yerel S, ödeme bölme bitene kadar eski durumda kalır (bölme fonksiyonu
  // eski sınıftaki kaydı oradan okur).
  const freshHedef = await db.collection('siniflar').doc(yeniSiId).get();
  const hedefKayitlar = freshHedef.exists ? freshHedef.data().kayitlar || [] : yeni.kayitlar || [];
  const eskiKalan = (eski.kayitlar || []).filter(k => k.id !== eskiKayit.id);
  // Öğrenci hedef sınıfta zaten kayıtlıysa İKİNCİ kayıt açılmaz (tekrarlı kayıt hak/ödeme hesabını bozuyordu);
  // eski kaydın manuel hakkı mevcut kayda eklenir.
  const _dnm = /** @type {any} */ (donmaAktif(ogId, eskiSiId)),
    _dnmIds = donmaKullanim(ogId, eskiSiId).ids,
    _snE = dersSiniri(eski),
    _snY = [_snE, dersSiniri(yeni)].sort()[1],
    _dnmBas = /** @type {string} */ (_dnm && (_dnm.tarih > _snY ? _dnm.tarih : _snY)),
    _dnmN = _dnm ? Math.max(0, (_dnm.donma.ders || 0) - donmaDersSay(eski, _dnm.tarih, _snE)) : 0,
    _dnmSon = _dnmN ? donmaSonu(yeni, _dnmBas, _dnmN) : '';
  if (_dnm) {
    const { donmaBas, donmaSon, ..._ky } = eskiKayit;
    eskiKayit = {
      ..._ky,
      donduruldu: !!_dnmN && _dnmBas <= bugunTarih(),
      ...(_dnmN ? { donmaBas: _dnmBas, donmaSon: _dnmSon } : {})
    };
  }
  const hedefYeni = hedefKayitlar.some(k => k.ogrenciId === eskiKayit.ogrenciId)
    ? hedefKayitlar.map(k =>
        k.ogrenciId === eskiKayit.ogrenciId
          ? {
              ...k,
              manuelHak: (k.manuelHak || 0) + (eskiKayit.manuelHak || 0),
              manuelGecmis: [...(k.manuelGecmis || []), ...(eskiKayit.manuelGecmis || [])]
            }
          : k
      )
    : [...hedefKayitlar, { ...eskiKayit, id: 'k' + Date.now() }];
  await db.collection('siniflar').doc(eskiSiId).update({ kayitlar: eskiKalan });
  await db.collection('siniflar').doc(yeniSiId).update({ kayitlar: hedefYeni });
  await ogrenciOlayEkle(
    ogId,
    eskiSiId,
    eski.ad,
    'cikis',
    null,
    null,
    _snE > bugunTarih() ? { ...(ek || {}), dersYapildi: true } : ek
  );
  await ogrenciOlayEkle(
    ogId,
    yeniSiId,
    yeni.ad,
    'giris',
    null,
    null,
    _dnmIds.length ? { ...(ek || {}), donmaDevir: _dnmIds } : ek
  );
  if (/** @type {number} */ (eskiKayit.manuelHak) > 0)
    await ogrenciOlayEkle(ogId, yeniSiId, yeni.ad, 'hak_degisti', null, null, {
      ...(ek || {}),
      ozet: eskiKayit.manuelHak + ' manuel ders taşındı: ' + eski.ad + ' → ' + yeni.ad,
      manuel: { tur: 'tasi', adet: eskiKayit.manuelHak, eskiSinifId: eskiSiId, eskiSinif: eski.ad }
    });
  // Dondurulmuş öğrenci taşınıyorsa dondurma yeni sınıfta da sürsün: dondurma tarihçesi
  // sınıfa bağlı tutulduğundan yeni sınıfa taşıma gününden geçerli bir 'dondur' olayı yazılır
  // (yoksa kayıt "donduruldu" görünür ama dersler saymaya devam eder).
  if ((eskiKayit.donduruldu || _dnm) && !hedefKayitlar.some(k => k.ogrenciId === eskiKayit.ogrenciId)) {
    if (!_dnm) await ogrenciOlayEkle(ogId, yeniSiId, yeni.ad, 'dondur', null, null, ek);
    else if (_dnmN > 0)
      await ogrenciOlayEkle(ogId, yeniSiId, yeni.ad, 'dondur', null, null, {
        ...(ek || {}),
        tarih: _dnmBas,
        donma: { ..._dnm.donma, ders: _dnmN, acik: true, son: _dnmSon }
      });
  }
  const bolSonuc = await ogrenciSinifDegistirOdemeleriBol(ogId, eskiSiId, yeniSiId, _snE, _snY);
  if (_subeArasi) {
    // öğrenci kartı ortak kalır; hedef şube de kartın şubeleri arasına eklenir
    try {
      const og0 = S.ogrenciler.find(o => o.id === ogId);
      const hs = sinifSubeIdsi(yeni);
      if (og0 && Array.isArray(og0.subeIds) && !og0.subeIds.includes(hs)) {
        const ni = [...og0.subeIds, hs];
        await db.collection('ogrenciler').doc(ogId).update({ subeIds: ni });
        og0.subeIds = ni;
        const ro = ((S_RAW && S_RAW.ogrenciler) || []).find(o => o.id === ogId);
        if (ro) ro.subeIds = ni;
      }
    } catch (e) {
      console.warn('subeIds güncellenemedi', e);
    }
  }
  const iE = S.siniflar.findIndex(x => x.id === eskiSiId);
  if (iE >= 0) S.siniflar[iE] = { ...S.siniflar[iE], kayitlar: eskiKalan };
  const iH = S.siniflar.findIndex(x => x.id === yeniSiId);
  if (iH >= 0) S.siniflar[iH] = { ...S.siniflar[iH], kayitlar: hedefYeni };
  _poll('siniflar');
  _poll('odemeler');
  const tasindiMi = bolSonuc.tasinanTam + bolSonuc.bolunen > 0;
  showToast(tasindiMi ? 'Öğrenci taşındı, kalan ders hakkı da yeni sınıfa geçti ✓' : 'Öğrenci taşındı ✓', 'success');
  try {
    // taşıma sonrası uyarı: yeni sınıftaki kalan ders sayısını kontrol ettirir (veriye dokunmaz)
    if (tasindiMi && _eskiHak !== null) {
      const _h1 = hesaplaKayit(ogId, yeniSiId);
      if (_h1) {
        const _og = S.ogrenciler.find(o => o.id === ogId);
        tasimaUyariAc(_og ? (_og.ad + ' ' + (_og.soyad || '')).trim() : '', eski.ad, yeni.ad, _eskiHak, _h1.hak);
      }
    }
  } catch (e) {}
}
// Taşıma onay penceresi. ekSecenegi=true ise (öğrenci detayı) "Ek sınıf olarak
// ekle" seçeneği de gösterilir; sınıf içi taşımada gösterilmez.
/** @param {boolean} ekSecenegi */
function tasimaOnayAc(ctx, mevcutlar, ekSecenegi) {
  _TASI_CTX = ctx;
  const og = S.ogrenciler.find(o => o.id === ctx.ogId);
  const hedef = sinifBulTum(ctx.hedefId);
  const _farkliSube = SUBE.liste.length >= 2 && hedef && sinifSubeIdsi(hedef) !== SUBE.aktif;
  document.getElementById('og-ekle-sec-baslik').textContent =
    (hedef ? hedef.ad : '') +
    (_farkliSube ? ' (' + subeAdiSinif(hedef) + ' şubesi)' : '') +
    (ekSecenegi ? ' sınıfına ekle' : ' sınıfına taşı');
  document.getElementById('og-ekle-sec-desc').textContent =
    txCevir(((og && og.ad) || 'Öğrenci') + TASI_UYARI_METNI) +
    (_farkliSube
      ? '\n\n⚠ FARKLI ŞUBE: öğrenci ' +
        subeAdiSinif(hedef) +
        ' şubesindeki sınıfa geçecek. Verilmiş dersler bu şubede kalır, kalan dersler ve ödemenin kalan kısmı ' +
        subeAdiSinif(hedef) +
        ' şubesine geçer.'
      : '') +
    '\n\n' +
    onayAciklama('ogrenci_tasi');
  document.getElementById('og-ekle-sec-btns').innerHTML =
    mevcutlar
      .map(
        m =>
          `<button class="btn btn-accent" style="width:100%;padding:13px;" onclick="tasimaOnayKabul('${m.id}')">${m.ad} sınıfından taşı</button>`
      )
      .join('') +
    (ekSecenegi
      ? `<button class="btn btn-ghost" style="width:100%;padding:13px;border:1px solid var(--border2);" onclick="tasimaOnayKabul(null)">Ek sınıf olarak ekle (ödemeler değişmez)</button>`
      : '');
  openModal('m-og-ekle-sec');
}
export function tasimaOnayKabul(eskiSiId) {
  closeModal('m-og-ekle-sec');
  const c = _TASI_CTX;
  _TASI_CTX = null;
  if (!c) return;
  if (c.kaynak === 'sinif') tasiKayitYap(c);
  else ogDetaySinifEkleYap(c.hedefId, eskiSiId || null);
}
// Öğrenci detayından sınıfa ekleme. Öğrenci başka bir sınıfta zaten kayıtlıysa
// bunun TAŞIMA mı yoksa EK SINIF mı olduğu sorulur. Taşıma seçilirse sınıf
// içindeki "Taşı" ile birebir aynı akış çalışır. Ek sınıf seçilirse hiçbir
// ödeme değişmez.
/** @param {string} siId */
export function ogDetaySinifEkle(siId) {
  const og = S.ogrenciler.find(o => o.id === CUR_OG_DETAY);
  if (!og) return;
  if ((og.durum || 'aktif') !== 'aktif') {
    showToast('Önce öğrenciyi aktif edin', 'error');
    return;
  }
  const si = S.siniflar.find(s => s.id === siId);
  if (!si) return;
  const mevcutlar = S.siniflar.filter(s => s.id !== siId && (s.kayitlar || []).some(k => k.ogrenciId === og.id));
  if (!mevcutlar.length) {
    ogDetaySinifEkleYap(siId, null);
    return;
  }
  tasimaOnayAc({ kaynak: 'detay', ogId: og.id, hedefId: siId }, mevcutlar, true);
}
/** @param {string} siId */
export async function ogDetaySinifEkleYap(siId, tasinacakSiId) {
  const og = S.ogrenciler.find(o => o.id === CUR_OG_DETAY);
  if (!og) return;
  const si = S.siniflar.find(s => s.id === siId);
  if (!si) return;
  setSyncing(true);
  try {
    if (!tasinacakSiId) {
      const bas = bugunTarih();
      const bit = addDays(bas, 28);
      const yeniKayit = {
        id: 'k' + Date.now(),
        ogrenciId: og.id,
        tip: 'paket',
        hak: 4,
        basTarih: bas,
        bitisTarih: bit
      };
      const fresh = await db.collection('siniflar').doc(siId).get();
      const mevcutKayitlar = fresh.exists ? fresh.data().kayitlar || [] : si.kayitlar || [];
      const kayitlar = mevcutKayitlar.some(k => k.ogrenciId === og.id)
        ? mevcutKayitlar
        : [...mevcutKayitlar, yeniKayit];
      await db.collection('siniflar').doc(siId).update({ kayitlar });
      const idx = S.siniflar.findIndex(s => s.id === siId);
      if (idx >= 0) S.siniflar[idx] = { ...S.siniflar[idx], kayitlar };
      _poll('siniflar');
      renderAll();
      renderOgDetay();
      showToast(si.ad + ' sınıfına eklendi ✓', 'success');
    } else {
      await ogrenciTasiOnayaGonder(og.id, tasinacakSiId, siId, null);
    }
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  setSyncing(false);
}
/** @param {string} siId */
export function ogDetaySinifTasi(siId) {
  const og = S.ogrenciler.find(o => o.id === CUR_OG_DETAY);
  if (!og) return;
  if ((og.durum || 'aktif') !== 'aktif') {
    showToast('Önce öğrenciyi aktif edin', 'error');
    return;
  }
  const hId = (document.getElementById('ogt-sel-' + siId) || {}).value;
  if (!hId) {
    showToast('Önce taşınacak sınıfı seçin', 'error');
    return;
  }
  const si = S.siniflar.find(s => s.id === siId);
  if (!si) return;
  tasimaOnayAc({ kaynak: 'detay', ogId: og.id, hedefId: hId }, [si], false);
}
/** @param {string} siId @param {string} kayitId */
export async function ogDetaySinifSil(siId, kayitId) {
  const si = S.siniflar.find(s => s.id === siId);
  const k = si && (si.kayitlar || []).find(x => x.id === kayitId);
  if (!k) return;
  confirm_('Sınıftan Çıkar', onayMesaji(sinifCikarUyariMetni(k.ogrenciId, siId), 'sinif_cikar'), () =>
    sinifCikarOnayaGonder(siId, k)
  );
}

// Başka modüllerden değiştirilebilen değerler
export function ata_SO_MUSAIT(v) {
  return (SO_MUSAIT = v);
}
export function ata_SO_SECILEN(v) {
  return (SO_SECILEN = v);
}

export function baslat() {
  ONAY_ISLEM.ogrenci_tasi = async (a, ek) => {
    try {
      await ogrenciSinifTasiOrtak(a.ogId, a.eskiSiId, a.yeniSiId, a.eskiKayitId, ek);
    } catch (e) {
      if (/bulunamadı/.test(e.message)) throw new OnayGecersiz();
      throw e;
    }
  };
}
