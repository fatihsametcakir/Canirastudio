import { PAGE, PREV_PAGE, ata_PAGE, ata_PREV_PAGE } from '../cekirdek/durum.js';
import { t } from '../dil/ceviri.js';
import { renderAll } from '../cekirdek/cizim.js';
import { YETKI_GIZLI } from '../cekirdek/yetki.js';
import { _SAYFA_DRAWER, ata__SAYFA_DRAWER, drawerAc } from './yan-menu.js';

export let _ogSiraArr;

// Hamburger menüden açılan bu üç ekran artık açılır pencere değil, tam sayfa
export const MENU_SAYFALAR = {
  'm-wa-sablon': { pg: 'wa-sablon', baslik: () => '💬 ' + t('acc_wa') },
  'm-hata-log': { pg: 'hata-log', baslik: () => '🐞 Hata Günlüğü' }
};
/** @param {{ baslik: Function, pg: string }} ms */
export function menuSayfaAc(ms) {
  if (!Object.values(MENU_SAYFALAR).some(m => m.pg === PAGE)) ata_PREV_PAGE(PAGE);
  ata_PAGE(ms.pg);
  showPage(ms.pg);
  setTopbar(true, ms.baslik());
  const fab = document.getElementById('mainFab');
  if (fab) fab.style.display = 'none';
  const pg = document.getElementById('pg-' + ms.pg);
  if (pg) {
    pg.classList.remove('gec-ileri', 'gec-geri', 'gec-bitti');
    void pg.offsetWidth;
    pg.classList.add('gec-ileri');
    clearTimeout(pg._gecT);
    pg._gecT = setTimeout(() => {
      pg.classList.remove('gec-ileri');
      pg.classList.add('gec-bitti');
    }, 400);
  }
  window.scrollTo(0, 0);
}
// Nav
/** Sayfa açılınca çalışacak iş (sahibi kendi baslat() işlevinde yazar)
 * @type {Record<string, (() => void)[]>} */
