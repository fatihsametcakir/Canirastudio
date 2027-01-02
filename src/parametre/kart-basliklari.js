import { bugunTarih } from '../cekirdek/tarih.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { GIDER_AYARLARI } from './gider-verisi.js';

/** Parametreler kart başlıkları: ad tek satır, sağında güncel değer */
export function parametreBasliklari() {
  var pg = document.getElementById('pg-egitmen-panel');
  if (!pg) return;
  var bugun = bugunTarih(),
    L = LC(),
    sa = L3('sa', 'h', 'ч');
  /** @param {string | number} n */
  var para = function (n) {
    return (n || 0).toLocaleString(L) + ' ₺';
  };
  /** @type {[string, () => string][]} */
  var eslem = [
    [
      'x_pratik_yok_baslik',
      function () {
        var n = ((GIDER_AYARLARI && GIDER_AYARLARI.pratikIptalTarihleri) || []).length;
        return n ? String(n) : '';
      }
    ]
  ];
  pg.querySelectorAll('.kart-acc-baslik').forEach(function (h) {
    if (h.querySelector('.mn-onz')) return;
    var tx = (h.textContent || '').trim();
    eslem.forEach(function (e) {
      var ad = t(e[0]);
      if (ad && ad !== e[0] && tx.indexOf(ad) > -1) {
        var v = '';
        try {
          v = e[1]();
        } catch (x) {}
        if (v) {
          var s = document.createElement('span');
          s.className = 'mn-onz';
          s.textContent = v;
          h.appendChild(s);
        }
      }
    });
  });
  pg.querySelectorAll('.kart-acc-baslik').forEach(function (h) {
    if (h.querySelector('.ka-ad')) return; /* ad metnini tek parça kutuya al: sığmazsa punto küçülür, soldan başlar */
    var _nodes = [].filter.call(h.childNodes, function (n) {
      return n.nodeType === 3 && n.textContent.trim();
    });
    if (!_nodes.length) return;
    var sp = document.createElement('span');
    sp.className = 'ka-ad tek-satir-sigdir';
    sp.textContent = _nodes
      .map(function (n) {
        return n.textContent;
      })
      .join('')
      .trim();
    _nodes[0].parentNode.insertBefore(sp, _nodes[0]);
    _nodes.forEach(function (n) {
      n.parentNode.removeChild(n);
    });
  });
}
