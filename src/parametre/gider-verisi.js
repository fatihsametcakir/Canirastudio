// Kira ve gider ayarlarının okunması (değiştirme ve onay: gider-ayarlari.js)
import { SUBE, subeAktifMi, subeVarsayilanId } from '../sube/sube-verisi.js';
import { renderAll } from '../cekirdek/cizim.js';
import { PAGE } from '../cekirdek/durum.js';
import { db } from '../cekirdek/veritabani.js';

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
/** @param {GiderAyarlari} alanlar */
export function giderAlanYaz(alanlar) {
  Object.assign(GIDER_AYARLARI, alanlar);
}
/** @param {GiderAyarlari} v */
export function ata_GIDER_AYARLARI(v) {
  return (GIDER_AYARLARI = v);
}
