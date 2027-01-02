import { sarmala } from '../cekirdek/ekler.js';
import { kartOynat } from '../ekran/kart-gpu.js';
import { OZEL_OG_ACIK, toggleOzelOgAcik } from './ozel-dersler-ekrani.js';

export function baslat() {
  /* Özel Dersler → Öğrenciler: kart kapanırken yumuşak daralma (kart baştan çizildiği için ayrı ele alınır) */
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!Element.prototype.animate || typeof toggleOzelOgAcik !== 'function') return;

  /** @param {string} id */
  function kartBul(id) {
    var h = document.querySelector('#ozel-list .ozel-og-header[onclick*="' + id + '"]');
    return h ? h.closest('.ozel-og-kart') : null;
  }
  /* Açılış: kart eski boyundan yeni boyuna uzar, içerik sırayla belirir (Ödemeler kartlarıyla aynı süre ve eğri) */
  /** @param {Oge} k @param {number} h0 */
  function acilis(k, h0) {
    if (!k) return;
    var h1 = k.getBoundingClientRect().height;
    if (h1 - h0 < 16) return;
    k.__acAnim = true; /* genel açılış betiği aynı kartı ikinci kez canlandırmaz */
    setTimeout(function () {
      k.__acAnim = false;
    }, 700);
    var bas = k.querySelector('.ozel-og-header'),
      ust = k.getBoundingClientRect().top;
    kartOynat({
      sirali: true,
      ac: [].slice.call(k.children).filter(function (c) {
        /* kapalıyken de görünen başlık ve ödeme çizgisi yerinde kalır */
        return c !== bas && c.getBoundingClientRect().bottom - ust > h0 - 4;
      })
    });
  }
  sarmala(
    'toggleOzelOgAcik',
    (/** @type {Function} */ asil) =>
      function (/** @type {string} */ id) {
        var kapaniyor = false,
          liste = document.getElementById('ozel-list'),
          k0 = null,
          h0 = 0,
          y0 = window.scrollY;
        try {
          kapaniyor = typeof OZEL_OG_ACIK !== 'undefined' && OZEL_OG_ACIK.has(id);
          k0 = kartBul(id);
          if (k0) h0 = k0.getBoundingClientRect().height;
        } catch (e) {}
        if (kapaniyor && liste) liste.__kg2 = true; /* genel liste süzülmesi devre dışı; kartın kendi daralması var */
        var r = asil.apply(this, arguments);
        if (kapaniyor && liste) {
          try {
            var k1 = kartBul(id);
            if (k1 && h0 > 0) {
              var h1 = k1.getBoundingClientRect().height;
              if (h0 - h1 >= 16) kartOynat({ uzat: [[k1, h0]], y0 });
            }
          } catch (e) {}
          setTimeout(function () {
            liste.__kg2 = false;
          }, 400);
        } else if (liste && h0 > 0) {
          try {
            acilis(kartBul(id), h0);
          } catch (e) {}
        }
        return r;
      }
  );
  /* Kart içindeki paket satırı: aynı açılış/kapanış */

  sarmala(
    'togglePaketAcik',
    (/** @type {Function} */ pAsil) =>
      function (/** @type {string} */ id) {
        var bul = function () {
          return document.querySelector('#ozel-list .ozel-paket[onclick*="togglePaketAcik(\'' + id + '\')"]');
        };
        var p0 = bul(),
          h0 = p0 ? p0.getBoundingClientRect().height : 0,
          y0 = window.scrollY,
          liste = document.getElementById('ozel-list');
        if (p0 && liste) liste.__kg2 = true;
        var r = pAsil.apply(this, arguments);
        if (p0 && liste) {
          try {
            var p1 = bul(),
              h1 = p1 ? p1.getBoundingClientRect().height : 0;
            if (p1 && h1 > h0) acilis(p1, h0);
            else if (p1 && h0 - h1 >= 16) kartOynat({ uzat: [[p1, h0]], y0 });
          } catch (e) {}
          setTimeout(function () {
            liste.__kg2 = false;
          }, 400);
        }
        return r;
      }
  );
}
