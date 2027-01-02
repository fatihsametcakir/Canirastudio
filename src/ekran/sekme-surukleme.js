import { PAGE } from '../cekirdek/durum.js';

// Parmakla sayfa kaydırma. (Fatih 31 Aralık 12:45)
export let __swGecis;

export function baslat() {
  try {
    var AZ = false;
    try {
      AZ = matchMedia('(prefers-reduced-motion:reduce)').matches;
    } catch (e) {}
    var app = document.querySelector('.app');
    if (!app) return;
    var ANA = ['anasayfa', 'ogrenciler', 'siniflar', 'takvim', 'yoklama', 'odemeler', 'gelirgider', 'ozel'];
    var bx = 0,
      by = 0,
      bt = 0,
      durum = 0,
      dx = 0,
      cur = null,
      kom = null,
      komBtn = null,
      komYon = 0,
      W = 360,
      top0 = 0,
      izler = [];
    function navlar() {
      return [].slice.call(document.querySelectorAll('.nav-item')).filter(function (b) {
        return (
          !b.classList.contains('yetki-gizli') &&
          b.offsetParent !== null &&
          /goTo\(/.test(b.getAttribute('onclick') || '')
        );
      });
    }
    /** @param {HTMLElement} b */
    function sayfaAdi(b) {
      var m = /goTo\('([^']+)'/.exec(b.getAttribute('onclick') || '');
      return m ? m[1] : null;
    }
    /** @param {HTMLElement} el */
    function yatayKay(el) {
      for (; el && el !== app && el.nodeType === 1; el = el.parentElement) {
        if (el.scrollWidth > el.clientWidth + 2) {
          var o = getComputedStyle(el).overflowX;
          if (o === 'auto' || o === 'scroll') return true;
        }
      }
      return false;
    }
    /** @param {number} yon */
    function komsuKur(yon) {
      if (kom) {
        kom.classList.remove('sw-komsu');
        kom.style.cssText = kom.__swCss || '';
        kom = null;
      }
      var n = navlar(),
        i = n.findIndex(function (b) {
          return b.classList.contains('active');
        });
      komYon = yon;
      if (i < 0) return;
      var j = yon < 0 ? (i + 1) % n.length : (i - 1 + n.length) % n.length,
        ad = sayfaAdi(n[j]);
      if (!ad) return;
      var pg = document.getElementById('pg-' + ad);
      if (!pg || pg === cur) return;
      komBtn = n[j];
      kom = pg;
      kom.__swCss = kom.getAttribute('style') || '';
      var r = cur.getBoundingClientRect();
      kom.classList.add('sw-komsu');
      kom.style.left = r.left + 'px';
      kom.style.width = r.width + 'px';
      kom.style.top = top0 + 'px';
      kom.style.height = Math.max(0, innerHeight - top0) + 'px';
    }
    /* Odak geçişi (depth / focus pull): giden sayfa küçülüp bulanıklaşır ve solar, gelen sayfa bulanıktan nete, küçükten tam boya gelir */
    /* Sayfanın stiline yazılmaz: hareket durdurulmuş animasyondur, parmak yalnız ilerlemesini değiştirir (scrubbed animation). Eskiden her
       parmak hareketinde sayfadaki bütün öğelerin stili yeniden hesaplanıyordu. Bırakınca kalan yolu grafik işlemcisi kendi oynar */
    var anm = [];
    /** @param {number} k @param {number} x */
    function hal(k, x) {
      var e = AZ ? 0 : Math.min(1, Math.abs(x) / W);
      return k
        ? {
            transform: 'translateX(' + (x + (komYon < 0 ? W : -W)) + 'px) scale(' + (AZ ? 1 : 0.93 + 0.07 * e) + ')',
            opacity: AZ ? 1 : 0.35 + 0.65 * e
          }
        : { transform: 'translateX(' + x + 'px) scale(' + (1 - 0.07 * e) + ')', opacity: 1 - 0.45 * e };
    }
    /* Bulanıklık ayrı animasyondur: tarayıcı onu grafik işlemcisine tek başına vermez, aynı animasyonda dursa kayma da ana işlemcide kalırdı */
    /** @param {number} k @param {number} x */
    function bulanik(k, x) {
      var e = Math.min(1, Math.abs(x) / W);
      return { filter: 'blur(' + (k ? 5 * (1 - e) : 4 * e) + 'px)' };
    }
    /** @param {number} a @param {number} b @param {any} z */
    function oynat(a, b, z) {
      [cur, kom].forEach(function (p, k) {
        if (!p) return;
        anm.push(p.animate([hal(k, a), hal(k, b)], z));
        if (!AZ) anm.push(p.animate([bulanik(k, a), bulanik(k, b)], z));
      });
    }
    function anmBitir() {
      anm.forEach(function (a) {
        a.cancel();
      });
      anm = [];
    }
    function anmKur() {
      anmBitir();
      oynat(0, komYon * W, { duration: 1000, fill: 'both' });
      anm.forEach(function (a) {
        a.pause();
      });
    }
    function yerles() {
      var t = Math.min(1, (dx * komYon) / W) * 1000;
      anm.forEach(function (a) {
        a.currentTime = Math.max(0, t);
      });
    }
    function temizle() {
      anmBitir();
      if (cur) {
        cur.classList.remove('sw-surukleniyor');
      }
      if (kom) {
        kom.classList.remove('sw-komsu');
        kom.style.cssText = kom.__swCss || '';
      }
      document.documentElement.classList.remove('sw-aktif');
      cur = null;
      kom = null;
      komBtn = null;
      durum = 0;
    }
    document.addEventListener(
      'touchstart',
      function (e) {
        durum = 0;
        if (e.touches.length !== 1) return;
        var t = e.touches[0];
        W = innerWidth || 360;
        if (t.clientX < 14 || t.clientX > W - 14) return;
        if (document.querySelector('.overlay.open,.drawer-overlay.open,#veri-kontrol[style*="block"]')) return;
        if (typeof PAGE === 'undefined' || ANA.indexOf(PAGE) < 0) return;
        if (!app.contains(e.target) || (e.target.closest && e.target.closest('.bottom-nav'))) return;
        var el = e.target;
        if (
          el.closest &&
          el.closest(
            'input:not([type=button]),textarea,select,[contenteditable="true"],canvas,.hafta-gunler,.sg-r2,#yk-ust-tab,.takvim-mod-row,.gelir-chart-wrap,.yatay-kaydirma-alani,.grp-seg,.sg-seg,[class*="seg"]'
          )
        )
          return;
        if (yatayKay(el)) return;
        bx = t.clientX;
        by = t.clientY;
        bt = Date.now();
        dx = 0;
        durum = 1;
        izler = [[bt, bx]];
      },
      { passive: true, capture: true }
    );
    document.addEventListener(
      'touchmove',
      function (e) {
        if (!durum) return;
        var t = e.touches[0];
        if (!t || e.touches.length !== 1) {
          if (durum === 2) {
            geriAl();
          }
          durum = 0;
          return;
        }
        var x = t.clientX - bx,
          y = t.clientY - by;
        if (durum === 1) {
          if (Math.abs(y) > 10 && Math.abs(y) > Math.abs(x)) {
            durum = 0;
            return;
          }
          if (Math.abs(x) > 12 && Math.abs(x) > Math.abs(y) * 1.2) {
            cur = document.querySelector('.page.active');
            if (!cur) {
              durum = 0;
              return;
            }
            var r = cur.getBoundingClientRect();
            top0 = Math.max(0, r.top + (window.scrollY || 0));
            document.documentElement.classList.add('sw-aktif');
            cur.classList.add('sw-surukleniyor');
            durum = 2;
            var x0 = x;
            bx = t.clientX;
            x = 0;
            komsuKur(x0 < 0 ? -1 : 1);
          } else return;
        }
        if (durum === 2) {
          if (e.cancelable) e.preventDefault();
          dx = x;
          izler.push([Date.now(), t.clientX]);
          if (izler.length > 6) izler.shift();
          var yon = dx < 0 ? -1 : 1;
          if ((dx !== 0 && yon !== komYon) || !anm.length) {
            if (yon !== komYon || !kom) komsuKur(yon);
            anmKur();
          }
          yerles();
        }
      },
      { passive: false, capture: true }
    );
    function hiz() {
      if (izler.length < 2) return 0;
      var a = izler[0],
        b = izler[izler.length - 1],
        dt = Math.max(1, b[0] - a[0]);
      if (Date.now() - b[0] > 90) return 0;
      return (b[1] - a[1]) / dt;
    }
    /** @param {number} hedef @param {number} sure @param {Function} bitti */
    function anim(hedef, sure, bitti) {
      var eski = anm;
      anm = [];
      oynat(dx, hedef, { duration: sure, easing: 'cubic-bezier(.22,.8,.3,1)', fill: 'both' });
      eski.forEach(function (a) {
        a.cancel();
      });
      dx = hedef;
      var tamam = false,
        f = function () {
          if (tamam) return;
          tamam = true;
          bitti();
        };
      setTimeout(f, sure + 40);
    }
    function geriAl() {
      if (!cur) return temizle();
      anim(0, AZ ? 0 : 240, temizle);
    }
    document.addEventListener(
      'touchend',
      function (e) {
        if (durum !== 2) {
          durum = 0;
          return;
        }
        e.stopPropagation(); /* eski kaydırma geçişi ikinci kez çalışmasın */
        durum = 3;
        var v = hiz(),
          gec =
            kom && komBtn && (Math.abs(dx) > W * 0.3 || (Math.abs(v) > 0.45 && v < 0 === dx < 0 && Math.abs(dx) > 24));
        if (!gec) {
          geriAl();
          return;
        }
        var btn = komBtn,
          sure = AZ ? 0 : Math.max(140, Math.min(300, (W - Math.abs(dx)) / Math.max(0.9, Math.abs(v))));
        anim(dx < 0 ? -W : W, sure, function () {
          var h = document.documentElement;
          h.classList.add('sw-anim-yok');
          __swGecis = true;
          var k = kom;
          anmBitir();
          if (cur) {
            cur.classList.remove('sw-surukleniyor');
          }
          try {
            btn.click();
          } catch (x) {}
          if (k) {
            k.classList.remove('sw-komsu');
            k.style.cssText = k.__swCss || '';
          }
          cur = null;
          kom = null;
          komBtn = null;
          durum = 0;
          h.classList.remove('sw-aktif');
          setTimeout(function () {
            __swGecis = false;
            h.classList.remove('sw-anim-yok');
          }, 60);
        });
      },
      { passive: true, capture: true }
    );
    document.addEventListener(
      'touchcancel',
      function () {
        if (durum === 2) geriAl();
        else durum = 0;
      },
      { passive: true, capture: true }
    );
  } catch (e) {}
}
