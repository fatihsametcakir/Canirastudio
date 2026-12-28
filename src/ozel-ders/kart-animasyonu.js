import { sarmala } from '../cekirdek/ekler.js';
import { OZEL_OG_ACIK, toggleOzelOgAcik } from './ozel-dersler-ekrani.js';

export function baslat() {
  /* Özel Dersler → Öğrenciler: kart kapanırken yumuşak daralma (kart baştan çizildiği için ayrı ele alınır) */
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!Element.prototype.animate || typeof toggleOzelOgAcik !== 'function') return;

  function kartBul(id) {
    var h = document.querySelector('#ozel-list .ozel-og-header[onclick*="' + id + '"]');
    return h ? h.closest('.ozel-og-kart') : null;
  }
  /* Açılış: kart eski boyundan yeni boyuna uzar, içerik sırayla belirir (Ödemeler kartlarıyla aynı süre ve eğri) */
  function acilis(k, h0) {
    if (!k) return;
    var h1 = k.getBoundingClientRect().height;
    if (h1 - h0 < 16) return;
    var ov = k.style.overflow,
      EG = 'cubic-bezier(.22,.8,.2,1)';
    k.style.overflow = 'hidden';
    k.__acAnim = true; /* __acAnim: genel açılış betiği aynı kartı ikinci kez canlandırmaz */
    var a = k.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 340, easing: EG, fill: 'backwards' }),
      bitti = false;
    var bit = function () {
      if (bitti) return;
      bitti = true;
      k.style.overflow = ov;
      k.__acAnim = false;
    };
    a.onfinish = a.oncancel = bit;
    setTimeout(bit, 700);
    var bas = k.querySelector('.ozel-og-header'),
      ust = k.getBoundingClientRect().top,
      n = 0;
    [].slice.call(k.children).forEach(function (c) {
      if (c === bas || c.getBoundingClientRect().bottom - ust <= h0 - 4)
        return; /* kapalıyken de görünen başlık ve ödeme çizgisi yerinde kalır */
      c.animate(
        [
          { opacity: 0, transform: 'translateY(-8px)' },
          { opacity: 1, transform: 'none' }
        ],
        { duration: 260, delay: 50 + n++ * 38, easing: EG, fill: 'backwards' }
      );
    });
  }
  sarmala(
    'toggleOzelOgAcik',
    asil =>
      function (id) {
        var kapaniyor = false,
          liste = document.getElementById('ozel-list'),
          k0 = null,
          h0 = 0;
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
              if (h0 - h1 >= 16) {
                var ov = k1.style.overflow;
                k1.style.overflow = 'hidden';
                var a = k1.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], {
                  duration: 280,
                  easing: 'cubic-bezier(.4,0,.2,1)',
                  fill: 'backwards'
                });
                var bit = function () {
                  k1.style.overflow = ov;
                };
                a.onfinish = a.oncancel = bit;
                setTimeout(bit, 600);
              }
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
    pAsil =>
      function (id) {
        var bul = function () {
          return document.querySelector('#ozel-list .ozel-paket[onclick*="togglePaketAcik(\'' + id + '\')"]');
        };
        var p0 = bul(),
          h0 = p0 ? p0.getBoundingClientRect().height : 0,
          liste = document.getElementById('ozel-list');
        if (p0 && liste) liste.__kg2 = true;
        var r = pAsil.apply(this, arguments);
        if (p0 && liste) {
          try {
            var p1 = bul(),
              h1 = p1 ? p1.getBoundingClientRect().height : 0;
            if (p1 && h1 > h0) acilis(p1, h0);
            else if (p1 && h0 - h1 >= 16) {
              var ov = p1.style.overflow;
              p1.style.overflow = 'hidden';
              var a = p1.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], {
                duration: 280,
                easing: 'cubic-bezier(.4,0,.2,1)',
                fill: 'backwards'
              });
              var bit = function () {
                p1.style.overflow = ov;
              };
              a.onfinish = a.oncancel = bit;
              setTimeout(bit, 600);
            }
          } catch (e) {}
          setTimeout(function () {
            liste.__kg2 = false;
          }, 400);
        }
        return r;
      }
  );
}
