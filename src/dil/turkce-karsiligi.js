/* Dil sığdırma: ekrandaki çevrilmiş yazının Türkçe aslını bulur (Türkçe ölçü referanstır) */
import { LANG, TRK_EK } from './ceviri.js';
import { TRANSLATIONS } from './sozluk.js';
import { TX, TX_ORJ, txKur } from './otomatik-ceviri.js';

let TRK_BEL = {},
  TRK_REV = null,
  TRK_REVL = null;
function trkEk() {
  try {
    for (var k in TRK_EK) {
      var v = String(k).trim();
      if (v) {
        TRK_REV[v] = TRK_EK[k];
        delete TRK_BEL[v];
      }
    }
  } catch (e) {}
}
export function trkRev() {
  if (TRK_REVL === LANG && TRK_REV) {
    trkEk();
    return;
  }
  TRK_REV = {};
  TRK_BEL = {};
  TRK_REVL = LANG;
  try {
    var a = TRANSLATIONS[LANG],
      b = TRANSLATIONS.tr;
    for (var k in a) {
      if (typeof a[k] === 'string' && typeof b[k] === 'string' && a[k].trim() && a[k] !== b[k]) {
        var kk = a[k].trim();
        if (kk in TRK_REV && TRK_REV[kk] !== b[k].trim()) {
          if (b[k].trim().length < TRK_REV[kk].length) TRK_REV[kk] = b[k].trim();
        } else
          TRK_REV[kk] =
            b[
              k
            ].trim(); /* aynı EN metin iki Türkçe metne denk geliyorsa (Hepsi/Tümü) kısa olanın genişliği esas alınır */
      }
    }
  } catch (e) {}
  try {
    if (!TX.built) txKur();
    TX[LANG].forEach(function (/** @type {string} */ v, /** @type {string} */ k) {
      if (typeof v === 'string' && v.trim() && !(v.trim() in TRK_REV)) TRK_REV[v.trim()] = k;
    });
  } catch (e) {}
  trkEk();
}
export function trkMetin(n) {
  var v = n.nodeValue,
    o = TX_ORJ.get(n),
    tv = v.trim();
  if (!tv) return null;
  // Aynı çeviri iki Türkçe metne denk gelebilir ('Details' = 'Detay' ve 'Dağılımı gör'): öğenin kendi çeviri anahtarı varsa onun Türkçesi esastır
  var ank = n.parentElement && n.parentElement.getAttribute('data-i18n'),
    ta = ank && TRANSLATIONS.tr[ank];
  if (typeof ta === 'string' && String(TRANSLATIONS[LANG][ank]).trim() === tv) return v.replace(tv, () => ta.trim());
  if (o && o.out === v) return o.tr;
  if (TRK_REV[tv] !== undefined && !TRK_BEL[tv]) return v.replace(tv, TRK_REV[tv]);
  var m = /^([^\p{L}\p{N}]*)([\s\S]*?)([^\p{L}\p{N}]*)$/u.exec(tv);
  if (m && m[2] && TRK_REV[m[2]] !== undefined && !TRK_BEL[m[2]]) return v.replace(tv, m[1] + TRK_REV[m[2]] + m[3]);
  var q = /^([\d\s.,:\/%+\-−₺]*)([\s\S]*?)([\d\s.,:\/%+\-−₺]*)$/.exec(tv);
  if (q && q[2] && (q[1] || q[3]) && TRK_REV[q[2]] !== undefined && !TRK_BEL[q[2]])
    return v.replace(tv, q[1] + TRK_REV[q[2]] + q[3]);
  return null;
}
