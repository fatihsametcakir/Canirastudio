import { sarmala } from '../cekirdek/ekler.js';
import { S } from '../cekirdek/durum.js';
import { LANG, t } from '../dil/ceviri.js';
import { renderGiderRapor } from './gider-raporu.js';

export let sdEgitmenSec;

export function baslat() {
  /* TEST: Sınıf Detayları — eğitmen seçici */
  var SD_EG = 'hepsi';

  sarmala(
    'openSinifDetaylari',
    (/** @type {Function} */ _o) =>
      function () {
        SD_EG = 'hepsi';
        return _o.apply(this, arguments);
      }
  );
  sdEgitmenSec = function (/** @type {string} */ v) {
    SD_EG = v;
    renderGiderRapor();
  };
  sarmala(
    'renderGiderRapor',
    (/** @type {Function} */ _r) =>
      function () {
        /* çizim eşzamanlıdır: beklemeden yerleştirilir, yoksa sıralı giriş kartların ESKİ sırasına göre başlar */
        var sonuc = _r.apply(this, arguments);
        try {
          sdEgitmenUygula();
        } catch (e) {}
        return sonuc;
      }
  );
  /** @param {HTMLElement} k */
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
  function sdEgitmenUygula() {
    var kap = document.getElementById('sinif-detaylari-content');
    if (!kap) return;
    var eskiS = kap.querySelector('.sd-egfiltre');
    if (eskiS) eskiS.remove();
    var eskiN = kap.querySelector('.sd-gizli-not');
    if (eskiN) eskiN.remove();
    var egs = (S.egitmenler || []).slice().sort(function (a, b) {
      return (a.ad || '').localeCompare(b.ad || '', 'tr');
    });
    if (egs.length < 2) return;
    if (
      SD_EG !== 'hepsi' &&
      !egs.some(function (e) {
        return e.id === SD_EG;
      })
    )
      SD_EG = 'hepsi';
    var dil = typeof LANG !== 'undefined' ? LANG : 'tr';
    var tum = dil === 'en' ? 'All instructors' : dil === 'ru' ? 'Все преподаватели' : 'Tüm eğitmenler';
    var w = document.createElement('div');
    w.className = 'sd-egfiltre';
    w.innerHTML =
      '<select class="tema-sel" aria-label="Eğitmen" onchange="sdEgitmenSec(this.value)"><option value="hepsi">' +
      tum +
      '</option>' +
      egs
        .map(function (e) {
          return '<option value="' + e.id + '"' + (SD_EG === e.id ? ' selected' : '') + '>' + e.ad + '</option>';
        })
        .join('') +
      '</select>';
    var nav = kap.querySelector('.gider-ay-nav');
    if (nav && nav.nextSibling) kap.insertBefore(w, nav.nextSibling);
    else kap.insertBefore(w, kap.firstChild);
    if (SD_EG === 'hepsi') return;
    var gizliBek = 0;
    [].slice.call(kap.querySelectorAll('.egitmen-pay-kart')).forEach(function (k) {
      var id = siId(k);
      var si = (S.siniflar || []).filter(function (x) {
        return x.id === id;
      })[0];
      var uygun = !!si && (si.egitmenId === SD_EG || si.egitmen2Id === SD_EG);
      if (!uygun) {
        k.style.display = 'none';
        if (k.classList.contains('eg-kart-uyari')) gizliBek++;
      }
    });
    var g = kap.querySelector('.eg-bek-grup');
    if (g) {
      var gorunen = [].slice.call(g.querySelectorAll('.egitmen-pay-kart')).filter(function (k) {
        return k.style.display !== 'none';
      }).length;
      if (!gorunen) g.style.display = 'none';
      else {
        var bs = g.querySelector('.eg-bek-baslik');
        if (bs) bs.lastChild.textContent = t('eg_odeme_bekliyor') + ' (' + gorunen + ')';
      }
    }
    if (gizliBek > 0) {
      var n = document.createElement('div');
      n.className = 'sd-gizli-not';
      n.innerHTML =
        '<span class="sd-unlem">!</span><span>Başka eğitmenlerde ' + gizliBek + ' sınıf ödeme bekliyor ›</span>';
      n.onclick = function () {
        sdEgitmenSec('hepsi');
      };
      w.parentNode.insertBefore(n, w.nextSibling);
    }
  }
}
