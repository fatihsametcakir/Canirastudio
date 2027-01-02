import { sarmala } from '../cekirdek/ekler.js';
import { bildirimYeniSayi } from './bildirim-olaylari.js';
import { LANG } from '../dil/ceviri.js';
import { ata_onayKarar, onayKarar } from '../onay/onay-karari.js';
import { geriAlBildirimi } from '../ortak/bildirim-kutusu.js';
import { _NOTIF_B, _NOTIF_N, _NOTIF_O } from './durum.js';

/** @param {string} tr @param {string} en @param {string} ru */
let L = function (tr, en, ru) {
  return typeof LANG !== 'undefined' && LANG === 'en' ? en : LANG === 'ru' ? ru : tr;
};
/* 1) Bekleyen iş özeti: çanın en üstünde dokunulabilir kısa liste */
let PEND = null;
/* 3) Reddet: 5 saniye geri alma süresi (süre dolunca ya da ekrandan çıkılınca işlem yapılır) */
let _ok;
function bitir() {
  if (!PEND) return;
  var p = PEND;
  PEND = null;
  clearTimeout(p.t);
  if (p.el) p.el.remove();
  try {
    _ok(p.id, 'reddet');
  } catch (e) {}
}

export function baslat() {
  sarmala(
    'bildirimlerAc',
    (/** @type {Function} */ _ba) =>
      async function () {
        var ozetOn = {};
        try {
          ozetOn.odeme = bildirimYeniSayi('odeme');
          ozetOn.ogrenci = bildirimYeniSayi('ogrenci');
        } catch (e) {}
        var r = await _ba.apply(this, arguments);
        try {
          var c = document.getElementById('bildirimler-sayfa-content');
          if (c) {
            var not =
                (typeof _NOTIF_N !== 'undefined' ? _NOTIF_N : 0) + (typeof _NOTIF_B !== 'undefined' ? _NOTIF_B : 0),
              onay = typeof _NOTIF_O !== 'undefined' ? _NOTIF_O : 0;
            var ch = [];
            if (onay > 0)
              ch.push(['onay', '<b>' + onay + '</b> ' + L('onay bekliyor', 'awaiting approval', 'ожидают одобрения')]);
            if (not > 0) ch.push(['notlar', '<b>' + not + '</b> ' + L('yeni not', 'new notes', 'новых заметок')]);
            if (ozetOn.odeme > 0)
              ch.push(['odeme', '<b>' + ozetOn.odeme + '</b> ' + L('yeni ödeme', 'new payments', 'новых платежей')]);
            if (ozetOn.ogrenci > 0)
              ch.push([
                'ogrenci',
                '<b>' + ozetOn.ogrenci + '</b> ' + L('yeni öğrenci', 'new students', 'новых учеников')
              ]);
            var d = document.createElement('div');
            d.className = 'bld-ozet';
            d.innerHTML = ch.length
              ? ch
                  .map(function (x) {
                    return (
                      '<button type="button" class="bld-chip" onclick="bildirimlerAc(\'' +
                      x[0] +
                      '\')">' +
                      x[1] +
                      '</button>'
                    );
                  })
                  .join('')
              : '<div class="bld-tamam">' +
                L('Bekleyen iş yok ✓', 'Nothing pending ✓', 'Нет ожидающих дел ✓') +
                '</div>';
            c.insertBefore(d, c.firstElementChild.nextSibling);
            if (PEND) {
              var b = c.querySelector('[onclick*="' + PEND.id + '"][onclick*="reddet"]');
              var k = b && b.closest('.portal-not-item');
              if (k) k.style.display = 'none';
            }
          }
        } catch (e) {}
        return r;
      }
  );
  _ok = onayKarar;
  if (_ok) {
    ata_onayKarar(function (/** @type {string} */ id, /** @type {string} */ karar) {
      if (karar !== 'reddet') return _ok.apply(this, arguments);
      bitir();
      var b = document.querySelector('[onclick*="' + id + '"][onclick*="reddet"]');
      var k = b && b.closest('.portal-not-item');
      if (k) k.style.display = 'none';
      var el = { remove: function () {} };
      PEND = { id: id, el: el, t: setTimeout(bitir, 8000) };
      geriAlBildirimi(L('Talep reddedildi', 'Request rejected', 'Запрос отклонён'), async function () {
        if (!PEND || PEND.id !== id) throw new Error('süre doldu');
        clearTimeout(PEND.t);
        PEND = null;
        if (k) k.style.display = '';
      });
      return Promise.resolve();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) bitir();
    });
    window.addEventListener('pagehide', bitir);
  }
}
