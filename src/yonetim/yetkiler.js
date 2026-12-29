import { kisiAdlariYukle } from './kisi-adi.js';
import { L3 } from '../dil/ceviri.js';
import { IK } from './islem-kayitlari.js';
import { PAGE } from '../cekirdek/durum.js';
import { authToken } from '../cekirdek/oturum.js';
import { db } from '../cekirdek/veritabani.js';
import { showToast, toastGoster } from '../ortak/bildirim-kutusu.js';
import { goTo } from '../ortak/gezinme.js';
import { setSyncing } from '../uygulama/veri-akisi.js';
import { _kullaniciListesi, topbarKullaniciAdi } from './kullanicilar.js';
import { erisimKapandi } from './kullanici-erisimi.js';

// ── Kullanıcı yönetimi (Firebase Authentication + yoneticiler koleksiyonu) ──
// Yeni kullanıcı: Firebase'de hesap açılır, uid'si 'yoneticiler' koleksiyonuna yazılır.
// (Kurallar kilitlendiğinde yalnızca bu koleksiyondakiler veriye erişebilir.)
// ── YETKİ (görünürlük) SİSTEMİ ──────────────────────────
// Sahip (aşağıdaki e-posta) her şeyi görür ve kullanıcıları/yetkileri yönetir.
// Diğer kullanıcılarda 'yoneticiler/{uid}.gizli' listesindeki menüler gizlenir.
// Kayıt yoksa hassas bölümler (YETKI_VARSAYILAN_GIZLI) gizli gelir.
// NOT: Bu, arayüz düzeyinde gizlemedir; veritabanı kuralları tüm yöneticilere açıktır.
const YETKI_SAHIP = 'fatihsametcakir@gmail.com';
const YETKI_LISTE = [
  { k: 'takvim', ad: '📅 Takvim' },
  { k: 'yoklama', ad: '✓ Yoklama' },
  { k: 'videolar', ad: '🎬 Ders Videoları (menü)' },
  { k: 'devamsiz', ad: '🚩 Yoklama → Devamsız sekmesi' },
  { k: 'wasablon', ad: '💬 WhatsApp Şablonları' },
  { k: 'yarisma', ad: '🏆 Yarışma' },
  { k: 'tema', ad: '🎨 Tema' },
  { k: 'guvenlik', ad: '🔒 Güvenlik' },
  { k: 'yedek', ad: '💾 Yedekleme' },
  { k: 'excel', ad: "📊 Excel'e Aktar" },
  { k: 'pwa', ad: '📱 Uygulamayı Yükle' },
  { k: 'veri', ad: '🗑 Veri Yönetimi (Tehlikeli İşlemler dahil)' },
  { k: 'kayitformu', ad: '📝 Kayıt Formu' },
  { k: 'ogrmesaj', ad: '✉️ Öğrenci Mesajları' },
  {
    k: 'gelirgider',
    ad: '💰 Raporlar ve Yönetim bölümü (rapor sekmesi, ana sayfadaki gelir, pasif öğrenci listesi, Eğitmenler, Parametreler, Şubeler, Stüdyolar)'
  },
  { k: 'rp_aylik', ad: '📊 Raporlar → Aylık Gelir' },
  { k: 'rp_gider', ad: '💰 Raporlar → Gider Raporu' },
  { k: 'rp_sinif', ad: '🎓 Raporlar → Sınıf Detayları' },
  { k: 'rp_trend', ad: '📈 Raporlar → Aylık Gelir Trendi' },
  { k: 'rp_tutma', ad: '📉 Raporlar → Öğrenci Tutma Oranı' },
  { k: 'rp_doluluk', ad: '📅 Raporlar → Haftalık Doluluk' },
  { k: 'rp_dans', ad: '💃 Raporlar → Dans Türüne Göre Gelir' },
  { k: 'rp_pasif', ad: '💤 Raporlar → Pasif Öğrenciler' },
  { k: 'rp_telek', ad: '📵 Raporlar → Numarası Eksik Öğrenciler' }
];
const YETKI_VARSAYILAN_GIZLI = ['guvenlik', 'yedek', 'veri', 'birlestir'];
export let YETKI_GIZLI = new Set();
export let YETKI_SAHIP_MI = false;
export let YETKI_EPOSTA = '';
// ── YAZMA yetkisi: hangi kategorilerde kayıt ekleyip değiştirebilir? ──
// 'yoneticiler/{uid}.yazma' = izin verilen kategoriler listesi. Alan yoksa kısıtsız (mevcut kullanıcılar etkilenmez).
// Boş liste = salt okunur. Sahip her zaman yazabilir. Tüm yazmalar db katmanından geçtiği için tek noktada denetlenir.
const YAZMA_KATEGORILER = [
  { k: 'ogrenci', ad: '👤 Öğrenci ekle/düzenle/sil, sınıfa kaydet, dondur, portal şifre sıfırla' },
  { k: 'sinif', ad: '🎵 Sınıf oluştur/düzenle/kapat/sil, tatiller, ders iptali' },
  { k: 'odeme', ad: '💳 Ödeme gir/düzenle/sil, iade, ders düşme' },
  { k: 'yoklama', ad: '✓ Yoklama al/düzenle' },
  { k: 'ozel', ad: '⭐ Özel ders paketleri ve seansları' },
  { k: 'video', ad: '🎬 Ders videoları ekle/düzenle' },
  { k: 'ayar', ad: '⚙ Ayarlar: eğitmenler, kira/gider, WhatsApp şablonları, ödeme bilgileri' }
];
const YAZMA_HARITA = {
  ogrenciler: 'ogrenci',
  ogrenci_hesaplar: 'ogrenci',
  egitmen_hesaplar: 'ayar',
  portal_oturum: 'ogrenci',
  portal_kilit: 'ogrenci',
  ogrenciGecmisi: '*',
  sinifGecmisi: '*',
  siniflar: 'sinif',
  tatiller: 'sinif',
  odemeler: 'odeme',
  yoklamalar: 'yoklama',
  ozelPaketler: 'ozel',
  ozelSeanslar: 'ozel',
  ozelOgrenciler: 'ozel',
  videoSiniflar: 'video',
  egitmenler: 'ayar',
  ayarlar: 'ayar',
  gider_ayarlari: 'ayar',
  ogrenci_notlar: 'serbest',
  kayit_linkleri: 'ogrenci',
  kayit_basvurulari: 'ogrenci',
  onay_talepleri: 'serbest',
  sifre_talepleri: 'sahip',
  hata_log: 'serbest'
};
// Modal → gereken yazma kategorisi (yetkisiz kullanıcı formu hiç açamaz)
export const YAZMA_MODAL = {
  'm-dondur': 'ogrenci',
  'm-ogrenci': 'ogrenci',
  'm-og-ekle-sec': 'ogrenci',
  'm-sinif-ogrenci': 'ogrenci',
  'm-sinif': 'sinif',
  'm-ders-iptal': 'sinif',
  'm-odeme': 'odeme',
  'm-pasif-iade': 'odeme',
  'm-ozel-ekle': 'ozel',
  'm-ozel-paket': 'ozel',
  'm-ozel-odeme': 'ozel',
  'm-ozel-saat': 'ozel',
  'm-ders-planla': 'ozel',
  'm-video-sinif': 'video',
  'm-wa-sablon': 'ayar',
  'm-grup-kira': 'ayar',
  'm-ek-gider': 'ayar',
  'm-pratik-kira': 'ayar',
  'm-ozel-kira': 'ayar',
  'm-pratik-iptal': 'ayar',
  'm-tatil': 'sinif',
  'm-yoklama-ogrenci': 'yoklama',
  'm-veri-sil': 'sahip',
  'm-onarim': 'sahip'
};
let YETKI_YAZMA = null;
export let YETKI_HAZIR = false;
export const YAZMA_RED_MESAJ = 'Bu işlem için yetkiniz yok (salt okunur hesap). Yetki için hesap sahibine başvurun.';
function yazmaIzni(col, islem, data) {
  if (!YETKI_HAZIR || YETKI_SAHIP_MI || YETKI_YAZMA === null) return true;
  if (col === 'yoneticiler') return false;
  const k = YAZMA_HARITA[col];
  if (k === 'serbest') return true;
  if (k === '*') return YETKI_YAZMA.size > 0; // günlük kayıtları: herhangi bir yazma yetkisi olan kullanıcı
  if (!k) return false; // bilinmeyen koleksiyon: kapalı
  if (YETKI_YAZMA.has(k)) return true;
  // Öğrenci kayıt/yoklama/ödeme/özel ders işlemleri sınıfın yalnızca "kayitlar/iptalTarihleri" alanını günceller
  if (col === 'siniflar' && islem === 'update' && data) {
    const keys = Object.keys(data).filter(x => x !== 'id');
    if (
      keys.every(x => x === 'kayitlar' || x === 'iptalTarihleri' || x === 'iptalGiris' || x === 'telafiler') &&
      ['ogrenci', 'yoklama', 'odeme', 'ozel'].some(c => YETKI_YAZMA.has(c))
    )
      return true;
  }
  return false;
}
export function yazmaReddi(col, islem, data) {
  if (yazmaIzni(col, islem, data)) return null;
  return Promise.reject(new Error(YAZMA_RED_MESAJ));
}
export function yazabilir(kategori) {
  if (!YETKI_HAZIR || YETKI_SAHIP_MI || YETKI_YAZMA === null) return true;
  if (kategori === 'sahip') return false;
  return YETKI_YAZMA.has(kategori);
}
export function yetkiJwtUid(tk) {
  try {
    const p = JSON.parse(atob(tk.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return String(p.user_id || p.sub || '');
  } catch (e) {
    return '';
  }
}
export function yetkiJwtEposta(tk) {
  try {
    const p = JSON.parse(atob(tk.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return String(p.email || '').toLowerCase();
  } catch (e) {
    return '';
  }
}
// ── Yetkisi olmayan düğmeleri PASİF göster (gizleme/engelleme tek noktada) ──
// onclick içindeki işlev adına göre düğmenin yazma kategorisi bulunur; kullanıcıda yoksa düğme soluk görünür ve tıklanınca uyarı verir.
const YETKI_ISLEM_HARITA = {
  ogrenci: [
    'kayitBasvuruEkle',
    'kayitBasvuruReddet',
    'kayitBasvuruSil',
    'kayitLinkOlustur',
    'kayitLinkSil',
    'openOgrenciModal',
    'saveOgrenci',
    'ogrenciPasifeAlTamam',
    'kayitOgrenciPasife',
    'toggleOgrenciDurum',
    'toggleDondur',
    'dondurKaydet',
    'ogDetaySinifTasi',
    'saveSinifOgrenci',
    'openSinifOgrenci',
    'silKayit',
    'tasiKayit',
    'ogDetaySinifEkle',
    'ogDetaySinifSil',
    'oeYeniOgrenci',
    'portalSifreDegistirModal',
    'portalSifreKaydet',
    'portalNotGonder',
    'dersKaydiSil',
    'oeOgrenciSec'
  ],
  sinif: [
    'openSinifModal',
    'saveSinif',
    'sinifBirlestir',
    'openBirlestirModal',
    'sinifDurumToggle',
    'tatilEkle',
    'tatilSil',
    'dersIptalKaydet',
    'dersIptalKaldir',
    'sinifLegacyKiraTemizle',
    'dersIptalAc'
  ],
  odeme: [
    'dersDusSec',
    'dersDusKaydet',
    'aktifHakSifirla',
    'openOdemeModal',
    'saveOdeme',
    'silOdeme',
    'odemeOnarimUygula'
  ],
  yoklama: ['yoklamaAlKaydet', 'yoklamaOgrenciden'],
  ozel: [
    'ozelEkleBaslat',
    'openOzelPaketModal',
    'saveOzelPaket',
    'silOzelPaket',
    'saveDersPlan',
    'otSeansSil',
    'otSeansDuzenle',
    'ooKaydet',
    'ooDuzenle',
    'ooSil',
    'ozelSaatDenetimi',
    'openOzelOdemeModal',
    'openOzelSaatModal',
    'osUygula'
  ],
  video: ['openVideoSinifModal', 'saveVideoSinif', 'silVideoSinif'],
  ayar: [
    'kayitMetinKaydet',
    'gaPratikKiraEkle',
    'gaPratikKiraKaydet',
    'gaPratikKiraSil',
    'gaPratikKiraDuzenle',
    'gaPratikIptalEkle',
    'gaPratikIptalKaydetForm',
    'gaPratikIptalSil',
    'gaOzelKiraEkle',
    'gaOzelKiraKaydet',
    'gaOzelKiraSil',
    'gaOzelKiraDuzenle',
    'gaGrupKiraEkle',
    'gaGrupKiraKaydet',
    'gaGrupKiraSil',
    'gaGrupKiraDuzenle',
    'egitmenEkleModal',
    'egitmenKaydet',
    'egitmenDuzenle',
    'egitmenSil',
    'egitmenSifreSifirla',
    'waSablonKaydet',
    'odemeBilgiKaydet'
  ],
  sahip: [
    'benimAdimiKaydet',
    'kullaniciAdDuzenle',
    'kullaniciAdKaydet',
    'tumVerileriSifirla',
    'tumLegacyKiralariTemizle',
    'tumLegacyKiralariTemizle',
    'kullaniciEkle',
    'kullaniciEkleAc',
    'kullaniciKaldir',
    'kullaniciSifreSifirla',
    'yetkiKaydet',
    'veriSilOnayla',
    'silKategori',
    'veriSilAc',
    'veriSilSec',
    'odemeOnarimAc',
    'githubTokenSifirla',
    'geriYukle'
  ]
};
const YETKI_ISLEM_RE = Object.entries(YETKI_ISLEM_HARITA).map(([k, l]) => [
  new RegExp('(^|[^A-Za-z0-9_])(' + l.join('|') + ')\\s*\\('),
  k
]);
const FAB_KATEGORI = () =>
  ({
    ogrenciler: 'ogrenci',
    siniflar: 'sinif',
    'sinif-detay': 'ogrenci',
    ozel: 'ozel',
    odemeler: 'odeme',
    yoklama: 'yoklama',
    videolar: 'video'
  })[PAGE] || 'ogrenci';
export function yetkiPasifTara(kok) {
  const kapali = !YETKI_HAZIR || YETKI_SAHIP_MI || YETKI_YAZMA === null;
  const liste = kok
    ? [...(kok.matches && kok.matches('[onclick]') ? [kok] : []), ...kok.querySelectorAll('[onclick]')]
    : document.querySelectorAll('[onclick],.yetki-pasif');
  liste.forEach(el => {
    let kat = null;
    if (!kapali) {
      if (el.id === 'mainFab') kat = FAB_KATEGORI();
      else {
        const oc = el.getAttribute('onclick') || '';
        if (oc)
          for (const [re, k] of YETKI_ISLEM_RE) {
            if (re.test(oc)) {
              kat = k;
              break;
            }
          }
      }
    }
    const pasif = !!kat && !yazabilir(kat);
    if (pasif !== el.classList.contains('yetki-pasif')) {
      el.classList.toggle('yetki-pasif', pasif);
      if (pasif) {
        el.setAttribute('aria-disabled', 'true');
        el.dataset.yetkiTitle = el.title || '';
        el.title = 'Yetkiniz yok';
      } else {
        el.removeAttribute('aria-disabled');
        el.title = el.dataset.yetkiTitle || '';
        if (!el.title) el.removeAttribute('title');
      }
    }
  });
}
export function yetkiUygula() {
  const gizli = YETKI_GIZLI;
  const map = {
    takvim: '#drawerBtnTakvim',
    yoklama: '#drawerBtnYoklama',
    videolar: '#drawerBtnVideolar',
    devamsiz: '#yk-tab-devamsiz',
    wasablon: '#drawerBtnWaSablon',
    yarisma: '#drawerBtnYarisma'
  };
  Object.entries(map).forEach(([k, sel]) => {
    const e = document.querySelector(sel);
    if (e) e.classList.toggle('yetki-gizli', gizli.has(k));
  });
  {
    const yl = document.getElementById('drawerBtnYoklamaLog');
    if (yl) yl.classList.toggle('yetki-gizli', gizli.has('yoklama'));
  }
  {
    const kf = document.getElementById('drawerBtnKayitTaslak');
    if (kf) kf.classList.toggle('yetki-gizli', gizli.has('kayitformu'));
  }
  {
    const om = document.querySelector('[data-yetki="ogrmesaj"]');
    if (om) om.classList.toggle('yetki-gizli', gizli.has('ogrmesaj'));
  }
  const acc = {
    tema: 'acc-tema',
    guvenlik: 'acc-guvenlik',
    yedek: 'acc-yedek',
    excel: 'acc-excel',
    pwa: 'acc-pwa',
    birlestir: 'acc-birlestir',
    veri: 'acc-veri'
  };
  Object.entries(acc).forEach(([k, id]) => {
    const h = document.querySelector(`.acc-head[onclick*="'${id}'"]`) || document.getElementById('arr-' + id);
    const e = h && h.closest('.acc-item');
    if (e) e.classList.toggle('yetki-gizli', gizli.has(k));
  }); // tam ekran satırlarda (Güvenlik/Yedekleme/Veri) onclick artık accToggle değil: ok simgesinin kimliğinden bulunur
  {
    const te = document.getElementById('acc-tehlike-item');
    if (te) te.classList.toggle('yetki-gizli', gizli.has('veri'));
  } // Tehlikeli işlemler, Veri Yönetimi ile aynı yetkiye bağlı
  const gg = gizli.has('gelirgider');
  document
    .querySelectorAll('#pg-gelirgider .gg-card[data-yetki]')
    .forEach(e => e.classList.toggle('yetki-gizli', gizli.has(e.getAttribute('data-yetki'))));
  {
    const ye = document.getElementById('acc-yonetim-item');
    if (ye) ye.classList.toggle('yetki-gizli', gg);
  }
  document.querySelectorAll('.nav-item.c-gg').forEach(e => e.classList.toggle('yetki-gizli', gg));
  const hs = document.getElementById('st-odeme');
  const hk = hs && hs.closest('.stat-card');
  if (hk) hk.classList.toggle('yetki-gizli', gg);
  // Salt okunur hesap: ekle düğmesi gizlenir, menüde rozet gösterilir
  const salt = !YETKI_SAHIP_MI && YETKI_YAZMA !== null && YETKI_YAZMA.size === 0;
  yetkiPasifTara();
  const dl = document.querySelector('.drawer-logo');
  if (dl) {
    let r = document.getElementById('yetki-rozet');
    if (!r) {
      r = document.createElement('div');
      r.id = 'yetki-rozet';
      r.style.cssText = 'font-size:10px;font-weight:600;margin-top:4px;letter-spacing:.04em;';
      dl.appendChild(r);
    }
    r.textContent = salt
      ? '👁 Salt okunur hesap'
      : !YETKI_SAHIP_MI && YETKI_YAZMA !== null
        ? '✎ Kısıtlı yazma yetkisi'
        : '';
    r.style.color = salt ? 'var(--amber)' : 'var(--text3)';
  }
  // Gizli bir sayfadaysa ana sayfaya dön
  if (
    gg &&
    [
      'gelirgider',
      'aylik-gelir',
      'gider-rapor',
      'sinif-detaylari',
      'gelir-trend',
      'egitmen-panel',
      'egitmenler',
      'odeme-bilgi-ayar',
      'tutma-orani',
      'pasif-ogr',
      'tel-eksik'
    ].includes(PAGE)
  ) {
    goTo('anasayfa', document.querySelector('.nav-item'));
  } else if (!gg) {
    const _rp = {
      'aylik-gelir': 'rp_aylik',
      'gider-rapor': 'rp_gider',
      'sinif-detaylari': 'rp_sinif',
      'gelir-trend': 'rp_trend',
      'tutma-orani': 'rp_tutma',
      doluluk: 'rp_doluluk',
      'dans-gelir': 'rp_dans',
      'pasif-ogr': 'rp_pasif',
      'tel-eksik': 'rp_telek'
    };
    if (_rp[PAGE] && gizli.has(_rp[PAGE])) {
      goTo('gelirgider', document.querySelector('.nav-item.c-gg'));
    }
  }
}
export async function yetkiYukle() {
  try {
    const tk = await authToken();
    if (!tk) return;
    const email = yetkiJwtEposta(tk);
    YETKI_EPOSTA = email;
    YETKI_SAHIP_MI = email === YETKI_SAHIP;
    let gizli = [],
      yazma = null;
    if (YETKI_SAHIP_MI) {
      try {
        const sp = await db.collection('ayarlar').doc('sahipProfil').get();
        if (sp.exists && sp.data().ad) localStorage.setItem('kullanici_ad', sp.data().ad);
      } catch (e) {}
    }
    if (!YETKI_SAHIP_MI) {
      // Kendi yetki belgesini doğrudan oku (veritabanı kuralları yalnızca sahibin tüm listeyi okumasına izin verir)
      const ds = await db.collection('yoneticiler').doc(yetkiJwtUid(tk)).get();
      const k = ds.exists ? ds.data() : null;
      if (k && k.kapali === true) {
        if (typeof erisimKapandi === 'function') erisimKapandi();
        return;
      }
      gizli = k && Array.isArray(k.gizli) ? k.gizli : YETKI_VARSAYILAN_GIZLI;
      IK.izin = !!(k && k.islemKayit === true);
      yazma = k && Array.isArray(k.yazma) ? k.yazma : null; // alan yok: kısıtsız
      try {
        if (k && k.ad) localStorage.setItem('kullanici_ad', k.ad);
      } catch (e) {}
    }
    topbarKullaniciAdi();
    YETKI_GIZLI = new Set(gizli);
    YETKI_YAZMA = yazma === null ? null : new Set(yazma);
    YETKI_HAZIR = true;
    kisiAdlariYukle(YETKI_SAHIP_MI, YETKI_SAHIP);
    try {
      localStorage.setItem('yetki_gizli', JSON.stringify(gizli));
      localStorage.setItem('yetki_yazma', JSON.stringify(yazma));
      localStorage.setItem('yetki_sahip', YETKI_SAHIP_MI ? '1' : '0');
    } catch (e) {}
    yetkiUygula();
  } catch (e) {
    console.warn('Yetki yüklenemedi:', e);
  }
}
export function yetkiPanelAc(id) {
  const kutu = document.getElementById('yetki-panel-' + id);
  if (!kutu) return;
  if (kutu.dataset.acik === '1') {
    kutu.dataset.acik = '0';
    kutu.innerHTML = '';
    return;
  }
  const k = (_kullaniciListesi || []).find(x => x.id === id);
  if (!k) return;
  const gizli = new Set(Array.isArray(k.gizli) ? k.gizli : YETKI_VARSAYILAN_GIZLI);
  const yazma = Array.isArray(k.yazma) ? new Set(k.yazma) : new Set(YAZMA_KATEGORILER.map(y => y.k)); // alan yoksa kısıtsız
  const kutuHtml = (attr, k2, ad, isaretli) =>
    `<label style="display:flex;align-items:flex-start;gap:8px;padding:5px 2px;font-size:13px;cursor:pointer;"><input type="checkbox" ${attr}="${k2}" ${isaretli ? 'checked' : ''} style="width:16px;height:16px;flex-shrink:0;margin-top:1px;accent-color:var(--purple);"/> <span>${ad}</span></label>`;
  kutu.dataset.acik = '1';
  kutu.innerHTML =
    `<div style="font-size:11px;font-weight:700;color:var(--text2);margin:10px 0 4px;text-transform:uppercase;letter-spacing:.06em;">Görebileceği menüler</div>` +
    YETKI_LISTE.map(y => kutuHtml('data-yk', y.k, y.ad, !gizli.has(y.k))).join('') +
    kutuHtml(
      'data-ik',
      '1',
      L3('İşlem Kayıtları (Yönetim)', 'Activity Log (Management)', 'Журнал действий (Управление)'),
      k.islemKayit === true
    ) +
    `<div style="font-size:11px;font-weight:700;color:var(--text2);margin:14px 0 2px;text-transform:uppercase;letter-spacing:.06em;">Kayıt ekleyip değiştirebileceği alanlar</div>
     <div style="font-size:11px;color:var(--text3);margin-bottom:4px;">Hiçbiri işaretli değilse hesap salt okunur olur (her şeyi görür, değiştiremez).</div>` +
    YAZMA_KATEGORILER.map(y => kutuHtml('data-yz', y.k, y.ad, yazma.has(y.k))).join('') +
    `<div style="display:flex;gap:6px;margin-top:8px;"><button class="btn btn-ghost btn-sm" style="flex:1;" onclick="document.querySelectorAll('#yetki-panel-${id} input[data-yz]').forEach(c=>c.checked=false)">Salt okunur yap</button>
     <button class="btn btn-purple btn-sm" style="flex:1;" onclick="yetkiKaydet('${id}')">Yetkileri kaydet</button></div>`;
}
export async function yetkiKaydet(id) {
  const kutu = document.getElementById('yetki-panel-' + id);
  if (!kutu) return;
  const gizli = [...kutu.querySelectorAll('input[data-yk]')].filter(c => !c.checked).map(c => c.dataset.yk);
  {
    const _k = (_kullaniciListesi || []).find(x => x.id === id);
    const _o = _k && Array.isArray(_k.gizli) ? _k.gizli : YETKI_VARSAYILAN_GIZLI;
    if (_o.includes('birlestir') && !gizli.includes('birlestir')) gizli.push('birlestir');
  }
  const yazma = [...kutu.querySelectorAll('input[data-yz]')].filter(c => c.checked).map(c => c.dataset.yz);
  const islemKayit = !!(kutu.querySelector('input[data-ik]') || {}).checked;
  setSyncing(true);
  try {
    await db.collection('yoneticiler').doc(id).update({ gizli, yazma, islemKayit });
    const k = (_kullaniciListesi || []).find(x => x.id === id);
    if (k) {
      k.gizli = gizli;
      k.yazma = yazma;
      k.islemKayit = islemKayit;
    }
    toastGoster('✓ Yetkiler kaydedildi');
    kutu.dataset.acik = '0';
    kutu.innerHTML = '';
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  setSyncing(false);
}

export function baslat() {
  document.addEventListener(
    'click',
    function (e) {
      const p = e.target.closest && e.target.closest('.yetki-pasif');
      if (!p) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      try {
        showToast(YAZMA_RED_MESAJ, 'error');
      } catch (x) {}
    },
    true
  );
  // Yeniden çizimde eklenen düğmeler, ekrana boyanmadan ÖNCE (mikro görev) pasifleştirilir → titreme olmaz
  (function () {
    new MutationObserver(ms => {
      if (!YETKI_HAZIR || YETKI_SAHIP_MI || YETKI_YAZMA === null) return;
      try {
        for (const m of ms)
          m.addedNodes.forEach(n => {
            if (n.nodeType === 1) yetkiPasifTara(n);
          });
      } catch (e) {}
    }).observe(document.body, { childList: true, subtree: true });
  })();
  // Açılışta son bilinen yetkiyi hemen uygula (sunucu yanıtı gelene kadar gizli öğeler görünmesin)
  try {
    const c = JSON.parse(localStorage.getItem('yetki_gizli') || 'null');
    if (Array.isArray(c)) {
      YETKI_GIZLI = new Set(c);
      const y = JSON.parse(localStorage.getItem('yetki_yazma') || 'null');
      YETKI_YAZMA = Array.isArray(y) ? new Set(y) : null;
      YETKI_SAHIP_MI = localStorage.getItem('yetki_sahip') === '1';
      YETKI_HAZIR = true;
    }
  } catch (e) {}
  document.addEventListener('DOMContentLoaded', () => {
    yetkiUygula();
    topbarKullaniciAdi();
  });
}
