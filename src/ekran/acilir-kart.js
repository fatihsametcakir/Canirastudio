import { sarmala } from '../cekirdek/ekler.js';
import { PAGE } from '../cekirdek/durum.js';
import { __vtGecis } from './ortak-oge-gecisi.js';
import { __sgSirali } from './sirali-giris.js';
import { MASAUSTU } from '../ortak/masaustu.js';

export let __kartUste;

export function baslat() {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!Element.prototype.animate) return;
  var CHEV = '[class*="chev"],[id*="chev"]',
    ACN = 0,
    BM0 = '',
    BMK = false,
    BMT = 0,
    TIK = -1e9,
    TIKOC = '',
    SURE = 340,
    ADIM = 38,
    PENCERE = 700,
    YT = 0,
    YDUR = false;
  function bmBirak() {
    clearTimeout(BMT);
    ACN = 0;
    if (BMK) {
      BMK = false;
      document.body.style.minHeight = BM0;
    }
  }
  ['touchstart', 'wheel', 'mousedown', 'keydown'].forEach(function (n) {
    window.addEventListener(
      n,
      function () {
        YDUR = true;
      },
      { passive: true, capture: true }
    );
  }); /* kullanıcı dokununca/kaydırınca otomatik kaydırma durur */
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
  function norm(h) {
    return h
      .replace(/(class="[^"]*?)\s*\b(open|acik|aktif)\b/g, '$1')
      .replace(/transform:\s*rotate\([^)]*\);?/g, '')
      .replace(/\s+"/g, '"');
  }
  function pxd(v) {
    return parseFloat(v) || 0;
  }
  /* Açılan kartın başlığı ekranın en üstüne (üst çubuğun hemen altına) gelir: sayfa yumuşakça kayar (scroll into view / scroll-to-top-of-card) */
  var YUK = -1;
  function baslik(el) {
    for (var p = el.previousElementSibling; p; p = p.previousElementSibling) {
      if (p.getBoundingClientRect().height > 8) return p;
    }
    return el.parentElement;
  }
  function yukari(el) {
    if (YUK === TIK || el.closest('#drawer') || !el.closest('.page')) return;
    var h = baslik(el);
    if (!h) return;
    YUK = TIK;
    ustAl(h);
  }
  /* h öğesini üst çubuğun hemen altına getirir; hedef kutu büyürken her karede yeniden hesaplanır (scroll tracking) */
  function ustAl(h) {
    var tb = document.querySelector('.topbar'),
      off = (tb ? tb.getBoundingClientRect().bottom : 60) + 8;
    var sc = document.scrollingElement || document.documentElement;
    var y0 = sc.scrollTop,
      ist = y0 + h.getBoundingClientRect().top - off;
    if (Math.abs(ist - y0) < 4) return;
    /* hedef kutu büyüdükçe değişir (sayfanın altındaki grup önce kısa sayfada kıstırılıyordu): her karede yeniden hesaplanır (scroll tracking) */
    var my = ++YT,
      t0 = performance.now(),
      DUR = 420,
      SON = 1000;
    YDUR = false;
    function adim(t) {
      if (YDUR || my !== YT || !h.isConnected) return;
      var dt = t - t0,
        q = Math.min(1, dt / DUR),
        e = 1 - Math.pow(1 - q, 3);
      var mx = Math.max(0, Math.max(sc.scrollHeight, pxd(document.body.style.minHeight)) - innerHeight);
      var hd = Math.max(0, Math.min(sc.scrollTop + h.getBoundingClientRect().top - off, mx));
      if (q < 1) hd = y0 + (hd - y0) * e;
      try {
        window.scrollTo({ top: hd, left: 0, behavior: 'instant' });
      } catch (x) {
        window.scrollTo(0, hd);
      }
      if (dt < SON) requestAnimationFrame(adim);
    }
    requestAnimationFrame(adim);
  }
  __kartUste = function (h) {
    if (!h) return;
    YUK = TIK;
    ustAl(h);
  }; /* dışarıdan çağrı (örn. Öğrenciler sınıf grupları): aynı tıklamada otomatik yukari() bir daha çalışmaz */
  function ac(el) {
    if (!el || el.__acAnim || !el.isConnected) return;
    if (el.matches && el.matches(CHEV)) return;
    var r = el.getBoundingClientRect(),
      h = r.height;
    if (h < 24 || r.width < 40) return;
    for (var p = el.parentElement; p; p = p.parentElement) {
      if (p.__acAnim) return;
    }
    var cs = getComputedStyle(el),
      pt = pxd(cs.paddingTop),
      pb = pxd(cs.paddingBottom);
    var hedef = cs.boxSizing === 'border-box' ? h : h - pt - pb;
    var eski = el.style.overflow;
    el.style.overflow = 'hidden';
    el.__acAnim = true;
    /* sayfa en alttayken kutu 0'dan başlayınca sayfa kısalıp kaydırma yukarı kaçmasın: açılış boyunca sayfa yüksekliği sabit tutulur */
    var sc = document.scrollingElement || document.documentElement,
      sh = sc.scrollHeight;
    if (!BMK) {
      BM0 = document.body.style.minHeight;
      BMK = true;
    }
    document.body.style.minHeight = sh + 'px';
    ACN++;
    clearTimeout(BMT);
    BMT = setTimeout(
      bmBirak,
      1400
    ); /* özgün değer yalnızca ilk kilitte alınır; animasyon bitmese/iptal olsa bile en geç 1,4 sn'de kilit kalkar (sayfa altında fazladan boşluk kalıyordu) */
    var kf0 = { height: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0 },
      kf1 = { height: hedef + 'px', paddingTop: pt + 'px', paddingBottom: pb + 'px', opacity: 1 };
    yukari(el);
    var a = el.animate([kf0, kf1], { duration: SURE, easing: 'cubic-bezier(.22,.8,.2,1)' });
    var bitti = function () {
      el.style.overflow = eski;
      el.__acAnim = false;
      if (--ACN <= 0) bmBirak();
    };
    a.onfinish = bitti;
    a.oncancel = bitti;
    var kids = [].slice.call(el.children);
    for (var d = 0; d < 3 && kids.length === 1 && kids[0].children.length; d++) kids = [].slice.call(kids[0].children);
    kids.slice(0, 14).forEach(function (k, i) {
      try {
        k.animate(
          [
            { opacity: 0, transform: 'translateY(-8px)' },
            { opacity: 1, transform: 'none' }
          ],
          { duration: 260, delay: 50 + i * ADIM, easing: 'cubic-bezier(.22,.8,.2,1)', fill: 'backwards' }
        );
      } catch (e) {}
    });
  }
  /* (1) display / class ile açılanlar */
  new MutationObserver(function (list) {
    list.forEach(function (r) {
      var t = r.target;
      if (!t || t.nodeType !== 1 || !t.closest) return;
      var acc = t.classList.contains('acc-body'); /* hamburger menü bölümleri her zaman canlanır */
      if (!acc && (!sicak() || !t.closest('.page'))) return;
      var eski = r.oldValue || '',
        acildi = false;
      if (r.attributeName === 'style') acildi = /display\s*:\s*none/.test(eski) && t.style.display !== 'none';
      else if (r.attributeName === 'class') acildi = !/(^|\s)open(\s|$)/.test(eski) && t.classList.contains('open');
      if (acildi) ac(t);
    });
  }).observe(document.body, {
    attributes: true,
    attributeFilter: ['style', 'class'],
    attributeOldValue: true,
    subtree: true
  });
  /* (2) tıklamayla baştan çizilen listeler: yalnızca yeni eklenen bloklar */
  function sayac(c) {
    var m = new Map();
    var l = c.querySelectorAll('*');
    for (var i = 0; i < l.length; i++) {
      var k = norm(l[i].outerHTML);
      m.set(k, (m.get(k) || 0) + 1);
    }
    return m;
  }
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
  function sar2(ad, bul, kosul) {
    var o = window[ad];
    if (typeof o !== 'function') return;
    sarmala(
      ad,
      o =>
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
    function (k) {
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
            if (oz.length) out = oz;
          }
          if (out.length && out.length <= 8)
            requestAnimationFrame(function () {
              out.forEach(ac);
            });
        } catch (e) {}
      }
    }
  });
}
