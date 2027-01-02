import { sarmala } from '../cekirdek/ekler.js';
import { L3, LANG, ata_LANG } from '../dil/ceviri.js';
import { applyLang } from '../dil/dil-degisimi.js';

export let CB_ACIK, cbKapat;

let ov = null;
/** @param {HTMLElement} sel */
function etiket(sel) {
  var t = sel.getAttribute('aria-label');
  if (t) return t;
  var f = sel.closest && sel.closest('.field,.form-group,.fld');
  var l = f && f.querySelector('label');
  if (l && l.textContent.trim()) return l.textContent.trim();
  var p = sel.previousElementSibling;
  if (p && p.tagName === 'LABEL') return p.textContent.trim();
  return '';
}
/** @param {HTMLElement} btn */
function dilCombo(btn) {
  var D = ['tr', 'en', 'ru'],
    AD = ['Türkçe', 'English', 'Русский'];
  var sahte = {
    options: AD.map(function (a) {
      return { textContent: a };
    }),
    selectedIndex: Math.max(0, D.indexOf(LANG)),
    getBoundingClientRect: function () {
      return btn.getBoundingClientRect();
    },
    dispatchEvent: function (/** @type {Event} */ e) {
      if (e.type === 'change') {
        var y = D[sahte.selectedIndex];
        if (y && y !== LANG) {
          ata_LANG(y);
          localStorage.setItem('appLang', LANG);
          applyLang();
        }
      }
      return true;
    }
  };
  acCombo(sahte);
}
/** @param {number} idx */
function sec(sel, idx) {
  sel.selectedIndex = idx;
  try {
    sel.dispatchEvent(new Event('input', { bubbles: true }));
  } catch (e) {}
  sel.dispatchEvent(new Event('change', { bubbles: true }));
  cbKapat();
}
/* Tüm açılır seçiciler (şube, eğitmen, sınıf, formlar…): pencere değil, seçicinin hemen altında açılan combo box (açılır liste); yer yoksa yukarı açılır */
function acCombo(sel) {
  cbKapat();
  ov = document.createElement('div');
  ov.id = 'cb-ov';
  ov.className = 'cb-combo';
  var dd = document.createElement('div');
  dd.className = 'cb-dd';
  var opts = sel.options;
  for (var i = 0; i < opts.length; i++) {
    (function (i) {
      var o = opts[i];
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cb-op' + (i === sel.selectedIndex ? ' sec' : '');
      var sp = document.createElement('span');
      sp.textContent = o.textContent;
      b.appendChild(sp);
      if (i === sel.selectedIndex) {
        var c = document.createElement('span');
        c.textContent = '✓';
        b.appendChild(c);
      }
      if (o.disabled) b.disabled = true;
      b.onclick = function () {
        sec(sel, i);
      };
      dd.appendChild(b);
    })(i);
  }
  if (opts.length >= 8) {
    var _w = document.createElement('div');
    _w.className = 'search-wrap cb-ara';
    _w.innerHTML =
      '<input type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' +
      (L3 ? L3('Ara...', 'Search...', 'Поиск...') : 'Ara...') +
      '"/><button type="button" class="search-clear" aria-label="✕">✕</button><span class="cb-ara-ik">🔍</span>';
    dd.insertBefore(_w, dd.firstChild);
    var _bos = document.createElement('div');
    _bos.className = 'cb-ara-bos';
    _bos.style.display = 'none';
    _bos.textContent = L3 ? L3('Sonuç bulunamadı', 'No results', 'Ничего не найдено') : 'Sonuç bulunamadı';
    dd.appendChild(_bos);
    var _in = _w.querySelector('input'),
      _x = _w.querySelector('.search-clear');
    /** @param {unknown} s */
    var _n = function (s) {
      return String(s || '')
        .toLocaleLowerCase('tr')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/ı/g, 'i')
        .replace(/ş/g, 's')
        .replace(/ğ/g, 'g')
        .replace(/ü/g, 'u')
        .replace(/ö/g, 'o')
        .replace(/ç/g, 'c');
    };
    var _suz = function () {
      var q = _n(_in.value.trim()),
        say = 0;
      dd.querySelectorAll('.cb-op').forEach(function (b) {
        var g = !q || _n(b.textContent).indexOf(q) >= 0;
        b.style.display = g ? '' : 'none';
        if (g) say++;
      });
      _bos.style.display = say ? 'none' : '';
      _x.classList.toggle('visible', _in.value.length > 0);
    };
    _in.addEventListener('input', _suz);
    _x.addEventListener('click', function () {
      _in.value = '';
      _suz();
    });
  }
  ov.appendChild(dd);
  ov.addEventListener('click', function (e) {
    if (e.target === ov) cbKapat();
  });
  document.body.appendChild(ov);
  CB_ACIK = true;
  var r = sel.getBoundingClientRect(),
    vh = window.innerHeight;
  var yuk = Math.min(dd.scrollHeight, Math.round(vh * 0.5));
  var asagi = vh - r.bottom - 12,
    yukari = r.top - 12,
    acAsagi = asagi >= yuk || asagi >= yukari;
  var mh = Math.max(120, Math.min(yuk, acAsagi ? asagi : yukari));
  var vw = window.innerWidth,
    gen = Math.max(r.width, Math.min(260, vw - 24)),
    sol = Math.max(12, Math.min(r.left, vw - 12 - gen));
  dd.style.cssText =
    'left:' +
    Math.round(sol) +
    'px;width:' +
    Math.round(gen) +
    'px;max-height:' +
    mh +
    'px;' +
    (acAsagi ? 'top:' + Math.round(r.bottom + 4) + 'px;' : 'bottom:' + Math.round(vh - r.top + 4) + 'px;');
  try {
    if (!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches))
      dd.animate(
        [
          { opacity: 0, transform: 'translateY(' + (acAsagi ? -8 : 8) + 'px) scaleY(.96)' },
          { opacity: 1, transform: 'none' }
        ],
        { duration: 180, easing: 'cubic-bezier(.22,.8,.2,1)' }
      );
  } catch (e) {}
  var sc = dd.querySelector('.cb-op.sec');
  if (sc && sc.scrollIntoView) sc.scrollIntoView({ block: 'nearest' });
}
function ac(sel) {
  if (!sel.hasAttribute('data-popup')) {
    acCombo(sel);
    return;
  } /* varsayılan: seçicinin altında combo box; data-popup işaretli seçici eski pencere listesiyle açılır */
  cbKapat();
  ov = document.createElement('div');
  ov.id = 'cb-ov';
  var h =
    '<div class="cb-panel"><div class="cb-bas"><span></span><button type="button" class="cb-x" aria-label="Kapat">✕</button></div><div class="cb-liste"></div></div>';
  ov.innerHTML = h;
  ov.querySelector('.cb-bas span').textContent = etiket(sel);
  var liste = ov.querySelector('.cb-liste');
  var opts = sel.options,
    grup = null;
  for (var i = 0; i < opts.length; i++) {
    (function (i) {
      var o = opts[i];
      if (o.parentNode && o.parentNode.tagName === 'OPTGROUP' && o.parentNode !== grup) {
        grup = o.parentNode;
        var g = document.createElement('div');
        g.className = 'cb-grup';
        g.textContent = grup.label;
        liste.appendChild(g);
      } else if (!(o.parentNode && o.parentNode.tagName === 'OPTGROUP')) grup = null;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cb-op' + (i === sel.selectedIndex ? ' sec' : '');
      var s = document.createElement('span');
      s.textContent = o.textContent;
      b.appendChild(s);
      if (i === sel.selectedIndex) {
        var c = document.createElement('span');
        c.textContent = '✓';
        b.appendChild(c);
      }
      if (o.disabled) b.disabled = true;
      b.onclick = function () {
        sec(sel, i);
      };
      liste.appendChild(b);
    })(i);
  }
  ov.addEventListener('click', function (e) {
    if (e.target === ov || e.target.classList.contains('cb-x')) cbKapat();
  });
  document.body.appendChild(ov);
  CB_ACIK = true;
  /* Geri tuşu girdisi ortak mekanizmadan gelir (index.html: dokunuştan sonra geriDokunusSonrasi) */
  var s = liste.querySelector('.cb-op.sec');
  if (s && s.scrollIntoView) s.scrollIntoView({ block: 'center' });
}
/** @param {HTMLInputElement} el */
function uygunMu(el) {
  return (
    el && el.tagName === 'SELECT' && !el.disabled && !el.multiple && !(el.size > 1) && !el.hasAttribute('data-native')
  );
}
/* select'e doğrudan dokunma kapalı (CSS pointer-events:none) → yerel liste açılamaz; dokunuş üstteki öğeye düşer, altındaki select bulunup uygulama içi liste açılır */
/** @param {PointerEvent} e */
function altindakiSelect(e) {
  var x = e.clientX,
    y = e.clientY,
    hedef = e.target;
  if (uygunMu(hedef)) return hedef;
  var l = document.querySelectorAll('select');
  for (var i = 0; i < l.length; i++) {
    var s = l[i];
    if (!uygunMu(s)) continue;
    var r = s.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
    if (hedef && hedef.contains && hedef.contains(s) && hedef !== document.body && hedef !== document.documentElement)
      return s;
  }
  return null;
}

