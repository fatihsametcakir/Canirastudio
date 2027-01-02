/* Temaya uygun açılır liste: select.tema-sel için sistemin kendi seçici penceresi yerine kendi listemiz */

let dd = null,
  aktif = null;
function kapat() {
  if (dd) {
    dd.remove();
    dd = null;
  }
  aktif = null;
}
/** @param {HTMLInputElement} sel */
function ac(sel) {
  if (sel.disabled) return;
  if (aktif === sel) {
    kapat();
    return;
  }
  kapat();
  aktif = sel;
  dd = document.createElement('div');
  dd.className = 'tema-dd';
  dd.setAttribute('role', 'listbox');
  /** @param {HTMLInputElement} o */
  function oge(o) {
    var b = document.createElement('div');
    b.className = 'tema-dd-item' + (o.value === sel.value ? ' sec' : '');
    b.setAttribute('role', 'option');
    b.textContent = o.textContent;
    b.dataset.v = o.value;
    b.addEventListener('click', function (ev) {
      ev.stopPropagation();
      sel.value = o.value;
      kapat();
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    });
    dd.appendChild(b);
  }
  Array.prototype.forEach.call(sel.children, function (c) {
    if (c.tagName === 'OPTGROUP') {
      // grup başlığı (ör. şube adı): tıklanmaz, altındaki seçenekler girintili
      var h = document.createElement('div');
      h.className = 'tema-dd-grup';
      h.textContent = c.label;
      h.setAttribute('role', 'presentation');
      dd.appendChild(h);
      Array.prototype.forEach.call(c.children, oge);
    } else oge(c);
  });
  document.body.appendChild(dd);
  var r = sel.getBoundingClientRect(),
    vh = window.innerHeight,
    vw = window.innerWidth;
  dd.style.minWidth = Math.min(r.width, vw - 16) + 'px';
  dd.style.maxWidth = vw - 16 + 'px';
  var dw = dd.offsetWidth;
  dd.style.left = Math.max(8, Math.min(r.left, vw - dw - 8)) + 'px';
  var altBos = vh - r.bottom - 12,
    ustBos = r.top - 12,
    yukari = altBos < 180 && ustBos > altBos;
  dd.style.maxHeight = Math.max(120, Math.min(yukari ? ustBos : altBos, Math.round(vh * 0.5))) + 'px';
  if (yukari) {
    dd.style.bottom = vh - r.top + 6 + 'px';
  } else {
    dd.style.top = r.bottom + 6 + 'px';
  }
  var se = dd.querySelector('.sec');
  if (se && se.scrollIntoView) se.scrollIntoView({ block: 'nearest' });
}
/** @param {Event} e */
function hedef(e) {
  var t = e.target;
  return t && t.closest ? t.closest('select:not([multiple]):not([data-native])') : null;
}
let sonDokunma = 0,
  ty = 0,
  tx = 0,
  kaydi = false;

export function baslat() {
  document.addEventListener(
    'mousedown',
    function (e) {
      if (hedef(e)) e.preventDefault();
    },
    true
  );
  document.addEventListener(
    'touchstart',
    function (e) {
      var t0 = e.touches && e.touches[0];
      if (t0) {
        ty = t0.clientY;
        tx = t0.clientX;
        kaydi = false;
      }
    },
    { capture: true, passive: true }
  );
  document.addEventListener(
    'touchmove',
    function (e) {
      var t0 = e.touches && e.touches[0];
      if (t0 && (Math.abs(t0.clientY - ty) > 10 || Math.abs(t0.clientX - tx) > 10)) kaydi = true;
    },
    { capture: true, passive: true }
  );
  document.addEventListener(
    'touchend',
    function (e) {
      var s = hedef(e);
      if (s) {
        e.preventDefault();
        sonDokunma = Date.now();
        if (!kaydi) ac(s);
        return;
      }
      if (dd && !(e.target.closest && e.target.closest('.tema-dd'))) kapat();
    },
    { capture: true, passive: false }
  );
  document.addEventListener(
    'click',
    function (e) {
      var s = hedef(e);
      if (s) {
        e.preventDefault();
        e.stopPropagation();
        if (Date.now() - sonDokunma > 600) ac(s);
        return;
      }
      if (dd && !(e.target.closest && e.target.closest('.tema-dd'))) kapat();
    },
    true
  );
  document.addEventListener(
    'keydown',
    function (e) {
      var s =
        hedef(e) ||
        (document.activeElement &&
        document.activeElement.matches &&
        document.activeElement.matches('select:not([multiple]):not([data-native])')
          ? document.activeElement
          : null);
      if (e.key === 'Escape') {
        kapat();
        return;
      }
      if (s && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown')) {
        e.preventDefault();
        ac(s);
      }
    },
    true
  );
  window.addEventListener('resize', kapat);
  window.addEventListener(
    'scroll',
    function (e) {
      if (dd && !(e.target && e.target.closest && e.target.closest('.tema-dd'))) kapat();
    },
    true
  );
}
