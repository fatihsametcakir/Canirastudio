import { giderAyarlariTazele } from '../parametre/gider-verisi.js';

// ── Bilgisayarda (geniş ekran) kartlar yeni sayfa yerine kartın hemen altında açılır ──
export const MASAUSTU = () => window.matchMedia && window.matchMedia('(min-width:900px)').matches;
const INLINE_ORG = {};
/** @param {string} pgId @param {boolean} grid @param {HTMLElement} anchor */
export function inlineYerlestir(pgId, anchor, grid) {
  const pg = document.getElementById('pg-' + pgId);
  if (!pg || !anchor) return null;
  if (!INLINE_ORG[pgId]) INLINE_ORG[pgId] = { parent: pg.parentNode, next: pg.nextSibling };
  let slot =
    pg.parentNode && pg.parentNode.classList && pg.parentNode.classList.contains('inline-slot') ? pg.parentNode : null;
  if (!slot) {
    slot = document.createElement('div');
    slot.className = 'inline-slot';
    pg.classList.add('inline-page');
    slot.appendChild(pg);
  }
  if (grid) slot.style.gridColumn = '1 / -1';
  anchor.after(slot);
  return slot;
}
/** @param {string} pgId */
export function inlineKaldir(pgId) {
  const o = INLINE_ORG[pgId];
  if (!o) return;
  const pg = document.getElementById('pg-' + pgId);
  if (pg) {
    const slot = pg.parentNode;
    pg.classList.remove('inline-page');
    if (o.parent && o.parent.isConnected)
      o.parent.insertBefore(pg, o.next && o.next.parentNode === o.parent ? o.next : null);
    if (slot && slot.classList && slot.classList.contains('inline-slot')) slot.remove();
  }
  delete INLINE_ORG[pgId];
}
/** @type {string | null} */
export let GG_INLINE = null;
const GG_BTN = {
  'aylik-gelir': 'openAylikGelir',
  'gider-rapor': 'openGiderRaporu',
  'sinif-detaylari': 'openSinifDetaylari',
  'gelir-trend': 'openAylikGelirTrend',
  'egitmen-panel': 'openEgitmenGiderler',
  egitmenler: 'openEgitmenlerSayfa',
  'tutma-orani': 'openTutmaOrani',
  'pasif-ogr': 'openPasifOgrRapor',
  'tel-eksik': 'openTelEksikRapor'
};
/** @param {string} id */
export function ggInline(id, renderFn) {
  const fn = GG_BTN[id];
  if (!fn) return false;
  const btn = document.querySelector('#pg-gelirgider .gg-card[onclick^="' + fn + '("]');
  if (!btn) return false;
  if (GG_INLINE === id) {
    inlineKaldir(id);
    GG_INLINE = null;
    btn.classList.remove('inline-acik');
    return true;
  }
  if (GG_INLINE) {
    inlineKaldir(GG_INLINE);
    document.querySelectorAll('#pg-gelirgider .gg-card').forEach(b => b.classList.remove('inline-acik'));
  }
  GG_INLINE = id;
  inlineYerlestir(id, btn, true);
  btn.classList.add('inline-acik');
  if (renderFn) renderFn();
  giderAyarlariTazele(true).then(ch => {
    if (ch && renderFn && GG_INLINE === id) renderFn();
  });
  setTimeout(() => btn.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
  return true;
}

// Başka modüllerden değiştirilebilen değerler
/** @param {typeof GG_INLINE} v */
export function ata_GG_INLINE(v) {
  return (GG_INLINE = v);
}
