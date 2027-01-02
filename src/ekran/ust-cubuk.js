import { kaymaBitis } from './kart-gpu.js';

// Kaydırınca solan üst çubuk. (Fatih 31 Aralık 12:45)
export function baslat() {
  var E0 = 24,
    E1 = 140,
    raf = 0,
    bekle = [];
  /** @param {number} y */
  function oran(y) {
    return Math.max(0, Math.min(1, 1 - (y - E0) / (E1 - E0)));
  }
  function sure() {
    var k = kaymaBitis - performance.now();
    return k > 90 ? Math.round(k) + 'ms cubic-bezier(.215,.61,.355,1)' : '90ms linear';
  }
  function yenile() {
    raf = 0;
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    vTop = adim(vTop, y, 't');
    uygula2(document.querySelector('.topbar'), vTop);
    ['portal-screen', 'egitmen-screen'].forEach(function (id) {
      var sc = document.getElementById(id);
      if (!sc) return;
      var k = sc.scrollTop || 0;
      var h = sc.querySelector('.portal-header');
      V[id] = adim(V[id] == null ? 1 : V[id], k, id);
      uygula2(h, V[id]);
    });
  }
  var vTop = 1,
    V = {},
    SON = {};
  /** @param {number} v @param {number} y @param {string} an */
  function adim(v, y, an) {
    var son = SON[an];
    SON[an] = y;
    if (y <= E0) return 1;
    if (son == null) return Math.min(v, oran(y));
    var d = y - son;
    return Math.max(0, Math.min(1, v - d / (E1 - E0)));
  }
  /** @param {Oge} el @param {number} v */
  function uygula2(el, v) {
    if (!el) return;
    if (el.__v === v) return;
    el.__v = v;
    /* Kare arasını grafik işlemcisi doldurur (compositor transition): sayfa meşgulken de sıçramaz; kart açılışında sayfayla aynı sürede solar */
    el.style.transition = 'opacity ' + sure() + ',translate ' + sure();
    if (v >= 0.999) {
      el.style.opacity = '';
      el.style.translate = '';
      el.style.pointerEvents = '';
      return;
    }
    el.style.opacity = v.toFixed(3);
    el.style.translate = '0 ' + (-10 * (1 - v)).toFixed(1) + 'px';
    el.style.pointerEvents = v < 0.2 ? 'none' : '';
  }
  function iste() {
    if (!raf) raf = requestAnimationFrame(yenile);
  }
  // Kaydırma olayı kabarcıklanmaz: kaydırılan kutular (portal/eğitmen) için yakalama aşamasında dinle
  document.addEventListener('scroll', iste, { capture: true, passive: true });
  window.addEventListener('resize', iste, { passive: true });
  // Sayfa/sekme/ekran değişimlerinde konum sıfırlanabilir; yeniden hesapla
  try {
    var mo = new MutationObserver(iste);
    document.querySelectorAll('.page').forEach(function (pg) {
      mo.observe(pg, { attributes: true, attributeFilter: ['class'] });
    });
    ['portal-screen', 'egitmen-screen'].forEach(function (id) {
      var e = document.getElementById(id);
      if (e) mo.observe(e, { attributes: true, attributeFilter: ['style', 'class'] });
    });
  } catch (e) {}
  yenile();
  setTimeout(yenile, 600);
}
