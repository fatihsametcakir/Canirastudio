import { S } from '../cekirdek/durum.js';
import { LANG } from '../dil/ceviri.js';
import { dersSiniri } from './ders-saati.js';
import { hesaplaOdemeDersTarihleri } from './odeme-ders-tarihleri.js';
import { odemelerOgSinif } from './sinif-donemleri.js';

/** @param {HakSonucu} h */
function hediyeKisa(h) {
  var g = /** @type {number} */ (h.hediye);
  if (!(g > 0)) return '';
  if (h.hediyeDonem) {
    var p = g / 4;
    if (LANG === 'en') return p + ' gift ' + (p > 1 ? 'packages' : 'package');
    if (LANG === 'ru') return p + ' подарочный пакет';
    return p + ' hediye paket';
  }
  if (LANG === 'en') return g + ' gift ' + (g > 1 ? 'lessons' : 'lesson');
  if (LANG === 'ru') return g + ' ' + (g === 1 ? 'подарочный урок' : g < 5 ? 'подарочных урока' : 'подарочных уроков');
  return g + ' hediye ders';
}
/** @param {HakSonucu | null} h @param {boolean} [parantez] */
export function manuelKisa(h, parantez) {
  var m = h && /** @type {number} */ (h.manuel) > 0 ? /** @type {number} */ (h.manuel) : 0,
    g = h && /** @type {number} */ (h.hediye) > 0 ? /** @type {number} */ (h.hediye) : 0;
  if ((!m && !g) || !h || h.hak == null) return '';
  var w = { en: ['package', 'manual'], ru: ['пакет', 'вручную'] }[LANG] || ['paket', 'manuel'];
  var paket = Math.max(0, h.hak - m - g);
  var s = paket + ' ' + w[0];
  if (g) s += ' + ' + hediyeKisa(h);
  if (m) s += ' + ' + m + ' ' + w[1];
  return parantez ? '(' + s + ')' : s;
}

// Kalan dersin kaçı hediye? (yalnız gösterim için h.hediye / h.hediyeDonem ekler, ders sayısını değiştirmez)
/** @param {HakSonucu | null} h @param {string} ogId @param {string} siId @returns {HakSonucu | null} */
export function hediyePayiEkle(h, ogId, siId) {
  try {
    if (!h || h.hak == null || !(h.hak > 0)) return h;
    var si = (S.siniflar || []).find(function (s) {
      return s.id === siId;
    });
    var k =
      si &&
      (si.kayitlar || []).find(function (x) {
        return x.ogrenciId === ogId;
      });
    if (!k || k.tip !== 'paket') return h;
    var ods = (odemelerOgSinif(ogId, siId) || []).filter(function (o) {
      return o.hediye && o.tarih;
    });
    if (!ods.length) return h;
    var G = 0,
      donem = true;
    var bg = dersSiniri(/** @type {Sinif} */ (si));
    hesaplaOdemeDersTarihleri(ogId, siId).forEach(function (x) {
      if (!x.od.hediye) return;
      var n = x.tarihler.filter(function (d) {
        return d >= bg;
      }).length;
      if (!n) return;
      G += n;
      if (x.od.odTip === 'tekders' || (x.od.dersSayisiOzel != null && x.od.dersSayisiOzel % 4 !== 0)) donem = false;
    });
    // @ts-expect-error: manuel yoksa karşılaştırma zaten yanlış çıkar
    var zincir = h.hak - (h.manuel > 0 ? h.manuel : 0);
    var g = Math.min(G, Math.max(0, zincir));
    if (g > 0) {
      h.hediye = g;
      h.hediyeDonem = donem && g % 4 === 0;
    }
  } catch (e) {}
  return h;
}
