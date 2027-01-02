import { sarmala } from '../cekirdek/ekler.js';

export function baslat() {
  var raf = 0,
    H = 16,
    son = '';
  function guncelle() {
    raf = 0;
    var e = document.getElementById('topbarSub');
    if (!e) return;
    var ana = document.getElementById('pg-anasayfa');
    var aktif = !!(ana && ana.classList.contains('active'));
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    var f = aktif ? Math.max(0, Math.min(1, 1 - y / 40)) : 0;
    e.style.maxHeight = (H * f).toFixed(1) + 'px';
    e.style.marginTop = (2 * f).toFixed(1) + 'px';
    e.style.opacity = String(f);
  }
  function iste() {
    if (!raf) raf = requestAnimationFrame(guncelle);
  }
  function gecis() {
    var e = document.getElementById('topbarSub');
    if (!e) return;
    e.classList.add('ka-gec');
    setTimeout(function () {
      e.classList.remove('ka-gec');
    }, 300);
  }
  window.addEventListener('scroll', iste, { passive: true });
  window.addEventListener('resize', iste, { passive: true });

  sarmala(
    'showPage',
    (/** @type {Function} */ sp) =>
      function () {
        var r = sp.apply(this, arguments);
        gecis();
        guncelle();
        iste();
        return r;
      }
  );
  // Sayfa değişimini sınıf değişiminden yakala (goTo/showPage hangi yoldan çağrılırsa çağrılsın)
  try {
    var mo = new MutationObserver(function () {
      gecis();
      guncelle();
      iste();
    });
    document.querySelectorAll('.page').forEach(function (pg) {
      mo.observe(pg, { attributes: true, attributeFilter: ['class'] });
    });
  } catch (e) {}
  guncelle();
  setTimeout(guncelle, 600);
  setTimeout(guncelle, 2000);
}