export const SAYFA_ACILINCA = {};
/** @param {string} p @param {() => void} is */
export function sayfaAcilinca(p, is) {
  (SAYFA_ACILINCA[p] = SAYFA_ACILINCA[p] || []).push(is);
}
/** @param {string} p */
export function showPage(p) {
  document.querySelectorAll('.page').forEach(x => x.classList.remove('active'));
  document.getElementById('pg-' + p).classList.add('active');
  (SAYFA_ACILINCA[p] || []).forEach(is => is());
}
/** @param {string} p @param {HTMLElement | null} [btn] */
export function goTo(p, btn) {
  if (p === 'gelirgider' && YETKI_GIZLI.has('gelirgider')) return; // yetkisiz
  // Geçiş yönü: alt çubuktaki sekme sırasına göre (sağdaki sekmeye → soldan kayarak, soldakine → tersi)
  const navler = [...document.querySelectorAll('.nav-item')];
  const eskiIdx = navler.findIndex(b => b.classList.contains('active'));
  const yeniIdx = btn ? navler.indexOf(btn) : -1;
  const yon = eskiIdx >= 0 && yeniIdx >= 0 && yeniIdx < eskiIdx ? 'gec-geri' : 'gec-ileri';
  const ayniSayfa = p === PAGE;
  ata__SAYFA_DRAWER(false);
  ata_PREV_PAGE(PAGE);
  ata_PAGE(p);
  showPage(p);
  if (!ayniSayfa) {
    try {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    } catch (e) {
      window.scrollTo(0, 0);
    }
  } /* her sekme en üstten açılır */
  if (!ayniSayfa) {
    const pg = document.getElementById('pg-' + p);
    if (pg) {
      pg.classList.remove('gec-ileri', 'gec-geri', 'gec-bitti');
      void pg.offsetWidth;
      pg.classList.add(yon);
      clearTimeout(pg._gecT);
      pg._gecT = setTimeout(() => {
        pg.classList.remove('gec-ileri', 'gec-geri');
        pg.classList.add('gec-bitti');
      }, 800);
      if (pg._gecObs) pg._gecObs.disconnect();
      const _t0 = Date.now();
      const _ob = new MutationObserver(() => {
        if (Date.now() - _t0 > 250) {
          pg.classList.remove('gec-ileri', 'gec-geri');
          pg.classList.add('gec-bitti');
          _ob.disconnect();
        }
      });
      _ob.observe(pg, { childList: true, subtree: true });
      pg._gecObs = _ob;
      setTimeout(() => _ob.disconnect(), 1200);
    }
  } // animasyon bitince sınıf kalkar: veri yenilenince kartlar yeniden belirip kaybolmasın
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  if (btn) {
    btn.classList.add('active');
    if (!ayniSayfa) {
      btn.classList.remove('nav-pop');
      void btn.offsetWidth;
      btn.classList.add('nav-pop');
    }
  }
  setTopbar(false);
  const fab = document.getElementById('mainFab');
  if (fab)
    fab.style.display =
      p === 'anasayfa' ||
      p === 'ayarlar' ||
      p === 'yoklama' ||
      p === 'takvim' ||
      p === 'videolar' ||
      p === 'gelirgider' ||
      p === 'odemeler' ||
      p === 'ozel' ||
      p === 'siniflar' ||
      p === 'ogrenciler'
        ? 'none'
        : 'flex';
  renderAll();
}
export function goBack() {
  const donDrawer = _SAYFA_DRAWER;
  ata__SAYFA_DRAWER(false);
  let bt = PAGE === 'sinif-detay' || PREV_PAGE === 'sinif-detay' ? 'siniflar' : PREV_PAGE; // sınıf detayından geri → her zaman Sınıflar
  if (RAPOR_SAYFA_ID_LISTESI.includes(bt)) bt = 'gelirgider';
  if (PAGE === 'bildirimler' && (bt === 'bildirimler' || !bt)) bt = 'anasayfa';
  ata_PAGE(bt);
  showPage(bt);
  setTopbar(false);
  const map = {
    anasayfa: 0,
    ogrenciler: 1,
    siniflar: 2,
    'sinif-detay': 2,
    takvim: -1,
    ozel: 3,
    odemeler: 4,
    gelirgider: 5,
    yoklama: -1
  };
  document
    .querySelectorAll('.nav-item[onclick^="goTo("]')
    .forEach((b, i) => b.classList.toggle('active', i === (map[bt] ?? -1)));
  const fab = document.getElementById('mainFab');
  if (fab)
    fab.style.display =
      bt === 'anasayfa' ||
      bt === 'ayarlar' ||
      bt === 'yoklama' ||
      bt === 'takvim' ||
      bt === 'videolar' ||
      bt === 'gelirgider' ||
      bt === 'odemeler' ||
      bt === 'ozel' ||
      bt === 'siniflar' ||
      bt === 'ogrenciler'
        ? 'none'
        : 'flex';
  renderAll();
  if (donDrawer) drawerAc();
}
// Sayfa başlığı üst çubuğa sığmıyorsa yazı puntosunu küçültür
export function topbarBaslikSigdir() {
  const e = document.getElementById('topbarPageTitle');
  if (!e) return;
  const p = e.parentElement;
  e.style.fontSize = '';
  e.style.textOverflow = 'clip';
  const av = p.clientWidth;
  if (!(av > 40)) {
    clearTimeout(/** @type {any} */ (topbarBaslikSigdir).__t);
    /** @type {any} */ (topbarBaslikSigdir).__t = setTimeout(topbarBaslikSigdir, 120);
    return;
  }
  let px = parseFloat(getComputedStyle(e).fontSize) || 17;
  const px0 = px;
  let n = 0;
  const gen = () => {
    const r = document.createRange();
    r.selectNodeContents(e);
    return r.getBoundingClientRect().width;
  };
  while (gen() > av - 2 && px > 9 && n++ < 60) {
    px -= 0.5;
    e.style.fontSize = px + 'px';
  }
  if (!(/** @type {any} */ (topbarBaslikSigdir).__r)) {
    /** @type {any} */ (topbarBaslikSigdir).__r = 1;
    requestAnimationFrame(() => {
      /** @type {any} */ (topbarBaslikSigdir).__r = 0;
      if (document.getElementById('topbarPageTitle').parentElement.clientWidth !== av) topbarBaslikSigdir();
    });
  }
}
/** @param {boolean} d @param {string} [t] */
export function setTopbar(d, t = '') {
  document.getElementById('backBtn').style.display = d ? 'flex' : 'none';
  document.getElementById('topbar-brand').style.display = d ? 'none' : 'block';
  document.getElementById('topbar-page-name').style.display = d ? 'block' : 'none';
  if (d) document.getElementById('topbarPageTitle').textContent = t;
  // Sağ taraf (Canlı + Ayarlar) sadece ana sayfalarda görünsün
  const sagTaraf = document.getElementById('topbar-sag');
  if (sagTaraf) sagTaraf.style.display = d ? 'none' : 'flex';
  if (d) topbarBaslikSigdir(); /* düğmeler gizlendikten sonra: önce dar alana göre küçülüp sonra büyüyordu */
}

