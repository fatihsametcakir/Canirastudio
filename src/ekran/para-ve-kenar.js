export let __kfGen;

/* premium görünüm: (3) ₺ küçük, (4) kenarda solma */

let RX = /^([^₺]*?[\d])(\s*)₺(\s*)$/;
/** @param {HTMLElement} el */
export function paraSusle(el) {
  if (!el || el.children.length) return;
  var m = RX.exec(el.textContent);
  if (!m) return;
  var d = document.createTextNode(m[1] + m[2]),
    b = document.createElement('span');
  b.className = 'para-b' + ((parseFloat(getComputedStyle(el).fontSize) || 0) < 20 ? ' para-k' : '');
  b.textContent = '₺';
  el.textContent = '';
  el.appendChild(d);
  el.appendChild(b);
}
function paraTara() {
  document.querySelectorAll('.stat-val,.stat-val *,#pg-anasayfa .tek-satir-sigdir').forEach(function (e) {
    if (e.children.length || e.querySelector('.para-b')) return;
    if (!/₺/.test(e.textContent) || e.textContent.length > 20) return;
    var fs = parseFloat(getComputedStyle(e).fontSize);
    if (fs >= 20) paraSusle(e);
  });
  /* Raporlar alt sayfaları: tüm tutarlar (14px ve üstü) */
  document
    .querySelectorAll(
      '#pg-aylik-gelir *,#pg-gider-rapor *,#pg-sinif-detaylari *,#pg-gelir-trend *,#pg-gelirgider .stat-val'
    )
    .forEach(function (e) {
      if (e.children.length || e.querySelector('.para-b')) return;
      var t = e.textContent;
      if (t.length > 34 || t.indexOf('₺') < 0) return;
      if (parseFloat(getComputedStyle(e).fontSize) >= 14) paraSusle(e);
    });
}
/** @param {HTMLElement} e */
function kenarGuncelle(e) {
  var l = e.scrollLeft > 2,
    r = e.scrollLeft + e.clientWidth < e.scrollWidth - 2;
  e.classList.toggle('kf-l', l);
  e.classList.toggle('kf-r', r);
}
function kenarTara() {
  document.querySelectorAll('.page.active div,.page.active nav,.overlay.open div').forEach(function (e) {
    if (e.__kfKontrol === e.scrollWidth && e.__kfGen === __kfGen) return;
    e.__kfKontrol = e.scrollWidth;
    e.__kfGen = __kfGen;
    if (e.scrollWidth <= e.clientWidth + 2) {
      if (e.classList.contains('kf')) {
        e.classList.remove('kf', 'kf-l', 'kf-r');
      }
      return;
    }
    var cs = getComputedStyle(e);
    if (cs.overflowX !== 'auto' && cs.overflowX !== 'scroll') return;
    if (parseFloat(cs.borderLeftWidth) > 0 || parseFloat(cs.borderTopWidth) > 0) return;
    var bg = cs.backgroundColor;
    if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') return;
    if (cs.backgroundImage && cs.backgroundImage !== 'none') return;
    if (e.classList.contains('yatay-kaydirma-alani')) return; // çerçeveli takvim kutusu
    e.classList.add('kf');
    kenarGuncelle(e);
    if (!e.__kfDin) {
      e.__kfDin = 1;
      e.addEventListener(
        'scroll',
        function () {
          kenarGuncelle(e);
        },
        { passive: true }
      );
    }
  });
}
let zt = 0;
function zamanla() {
  if (zt) return;
  zt = setTimeout(function () {
    zt = 0;
    try {
      paraTara();
    } catch (x) {}
    try {
      kenarTara();
    } catch (x) {
      if (window.console) console.warn('kenarTara', x);
    }
  }, 180);
}

export function baslat() {
  __kfGen = 0;
  /* ₺ küçültme ekran çizilmeden HEMEN (gözlemci anında, boyamadan önce) yapılır; önceden 180 ms beklediği için ay değiştirirken ₺ bir an büyük görünüyordu */
  new MutationObserver(function () {
    try {
      paraTara();
    } catch (x) {}
    zamanla();
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
  window.addEventListener('resize', function () {
    __kfGen++;
    zamanla();
  });
  window.addEventListener('load', function () {
    setTimeout(zamanla, 600);
  });
}
