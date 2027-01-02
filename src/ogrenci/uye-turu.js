/* Öğrenci Düzenle → Üye Türü */
import { L3 } from '../dil/ceviri.js';

// Öğrenci Düzenle → Üye Türü (yanlış seçim buradan düzeltilir; süren dondurma ve geçmiş dondurmalar değişmez)
export let OG_UYE = null; // null: dokunulmadı
/** @param {boolean | null} v */
export const uyeTuruAd = v =>
  v === true
    ? L3('Öğrenci', 'Student', 'Учащийся')
    : v === false
      ? L3('Standart Üye', 'Standard Member', 'Обычный участник')
      : '—';
/** @param {Ogrenci | null | undefined} og */
export function ogUyeCiz(og) {
  // og: düzenlenen kişi; yeni öğrencide alan gizli
  OG_UYE = null;
  const a = document.getElementById('og-uye-alan');
  if (!a) return;
  a.style.display = og && !og.asistan ? '' : 'none';
  document.getElementById('og-uye-et').textContent = L3('Üye Türü', 'Member Type', 'Тип участника');
  document.getElementById('og-uye-std').textContent = uyeTuruAd(false);
  document.getElementById('og-uye-ogr').textContent = uyeTuruAd(true);
  ogUyeIsaret(og ? og.okulOgrencisi : null);
}
/** @param {boolean | null | undefined} v */
function ogUyeIsaret(v) {
  [
    ['std', false],
    ['ogr', true]
  ].forEach(x => {
    const e = document.getElementById('og-uye-' + x[0]);
    e.classList.toggle('active', v === x[1]);
    e.setAttribute('aria-checked', v === x[1] ? 'true' : 'false');
  });
}
export function ogUyeSec(v) {
  OG_UYE = v;
  ogUyeIsaret(v);
}
