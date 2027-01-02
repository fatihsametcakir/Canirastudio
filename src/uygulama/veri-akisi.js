import { renderAnasayfa } from '../ana-sayfa/ana-sayfa.js';
import { adminNotifBaslat } from '../bildirim/bildirimler.js';
import { cizimKur, renderAll, renderAllSonra } from '../cekirdek/cizim.js';
import { renderOgDetay } from '../ogrenci/ogrenci-detayi.js';
import { CUR_SINIF, PAGE, S, S_IMZA, S_RAW } from '../cekirdek/durum.js';
import { hamListeYaz, imzaYaz, listeYaz } from '../cekirdek/havuz.js';
import { db } from '../cekirdek/veritabani.js';
import { odemeOnarimAdaylari } from '../odeme/odeme-onarimi.js';
import { renderOdemeler } from '../odeme/odemeler-ekrani.js';
import { donmaEsitle } from '../ogrenci/dondurma-kaydi.js';
import { renderOgrenciler } from '../ogrenci/liste.js';
import { renderOzelTakvim } from '../ozel-ders/haftalik-takvim.js';
import { renderOzel } from '../ozel-ders/ozel-dersler-ekrani.js';
import { otOtoDusKontrol } from '../ozel-ders/saat-islemleri.js';
import { renderPortalIcerik } from '../portal/portal.js';
import { egBildirimGuncelle } from '../rapor/egitmen-odemeleri.js';
import { renderTelEksik } from '../rapor/numarasi-eksik.js';
import { renderVideolar } from '../sinif/ders-videolari-ekrani.js';
import { renderSinifDetay } from '../sinif/sinif-detayi.js';
import { renderSiniflar } from '../sinif/siniflar-ekrani.js';
import { subeYukle } from '../sube/sube.js';
import { renderTakvim } from '../takvim/takvim-ekrani.js';
import { iosInstallBanneriGoster } from './kurulum.js';
import { renderYoklama } from '../yoklama/yoklama-ekrani.js';
import { yetkiYukle } from '../yonetim/yetkiler.js';
import { saatEsitle } from './saat-esitleme.js';
import { applyLang } from '../dil/dil-degisimi.js';
import { giderAyarlariTazele } from '../parametre/gider-verisi.js';
import { subeSuz, subeYenidenUygula } from '../sube/sube-verisi.js';
import { PORTAL_OG_ID } from '../portal/durum.js';
import { OZEL_SEKME } from '../ozel-ders/durum.js';

