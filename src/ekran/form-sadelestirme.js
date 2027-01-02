import { sarmala } from '../cekirdek/ekler.js';
import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { LANG, LC, t } from '../dil/ceviri.js';
import { ozelGelirKalemleri } from '../hesap/ozel-ders.js';
import { topbarBaslikSigdir } from '../ortak/gezinme.js';
import { GT_OFS, ata_GT_OFS, renderGelirTrend } from '../rapor/gelir-trendi.js';

/* Sadeleştirme (test): sayfa başlığında simge yok, formlarda "Diğer ayarlar" */

/** @param {string} a @param {string} b @param {string} c */
function mt(a, b, c) {
  return LANG === 'en' ? b : LANG === 'ru' ? c : a;
}
/** @param {string} modalId @param {string[]} oge @param {HTMLElement} sonraki @param {Function} ozet */
function grup(modalId, oge, sonraki, ozet) {
  var m = document.getElementById(modalId);
  if (!m) return null;
  var ex = m.querySelector('.dy-grup');
  if (ex) {
    ex.querySelector('.dy-ad').textContent = mt('Diğer ayarlar', 'More options', 'Дополнительно');
    ex.querySelector('.dy-oz').textContent = ozet();
    return null;
  }
  var g = document.createElement('div');
  g.className = 'dy-grup';
  g.innerHTML =
    '<button type="button" class="dy-bas"><span><span class="dy-ad"></span><small class="dy-oz"></small></span><span class="dy-ok">›</span></button><div class="dy-govde"></div>';
  g.querySelector('.dy-ad').textContent = mt('Diğer ayarlar', 'More options', 'Дополнительно');
  g.querySelector('.dy-oz').textContent = ozet();
  var gv = g.querySelector('.dy-govde');
  oge.forEach(function (id) {
    var e = document.getElementById(id);
    if (e) gv.appendChild(e);
  });
  sonraki.parentNode.insertBefore(g, sonraki);
  g.querySelector('.dy-bas').onclick = function () {
    g.classList.toggle('acik');
  };
  return g;
}
function odemeKur() {
  var s = document.getElementById('od-tarih');
  s = s && s.closest('.field');
  return grup('m-odeme', ['od-hediye-satir', 'od-th-adet-satir', 'od-hasta-satir'], s, function () {
    return mt('Hediye ders / dönem', 'Gift lesson / period', 'Подарочный урок / период');
  });
}
function ogrenciKur() {
  var m = document.getElementById('m-ogrenci');
  var fa = m && m.querySelector('.form-actions');
  return grup(
    'm-ogrenci',
    ['og-sadece-ozel', 'og-asistan'].map(function (i) {
      var e = document.getElementById(i);
      return e && e.closest('label') ? e.closest('label').id || (e.closest('label').id = 'dy-' + i) : '';
    }),
    fa,
    function () {
      return mt('Sadece özel ders, asistan', 'Private-lesson only, assistant', 'Частный урок, ассистент');
    }
  );
}
function odemeDurum() {
  var g = document.querySelector('#m-odeme .dy-grup');
  if (!g) return;
  var h = document.getElementById('od-hediye');
  g.classList.toggle('acik', !!(h && h.checked));
}
function ogrenciDurum() {
  var g = document.querySelector('#m-ogrenci .dy-grup');
  if (!g) return;
  g.classList.add('acik');
}
/** @param {unknown} d */
export function gtGit(d) {
  ata_GT_OFS(Math.max(0, (GT_OFS || 0) + d));
  renderGelirTrend();
}

