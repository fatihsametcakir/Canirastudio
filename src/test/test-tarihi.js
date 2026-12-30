import { ata_simdikiZaman, simdikiZaman } from '../cekirdek/saat.js';
import { drawerKapat } from '../uygulama/menu.js';
import { renderAll } from '../uygulama/veri-akisi.js';

/* TEST: sistem tarihini ileri alma */

let KEY = 'testSimTarih';
let _gercek;
function okuSaat() {
  try {
    var x = localStorage.getItem('testSimSaat') || '';
    return /^\d{2}:\d{2}$/.test(x) ? x : '';
  } catch (e) {
    return '';
  }
}
/** @param {string} x */
function yazSaat(x) {
  try {
    if (x) localStorage.setItem('testSimSaat', x);
    else localStorage.removeItem('testSimSaat');
  } catch (e) {}
}
function oku() {
  try {
    return localStorage.getItem(KEY) || '';
  } catch (e) {
    return '';
  }
}
/** @param {string} s */
function ay(s) {
  var p = s.split('-');
  return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}
function rozet() {
  var r = document.getElementById('test-rozet');
  if (!r) return;
  var s = oku(),
    sa = okuSaat();
  r.textContent = 'TEST ORTAMI' + (s ? ' · ' + ay(s) : '') + (sa ? ' · ' + sa : '');
  r.style.whiteSpace = 'nowrap';
}
/** @param {string} s */
function yaz(s) {
  try {
    if (s) localStorage.setItem(KEY, s);
    else localStorage.removeItem(KEY);
  } catch (e) {}
  rozet();
  var g = document.getElementById('test-tarih-gir');
  if (g) g.value = s || '';
  try {
    renderAll();
  } catch (e) {}
}
/** @param {Date} d */
function ds(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
export function testTarihAc() {
  try {
    drawerKapat(true);
  } catch (e) {}
  var o = document.getElementById('test-tarih-kutu');
  if (o) o.remove();
  var bugun = ds(simdikiZaman());
  o = document.createElement('div');
  o.id = 'test-tarih-kutu';
  o.style.cssText =
    'position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);padding:20px;';
  o.innerHTML =
    '<div class="field" style="background:var(--surface);border:1px solid var(--border2);border-radius:var(--radius);padding:18px;width:100%;max-width:340px;box-sizing:border-box;">' +
    '<div style="font-size:17px;font-weight:600;margin-bottom:4px;">🧪 Test tarihi</div>' +
    '<div style="font-size:12px;color:var(--text3);margin-bottom:12px;">Hak, gecikme (−N) ve dönem hesapları seçilen güne göre yapılır. Yalnızca test.</div>' +
    '<label>Tarih</label><input id="test-tarih-gir" type="date" value="' +
    bugun +
    '"/>' +
    '<label style="margin-top:8px;display:block;">Saat (boşsa gerçek saat)</label><input id="test-saat-gir" type="time" value="' +
    okuSaat() +
    '"/>' +
    '<div style="display:flex;gap:8px;margin-top:10px;"><button class="btn btn-ghost btn-sm" style="flex:1;" id="tt-1">+1 gün</button><button class="btn btn-ghost btn-sm" style="flex:1;" id="tt-7">+7 gün</button></div>' +
    '<div style="display:flex;gap:8px;margin-top:8px;"><button class="btn btn-ghost" style="flex:1;" id="tt-sifirla">Gerçek tarih</button><button class="btn btn-green" style="flex:1;" id="tt-uygula">Uygula</button></div>' +
    '<button class="btn btn-ghost" style="width:100%;margin-top:8px;" id="tt-kapat">Kapat</button></div>';
  document.body.appendChild(o);
  var g = function (i) {
    return document.getElementById(i);
  };
  var kaydir = function (n) {
    var d = simdikiZaman();
    d.setDate(d.getDate() + n);
    yaz(ds(d));
  };
  g('tt-1').onclick = function () {
    kaydir(1);
  };
  g('tt-7').onclick = function () {
    kaydir(7);
  };
  g('tt-uygula').onclick = function () {
    var v = g('test-tarih-gir').value;
    yazSaat(g('test-saat-gir').value);
    if (v) yaz(v === ds(_gercek()) ? '' : v);
    o.remove();
  };
  g('tt-sifirla').onclick = function () {
    yazSaat('');
    yaz('');
    o.remove();
  };
  g('tt-kapat').onclick = function () {
    o.remove();
  };
  o.addEventListener('click', function (e) {
    if (e.target === o) o.remove();
  });
}
function ekle() {
  rozet();
  if (document.getElementById('test-tarih-btn')) return;
  var y = document.getElementById('test-onizleme') || (document.getElementById('drawerBtnYarisma') || {}).parentNode;
  if (!y || !y.parentNode) return;
  var d = document.createElement('div');
  d.id = 'test-tarih-btn';
  d.className = 'drawer-hizli';
  d.style.cssText = 'padding:4px 12px;display:flex;gap:8px;';
  d.innerHTML =
    '<button class="drawer-btn" style="flex:1;margin:0;" onclick="testTarihAc()"><span class="dh-ik">🧪</span><span class="dh-tx">Test tarihi</span></button>';
  y.parentNode.insertBefore(d, y.nextSibling);
}

export function baslat() {
  _gercek = simdikiZaman;
  ata_simdikiZaman(function () {
    var d = _gercek(),
      s = oku(),
      sa = okuSaat();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      var p = s.split('-');
      d.setFullYear(+p[0], +p[1] - 1, +p[2]);
    }
    if (sa) {
      var q = sa.split(':');
      d.setHours(+q[0], +q[1], 0, 0);
    }
    return d;
  });
  window.addEventListener('load', function () {
    setTimeout(ekle, 1000);
    setTimeout(ekle, 3200);
  });
}
