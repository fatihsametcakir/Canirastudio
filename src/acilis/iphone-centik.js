/* iPhone çentik/Dynamic Island algılama: güvenli alan varsa html'ye ios-notch sınıfı eklenir */
(function () {
  try {
    var d = document.createElement('div');
    d.style.cssText =
      'position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)';
    document.documentElement.appendChild(d);
    var cs = getComputedStyle(d);
    var t = parseFloat(cs.paddingTop) || 0,
      b = parseFloat(cs.paddingBottom) || 0;
    d.remove();
    if (t >= 40 || b >= 20) document.documentElement.classList.add('ios-notch');
  } catch (e) {}
})();
