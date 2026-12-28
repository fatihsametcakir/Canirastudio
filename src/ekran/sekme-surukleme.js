import { PAGE } from '../cekirdek/durum.js';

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
    function sayfaAdi(b) {
      var m = /goTo\('([^']+)'/.exec(b.getAttribute('onclick') || '');
      return m ? m[1] : null;
    }
    function yatayKay(el) {
      for (; el && el !== app && el.nodeType === 1; el = el.parentElement) {
        if (el.scrollWidth > el.clientWidth + 2) {
          var o = getComputedStyle(el).overflowX;
          if (o === 'auto' || o === 'scroll') return true;
        }
      }
      return false;
    }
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
      if (i < 0) return;
      var j = yon < 0 ? (i + 1) % n.length : (i - 1 + n.length) % n.length,
        ad = sayfaAdi(n[j]);
      if (!ad) return;
      var pg = document.getElementById('pg-' + ad);
      if (!pg || pg === cur) return;
      komBtn = n[j];
      komYon = yon;
      kom = pg;
      kom.__swCss = kom.getAttribute('style') || '';
      var r = cur.getBoundingClientRect();
      kom.classList.add('sw-komsu');
      kom.style.left = r.left + 'px';
      kom.style.width = r.width + 'px';
      kom.style.top = top0 + 'px';
      kom.style.height = Math.max(0, innerHeight - top0) + 'px';
      kom.style.transform = 'translateX(' + (yon < 0 ? W : -W) + 'px)';
    }
    /* Odak geçişi (depth / focus pull): giden sayfa küçülüp bulanıklaşır ve solar, gelen sayfa bulanıktan nete, küçükten tam boya gelir */
    function yerles() {
      var q = Math.min(1, Math.abs(dx) / W),
        e = AZ ? 0 : q;
      cur.style.transform = 'translateX(' + dx + 'px) scale(' + (1 - 0.07 * e) + ')';
      cur.style.filter = e > 0.01 ? 'blur(' + (4 * e).toFixed(2) + 'px)' : '';
      cur.style.opacity = String(1 - 0.45 * e);
      if (kom) {
        kom.style.transform = 'translateX(' + (dx + (komYon < 0 ? W : -W)) + 'px) scale(' + (0.93 + 0.07 * e) + ')';
        kom.style.filter = 1 - e > 0.01 ? 'blur(' + (5 * (1 - e)).toFixed(2) + 'px)' : '';
        kom.style.opacity = String(0.35 + 0.65 * e);
      }
    }
    function temizle() {
      if (cur) {
        cur.classList.remove('sw-surukleniyor');
        cur.style.transform = '';
        cur.style.transition = '';
        cur.style.filter = '';
        cur.style.opacity = '';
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
            cur.style.transition = 'none';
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
          if (dx !== 0 && yon !== komYon) komsuKur(yon);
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
    function anim(hedef, sure, bitti) {
      var c = sure + 'ms cubic-bezier(.22,.8,.3,1)',
        tr = 'transform ' + c + ',filter ' + c + ',opacity ' + c;
      cur.style.transition = tr;
      if (kom) kom.style.transition = tr;
      void cur.offsetWidth;
      dx = hedef;
      yerles();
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
          if (cur) {
            cur.classList.remove('sw-surukleniyor');
            cur.style.transform = '';
            cur.style.transition = '';
            cur.style.filter = '';
            cur.style.opacity = '';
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
