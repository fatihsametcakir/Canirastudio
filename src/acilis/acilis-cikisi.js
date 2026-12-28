setTimeout(function () {
  var e = document.getElementById('splash');
  if (!e) return;
  try {
    var m = e.querySelector('.sp-mark').getBoundingClientRect();
    e.style.transformOrigin = m.left + m.width / 2 + 'px ' + (m.top + m.height / 2) + 'px';
  } catch (x) {}
  e.classList.add('out');
  setTimeout(function () {
    e.remove();
  }, 900);
}, 2200);
/* Açılış toplam ~3 sn: tüm splash animasyonları hızlandırılır */
(function () {
  var R = 1.75,
    n = 0,
    iv = setInterval(function () {
      try {
        document.getAnimations().forEach(function (a) {
          var t = a.effect && a.effect.target;
          if (t && t.closest && t.closest('#splash') && a.playbackRate !== R) a.playbackRate = R;
        });
      } catch (x) {}
      if (++n > 40) clearInterval(iv);
    }, 50);
})();