// Başka modüllerden değiştirilebilen değerler
/** @param {boolean} v */
export function ata_CB_ACIK(v) {
  return (CB_ACIK = v);
}

export function baslat() {
  /* Tüm select'ler için uygulama içi açılır liste (telefonun yerel penceresi açılmaz; geri tuşu uygulamada kalır) */

  CB_ACIK = false;
  cbKapat = function () {
    if (ov) {
      ov.remove();
      ov = null;
    }
    CB_ACIK = false;
  };
  document.addEventListener(
    'click',
    function (e) {
      var b = e.target.closest && e.target.closest('#langBtn,#langBtnPortal,#langBtnEg,#langBtnAs,#langBtnLogin');
      if (!b) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      dilCombo(b);
    },
    true
  );
  document.addEventListener(
    'click',
    function (e) {
      if (CB_ACIK && e.target.closest && e.target.closest('#cb-ov')) return;
      var s = altindakiSelect(e);
      if (s) {
        e.preventDefault();
        e.stopPropagation();
        ac(s);
      }
    },
    true
  );
  document.addEventListener(
    'keydown',
    function (e) {
      var el = e.target;
      if (uygunMu(el) && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown')) {
        e.preventDefault();
        ac(el);
      }
    },
    true
  );
  ['showPage', 'goBack', 'drawerAc', 'drawerKapat', 'openModal', 'closeModal', 'goTo'].forEach(function (n) {
    var f = window[n];
    if (typeof f !== 'function') return;
    sarmala(
      n,
      (/** @type {Function} */ f) =>
        function () {
          cbKapat();
          return f.apply(this, arguments);
        }
    );
  });
  document.addEventListener('visibilitychange', cbKapat);
}
