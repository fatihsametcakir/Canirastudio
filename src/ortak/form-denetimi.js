// Zorunlu alan eksikse pop-up yok: eksik alan kızarıp parlar, altta yazı çıkar
/** @param {string} modalId */
export function eksikTemizle(modalId) {
  const m = document.getElementById(modalId);
  if (!m) return;
  m.querySelectorAll('.eksik-alan').forEach(e => e.classList.remove('eksik-alan'));
  const h = m.querySelector('.eksik-mesaj');
  if (h) h.style.display = 'none';
}
/** @param {string} modalId @param {any} [mesaj] @param {string[]} idler */
export function eksikGoster(modalId, idler, mesaj) {
  const m = document.getElementById(modalId);
  if (!m) return;
  eksikTemizle(modalId);
  idler.forEach(id => {
    const e = document.getElementById(id);
    if (e) e.classList.add('eksik-alan');
  });
  let h = m.querySelector('.eksik-mesaj');
  if (!h) {
    h = document.createElement('div');
    h.className = 'eksik-mesaj';
    const fa = m.querySelector('.form-actions');
    if (fa) fa.parentNode.insertBefore(h, fa);
    else m.querySelector('.sheet').appendChild(h);
  }
  h.textContent = mesaj || 'Zorunlu alanları doldurun';
  h.style.display = 'block';
  const ilk = document.getElementById(idler[0]);
  if (ilk && ilk.scrollIntoView) ilk.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
export function dpEksikTemizle() {
  eksikTemizle('m-ders-planla');
}
/** @param {string} [mesaj] @param {string[]} idler */
export function dpEksikGoster(idler, mesaj) {
  eksikGoster('m-ders-planla', idler, mesaj || 'Zorunlu alanları seçiniz');
}
/** @param {Event | InputEvent | PointerEvent} e */
function eksikAlanDegisti(e) {
  const t = e.target;
  if (!t || !t.closest) return;
  const m = t.closest('.overlay');
  if (!m || !m.querySelector('.eksik-alan')) return;
  if (e.type === 'click') {
    if (t.closest('.seg-btn')) {
      m.querySelectorAll('#seg-k,#seg-e').forEach((/** @type {HTMLElement} */ x) => x.classList.remove('eksik-alan'));
    }
    if (t.closest('.ay-btn')) {
      const g = m.querySelector('#od-ay-grid');
      if (g) g.classList.remove('eksik-alan');
    }
  } else if (t.classList && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) {
    if (t.id === 'dp-ogrenci' || t.id === 'dp-ogrenci-eg') {
      if (t.value)
        m.querySelectorAll('#dp-ogrenci,#dp-ogrenci-eg').forEach((/** @type {HTMLElement} */ x) =>
          x.classList.remove('eksik-alan')
        );
    } else if (t.id === 'og-tel-ulke' || t.id === 'og-tel-numara') {
      if (t.value)
        m.querySelectorAll('#og-tel-ulke,#og-tel-numara').forEach((/** @type {HTMLElement} */ x) =>
          x.classList.remove('eksik-alan')
        );
    } else if (t.value !== '') t.classList.remove('eksik-alan');
  }
  if (!m.querySelector('.eksik-alan')) {
    const h = m.querySelector('.eksik-mesaj');
    if (h) h.style.display = 'none';
  }
}

export function baslat() {
  ['input', 'change', 'click'].forEach(ev => document.addEventListener(ev, eksikAlanDegisti, true));
}
