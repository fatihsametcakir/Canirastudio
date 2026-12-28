/* Taçların üstüne tepeden spot ışığı */
(function () {
  try {
    var sp = document.getElementById('splash'),
      host = sp && sp.querySelector('.sp-taclar');
    if (!host) return;
    var a = document.createElement('div'),
      b = document.createElement('div');
    [a, b].forEach(function (e) {
      e.className = 'sp-spot';
      e.innerHTML = '<i class="o"><em></em></i><i class="n"><em></em></i><b></b>';
      sp.appendChild(e);
    });
    function yerles() {
      var cx = innerWidth / 2,
        gap = 85,
        ty = (innerHeight < 760 ? 60 : 84) + 58,
        w = 170,
        ox = -18,
        oy = -18,
        vw = Math.min(innerWidth, 480),
        sl = cx - vw / 2;
      [
        [a, sl + ox, -gap],
        [b, sl + vw - ox, gap]
      ].forEach(function (p) {
        var e = p[0],
          sx = p[1],
          tx = cx + p[2],
          dx = tx - sx,
          dy = ty - oy,
          L = Math.sqrt(dx * dx + dy * dy),
          ang = (-Math.atan2(dx, dy) * 180) / Math.PI;
        e.style.width = w + 'px';
        e.style.height = L + 'px';
        e.style.left = sx - w / 2 + 'px';
        e.style.top = oy + 'px';
        e.style.transformOrigin = '50% 0';
        e.style.transform = 'rotate(' + ang + 'deg)';
      });
    }
    yerles();
    [300, 900, 1500].forEach(function (t) {
      setTimeout(yerles, t);
    });
    window.addEventListener('resize', yerles);
  } catch (e) {}
})();
