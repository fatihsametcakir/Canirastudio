import { IPT, NEDEN, VAZ, esc } from './silme-kilidi-metin.js';
import { L3 } from '../dil/ceviri.js';
import { closeModal, openModal } from '../ortak/pencere.js';

/* ── Neden penceresi (ortada): boş neden kabul edilmez. Vazgeçilirse null döner ── */
let NC = null;
export function nedenSor(o) {
  if (NC) {
    const f = NC;
    NC = null;
    f(null);
  }
  /** @param {string} i */
  const g = i => document.getElementById(i);
  g('nd-baslik').textContent = o.baslik;
  g('nd-mesaj').textContent = o.mesaj || '';
  g('nd-etiket').textContent = NEDEN() + ' *';
  g('nd-satirlar').innerHTML = (o.satirlar || [])
    .filter(Boolean)
    .map((/** @type {string | { a: string, b: string, uyari?: boolean }} */ x) =>
      typeof x === 'string'
        ? '<div class="sk-satir"><span>' + esc(x) + '</span></div>'
        : '<div class="sk-satir' +
          (x.uyari ? ' uyari' : '') +
          '"><span>' +
          esc(x.a) +
          '</span><b>' +
          esc(x.b) +
          '</b></div>'
    )
    .join('');
  g('nd-neden').value = '';
  g('nd-neden').placeholder =
    o.ornek || L3('Örn. yanlış girildi', 'E.g. entered by mistake', 'Напр. введено по ошибке');
  g('nd-hata').style.display = 'none';
  g('nd-hata').textContent = L3('Neden yazın', 'Enter a reason', 'Укажите причину');
  g('nd-vazgec').textContent = VAZ();
  g('nd-tamam').textContent = o.tamam || IPT();
  openModal('m-neden');
  return new Promise(r => {
    NC = r;
  });
}
/** @param {boolean} ok */
export function nedenBitir(ok) {
  const v = document.getElementById('nd-neden').value.trim();
  if (ok && !v) {
    document.getElementById('nd-hata').style.display = 'block';
    document.getElementById('nd-neden').focus();
    return;
  }
  const f = NC;
  NC = null;
  closeModal('m-neden');
  if (f) f(ok ? v : null);
}
