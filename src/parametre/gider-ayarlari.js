import { PAGE } from '../cekirdek/durum.js';
import { db } from '../cekirdek/veritabani.js';
import { t } from '../dil/ceviri.js';
import { ONAY_ISLEM } from '../onay/onay-islemleri.js';
import { onayIste } from '../onay/onay-talebi.js';
import { SUBE, subeAktifMi, subeVarsayilanId } from '../sube/sube.js';
import { renderAll } from '../uygulama/veri-akisi.js';
import { giderFarkSatirlari, giderFarki } from '../yonetim/islem-kaydi-farki.js';

// egitmenler koleksiyonu: {ad, basEgitmen:bool}
// gider_ayarlari dokümanı: {kira, basEgitmenPayPct}
// Sınıf → egitmenId alanı

// Gider ayarları artık tek çatı altında: ayarlar/giderAyarlari
// (Eskiden ayrı bir "gider_ayarlari" koleksiyonundaydı — geriye dönük uyumluluk için oradan da okunur)
export function giderDocId() {
  return subeAktifMi() && SUBE.aktif !== subeVarsayilanId() ? 'giderAyarlari_' + SUBE.aktif : 'giderAyarlari';
}
export function giderSubeYenile() {
  GIDER_AYARLARI_YUKLENDI = false;
  GIDER_AYARLARI = {
    kira: 0,
    basEgitmenPayPct: 30,
    grupKiraGecmisi: [],
    pratikKiraGecmisi: [],
    pratikIptalTarihleri: [],
    ozelKiraGecmisi: []
  };
  try {
    raporSayfaYenile();
  } catch (e) {}
  giderAyarlariniOnbellekleYukle().then(() => {
    try {
      renderAll();
    } catch (e) {}
    try {
      raporSayfaYenile();
    } catch (e) {}
  });
}
// Açık rapor/yönetim sayfasını (Parametreler, Gider Raporu, Tutma Oranı vb.) şube değişince yeniden çizer
function raporSayfaYenile() {
  const f = {
    'egitmen-panel': 'renderEgitmenPanel',
    'gider-rapor': 'renderGiderRapor',
    'sinif-detaylari': 'renderGiderRapor',
    'aylik-gelir': 'renderGelir',
    'gelir-trend': 'renderGelirTrend',
    egitmenler: 'renderEgitmenlerSayfa',
    'tutma-orani': 'renderRetention',
    'pasif-ogr': 'renderDevamsizPasif',
    'tel-eksik': 'renderTelEksik',
    'ozel-saat': 'renderOzelSaatDenetim'
  }[PAGE];
  if (f && typeof window[f] === 'function') window[f]();
}
async function giderAyarlariniYukle() {
  try {
    const yeniSnap = await db.collection('ayarlar').doc(giderDocId()).get();
    if (yeniSnap.exists) return yeniSnap.data();
    if (giderDocId() !== 'giderAyarlari')
      return {
        kira: 0,
        basEgitmenPayPct: 30,
        grupKiraGecmisi: [],
        pratikKiraGecmisi: [],
        pratikIptalTarihleri: [],
        ozelKiraGecmisi: []
      }; // yeni şube: kendi boş ayarları
    // Yeni yerde yok — eski koleksiyonda var mı bak, varsa yeni yere taşı
    const eskiSnap = await db.collection('gider_ayarlari').doc('ayarlar').get();
    if (eskiSnap.exists) {
      const veri = eskiSnap.data();
      try {
        await db.collection('ayarlar').doc('giderAyarlari').set(veri);
      } catch (e) {}
      return veri;
    }
    return {
      kira: 0,
      basEgitmenPayPct: 30,
      grupKiraGecmisi: [],
      pratikKiraGecmisi: [],
      pratikIptalTarihleri: [],
      ozelKiraGecmisi: []
    };
  } catch (e) {
    // Okuma başarısız oldu (yetki/ağ): varsayılan boş ayarlar DÖNDÜRÜLMEZ — aksi halde kira 0 görünür
    // ve yanlışlıkla bu boş değerler kaydedilebilir. Hata yukarı iletilir, eski önbellek korunur.
    throw e;
  }
}
/** @param {number} kira @param {number} pct @param {any} [grupKiraGecmisi] @param {any} [pratikKiraGecmisi] @param {any} [pratikIptalTarihleri] @param {any} [ozelKiraGecmisi] @param {any} [pratikIptalAciklamalari] @param {any} [ekGiderler] @param {any} [ekGelirler] */
export async function giderAyarlariniKaydet(
  kira,
  pct,
  grupKiraGecmisi,
  pratikKiraGecmisi,
  pratikIptalTarihleri,
  ozelKiraGecmisi,
  pratikIptalAciklamalari,
  ekGiderler,
  ekGelirler
) {
  // Ayarlar henüz başarıyla okunmadıysa kaydetme: boş varsayılanlar mevcut kira geçmişinin üzerine yazılmasın
  if (!GIDER_AYARLARI_YUKLENDI) {
    await giderAyarlariTazele(true);
    if (!GIDER_AYARLARI_YUKLENDI) throw new Error('Gider ayarları yüklenemedi, tekrar deneyin.');
  }
  /** @type {GiderAyarlari} */
  const veri = { kira: parseFloat(kira) || 0, basEgitmenPayPct: parseFloat(pct) || 0 };
  if (grupKiraGecmisi !== undefined) veri.grupKiraGecmisi = grupKiraGecmisi;
  else if (GIDER_AYARLARI.grupKiraGecmisi) veri.grupKiraGecmisi = GIDER_AYARLARI.grupKiraGecmisi;
  if (pratikKiraGecmisi !== undefined) veri.pratikKiraGecmisi = pratikKiraGecmisi;
  else if (GIDER_AYARLARI.pratikKiraGecmisi) veri.pratikKiraGecmisi = GIDER_AYARLARI.pratikKiraGecmisi;
  if (pratikIptalTarihleri !== undefined) veri.pratikIptalTarihleri = pratikIptalTarihleri;
  else if (GIDER_AYARLARI.pratikIptalTarihleri) veri.pratikIptalTarihleri = GIDER_AYARLARI.pratikIptalTarihleri;
  if (ozelKiraGecmisi !== undefined) veri.ozelKiraGecmisi = ozelKiraGecmisi;
  else if (GIDER_AYARLARI.ozelKiraGecmisi) veri.ozelKiraGecmisi = GIDER_AYARLARI.ozelKiraGecmisi;
  if (pratikIptalAciklamalari !== undefined) veri.pratikIptalAciklamalari = pratikIptalAciklamalari;
  else if (GIDER_AYARLARI.pratikIptalAciklamalari)
    veri.pratikIptalAciklamalari = GIDER_AYARLARI.pratikIptalAciklamalari;
  if (GIDER_AYARLARI.egOdemeler) veri.egOdemeler = GIDER_AYARLARI.egOdemeler;
  if (ekGiderler !== undefined) veri.ekGiderler = ekGiderler;
  else if (GIDER_AYARLARI.ekGiderler) veri.ekGiderler = GIDER_AYARLARI.ekGiderler;
  if (ekGelirler !== undefined) veri.ekGelirler = ekGelirler;
  else if (GIDER_AYARLARI.ekGelirler) veri.ekGelirler = GIDER_AYARLARI.ekGelirler;
  if (GIDER_AYARLARI.egOdemeTutarlari) veri.egOdemeTutarlari = GIDER_AYARLARI.egOdemeTutarlari;
  // Kira/gider ayarları doğrudan yazılmaz: değişiklik başka bir yöneticinin onayına gider
  const GA_ALAN = [
    'ekGiderler',
    'ekGelirler',
    'kira',
    'basEgitmenPayPct',
    'grupKiraGecmisi',
    'pratikKiraGecmisi',
    'pratikIptalTarihleri',
    'ozelKiraGecmisi',
    'pratikIptalAciklamalari'
  ];
  const degisen = GA_ALAN.filter(
    k => k in veri && JSON.stringify(GIDER_AYARLARI[k] ?? null) !== JSON.stringify(veri[k] ?? null)
  );
  if (!degisen.length) return;
  const fark = JSON.stringify(giderFarki(GIDER_AYARLARI, veri, degisen)),
    farklar = giderFarkSatirlari({ islem: 'gider_ayar', args: { fark } }) || [];
  const ok = await onayIste(
    'gider_ayar',
    giderDocId() + ':' + degisen.join(','),
    'Kira / Gider ayarları',
    [],
    farklar,
    { docId: giderDocId(), degisen, veri, fark }
  );
  if (!ok) throw new Error(t('onay_zaten'));
  return 'onay';
}
// Senkron erişim için önbellek — özel ders stüdyo kirası, grup dersleri kira geçmişi
// ve Cumartesi pratik kirası geçmişi/iptalleri birçok yerde senkron render fonksiyonunda kullanılıyor
/** @type {GiderAyarlari} */
export let GIDER_AYARLARI = {
  kira: 0,
  basEgitmenPayPct: 30,
  grupKiraGecmisi: [],
  pratikKiraGecmisi: [],
  pratikIptalTarihleri: [],
  ozelKiraGecmisi: []
};
export let GIDER_AYARLARI_YUKLENDI = false;
let _giderAyarSon = 0;
// Ayarları sunucudan okuyup önbelleğe alır. Değiştiyse true döner. Başarısızsa eski önbellek korunur.
export async function giderAyarlariniOnbellekleYukle() {
  try {
    const yeni = await giderAyarlariniYukle();
    const degisti = !GIDER_AYARLARI_YUKLENDI || JSON.stringify(yeni) !== JSON.stringify(GIDER_AYARLARI);
    GIDER_AYARLARI = yeni;
    GIDER_AYARLARI_YUKLENDI = true;
    _giderAyarSon = Date.now();
    return degisti;
  } catch (e) {
    console.warn('Gider ayarları okunamadı:', e);
    return false;
  }
}
// Kısa süre içinde tekrar tekrar okumamak için sınırlı yenileme (force=true: hemen oku)
/** @param {boolean} [force] */
export async function giderAyarlariTazele(force) {
  if (!force && GIDER_AYARLARI_YUKLENDI && Date.now() - _giderAyarSon < 60000) return false;
  return giderAyarlariniOnbellekleYukle();
}

// Başka modüllerden değiştirilebilen değerler
export function ata_GIDER_AYARLARI(v) {
  return (GIDER_AYARLARI = v);
}

export function baslat() {
  ONAY_ISLEM.gider_ayar = async (a, ek) => {
    const ref = db.collection('ayarlar').doc(a.docId);
    const d = await ref.get();
    const yeni = { ...(d.exists ? d.data() : {}) };
    for (const k of a.degisen) yeni[k] = a.veri[k];
    await ref.set(yeni);
    try {
      await giderAyarlariniOnbellekleYukle();
    } catch (e) {}
  };
}
