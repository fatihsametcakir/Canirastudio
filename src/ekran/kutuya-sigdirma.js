export let __sigdirHepsi;

/* Kutulara sığdırma: gerçek yazı tipiyle ölçüp, yazı kutuya sığana kadar küçültür.
   Kıpırdama olmasın diye: yalnız metin/genişlik gerçekten değişince yeniden hesaplar, aksi halde dokunmaz. */

let bekle = false,
  SEC = 'select.tema-sel', // yalnız seçiciler: düğmelerin puntosu dil sığdırıcısının (iki betik aynı puntoyu yazınca simgeyi saymayan bu betik yazıyı büyütüyordu)
  cv;
function sigdir(el) {
  try {
    if (!el.offsetWidth) return;
    var sel = el.tagName === 'SELECT';
    var metin = sel ? (el.options[el.selectedIndex] ? el.options[el.selectedIndex].text : '') : el.textContent.trim();
    if (!metin) return;
    var anahtar = metin + '|' + innerWidth;
    if (el.__sg === anahtar) return; // değişmedi: dokunma
    var cs = getComputedStyle(el);
    var pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + (sel ? 0 : 2);
    var avail = el.clientWidth - pad - 2;
    el.style.removeProperty('font-size');
    var cs2 = getComputedStyle(el),
      fs = parseFloat(cs2.fontSize),
      w;
    for (var k = 0; k < 14; k++) {
      cv.font = cs2.fontStyle + ' ' + cs2.fontWeight + ' ' + fs + 'px ' + cs2.fontFamily;
      w = cv.measureText(metin).width + (parseFloat(cs2.letterSpacing) || 0) * metin.length;
      if (w <= avail || fs <= 8.5) break;
      fs -= 0.5;
    }
    fs = Math.round(fs * 2) / 2;
    el.style.setProperty('font-size', fs + 'px', 'important');
    el.__sg = metin + '|' + innerWidth;
  } catch (e) {}
}
function esle() {
  return; // artık iki kutu aynı satırda eşit esnek genişlikte
  var a = document.getElementById('ot-studyo-sel'),
    r = document.getElementById('ot-egitmen-sel');
  if (a && r && r.offsetWidth && Math.abs((parseFloat(a.style.width) || 0) - r.offsetWidth) > 1) {
    a.style.boxSizing = 'border-box';
    a.style.flex = '0 0 auto';
    a.style.minWidth = '0';
    a.style.marginLeft = 'auto';
    a.style.width = r.offsetWidth + 'px';
  }
}
function hepsi() {
  bekle = false;
  document.querySelectorAll(SEC).forEach(sigdir);
  esle();
}
function planla() {
  if (!bekle) {
    bekle = true;
    requestAnimationFrame(hepsi);
  }
}

export function baslat() {
  cv = document.createElement('canvas').getContext('2d');
  __sigdirHepsi = hepsi;
  new MutationObserver(planla).observe(document.body, { subtree: true, childList: true, characterData: true });
  window.addEventListener('resize', planla);
  document.addEventListener('change', planla, true);
  window.addEventListener('load', planla);
  if (document.fonts && document.fonts.ready)
    document.fonts.ready.then(function () {
      document.querySelectorAll(SEC).forEach(function (e) {
        e.__sg = null;
      });
      planla();
    });
  setInterval(planla, 800);
}
