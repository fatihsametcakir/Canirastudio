import { renderAnasayfa } from '../ana-sayfa/ana-sayfa.js';
import { adminNotifBaslat } from '../bildirim/bildirimler.js';
import { CUR_SINIF, PAGE, S, S_IMZA, S_RAW } from '../cekirdek/durum.js';
import { saatEsitle } from '../cekirdek/saat.js';
import { db } from '../cekirdek/veritabani.js';
import { applyLang, t } from '../dil/ceviri.js';
import { odemeOnarimAdaylari } from '../odeme/odeme-onarimi.js';
import { renderOdemeler } from '../odeme/odemeler-ekrani.js';
import { donmaEsitle } from '../ogrenci/dondurma-kaydi.js';
import { renderOgrenciler } from '../ogrenci/liste.js';
import { OZEL_SEKME, renderOzelTakvim } from '../ozel-ders/haftalik-takvim.js';
import { renderOzel } from '../ozel-ders/ozel-dersler-ekrani.js';
import { otOtoDusKontrol } from '../ozel-ders/saat-islemleri.js';
import { giderAyarlariTazele } from '../parametre/gider-ayarlari.js';
import { PORTAL_OG_ID, renderPortalIcerik } from '../portal/portal.js';
import { egBildirimGuncelle } from '../rapor/egitmen-odemeleri.js';
import { renderTelEksik } from '../rapor/numarasi-eksik.js';
import { renderVideolar } from '../sinif/ders-videolari-ekrani.js';
import { renderSinifDetay } from '../sinif/sinif-detayi.js';
import { renderSiniflar } from '../sinif/siniflar-ekrani.js';
import { subeSuz, subeYenidenUygula, subeYukle } from '../sube/sube.js';
import { renderTakvim } from '../takvim/takvim-ekrani.js';
import { iosInstallBanneriGoster } from './kurulum.js';
import { renderYoklama } from '../yoklama/yoklama-ekrani.js';
import { yetkiYukle } from '../yonetim/yetkiler.js';

/** @param {boolean} v */
export function setSyncing(v) {
  const d = document.getElementById('syncDot'),
    tx = document.getElementById('syncText');
  if (v) {
    d.classList.add('syncing');
    tx.textContent = t('sync_saving');
  } else {
    d.classList.remove('syncing');
    tx.textContent = t('sync_live');
  }
}
// Veri yenilemelerinden (polling) gelen yeniden çizimler: art arda gelenleri tek çizimde birleştirir ve
// sayfa geçiş animasyonu sürerken çizmez (kartlar baştan animasyon oynatıp "pırpır" ediyordu).
let _RA_T = null,
  _RA_N = 0;
export function renderAllSonra() {
  clearTimeout(_RA_T);
  _RA_N = 0;
  const dene = () => {
    const pg = document.querySelector('.page.active');
    if (pg && (pg.classList.contains('gec-ileri') || pg.classList.contains('gec-geri')) && _RA_N++ < 10) {
      _RA_T = setTimeout(dene, 120);
      return;
    }
    _RA_T = null;
    renderAll();
  };
  _RA_T = setTimeout(dene, 150);
}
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
  function snap(col, key, doneKey) {
    db.collection(col).onSnapshot(
      snap => {
        const yeni = snap.docs.map(d => {
          const obj = d.data ? d.data() : { ...d };
          return { ...obj, id: d.id };
        });
        const _imza = JSON.stringify(yeni);
        if (done[doneKey] && S_IMZA[key] === _imza) {
          return;
        }
        S_IMZA[key] = _imza; // yoklamada veri aynıysa ekranı yeniden çizme (titreme/kaydırma sıfırlanması olmasın)
        const ilkGelis = !done[doneKey];
        S_RAW[key] = yeni;
        S[key] = subeSuz(key, yeni);
        if (key === 'siniflar') subeYenidenUygula();
        done[doneKey] = true;
        check();
        if (ilkGelis) renderAll();
        else renderAllSonra();
      },
      err => {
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
export function renderAll() {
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
