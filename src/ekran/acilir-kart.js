import { sarmala } from '../cekirdek/ekler.js';
import { PAGE } from '../cekirdek/durum.js';
import { __vtGecis } from './ortak-oge-gecisi.js';
import { __sgSirali } from './sirali-giris.js';
import { MASAUSTU } from '../ortak/masaustu.js';
import { kartOynat } from './kart-gpu.js';

export let __kartUste;

export function baslat() {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!Element.prototype.animate) return;
  var CHEV = '[class*="chev"],[id*="chev"]',
    TIK = -1e9,
    TIKOC = '',
    PENCERE = 700;
  function sicak() {
    return performance.now() - TIK < PENCERE;
  }
  document.addEventListener(
    'click',
    function (ev) {
      if (!ev.isTrusted) return;
      var t = ev.target && ev.target.closest ? ev.target.closest('[onclick]') : null;
      if (!t) return;
      if (t.matches(CHEV) || t.querySelector(CHEV)) {
        TIK = performance.now();
        TIKOC = t.getAttribute('onclick');
      }
    },
    true
  );
  /** @param {string} h */
  function norm(h) {
    return h
      .replace(/(class="[^"]*?)\s*\b(open|acik|aktif)\b/g, '$1')
      .replace(/transform:\s*rotate\([^)]*\);?/g, '')
      .replace(/\s+"/g, '"');
  }
  /* Açılan kartın başlığı ekranın en üstüne (üst çubuğun hemen altına) gelir: sayfa yumuşakça kayar (scroll into view / scroll-to-top-of-card) */
  var YUK = -1;
  /** @param {HTMLElement} el */
  function baslik(el) {
    for (var p = el.previousElementSibling; p; p = p.previousElementSibling) {
      if (p.getBoundingClientRect().height > 8) return p;
    }
    return el.parentElement;
  }
  /** @param {HTMLElement} el */
  function yukari(el) {
    if (YUK === TIK || el.closest('#drawer') || !el.closest('.page')) return undefined;
    var h = baslik(el);
    if (!h) return undefined;
    YUK = TIK;
    return h;
  }
  __kartUste = function (/** @type {HTMLElement} */ h) {
    if (!h) return;
    YUK = TIK;
    kartOynat({ ust: h });
  }; /* dışarıdan çağrı (örn. Öğrenciler sınıf grupları): aynı tıklamada otomatik yukari() bir daha çalışmaz */
  /* Açılan parçalar: hareketin tamamı ekran/kart-gpu.js'te */
  /** @param {HTMLElement[]} l */
  function ac(l) {
    l = l.filter(function (el) {
      if (!el || !el.isConnected || (el.matches && el.matches(CHEV))) return false;
      var r = el.getBoundingClientRect();
      if (r.height < 24 || r.width < 40) return false;
      return true;
    });
    if (l.length) kartOynat({ genel: { l: l, ust: yukari(l[0]) } });
  }
  /* (1) display / class ile açılanlar */
  new MutationObserver(function (list) {
    var acilan = [];
    list.forEach(function (r) {
      var t = r.target;
      if (!t || t.nodeType !== 1 || !t.closest) return;
      var acc = t.classList.contains('acc-body'); /* hamburger menü bölümleri her zaman canlanır */
      if (!acc && (!sicak() || !t.closest('.page'))) return;
      var eski = r.oldValue || '',
        acildi = false;
      if (r.attributeName === 'style') acildi = /display\s*:\s*none/.test(eski) && t.style.display !== 'none';
      else if (r.attributeName === 'class') acildi = !/(^|\s)open(\s|$)/.test(eski) && t.classList.contains('open');
      if (acildi) acilan.push(t);
    });
    if (acilan.length) ac(acilan);
  }).observe(document.body, {
    attributes: true,
    attributeFilter: ['style', 'class'],
    attributeOldValue: true,
    subtree: true
  });
  /* (2) tıklamayla baştan çizilen listeler: yalnızca yeni eklenen bloklar */
  /** @param {HTMLElement} c */
  function sayac(c) {
    var m = new Map();
    var l = c.querySelectorAll('*');
    for (var i = 0; i < l.length; i++) {
      var k = norm(l[i].outerHTML);
      m.set(k, (m.get(k) || 0) + 1);
    }
    return m;
  }
  /** @param {HTMLElement} el @param {Map<any, any>} m @param {HTMLElement[]} out */
  function yeniler(el, m, out) {
    var n = norm(el.outerHTML);
    if (m.get(n) > 0) return;
    var kids = el.children;
    if (!kids.length) {
      out.push(el);
      return;
    }
    var degisen = false,
      ayni = false;
    for (var i = 0; i < kids.length; i++) {
      if (m.get(norm(kids[i].outerHTML)) > 0) ayni = true;
      else degisen = true;
    }
    if (ayni && degisen) {
      for (var j = 0; j < kids.length; j++) yeniler(kids[j], m, out);
    } else if (ayni) {
      return;
    } else out.push(el);
  }

  /* Sınıflar kartı (sınıf detay ekranı) ve Özel Ders → Öğrenciler/Takvim sekmesi: sayfa girişindeki sıralı gelişle açılır */
  var OZ = -1e9;
  document.addEventListener(
    'click',
    function (ev) {
      if (!ev.isTrusted) return;
      var t = ev.target && ev.target.closest ? ev.target.closest('[onclick*="ozelSekme"]') : null;
      if (t) OZ = performance.now();
    },
    true
  );
  /** @param {string} ad @param {Function} bul @param {Function} kosul */
  function sar2(ad, bul, kosul) {
    var o = window[ad];
    if (typeof o !== 'function') return;
    sarmala(
      ad,
      (/** @type {Function} */ o) =>
        function () {
          var r = o.apply(this, arguments);
          try {
            if (__sgSirali && (!kosul || kosul())) {
              var el = bul.apply(this, arguments);
              if (el)
                requestAnimationFrame(function () {
                  __sgSirali(el);
                });
            }
          } catch (e) {}
          return r;
        }
    );
  }
  sar2(
    'openSinifDetay',
    function () {
      return document.getElementById('pg-sinif-detay');
    },
    function () {
      return !__vtGecis && !(MASAUSTU && MASAUSTU() && PAGE === 'siniflar');
    }
  ); /* __vtGecis: kart→detay dönüşümü zaten giriş animasyonu; ikinci giriş, görünen listeyi gizleyip yeniden getiriyordu */
  sar2(
    'ozelSekme',
    function (/** @type {unknown} */ k) {
      return document.getElementById(k === 'takvim' ? 'ozel-takvim-blok' : 'ozel-list');
    },
    function () {
      return performance.now() - OZ < 500;
    }
  );
  var D = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
  if (!D || !D.set) return;
  Object.defineProperty(Element.prototype, 'innerHTML', {
    configurable: true,
    enumerable: D.enumerable,
    get: D.get,
    set: function (v) {
      var c = this,
        izle = sicak() && c.closest && c.closest('.page') && !c.closest('.modal,.sheet,.sheet-overlay');
      var m = null,
        h0 = 0;
      if (izle) {
        try {
          if (D.get.call(c).length > 200) {
            m = sayac(c);
            h0 = c.getBoundingClientRect().height;
          }
        } catch (e) {
          m = null;
        }
      }
      D.set.call(c, v);
      if (m && c.getBoundingClientRect().height < h0 - 8)
        m =
          null; /* liste kısaldı = kart KAPANDI: açılış animasyonu ve ona kaydırma yok (üstteki açık karta sıçrıyordu) */
      if (m) {
        try {
          var out = [],
            k = c.children;
          for (var i = 0; i < k.length; i++) yeniler(k[i], m, out);
          /* yalnızca dokunulan kart canlanır; baştan çizilen listede önceden açık olan kartlar 'yeni' sanılmasın */
          var bs = TIKOC
            ? [].slice.call(c.querySelectorAll('[onclick]')).filter(function (x) {
                return x.getAttribute('onclick') === TIKOC;
              })[0]
            : null;
          if (bs && bs.parentElement) {
            var oz = out.filter(function (o) {
              return bs.parentElement.contains(o) || o.contains(bs);
            });
            /* EN/RU'da başlığın çevirisi sonradan yazıldığı için kartın tamamı 'yeni' sayılıyordu: dokunulan başlık yerinde kalır, altındakiler açılır */
            oz = oz.flatMap(function (o) {
              return o !== bs && o.contains(bs)
                ? [].slice.call(bs.parentElement.children, [].indexOf.call(bs.parentElement.children, bs) + 1)
                : [o];
            });
            if (oz.length) out = oz;
          }
          if (out.length && out.length <= 8) ac(out);
        } catch (e) {}
      }
    }
  });
}
