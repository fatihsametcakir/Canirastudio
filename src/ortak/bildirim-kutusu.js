import { L3 } from '../dil/ceviri.js';

// Silmeden sonra birkaç saniye "Geri al" bildirimi gösterir
/** @param {string} mesaj @param {Function} geriAl */
export function geriAlBildirimi(mesaj, geriAl) {
  const c = document.getElementById('toast-container');
  if (!c) return;
  const t = document.createElement('div');
  t.className = 'toast toast-success';
  t.style.pointerEvents = 'auto';
  t.style.display = 'flex';
  t.style.alignItems = 'center';
  t.style.gap = '12px';
  const m = document.createElement('span');
  m.textContent = mesaj;
  const b = document.createElement('button');
  b.textContent = L3('Geri al', 'Undo', 'Вернуть');
  b.style.cssText =
    'background:transparent;color:#fff;border:1.5px solid #ffffffb0;border-radius:99px;padding:4px 12px;font:inherit;font-size:13px;cursor:pointer;';
  const kapat = () => {
    t.classList.remove('show');
    setTimeout(() => t.remove(), 300);
  };
  b.onclick = async () => {
    b.disabled = true;
    kapat();
    try {
      await geriAl();
      showToast('Geri alındı ✓');
    } catch (e) {
      showToast('Geri alınamadı: ' + (e.message || e), 'error');
    }
  };
  t.append(m, b);
  c.appendChild(t);
  requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('show')));
  setTimeout(kapat, 8000);
}
/** @param {string} msg @param {string} [type] */
export function showToast(msg, type = 'success') {
  const c = document.getElementById('toast-container');
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  t.textContent = msg;
  c.appendChild(t);
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      t.classList.add('show');
    });
  });
  const dur = type === 'success' ? 2500 : 4000;
  setTimeout(() => {
    t.classList.remove('show');
    setTimeout(() => t.remove(), 300);
  }, dur);
}
/** @param {string} msg */
export function toastGoster(msg, sure = 2800) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), sure);
}

// Başka modüllerden değiştirilebilen değerler
/** @param {Function} v */
export function ata_toastGoster(v) {
  return (toastGoster = v);
}
