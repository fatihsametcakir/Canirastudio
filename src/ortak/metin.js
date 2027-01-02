import { LANG, t } from '../dil/ceviri.js';

/** @param {string} etiket @param {string} fn */
export const bosCta = (etiket, fn) =>
  '<button class="btn btn-accent" style="margin-top:14px;padding:12px 22px;" onclick="' +
  fn +
  '">＋ ' +
  etiket +
  '</button>';

// '1 ученик, 2 ученика, 5 учеников' / '1 student, 2 students' (teknik adı: pluralization)
/** @param {number} n */
export function ogrenciAdet(n) {
  const o = n % 10,
    y = n % 100;
  const ru =
    o === 1 && y !== 11
      ? 'lbl_ogrenci_bir'
      : o >= 2 && o <= 4 && (y < 12 || y > 14)
        ? 'lbl_ogrenci_az'
        : 'lbl_ogrenci_kucuk';
  return n + ' ' + t(LANG === 'ru' ? ru : n === 1 ? 'lbl_ogrenci_bir' : 'lbl_ogrenci_kucuk');
}

/** @param {string} s */
export function waHtmlEsc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** @param {string | undefined} v */
export const egEsc = v =>
  String(v == null ? '' : v).replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );

export function fmtSaat(s) {
  return s % 1 === 0 ? s.toString() : Math.floor(s) + '.5';
}

/** @param {string} x */
export const _kEsc = x =>
  String(x == null ? '' : x).replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