export function baslat() {
  sarmala(
    'drawerSayfaAc',
    (/** @type {Function} */ _dsa) =>
      function () {
        var r = _dsa.apply(this, arguments);
        try {
          var e = document.getElementById('topbarPageTitle');
          if (e) {
            e.textContent = e.textContent.replace(/^[^\p{L}\p{N}]+(?=[\p{L}\p{N}])/u, '').trim();
            if (topbarBaslikSigdir) topbarBaslikSigdir();
          }
        } catch (x) {}
        return r;
      }
  );
  sarmala(
    'openOdemeModal',
    (/** @type {Function} */ _oo) =>
      function () {
        var r = _oo.apply(this, arguments);
        try {
          odemeKur();
          odemeDurum();
        } catch (x) {}
        return r;
      }
  );
  sarmala(
    'openOgrenciModal',
    (/** @type {Function} */ _og) =>
      function () {
        var r = _og.apply(this, arguments);
        try {
          ogrenciKur();
          ogrenciDurum();
        } catch (x) {}
        return r;
      }
  );
  sarmala(
    'odHediyeDegisti',
    (/** @type {Function} */ _hd) =>
      function () {
        var r = _hd.apply(this, arguments);
        try {
          odemeDurum();
        } catch (x) {}
        return r;
      }
  );
  ata_GT_OFS(0);
  sarmala(
    'openAylikGelirTrend',
    (/** @type {Function} */ _ag) =>
      function () {
        ata_GT_OFS(0);
        return _ag.apply(this, arguments);
      }
  );
  sarmala(
    'renderGelirTrend',
    (/** @type {Function} */ _gt) =>
      function () {
        var r = _gt.apply(this, arguments);
        try {
          var el = document.getElementById('gelir-trend-content2');
          if (!el) return r;
          var o = GT_OFS || 0;
          var n = simdikiZaman(),
            y = n.getFullYear(),
            m = n.getMonth();
          /** @param {Date} d */
          var f = function (d) {
            return d.toLocaleDateString(LC(), { month: 'long', year: 'numeric' });
          };
          var bas = new Date(y, m - 11 - 12 * o, 1),
            son = new Date(y, m - 12 * o, 1);
          var ar = f(bas) + ' – ' + f(son);
          /** @type {any} */ var enEski = null;
          try {
            /** @type {any[]} */ (S.odemeler || []).concat(ozelGelirKalemleri()).forEach(function (x) {
              if (x.tarih && (!enEski || x.tarih < enEski)) enEski = x.tarih;
            });
          } catch (e) {}
          var eskiVar = enEski && enEski < bas.getFullYear() + '-' + ('0' + (bas.getMonth() + 1)).slice(-2) + '-01';
          var nv = document.createElement('div');
          nv.className = 'gider-ay-nav';
          nv.innerHTML =
            '<button type="button" class="btn btn-ghost btn-sm" onclick="gtGit(1)"' +
            (eskiVar ? '' : ' disabled') +
            '>‹</button><span class="gider-ay-ad">' +
            ar +
            '</span><button type="button" class="btn btn-ghost btn-sm" onclick="gtGit(-1)"' +
            (o > 0 ? '' : ' disabled') +
            '>›</button>';
          el.insertBefore(nv, el.firstChild);
          if (o > 0) {
            var kt = el.querySelectorAll('[style*="min-width:90px"]');
            if (kt[0]) kt[0].style.display = 'none';
            if (kt[1]) kt[1].style.display = 'none';
            var cp = t('son_12_ay_grup_ozel'),
              ib = t('x_iade_baslik');
            el.querySelectorAll('div').forEach(function (d) {
              if (d.children.length) return;
              var x = (d.textContent || '').trim();
              if (x === cp) d.textContent = ar + ' · ' + cp.split('·').slice(1).join('·').trim();
              else if (x === ib) d.textContent = ib.replace(/\(.*\)/, '(' + ar + ')');
            });
          }
        } catch (x) {}
        return r;
      }
  );
  sarmala(
    'renderGelirTrend',
    (/** @type {Function} */ _gt2) =>
      function () {
        var r = _gt2.apply(this, arguments);
        try {
          var k = document.querySelector('#gelir-trend-content2 .gelir-chart-wrap');
          if (k) {
            var sb = document.createElement('div');
            sb.className = 'gt-sb';
            sb.innerHTML = '<i></i>';
            var th = sb.firstChild;
            k.parentNode.insertBefore(sb, k.nextSibling);
            var g = function () {
              var sw = k.scrollWidth,
                cw = k.clientWidth,
                tw = sb.clientWidth;
              if (!sw || !tw) return;
              var oran = Math.min(1, cw / sw);
              var w = Math.max(36, tw * oran);
              if (oran >= 1) w = tw;
              var maks = sw - cw;
              var x = maks > 0 ? (k.scrollLeft / maks) * (tw - w) : 0;
              th.style.width = w + 'px';
              th.style.left = x + 'px';
            };
            k.addEventListener('scroll', g, { passive: true });
            /** @param {number} cx */
            var git = function (cx) {
              var rc = sb.getBoundingClientRect(),
                tw = rc.width,
                w = th.offsetWidth,
                maks = k.scrollWidth - k.clientWidth;
              var o = Math.max(0, Math.min(1, (cx - rc.left - w / 2) / Math.max(1, tw - w)));
              k.scrollLeft = o * maks;
            };
            var s = false;
            sb.addEventListener('pointerdown', function (e) {
              s = true;
              try {
                sb.setPointerCapture(e.pointerId);
              } catch (x) {}
              git(e.clientX);
              e.preventDefault();
            });
            sb.addEventListener('pointermove', function (e) {
              if (s) git(e.clientX);
            });
            ['pointerup', 'pointercancel'].forEach(function (n) {
              sb.addEventListener(n, function () {
                s = false;
              });
            });
            ['touchstart', 'touchmove', 'touchend'].forEach(function (n) {
              sb.addEventListener(
                n,
                function (e) {
                  e.stopPropagation();
                },
                { passive: true }
              );
            });
            [0, 60, 200, 500, 1200].forEach(function (m) {
              setTimeout(g, m);
            });
            window.addEventListener('resize', g);
          }
        } catch (x) {}
        return r;
      }
  );
  sarmala(
    'renderGiderRapor',
    (/** @type {Function} */ _gr) =>
      async function () {
        var r = await _gr.apply(this, arguments);
        try {
          var c = document.getElementById('gider-rapor-content');
          var k = [].slice.call(c.children).filter(function (e) {
            return e.classList.contains('gider-ozet-kart');
          });
          if (k[0]) k[0].classList.add('gr-gelir');
          if (k[1]) k[1].classList.add('gr-gider');
          var nk = t('net_kar');
          var net = k
            .filter(function (e) {
              return (e.textContent || '').trim().indexOf(nk) === 0;
            })
            .pop();
          if (net) {
            net.classList.add('gr-net');
            if (/^\s*[^+\d]*−|-\d/.test((net.querySelector('div[style*="font-size:22px"]') || {}).textContent || ''))
              net.classList.add('neg');
          }
        } catch (x) {}
        return r;
      }
  );
}
