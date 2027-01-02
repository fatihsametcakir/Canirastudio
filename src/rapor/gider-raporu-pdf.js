import { sarmala } from '../cekirdek/ekler.js';
import { L3, LC } from '../dil/ceviri.js';

/** @param {string} x */
function esc(x) {
  return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}
/** @param {string} t */
function temiz(t) {
  return String(t || '')
    .replace(/\s+/g, ' ')
    .trim();
}
export function giderRaporuPdf() {
  var kap = document.getElementById('gider-rapor-content');
  if (!kap) return;
  var ayAd = temiz((kap.querySelector('.gider-ay-ad') || {}).textContent);
  var kartlar = [].slice
    .call(kap.children)
    .filter(function (e) {
      return (
        (e.classList && e.classList.contains('gider-ozet-kart')) || (e.querySelector && e.querySelector('.gider-satir'))
      );
    })
    .map(function (e, i) {
      return { e: e, o: parseInt(getComputedStyle(e).order) || 0, i: i };
    })
    .sort(function (a, b) {
      return a.o - b.o || a.i - b.i;
    })
    .map(function (x) {
      return x.e;
    });
  var govde = '';
  kartlar.forEach(function (k) {
    var satirlar = [].slice.call(k.querySelectorAll('.gider-satir'));
    if (satirlar.length) {
      var bas =
        k.firstElementChild && !k.firstElementChild.classList.contains('gider-satir')
          ? temiz(k.firstElementChild.textContent)
          : '';
      govde +=
        '<section>' +
        (bas ? '<h2>' + esc(bas) + '</h2>' : '') +
        '<table>' +
        satirlar
          .map(function (s) {
            var c = [].slice.call(s.children),
              et = temiz(c[0] && c[0].textContent);
            var dg = s.querySelector('.gecen-ay-degisim'),
              dgT = dg ? temiz(dg.textContent) : '';
            var de = temiz(
              c
                .slice(1)
                .map(function (x) {
                  return x.textContent;
                })
                .join(' ')
            );
            if (dgT) de = temiz(de.replace(dg.textContent, '').replace(dgT, ''));
            var toplam = !!s.style.borderTop;
            return (
              '<tr' +
              (toplam ? ' class="t"' : '') +
              '><td>' +
              esc(et) +
              '</td><td class="r">' +
              esc(de) +
              '</td></tr>' +
              (dgT ? '<tr><td colspan="2" class="n r">' + esc(dgT) + '</td></tr>' : '')
            );
          })
          .join('') +
        '</table></section>';
    } else {
      var satir = k.innerText.split('\n').map(temiz).filter(Boolean);
      govde +=
        '<section class="net"><table>' +
        '<tr class="t"><td>' +
        esc(satir[0] || '') +
        '</td><td class="r">' +
        esc(
          satir.filter(function (/** @type {string} */ x) {
            return /₺/.test(x);
          })[0] || ''
        ) +
        '</td></tr>' +
        satir
          .slice(1)
          .filter(function (/** @type {string} */ x) {
            return !/^[+\-−]?[\d.,\s]+₺$/.test(x);
          })
          .map(function (/** @type {string} */ x) {
            return '<tr><td colspan="2" class="n">' + esc(x) + '</td></tr>';
          })
          .join('') +
        '</table></section>';
    }
  });
  var baslik = L3('Gider Raporu', 'Expense Report', 'Отчёт о расходах') + (ayAd ? ' - ' + ayAd : '');
  var tarih = new Date().toLocaleDateString(LC(), { day: 'numeric', month: 'long', year: 'numeric' });
  var html =
    '<!doctype html><html><head><meta charset="utf-8"><title>' +
    esc(baslik) +
    '</title><style>' +
    '@page{size:A4;margin:16mm}body{font-family:Georgia,"Times New Roman",serif;color:#1c1b22;margin:0}' +
    'header{border-bottom:2px solid #b8872a;padding-bottom:8px;margin-bottom:14px}header .s{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#8a6112}' +
    'h1{font-size:22px;margin:4px 0 2px}header .d{font-size:11px;color:#666}' +
    'section{border:1px solid #ddd5c4;border-radius:8px;padding:8px 12px;margin:0 0 10px;page-break-inside:avoid}h2{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#555;margin:2px 0 6px}' +
    'table{width:100%;border-collapse:collapse;font-size:13px}td{padding:5px 0;border-top:1px solid #eee6d6}tr:first-child td{border-top:0}td.r{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}' +
    'tr.t td{font-weight:700;border-top:1.5px solid #c9bb9a}tr.t:first-child td{border-top:0}td.n{font-size:11px;color:#666;border-top:0;padding-top:0}section.net{background:#faf7f0}' +
    '</style></head><body><header><div class="s">Can &amp; Irina Dance Studio</div><h1>' +
    esc(baslik) +
    '</h1><div class="d">' +
    esc(L3('Oluşturma tarihi', 'Created', 'Создано')) +
    ': ' +
    esc(tarih) +
    '</div></header>' +
    govde +
    '</body></html>';
  var f = document.getElementById('gr-pdf-cerceve');
  if (f) f.remove();
  f = document.createElement('iframe');
  f.id = 'gr-pdf-cerceve';
  f.setAttribute('aria-hidden', 'true');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;pointer-events:none';
  document.body.appendChild(f);
  var d = f.contentWindow.document;
  d.open();
  d.write(html);
  d.close();
  var eskiBaslik = document.title;
  document.title = baslik;
  setTimeout(function () {
    try {
      f.contentWindow.focus();
      f.contentWindow.print();
    } catch (e) {
      window.print();
    }
    setTimeout(function () {
      document.title = eskiBaslik;
    }, 1500);
  }, 250);
}
function dugme() {
  var pg = document.getElementById('pg-gider-rapor');
  if (!pg || document.getElementById('gr-pdf-btn')) return;
  pg.insertAdjacentHTML(
    'beforeend',
    '<button type="button" id="gr-pdf-btn" class="btn btn-ghost" onclick="giderRaporuPdf()">📄 ' +
      L3('PDF olarak kaydet', 'Save as PDF', 'Сохранить в PDF') +
      '</button>'
  );
}

export function baslat() {
  sarmala(
    'renderGiderRapor',
    (/** @type {Function} */ r) =>
      function () {
        var x = r.apply(this, arguments);
        try {
          dugme();
        } catch (e) {}
        return x;
      }
  );
  dugme();
}
