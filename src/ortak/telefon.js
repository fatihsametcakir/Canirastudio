// ── Telefon: ülke kodu + numara ──────────────────────────
const ULKE_KODLARI = [
  { kod: '90', ad: 'Türkiye', bayrak: '🇹🇷' },
  { kod: '49', ad: 'Almanya', bayrak: '🇩🇪' },
  { kod: '7', ad: 'Rusya', bayrak: '🇷🇺' },
  { kod: '1', ad: 'ABD/Kanada', bayrak: '🇺🇸' },
  { kod: '44', ad: 'İngiltere', bayrak: '🇬🇧' },
  { kod: '33', ad: 'Fransa', bayrak: '🇫🇷' },
  { kod: '39', ad: 'İtalya', bayrak: '🇮🇹' },
  { kod: '34', ad: 'İspanya', bayrak: '🇪🇸' },
  { kod: '31', ad: 'Hollanda', bayrak: '🇳🇱' },
  { kod: '994', ad: 'Azerbaycan', bayrak: '🇦🇿' },
  { kod: '380', ad: 'Ukrayna', bayrak: '🇺🇦' },
  { kod: '995', ad: 'Gürcistan', bayrak: '🇬🇪' },
  { kod: '30', ad: 'Yunanistan', bayrak: '🇬🇷' },
  { kod: '359', ad: 'Bulgaristan', bayrak: '🇧🇬' },
  { kod: '971', ad: 'BAE', bayrak: '🇦🇪' }
];
function ulkeSelectDoldur() {
  const sel = document.getElementById('og-tel-ulke');
  if (!sel || sel.options.length) return; // zaten dolu
  sel.innerHTML =
    ULKE_KODLARI.map(u => `<option value="${u.kod}">${u.bayrak} +${u.kod}</option>`).join('') +
    '<option value="diger">🌍 Diğer</option>';
  sel.onchange = () => {
    document.getElementById('og-tel-diger-wrap').style.display = sel.value === 'diger' ? 'block' : 'none';
  };
}
// Kaydedilmiş tam telefon numarasını (ör. "905554442211") ülke kodu + yerel numara olarak ayırır
/** @param {string} tamTel */
function telAyristir(tamTel) {
  const d = (tamTel || '').replace(/\D/g, '');
  if (!d) return { ulke: '90', numara: '' };
  // En uzun eşleşen ülke kodunu bul (994, 380 gibi 3 haneli kodlar 90'dan önce denenir çakışmasın diye)
  const siraliKodlar = [...ULKE_KODLARI].sort((a, b) => b.kod.length - a.kod.length);
  for (const u of siraliKodlar) {
    if (d.startsWith(u.kod)) return { ulke: u.kod, numara: d.slice(u.kod.length) };
  }
  // Bilinen kod yoksa: tamamını "diğer" olarak numara alanına koy
  return { ulke: 'diger', numaraDiger: d, numara: '' };
}
/** @param {string} tamTel */
export function telFormuDoldur(tamTel) {
  ulkeSelectDoldur();
  const { ulke, numara, numaraDiger } = telAyristir(tamTel);
  const selEl = document.getElementById('og-tel-ulke');
  const digerWrap = document.getElementById('og-tel-diger-wrap');
  if (ulke === 'diger') {
    selEl.value = 'diger';
    digerWrap.style.display = 'block';
    document.getElementById('og-tel-diger-kod').value = '';
    document.getElementById('og-tel-numara').value = numaraDiger || '';
  } else {
    selEl.value = ulke;
    digerWrap.style.display = 'none';
    document.getElementById('og-tel-diger-kod').value = '';
    document.getElementById('og-tel-numara').value = numara;
  }
}
// Formdaki ülke kodu + yerel numara alanlarını tek bir temiz telefon dizisine birleştirir
export function telFormuBirlestir() {
  const selEl = document.getElementById('og-tel-ulke');
  const ulke =
    selEl.value === 'diger'
      ? (document.getElementById('og-tel-diger-kod').value || '').replace(/\D/g, '')
      : selEl.value;
  let numara = (document.getElementById('og-tel-numara').value || '').replace(/\D/g, '');
  if (numara.startsWith('0')) numara = numara.slice(1); // başında 0 kalırsa temizle
  if (!numara) return '';
  return ulke + numara;
}
// ── Telefon numaralarını topluca temizle ─────────────────
/** @param {string} raw */
export function telNormalizeEt(raw) {
  let d = (raw || '').replace(/\D/g, '');
  if (!d) return '';
  // Türk numarası kalıpları: 90+10 hane, 0+10 hane, ya da çıplak 10 hane (5 ile başlayan)
  if (d.startsWith('90') && d.length === 12) return d;
  if (d.startsWith('0') && d.length === 11) return '90' + d.slice(1);
  if (d.length === 10 && d.startsWith('5')) return '90' + d;
  // Tanınmayan/yabancı: sadece biçimlendirmeyi temizle, olduğu gibi bırak
  return d;
}
