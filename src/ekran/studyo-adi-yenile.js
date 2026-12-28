export function baslat() {
  /* Üst çubukta stüdyo adına dokununca sayfa yenilenir */
  var b = document.getElementById('topbar-brand');
  if (!b) return;
  b.style.cursor = 'pointer';
  var mesgul = false;
  b.addEventListener('click', function () {
    if (mesgul || document.querySelector('.overlay.open,.drawer-overlay.open')) return;
    mesgul = true;
    var g = document.getElementById('ptr-gosterge');
    if (!g) {
      g = document.createElement('div');
      g.id = 'ptr-gosterge';
      g.innerHTML = '<span>↻</span>';
      document.body.appendChild(g);
    }
    g.style.transition = 'transform .2s,opacity .2s';
    g.style.opacity = 1;
    g.style.transform = 'translate(-50%,35px)';
    g.classList.add('don');
    try {
      navigator.vibrate && navigator.vibrate(8);
    } catch (_) {}
    var t0 = Date.now();
    (function bekle() {
      var d = document.getElementById('syncDot');
      if (d && d.classList.contains('syncing') && Date.now() - t0 < 4000) {
        setTimeout(bekle, 150);
        return;
      }
      setTimeout(function () {
        location.reload();
      }, 250);
    })();
  });
}
