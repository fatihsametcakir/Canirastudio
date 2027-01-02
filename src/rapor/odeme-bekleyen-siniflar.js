import { S } from '../cekirdek/durum.js';
import { EG_BEKLEYEN } from '../hesap/egitmen-odemesi.js';
import { t } from '../dil/ceviri.js';
import { egBekleyenAyKey } from './egitmen-odemeleri.js';
import { GIDER_AY } from './gider-ayi.js';

/** Sınıf Detayları: ödemesi eksik sınıflar üstte, ayrı grupta. Çizimle aynı anda çalışır; beklenirse sıralı giriş kartların ESKİ sırasına göre başlar */
export function egBekleyenGrupla() {
  var kap = document.getElementById('sinif-detaylari-content');
  if (!kap) return;
  var eski = kap.querySelector('.eg-bek-grup');
  if (eski) {
    while (eski.firstChild) kap.insertBefore(eski.firstChild, eski);
    eski.remove();
  }
  var kartlar = [].slice.call(kap.children).filter(function (k) {
    return k.classList && k.classList.contains('egitmen-pay-kart') && k.classList.contains('eg-kart-uyari');
  });
  if (!kartlar.length) return;
  /** @param {Oge} k */
  function siId(k) {
    var b = k.querySelector('[onclick^="toggleGiderKart("]');
    if (b) {
      var m = /toggleGiderKart\('([^']+)'\)/.exec(b.getAttribute('onclick'));
      if (m) return m[1];
    }
    var ad = ((k.firstElementChild && k.firstElementChild.textContent) || '').trim();
    var si = (S.siniflar || []).filter(function (x) {
      return x.ad === ad;
    })[0];
    return si ? si.id : null;
  }
  /** @param {string | null} id */
  function enEski(id) {
    var t = Infinity;
    (EG_BEKLEYEN || []).forEach(function (b) {
      if (b.siId === id && egBekleyenAyKey(b) === GIDER_AY) {
        var x = new Date(b.bitis).getTime();
        if (x < t) t = x;
      }
    });
    return t;
  }
  kartlar.sort(function (a, b) {
    return enEski(siId(a)) - enEski(siId(b));
  });
  var g = document.createElement('div');
  g.className = 'eg-bek-grup';
  g.innerHTML =
    '<div class="eg-bek-baslik"><span class="eg-bek-unlem">!</span>' +
    t('eg_odeme_bekliyor') +
    ' (' +
    kartlar.length +
    ')</div>';
  var nav = kap.querySelector('.gider-ay-nav');
  if (nav && nav.nextSibling) kap.insertBefore(g, nav.nextSibling);
  else kap.insertBefore(g, kap.firstChild);
  kartlar.forEach(function (k) {
    g.appendChild(k);
  });
}
