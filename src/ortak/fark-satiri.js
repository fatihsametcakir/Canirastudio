import { L3 } from '../dil/ceviri.js';
import { waHtmlEsc } from './metin.js';

/* ESKİ → YENİ GÖSTERİMİ TEK STANDART (before → after): 'Alan: eski → yeni'. Eski değer yoksa yalnız yeni yazar, silinen değerde 'Kaldırıldı'.
   Yeni ekranda bu satır elle yazılmaz, bu işlev kullanılır */
/** @param {string} ad @param {string} eski @param {string} yeni */
export function farkSatiri(ad, eski, yeni) {
  const bos = (/** @type {string} */ v) =>
      v === null || v === undefined || v === '' || v === '—' || v === '— (silindi)',
    e = bos(eski) ? '' : String(eski),
    y = bos(yeni) ? (e ? L3('Kaldırıldı', 'Removed', 'Удалено') : '—') : String(yeni);
  const yeniB = '<b style="color:var(--text);">' + waHtmlEsc(y) + '</b>';
  return (
    (ad ? waHtmlEsc(ad) + ': ' : '') +
    (e && e !== y
      ? '<span style="display:inline-block;max-width:100%;"><s style="opacity:.7;">' +
        waHtmlEsc(e) +
        '</s> → ' +
        yeniB +
        '</span>'
      : yeniB)
  );
}
