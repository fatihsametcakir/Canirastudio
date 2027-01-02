import { ekraniCiz } from '../cekirdek/cizim.js';

// ── TEMA SİSTEMİ ───────────────────────────────────────
export const TEMALAR = {
  varsayilan: {
    ad: 'Koyu',
    bg: '#0d0d14',
    surface: '#16161f',
    surface2: '#1e1e2a',
    border: '#ffffff14',
    border2: '#ffffff22',
    text: '#f2f0fa',
    text2: '#d5d3e6',
    text3: '#c7c4dc',
    accent: '#ff6b6b',
    renkler: ['#0d0d14', '#16161f', '#ff6b6b', '#a78bfa']
  },
  white: {
    ad: 'Açık',
    bg: '#f1ecdf',
    surface: '#faf7f0',
    surface2: '#ebe5d6',
    border: '#4a3c1c1c',
    border2: '#4a3c1c2a',
    text: '#1a1a2e',
    text2: '#38385a',
    text3: '#4a4a6e',
    accent: '#ff6b6b',
    renkler: ['#f1ecdf', '#faf7f0', '#ff6b6b', '#ebe5d6']
  }
};
export let AKTİF_TEMA = localStorage.getItem('aktif_tema') || 'sistem'; // 'sistem' = telefonun koyu/açık ayarını izler
// ── Tema kontrast ayarı (WCAG) ─────────────────────────
// Her temada yazı ve renkli etiket/buton metinleri zeminlerine karşı yeterli kontrasta (≥4.5) getirilir.
/** @param {string} h */
function _hex2rgb(h) {
  h = String(h).replace('#', '');
  if (h.length === 3)
    h = h
      .split('')
      .map(c => c + c)
      .join('');
  return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) || 0);
}
/** @param {number[]} c */
function _rgb2hex(c) {
  return (
    '#' +
    c
      .map(v =>
        Math.max(0, Math.min(255, Math.round(v)))
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  );
}
/** @param {number[]} c */
function _lum(c) {
  /** @param {number} v */
  const f = v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
}
/** @param {number[]} a @param {number[]} b */
function _kontrast(a, b) {
  const l1 = _lum(a),
    l2 = _lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
/** @param {number} o @param {number[]} a @param {number[]} b */
function _karis(a, b, o) {
  return a.map((v, i) => v * o + b[i] * (1 - o));
}
/** @param {number[]} c */
function _rgb2hsl(c) {
  let [r, g, b] = c.map(v => v / 255);
  const mx = Math.max(r, g, b),
    mn = Math.min(r, g, b);
  let h = 0,
    s = 0;
  const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}
/** @param {number} h @param {number} s @param {number} l */
function _hsl2rgb(h, s, l) {
  /** @param {number} p @param {number} q @param {number} t */
  const f = (p, q, t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s,
    p = 2 * l - q;
  return [f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255];
}
// renk, tüm zeminlere karşı en az "hedef" kontrasta ulaşana dek açılır/koyulaşır (tonu korunur)
/** @param {string} hex @param {number} hedef @param {boolean} acikZemin @param {number[][]} zeminler */
function kontrastliRenk(hex, zeminler, hedef, acikZemin) {
  let c = _hex2rgb(hex);
  const en = () => Math.min(...zeminler.map(z => _kontrast(c, z)));
  if (en() >= hedef) return _rgb2hex(c);
  let [h, s, l] = _rgb2hsl(c);
  for (let i = 0; i < 60 && en() < hedef; i++) {
    l += acikZemin ? -0.015 : 0.015;
    l = Math.max(0, Math.min(1, l));
    c = _hsl2rgb(h, s, l);
  }
  return _rgb2hex(c);
}
function temaKontrastUygula(t) {
  const r = document.documentElement.style;
  const bg = _hex2rgb(t.bg),
    su = _hex2rgb(t.surface),
    s2 = _hex2rgb(t.surface2);
  const acik = _lum(bg) > 0.4;
  const zem = [bg, su, s2];
  r.setProperty('--text', kontrastliRenk(t.text, zem, 9, acik));
  r.setProperty('--text2', kontrastliRenk(t.text2, zem, 7, acik));
  r.setProperty('--text3', kontrastliRenk(t.text3, zem, 5.2, acik));
  // Renkli metinler (etiket/buton yazısı): zemin ve %20 renk tonlu zeminlere karşı
  const sem = {
    accent: t.accent,
    purple: '#a78bfa',
    cyan: '#22d3ee',
    green: '#34d399',
    amber: '#fbbf24',
    pink: '#f472b6'
  };
  Object.entries(sem).forEach(([ad, hx]) => {
    const rgb = _hex2rgb(hx);
    const z = [...zem, _karis(rgb, su, 0.2), _karis(rgb, s2, 0.2)];
    const yeni = kontrastliRenk(hx, z, 5.6, acik);
    r.setProperty('--' + ad, yeni);
    if (ad === 'accent') r.setProperty('--accentbg', yeni + '22');
  });
  // Dolu (kırmızı) buton: beyaz yazı ≥4.6 kontrastlı olacak şekilde koyulaşır
  const beyaz = [255, 255, 255];
  const b1 = kontrastliRenk('#b3303a', [beyaz], 4.6, true),
    b2 = kontrastliRenk('#8c1c24', [beyaz], 4.6, true);
  r.setProperty('--btn1', b1);
  r.setProperty('--btn2', b2);
  // Vurgu rengi zeminli öğelerin (seçili etiket vb.) üstündeki yazı: beyaz mı siyah mı daha okunaklı
  const ac = _hex2rgb(getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || t.accent);
  r.setProperty('--on-accent', _kontrast(ac, [255, 255, 255]) >= _kontrast(ac, [13, 13, 20]) ? '#fff' : '#0d0d14');
}
function sistemKoyuMu() {
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch (e) {
    return true;
  }
}
/** @param {string} secim */
export function temaUygula(secim) {
  if (secim !== 'sistem' && !TEMALAR[secim]) secim = 'varsayilan'; // kaldırılan eski temalar koyu temaya düşer
  AKTİF_TEMA = secim;
  try {
    localStorage.setItem('aktif_tema', secim);
  } catch (e) {}
  const temaAdi = secim === 'sistem' ? (sistemKoyuMu() ? 'varsayilan' : 'white') : secim;
  const t = TEMALAR[temaAdi];
  const r = document.documentElement.style;
  r.setProperty('--bg', t.bg);
  r.setProperty('--surface', t.surface);
  r.setProperty('--surface2', t.surface2);
  r.setProperty('--border', t.border);
  r.setProperty('--border2', t.border2);
  r.setProperty('--text', t.text);
  r.setProperty('--text2', t.text2);
  r.setProperty('--text3', t.text3);
  r.setProperty('--accent', t.accent);
  r.setProperty('--accentbg', t.accent + '22');
  temaKontrastUygula(t); // yazı ve vurgu renklerini bu temanın zeminlerine göre okunaklı hale getirir
  document.body.style.background = t.bg;
  // Açık (beyaz) tema mı? Açılış ekranı kontrastı buna göre ayarlanır
  {
    const h = (t.bg || '#000').replace('#', '');
    const rgb = [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) || 0);
    document.documentElement.dataset.acik = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2] > 150 ? '1' : '0';
  }
  // Tema grid'ini güncelle
  const grid = document.getElementById('tema-grid');
  if (grid) ekraniCiz('tema');
}

export function baslat() {
  // Telefonun koyu/açık ayarı değişince ('Sistem' seçiliyse) tema da değişsin
  try {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (AKTİF_TEMA === 'sistem') temaUygula('sistem');
    });
  } catch (e) {}
}
