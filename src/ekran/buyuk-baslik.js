import { sarmala } from '../cekirdek/ekler.js';

export function baslat() {
  var SAYFALAR = ['anasayfa', 'ogrenciler', 'siniflar', 'ozel', 'odemeler', 'gelirgider'];
  var yigin = null,
    mini = null,
    marka = null,
    raf = 0;
  function kur() {
    if (yigin) return true;
    marka = document.querySelector('#topbar-brand .topbar-title');
    if (!marka || !marka.parentNode) return false;
    yigin = document.createElement('span');
    yigin.className = 'bb-yigin';
    marka.parentNode.insertBefore(yigin, marka);
    yigin.appendChild(marka);
    mini = document.createElement('div');
    mini.className = 'bb-mini';
    mini.setAttribute('aria-hidden', 'true');
    yigin.appendChild(mini);
    return true;
  }
  /** @param {string} p */
  function metin(p) {
    var e = document.getElementById('navlbl-' + p);
    return e ? (e.textContent || '').trim() : '';
  }
  function baslikEkle() {
    SAYFALAR.forEach(function (p) {
      var pg = document.getElementById('pg-' + p);
      if (!pg) return;
      var b = null;
      for (var i = 0; i < pg.children.length; i++) {
        if (pg.children[i].classList.contains('bb-baslik')) {
          b = pg.children[i];
          break;
        }
      }
      var m = metin(p);
      if (!b) {
        b = document.createElement('div');
        b.className = 'bb-baslik';
        b.setAttribute('role', 'heading');
        b.setAttribute('aria-level', '1');
        pg.insertBefore(b, pg.firstChild);
      } else if (pg.firstChild !== b) {
        pg.insertBefore(b, pg.firstChild);
      }
      if (m && b.textContent !== m) b.textContent = m;
    });
  }
  function guncelle() {
    raf = 0;
    if (!kur()) return;
    var aktif = document.querySelector('.page.active>.bb-baslik');
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    if (!aktif) {
      marka.style.opacity = '';
      marka.style.transform = '';
      mini.style.opacity = '0';
      return;
    }
    var p = Math.max(0, Math.min(1, y / 44));
    aktif.style.opacity = String(1 - p);
    aktif.style.transform =
      p > 0 ? 'translateY(' + (-p * 8).toFixed(1) + 'px) scale(' + (1 - 0.2 * p).toFixed(3) + ')' : '';
    var m = aktif.textContent;
    if (mini.textContent !== m) mini.textContent = m;
    mini.style.opacity = String(p);
    mini.style.transform = p < 1 ? 'translateY(' + ((1 - p) * 7).toFixed(1) + 'px)' : '';
    marka.style.opacity = String(1 - p);
    marka.style.transform = p > 0 ? 'translateY(' + (-p * 7).toFixed(1) + 'px)' : '';
  }
  function iste() {
    if (!raf) raf = requestAnimationFrame(guncelle);
  }
  window.addEventListener('scroll', iste, { passive: true });
  window.addEventListener('resize', iste, { passive: true });
  function hepsi() {
    try {
      baslikEkle();
    } catch (e) {}
    iste();
  }

  sarmala(
    'showPage',
    (/** @type {Function} */ sp) =>
      function () {
        var r = sp.apply(this, arguments);
        hepsi();
        return r;
      }
  );
  // Dil değişince / sayfa içeriği yeniden çizilince başlık metni ve yeri korunur
  try {
    var mo = new MutationObserver(function () {
      hepsi();
    });
    SAYFALAR.forEach(function (p) {
      var pg = document.getElementById('pg-' + p);
      if (pg) mo.observe(pg, { childList: true });
    });
    document.querySelectorAll('.nav-label').forEach(function (e) {
      mo.observe(e, { childList: true, characterData: true, subtree: true });
    });
  } catch (e) {}
  hepsi();
  setTimeout(hepsi, 600);
  setTimeout(hepsi, 2000);
}
