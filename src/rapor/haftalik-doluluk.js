import { sarmala } from '../cekirdek/ekler.js';
import { S } from '../cekirdek/durum.js';
import { L3 } from '../dil/ceviri.js';
import { sinifGunNo } from '../hesap/sinif-gunleri.js';
import { topbarBaslikSigdir } from '../ortak/gezinme.js';
import { subeStudyolari, subeStudyolariAktif } from '../sube/studyo-verisi.js';
import { SUBE, subeAktifMi } from '../sube/sube-verisi.js';
import { openRaporSayfa } from '../ortak/tam-sayfa.js';

export let renderDoluluk;

let DL = { sec: /** @type {any} */ (null), ilk: true };
/** @param {string} x */
function esc(x) {
  return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}
/** @param {string | undefined} s */
function dk(s) {
  var p = String(s || '').split(/[:.]/);
  var h = parseInt(p[0], 10),
    m = parseInt(p[1] || '0', 10);
  return isNaN(h) ? null : h * 60 + (isNaN(m) ? 0 : m);
}
/** @param {number} m */
function hh(m) {
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}
/** @param {string | null | undefined} id */
function egAd(id) {
  var e = (S.egitmenler || []).find(function (x) {
    return x.id === id;
  });
  return e ? e.ad || '' : '';
}
let GUN = [
  ['Pzt', 'Mon', 'Пн'],
  ['Sal', 'Tue', 'Вт'],
  ['Çar', 'Wed', 'Ср'],
  ['Per', 'Thu', 'Чт'],
  ['Cum', 'Fri', 'Пт'],
  ['Cmt', 'Sat', 'Сб'],
  ['Paz', 'Sun', 'Вс']
];
let GUNTAM = [
  ['Pazartesi', 'Monday', 'Понедельник'],
  ['Salı', 'Tuesday', 'Вторник'],
  ['Çarşamba', 'Wednesday', 'Среда'],
  ['Perşembe', 'Thursday', 'Четверг'],
  ['Cuma', 'Friday', 'Пятница'],
  ['Cumartesi', 'Saturday', 'Суббота'],
  ['Pazar', 'Sunday', 'Воскресенье']
];
/** @param {number} i @param {string[][]} a */
function gk(a, i) {
  return L3(a[i][0], a[i][1], a[i][2]);
}
// Sabit haftalık şablon: aktif sınıflar gün+saat; tarih yok. Kapasite = etkin şubedeki stüdyo sayısı.
function kapasite() {
  try {
    return Math.max(1, (typeof subeStudyolariAktif === 'function' ? subeStudyolariAktif() : subeStudyolari()).length);
  } catch (e) {
    return 1;
  }
}
function veri() {
  var o = [];
  (S.siniflar || []).forEach(function (s) {
    if ((s.durum || 'aktif') === 'pasif') return;
    var gn = sinifGunNo(s);
    if (gn == null || gn < 0) return;
    var b = dk(s.saat);
    if (b == null) return;
    o.push({
      gun: (gn + 6) % 7,
      b: b,
      e: b + 60,
      ad: s.ad || '',
      alt: [egAd(s.egitmenId), egAd(s.egitmen2Id)].filter(Boolean).join(' · ')
    });
  });
  return o;
}
/** @param {number} h @param {{ ad: string, alt: string, b: number, e: number, gun: number }} o */
function cakisir(o, h) {
  return o.b < (h + 1) * 60 && o.e > h * 60;
}
/** @param {number} g @param {number} h */
export function dlSec(g, h) {
  DL.sec = DL.sec && DL.sec.g === g && DL.sec.h === h ? null : { g: g, h: h };
  ciz();
}
function ciz() {
  var el = document.getElementById('doluluk-content');
  if (!el) return;
  var O = veri(),
    cap = kapasite();
  var lo = 9,
    hi = 22;
  O.forEach(function (o) {
    lo = Math.min(lo, Math.floor(o.b / 60));
    hi = Math.max(hi, Math.ceil(o.e / 60) - 1);
  });
  hi = Math.min(hi, 23);
  var h = '';
  if (typeof subeAktifMi === 'function' && subeAktifMi()) {
    var b = (SUBE.liste || []).find(function (x) {
      return x.id === SUBE.aktif;
    });
    if (b) h += '<div class="dl-sube">' + esc(b.ad) + '</div>';
  }
  h +=
    '<div class="dl-sube">' +
    L3(
      'Kapasite: ' + cap + ' stüdyo (aynı saatte en fazla ' + cap + ' sınıf)',
      'Capacity: ' + cap + ' studio(s) (max ' + cap + ' classes at once)',
      'Вместимость: ' + cap + ' студ. (макс. ' + cap + ' групп одновременно)'
    ) +
    '</div>';
  h += '<div class="card dl-kutu"><div class="dl-scroll"><div class="dl-grid"><div class="dl-ust"></div>';
  for (var i = 0; i < 7; i++) h += '<div class="dl-gun dl-ust">' + esc(gk(GUN, i)) + '</div>';
  for (var s = lo; s <= hi; s++) {
    h += '<div class="dl-saat">' + hh(s * 60) + '</div>';
    for (var g = 0; g < 7; g++) {
      var n = 0;
      O.forEach(function (o) {
        if (o.gun === g && cakisir(o, s)) n++;
      });
      var oran = Math.min(1, n / cap),
        dolu = n >= cap;
      var cls =
        'dl-h' +
        (n ? (dolu ? ' dl-full' : ' dl-part') : '') +
        (DL.sec && DL.sec.g === g && DL.sec.h === s ? ' dl-sec' : '');
      var st = n && !dolu ? ' style="--dl-o:' + Math.round(oran * 100) + '%"' : '';
      h +=
        '<button class="' +
        cls +
        '"' +
        st +
        ' onclick="dlSec(' +
        g +
        ',' +
        s +
        ')" aria-label="' +
        esc(gk(GUNTAM, g) + ' ' + hh(s * 60)) +
        '">' +
        (n ? n + '/' + cap : '') +
        '</button>';
    }
  }
  h +=
    '</div></div><div class="dl-not"><span><i class="dl-k0"></i>' +
    L3('Boş', 'Free', 'Свободно') +
    '</span><span><i class="dl-k1"></i>' +
    L3('Kısmen dolu', 'Partly full', 'Частично') +
    '</span><span><i class="dl-k2"></i>' +
    L3('Dolu', 'Full', 'Занято') +
    '</span></div></div>';
  if (DL.sec) {
    var list = O.filter(function (o) {
      return o.gun === DL.sec.g && cakisir(o, DL.sec.h);
    }).sort(function (a, b) {
      return a.b - b.b;
    });
    h +=
      '<div class="card dl-det"><div class="dl-det-b">' +
      esc(gk(GUNTAM, DL.sec.g)) +
      ' · ' +
      hh(DL.sec.h * 60) +
      '–' +
      hh(DL.sec.h * 60 + 60) +
      '</div>';
    if (!list.length)
      h += '<div class="dl-bos">' + L3('Bu saat boş', 'This slot is free', 'Это время свободно') + '</div>';
    list.forEach(function (o) {
      h +=
        '<div class="dl-sat"><span class="dl-ad">' +
        esc(o.ad) +
        (o.alt ? '<span class="dl-alt">' + esc(o.alt) + '</span>' : '') +
        '</span><span style="flex:none;font-size:11.5px;color:var(--text3)">' +
        hh(o.b) +
        '–' +
        hh(o.e) +
        '</span></div>';
    });
    h += '</div>';
  } else
    h +=
      '<div class="dl-not" style="justify-content:center;margin-top:8px">' +
      L3('Ayrıntı için bir saate dokun', 'Tap a slot for details', 'Нажмите на слот для подробностей') +
      '</div>';
  var _on = el.querySelector('.dl-scroll'),
    _st = _on ? _on.scrollTop : 0;
  el.innerHTML = h;
  var sc = el.querySelector('.dl-scroll');
  if (sc) {
    if (DL.ilk) {
      /* ilk açılışta ilk dolu saatten başla (üstte boşsa aşağı kayar; üstte doluysa 0) */
      DL.ilk = false;
      var ilkS = null;
      for (var q = lo; q <= hi && ilkS == null; q++) {
        for (var w = 0; w < 7; w++) {
          if (
            O.some(function (o) {
              return o.gun === w && cakisir(o, q);
            })
          ) {
            ilkS = q;
            break;
          }
        }
      }
      if (ilkS != null) {
        var gr = sc.querySelector('.dl-grid'),
          ust = sc.querySelector('.dl-gun'),
          hs = gr.querySelectorAll('.dl-saat')[ilkS - lo];
        if (hs) sc.scrollTop = Math.max(0, hs.offsetTop - ust.offsetHeight - 6);
      }
    } else sc.scrollTop = _st;
  }
}
export function openDoluluk() {
  DL = { sec: null, ilk: true };
  openRaporSayfa('doluluk', 'aylik_gelir_trendi', ciz);
  var e = document.getElementById('topbarPageTitle');
  if (e) {
    e.textContent = L3('Haftalık Doluluk', 'Weekly Occupancy', 'Недельная загрузка');
    try {
      topbarBaslikSigdir();
    } catch (x) {}
  }
}
function kartEtiket() {
  var b = document.getElementById('gg-doluluk-b');
  if (b) b.textContent = L3('Haftalık Doluluk', 'Weekly Occupancy', 'Недельная загрузка');
}

export function baslat() {
  sarmala(
    'showPage',
    (/** @type {Function} */ sp) =>
      function (/** @type {string} */ p) {
        var r = sp.apply(this, arguments);
        if (p === 'gelirgider')
          try {
            kartEtiket();
          } catch (e) {}
        return r;
      }
  );
  renderDoluluk = ciz;
}
