import { LC } from '../dil/ceviri.js';

/* Temaya uygun tarih ve saat seçici: input[type=date|time] için sistemin kendi penceresi yerine kendi seçicimiz */

let ov = null,
  hedefInput = null,
  sonDokunma = 0,
  ty = 0,
  tx = 0,
  kaydi = false;
let SEL = 'input[type=date],input[type=time]';
function loc() {
  try {
    return typeof LC === 'function' ? LC() : 'tr-TR';
  } catch (e) {
    return 'tr-TR';
  }
}
function kapat() {
  if (ov) {
    ov.remove();
    ov = null;
  }
  hedefInput = null;
}
/** @param {number} n */
function p2(n) {
  return (n < 10 ? '0' : '') + n;
}
/** @param {number} y @param {number} m @param {number} d */
function iso(y, m, d) {
  return y + '-' + p2(m + 1) + '-' + p2(d);
}
/** @param {string} v @param {HTMLInputElement} inp */
function degerYaz(inp, v) {
  inp.value = v;
  inp.dispatchEvent(new Event('input', { bubbles: true }));
  inp.dispatchEvent(new Event('change', { bubbles: true }));
}
function olustur() {
  ov = document.createElement('div');
  ov.className = 'tema-pk-ov';
  var sheet = document.createElement('div');
  sheet.className = 'tema-pk';
  ov.appendChild(sheet);
  ov.addEventListener('mousedown', function (e) {
    if (e.target === ov) {
      e.preventDefault();
      kapat();
    }
  });
  ov.addEventListener('touchend', function (e) {
    if (e.target === ov) {
      e.preventDefault();
      kapat();
    }
  });
  document.body.appendChild(ov);
  return sheet;
}
function takvimAc(inp) {
  var sheet = olustur();
  var min = inp.min || '',
    max = inp.max || '',
    gunler = inp.hasAttribute('data-gunler') ? inp.getAttribute('data-gunler').split(',').filter(Boolean) : null;
  if (gunler) {
    min = gunler[0] || '';
    max = gunler[gunler.length - 1] || '';
  }
  var v = /^\d{4}-\d{2}-\d{2}$/.test(inp.value) ? inp.value : '';
  var now = new Date(),
    bugun = iso(now.getFullYear(), now.getMonth(), now.getDate());
  var ref = v ? new Date(v + 'T00:00:00') : gunler && min ? new Date(min + 'T00:00:00') : now;
  var yil = ref.getFullYear(),
    ay = ref.getMonth();
  function ciz() {
    var ad = new Date(yil, ay, 1).toLocaleDateString(loc(), { month: 'long', year: 'numeric' });
    var h =
      '<div class="tema-pk-bas"><button type="button" class="tema-pk-ok" data-a="yy-">«</button><button type="button" class="tema-pk-ok" data-a="ay-">‹</button><div class="tema-pk-ad">' +
      ad +
      '</div><button type="button" class="tema-pk-ok" data-a="ay+">›</button><button type="button" class="tema-pk-ok" data-a="yy+">»</button></div>';
    h += '<div class="tema-pk-hafta">';
    for (var i = 0; i < 7; i++) {
      var dt = new Date(2024, 0, 1 + i);
      h += '<span>' + dt.toLocaleDateString(loc(), { weekday: 'short' }) + '</span>';
    }
    h += '</div><div class="tema-pk-gun">';
    var ilk = (new Date(yil, ay, 1).getDay() + 6) % 7,
      gun = new Date(yil, ay + 1, 0).getDate();
    for (var b = 0; b < ilk; b++) h += '<span></span>';
    for (var d = 1; d <= gun; d++) {
      var s = iso(yil, ay, d),
        dis = (min && s < min) || (max && s > max) || (gunler && gunler.indexOf(s) < 0);
      h +=
        '<button type="button" data-d="' +
        s +
        '" class="' +
        (s === v ? 'sec ' : '') +
        (s === bugun ? 'bugun' : '') +
        '"' +
        (dis ? ' disabled' : '') +
        '>' +
        d +
        '</button>';
    }
    h +=
      '</div><div class="tema-pk-alt">' +
      (gunler && gunler.indexOf(bugun) < 0
        ? ''
        : '<button type="button" data-a="bugun">' +
          (/^en/.test(loc()) ? 'Today' : /^ru/.test(loc()) ? 'Сегодня' : 'Bugün') +
          '</button>') +
      (inp.required
        ? ''
        : '<button type="button" data-a="temizle">' +
          (/^en/.test(loc()) ? 'Clear' : /^ru/.test(loc()) ? 'Очистить' : 'Temizle') +
          '</button>') +
      '<button type="button" data-a="kapat">' +
      (/^en/.test(loc()) ? 'Close' : /^ru/.test(loc()) ? 'Закрыть' : 'Kapat') +
      '</button></div>';
    sheet.innerHTML = h;
    if (gunler)
      sheet.querySelectorAll('.tema-pk-ok').forEach(function (b) {
        var a = b.getAttribute('data-a'),
          y = yil + (a === 'yy-' ? -1 : a === 'yy+' ? 1 : 0),
          m = ay + (a === 'ay-' ? -1 : a === 'ay+' ? 1 : 0);
        if (m < 0) {
          m = 11;
          y--;
        }
        if (m > 11) {
          m = 0;
          y++;
        }
        var x = y + '-' + p2(m + 1);
        b.disabled = x < min.slice(0, 7) || x > max.slice(0, 7);
        b.style.opacity = b.disabled ? '.3' : '';
      });
  }
  sheet.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    var a = b.getAttribute('data-a'),
      d = b.getAttribute('data-d');
    if (d) {
      degerYaz(inp, d);
      kapat();
      return;
    }
    if (a === 'ay-') {
      ay--;
      if (ay < 0) {
        ay = 11;
        yil--;
      }
      ciz();
    } else if (a === 'ay+') {
      ay++;
      if (ay > 11) {
        ay = 0;
        yil++;
      }
      ciz();
    } else if (a === 'yy-') {
      yil--;
      ciz();
    } else if (a === 'yy+') {
      yil++;
      ciz();
    } else if (a === 'bugun') {
      var s = bugun;
      if ((min && s < min) || (max && s > max)) {
        s = min && s < min ? min : max;
      }
      degerYaz(inp, s);
      kapat();
    } else if (a === 'temizle') {
      degerYaz(inp, '');
      kapat();
    } else if (a === 'kapat') kapat();
  });
  ciz();
}
/** @param {HTMLInputElement} inp */
function saatAc(inp) {
  var sheet = olustur();
  var adim = parseInt(inp.step, 10);
  adim = adim > 0 ? Math.max(1, Math.round(adim / 60)) : 5;
  var m = /^(\d{1,2}):(\d{2})/.exec(inp.value || '');
  var sh = m ? parseInt(m[1], 10) : 19,
    sm = m ? parseInt(m[2], 10) : 0;
  var h =
    '<div class="tema-pk-sat"><div style="flex:1;"><div class="tema-pk-kolbas">' +
    (/^en/.test(loc()) ? 'Hour' : /^ru/.test(loc()) ? 'Час' : 'Saat') +
    '</div><div class="tema-pk-kol" id="tpk-s">';
  for (var i = 0; i < 24; i++) h += '<button type="button" data-s="' + i + '">' + p2(i) + '</button>';
  h +=
    '</div></div><div style="flex:1;"><div class="tema-pk-kolbas">' +
    (/^en/.test(loc()) ? 'Minute' : /^ru/.test(loc()) ? 'Минута' : 'Dakika') +
    '</div><div class="tema-pk-kol" id="tpk-d">';
  var dk = [];
  for (var j = 0; j < 60; j += adim) dk.push(j);
  if (dk.indexOf(sm) < 0) {
    dk.push(sm);
    dk.sort(function (a, b) {
      return a - b;
    });
  }
  dk.forEach(function (x) {
    h += '<button type="button" data-m="' + x + '">' + p2(x) + '</button>';
  });
  h +=
    '</div></div></div><div class="tema-pk-alt"><button type="button" data-a="kapat">' +
    (/^en/.test(loc()) ? 'Close' : /^ru/.test(loc()) ? 'Закрыть' : 'Kapat') +
    '</button><button type="button" class="ana" data-a="tamam">' +
    (/^en/.test(loc()) ? 'OK' : 'Tamam') +
    '</button></div>';
  sheet.innerHTML = h;
  function isaretle() {
    sheet.querySelectorAll('[data-s]').forEach(function (b) {
      b.classList.toggle('sec', parseInt(b.getAttribute('data-s'), 10) === sh);
    });
    sheet.querySelectorAll('[data-m]').forEach(function (b) {
      b.classList.toggle('sec', parseInt(b.getAttribute('data-m'), 10) === sm);
    });
  }
  isaretle();
  ['tpk-s', 'tpk-d'].forEach(function (id) {
    var k = sheet.querySelector('#' + id),
      s = k.querySelector('.sec');
    if (s) k.scrollTop = s.offsetTop - k.clientHeight / 2 + s.offsetHeight / 2;
  });
  sheet.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    if (b.hasAttribute('data-s')) {
      sh = parseInt(b.getAttribute('data-s'), 10);
      isaretle();
      return;
    }
    if (b.hasAttribute('data-m')) {
      sm = parseInt(b.getAttribute('data-m'), 10);
      isaretle();
      return;
    }
    var a = b.getAttribute('data-a');
    if (a === 'tamam') {
      degerYaz(inp, p2(sh) + ':' + p2(sm));
      kapat();
    } else if (a === 'kapat') kapat();
  });
}
/** @param {HTMLInputElement} inp */
function ac(inp) {
  if (inp.disabled || inp.readOnly) return;
  kapat();
  hedefInput = inp;
  try {
    inp.blur();
  } catch (e) {}
  if (inp.type === 'time') saatAc(inp);
  else takvimAc(inp);
}
/* Boş tarih kutusunda telefonun dilindeki 'gg.aa.yyyy' yerine uygulamanın dilindeki kalıp yazar (teknik adı: localized placeholder) */
/** @param {HTMLInputElement} i */
function bosYaz(i) {
  if (i.type !== 'date') return;
  const l = loc(),
    y = /^en/.test(l) ? 'dd.mm.yyyy' : /^ru/.test(l) ? 'дд.мм.гггг' : 'gg.aa.yyyy',
    bos = !i.value;
  if (i.getAttribute('data-bos') !== y) i.setAttribute('data-bos', y);
  if (i.classList.contains('tarih-bos') !== bos) i.classList.toggle('tarih-bos', bos);
}
let bosBekle = false;
function bosTara() {
  bosBekle = false;
  document.querySelectorAll('input[type=date]').forEach(bosYaz);
}
function bosPlan() {
  if (bosBekle) return;
  bosBekle = true;
  requestAnimationFrame(bosTara);
}
function bosTarihKur() {
  // Kodla değer atanınca olay oluşmaz; aynı karede güncellensin diye atama izlenir
  const asil = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  Object.defineProperty(HTMLInputElement.prototype, 'value', {
    configurable: true,
    enumerable: asil.enumerable,
    get: asil.get,
    set(v) {
      asil.set.call(this, v);
      if (this.type === 'date') bosYaz(this);
    }
  });
  new MutationObserver(bosPlan).observe(document.body, { subtree: true, childList: true, characterData: true });
  document.addEventListener('input', bosPlan, true);
  document.addEventListener('change', bosPlan, true);
  bosTara();
}
/** @param {MouseEvent | PointerEvent | TouchEvent} e */
function hedef(e) {
  var t = e.target;
  if (!t || !t.closest) return null;
  var i = t.closest(SEL);
  return i && !i.hasAttribute('data-native') ? i : null;
}

export function baslat() {
  bosTarihKur();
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
      }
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
      }
    },
    true
  );
  document.addEventListener(
    'keydown',
    function (e) {
      if (e.key === 'Escape') {
        kapat();
        return;
      }
      var a = document.activeElement;
      if (a && a.matches && a.matches(SEL) && !a.hasAttribute('data-native') && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        ac(a);
      }
    },
    true
  );
}
