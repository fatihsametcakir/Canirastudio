/** @param {string} btnId @param {string} val */
export function toggleClear(btnId, val) {
  const b = document.getElementById(btnId);
  if (b) b.classList.toggle('visible', val.length > 0);
}
/** @param {string} inputId @param {Function} cb */
export function clearSearch(inputId, cb) {
  const el = document.getElementById(inputId);
  if (el) {
    el.value = '';
    const clr = document.getElementById(inputId + '-clear');
    if (clr) clr.classList.remove('visible');
  }
  if (cb) cb();
}
