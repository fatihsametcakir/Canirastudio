import { sarmala } from '../cekirdek/ekler.js';
import { L3 } from '../dil/ceviri.js';

/* Sınıf / öğrenci formu: iki sütun + açıklamalar 'i' düğmesinde */

function alan(id) {
  var e = document.getElementById(id);
  return e ? e.closest('.sheet>.field') : null;
}
/* Etiketler tek satır: sığmayan etiketin yazısı küçülür (hesapla, bir kez yaz) */
/** @param {HTMLElement} m */
function sigdir(m) {
  var L = [].map.call(m.querySelectorAll('.sheet>.field>label'), function (l) {
    if (!l.offsetParent) return null;
    var ad = l.querySelector('.fs-ad') || l,
      r = document.createRange();
    r.selectNodeContents(ad);
    var su = parseFloat(getComputedStyle(ad).fontSize) || 12,
      yer = l.clientWidth - (ad === l ? 0 : 24);
    return {
      ad: ad,
      su: su,
      fs: Math.max(8.5, Math.min(12, Math.floor(((12 * yer) / ((r.getBoundingClientRect().width * 12) / su)) * 4) / 4))
    };
  });
  L.forEach(function (x) {
    if (x && Math.abs(x.fs - x.su) > 0.1) x.ad.style.setProperty('font-size', x.fs + 'px', 'important');
  });
}

export function baslat() {
  [
    ['si-dans', 1],
    ['si-seviye'],
    ['si-egitmen', 1],
    ['si-asistan-pct'],
    ['si-egitmen2'],
    ['si-asistan2-pct'],
    ['si-gun', 1],
    ['si-saat'],
    ['si-paket', 1],
    ['si-tekders'],
    ['og-ad', 1],
    ['og-soyad']
  ].forEach(function (a) {
    var f = alan(a[0]);
    if (!f) return;
    f.classList.add('fs-y');
    if (a[1]) f.classList.add('fs-bas');
    var l = f.querySelector('label'),
      ac = f.querySelector('div[style*="font-size:11px"]');
    if (!l || !ac) return;
    var anahtar = l.getAttribute('data-i18n'),
      ad = document.createElement('span');
    ad.className = 'fs-ad';
    if (anahtar) {
      ad.setAttribute('data-i18n', anahtar);
      l.removeAttribute('data-i18n');
    }
    ad.textContent = l.textContent;
    l.textContent = '';
    l.appendChild(ad);
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'fs-i';
    b.textContent = 'i';
    b.setAttribute('aria-expanded', 'false');
    b.setAttribute('aria-label', L3('Açıklama', 'Info', 'Пояснение'));
    b.onclick = function (e) {
      e.preventDefault();
      e.stopPropagation();
      var g = ac.classList.toggle('fs-acik-gizli');
      b.setAttribute('aria-expanded', String(!g));
    };
    l.appendChild(b);
    ac.classList.add('fs-acik-gizli');
  });
  ['openSinifModal', 'openOgrenciModal'].forEach(function (n, i) {
    var o = window[n];
    if (typeof o !== 'function') return;
    sarmala(
      n,
      (/** @type {Function} */ o) =>
        function () {
          var r = o.apply(this, arguments);
          try {
            var m = document.getElementById(i ? 'm-ogrenci' : 'm-sinif');
            sigdir(m);
            requestAnimationFrame(function () {
              sigdir(m);
            });
          } catch (e) {}
          return r;
        }
    );
  });
}