// Başka modüllerden değiştirilebilen değerler
/** @param {string[]} v */
export function ata__ogSiraArr(v) {
  return (_ogSiraArr = v);
}
/** @param {Function} v */
export function ata_goTo(v) {
  return (goTo = v);
}

export const RAPOR_SAYFA_ID_LISTESI = [
  'ders-dus',
  'islem',
  'yedek',
  'veri',
  'tehlike',
  'guvenlik',
  'doluluk',
  'dans-gelir',
  'tum-subeler',
  'studyolar',
  'subeler',
  'asistanlar',
  'aylik-gelir',
  'gider-rapor',
  'sinif-detaylari',
  'gelir-trend',
  'egitmen-panel',
  'egitmenler',
  'odeme-bilgi-ayar',
  'tutma-orani',
  'pasif-ogr',
  'tel-eksik',
  'ozel-saat',
  'devamsiz',
  'yoklama-log',
  'wa-sablon',
  'hata-log'
];

export function baslat() {
  // ── SEKMELER ARASI KAYDIRMA (izole özellik — sorun çıkarsa sadece bu bloğu geri al) ──
  // Sağa/sola kaydırınca bitişik alt sekmeye (döngüsel) geçer. Hiçbir yerde preventDefault yok,
  // dinleyiciler passive: dikey kaydırmayı engelleyemez.
  // Hassasiyet: kısa mesafe (~%11 genişlik, en az 40px) YA DA hızlı fırlatma yeterli.
  // Yanlış tetiklenmemesi için: dikey niyet erken fark edilirse iptal, kenardan başlayan (sistem geri
  // hareketi), çoklu parmak, açık pencere/menü, form alanı, yatay kaydırılabilir alan, metin seçimi ve
  // ana sekme olmayan sayfalar (detay/rapor) yok sayılır; geçişten sonra 500 ms kilit vardır.
  (function () {
    const appEl = document.querySelector('.app');
    if (!appEl) return;
    const ANA_SAYFALAR = ['anasayfa', 'ogrenciler', 'siniflar', 'takvim', 'yoklama', 'odemeler', 'gelirgider', 'ozel'];
    let bx = 0,
      by = 0,
      bt = 0,
      iptal = true,
      son = 0;
    /** @param {HTMLElement} el */
    const yatayKaydirilabilir = el => {
      for (; el && el !== appEl && el.nodeType === 1; el = el.parentElement) {
        if (el.scrollWidth > el.clientWidth + 2) {
          const ox = getComputedStyle(el).overflowX;
          if (ox === 'auto' || ox === 'scroll') return true;
        }
      }
      return false;
    };
    appEl.addEventListener(
      'touchstart',
      function (e) {
        iptal = true;
        if (e.touches.length !== 1) return;
        const t = e.touches[0],
          w = window.innerWidth || 360;
        if (t.clientX < 14 || t.clientX > w - 14) return; // kenar: sistem geri/ileri hareketi
        if (document.querySelector('.overlay.open,.drawer-overlay.open')) return; // pencere/menü açık
        if (ANA_SAYFALAR.indexOf(PAGE) < 0) return; // detay/rapor sayfaları
        const el = e.target;
        if (
          el.closest &&
          el.closest(
            'input:not([type=button]),textarea,[contenteditable="true"],canvas,.hafta-gunler,.gelir-chart-wrap,.yatay-kaydirma-alani'
          )
        )
          return;
        if (yatayKaydirilabilir(el)) return;
        bx = t.clientX;
        by = t.clientY;
        bt = Date.now();
        iptal = false;
      },
      { passive: true }
    );
    appEl.addEventListener(
      'touchmove',
      function (e) {
        if (iptal) return;
        if (e.touches.length !== 1) {
          iptal = true;
          return;
        }
        const dx = e.touches[0].clientX - bx,
          dy = e.touches[0].clientY - by;
        if (Math.abs(dy) > 16 && Math.abs(dy) > Math.abs(dx) * 0.8) iptal = true; // dikey kaydırma niyeti
      },
      { passive: true }
    );
    appEl.addEventListener(
      'touchcancel',
      function () {
        iptal = true;
      },
      { passive: true }
    );
    appEl.addEventListener(
      'touchend',
      function (e) {
        if (iptal) return;
        iptal = true;
        const t = e.changedTouches[0];
        if (!t) return;
        const dx = t.clientX - bx,
          dy = t.clientY - by,
          sure = Math.max(1, Date.now() - bt),
          ax = Math.abs(dx),
          ay = Math.abs(dy);
        if (sure > 900) return; // yavaş sürükleme (seçme/okuma) sayılmaz
        if (ax < ay * 1.25) return; // yeterince yatay değil
        const minMesafe = Math.max(40, (window.innerWidth || 360) * 0.11);
        const hizli = ax >= 26 && ax / sure > 0.3; // kısa ama hızlı fırlatma
        if (ax < minMesafe && !hizli) return;
        if (Date.now() - son < 500) return;
        try {
          if (window.getSelection && String(window.getSelection()).length > 0) return;
        } catch (_) {}
        // Yalnızca GÖRÜNEN yönetici sekmeleri: eğitmen paneli çubuğundaki gizli düğmeler (egTab) listeye girmesin
        // (eski kodda bunlar da sayılıyor, ilk 'active' gizli eğitmen düğmesi bulunduğu için kaydırma çoğu zaman boşa gidiyordu)
        const navItems = Array.from(document.querySelectorAll('.nav-item')).filter(
          b =>
            !b.classList.contains('yetki-gizli') &&
            b.offsetParent !== null &&
            /goTo\(/.test(b.getAttribute('onclick') || '')
        );
        const suankiIdx = navItems.findIndex(b => b.classList.contains('active'));
        if (suankiIdx === -1) return;
        const hedefIdx =
          dx < 0 ? (suankiIdx + 1) % navItems.length : (suankiIdx - 1 + navItems.length) % navItems.length;
        son = Date.now();
        navItems[hedefIdx].click();
      },
      { passive: true }
    );
  })();
  window.addEventListener('resize', () => {
    try {
      const p = document.getElementById('topbar-page-name');
      if (p && p.style.display !== 'none') topbarBaslikSigdir();
    } catch (x) {}
  });
  // Filtreler
  _ogSiraArr = [];
}
