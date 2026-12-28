function initials(a, b) {
  return ((a || '')[0] || '').toUpperCase() + ((b || '')[0] || '').toUpperCase();
}
export const bosCta = (etiket, fn) =>
  '<button class="btn btn-accent" style="margin-top:14px;padding:12px 22px;" onclick="' +
  fn +
  '">＋ ' +
  etiket +
  '</button>';