export function startListeners() {
  saatEsitle();
  document.getElementById('loading').style.display = 'flex';
  document.getElementById('app').style.display = 'none';
  yetkiYukle();
  subeYukle();
  applyLang();
  const done = {
    og: false,
    si: false,
    od: false,
    oog: false,
    op: false,
    yk: false,
    eg: false,
    tt: false,
    vs: false,
    oz2: false,
    ogh: false,
    sgh: false
  };

  const timeout = setTimeout(() => {
    document.getElementById('loading').style.display = 'none';
    document.getElementById('app').style.display = 'flex';
    renderAll();
    setTimeout(iosInstallBanneriGoster, 1500);
  }, 12000);
  const check = () => {
    if (Object.values(done).every(Boolean)) {
      clearTimeout(timeout);
      document.getElementById('loading').style.display = 'none';
      document.getElementById('app').style.display = 'flex';
      setTimeout(iosInstallBanneriGoster, 1500);
      giderAyarlariTazele(true).then(ch => {
        if (ch) renderAll();
      }); // giriş sonrası kira/gider ayarlarını (yeniden) yükle
    }
  };
  /** @param {string} col @param {string} key @param {string} doneKey */
  function snap(col, key, doneKey) {
    db.collection(col).onSnapshot(
      (/** @type {{ docs: { data: Function, exists: boolean, id: string }[], empty: boolean }} */ snap) => {
        const yeni = snap.docs.map((/** @type {{ data: Function, exists: boolean, id: string }} */ d) => {
          const obj = d.data ? d.data() : { ...d };
          return { ...obj, id: d.id };
        });
        const _imza = JSON.stringify(yeni);
        if (done[doneKey] && S_IMZA[key] === _imza) {
          return;
        }
        imzaYaz(key, _imza); // yoklamada veri aynıysa ekranı yeniden çizme (titreme/kaydırma sıfırlanması olmasın)
        const ilkGelis = !done[doneKey];
        hamListeYaz(key, yeni);
        listeYaz(key, subeSuz(key, yeni));
        if (key === 'siniflar') subeYenidenUygula();
        done[doneKey] = true;
        check();
        if (ilkGelis) renderAll();
        else renderAllSonra();
      },
      (/** @type {unknown} */ err) => {
        console.warn(col, err);
        done[doneKey] = true;
        check();
      }
    );
  }
  snap('ogrenciler', 'ogrenciler', 'og');
  snap('siniflar', 'siniflar', 'si');
  snap('odemeler', 'odemeler', 'od');
  snap('ozelOgrenciler', 'ozelOgrenciler', 'oog');
  snap('ozelPaketler', 'ozelPaketler', 'op');
  snap('yoklamalar', 'yoklamalar', 'yk');
  snap('egitmenler', 'egitmenler', 'eg');
  snap('tatiller', 'tatiller', 'tt');
  snap('videoSiniflar', 'videoSiniflar', 'vs');
  snap('ozelSeanslar', 'ozelSeanslar', 'oz2');
  snap('ogrenciGecmisi', 'ogrenciGecmisi', 'ogh');
  snap('sinifGecmisi', 'sinifGecmisi', 'sgh');
  // Admin bildirimlerini sadece admin oturumunda başlat
  if (!PORTAL_OG_ID) adminNotifBaslat();
}
function hepsiniCiz() {
  // Ödeme onarımı tek seferlik: onarılacak ödeme kalmadıysa menüde gösterme
  {
    const ob = document.getElementById('odeme-onarim-btn');
    if (ob)
      try {
        ob.style.display = odemeOnarimAdaylari().length ? '' : 'none';
      } catch (e) {}
  }
  // Öğrenci birleştirme tek seferlik eski veri taşıması: taşınacak eski kayıt kalmadıysa menüde gösterme
  {
    const bi = document.getElementById('acc-birlestir-item');
    if (bi) bi.style.display = (S.ozelOgrenciler || []).some(o => !o.migrasyonTamamlandi) ? '' : 'none';
  }
  if (!PORTAL_OG_ID) {
    otOtoDusKontrol();
    try {
      donmaEsitle();
    } catch (e) {
      console.error('Dondurma', e);
    }
  }
  renderAnasayfa();
  renderOgrenciler();
  renderSiniflar();
  if (PAGE === 'sinif-detay') renderSinifDetay(CUR_SINIF);
  renderOzel();
  renderOdemeler();
  renderYoklama();
  renderTakvim();
  renderVideolar();
  if (PAGE === 'tel-eksik') renderTelEksik();
  if (PAGE === 'ozel' && OZEL_SEKME === 'takvim') renderOzelTakvim();
  egBildirimGuncelle();

  // Portal açıksa güncelle
  if (PORTAL_OG_ID && document.getElementById('portal-screen').style.display !== 'none') {
    renderPortalIcerik();
  }
}

export function baslat() {
  cizimKur('hepsi', hepsiniCiz);
  cizimKur('ana-sayfa', () => renderAnasayfa());
  cizimKur('ogrenciler', () => renderOgrenciler());
  cizimKur('ogrenci-detayi', () => renderOgDetay());
  cizimKur('siniflar', () => renderSiniflar());
  cizimKur('ozel-dersler', () => renderOzel());
  cizimKur('ozel-takvim', () => {
    if (OZEL_SEKME === 'takvim') renderOzelTakvim();
  });
  cizimKur('videolar', () => renderVideolar());
}
