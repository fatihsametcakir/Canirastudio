import { sarmala } from '../cekirdek/ekler.js';
import { S, ata_CUR_SINIF } from '../cekirdek/durum.js';
import { giderAyarlariTazele } from '../parametre/gider-ayarlari.js';
import { renderSinifDetay } from '../sinif/sinif-detayi.js';

// ── Bilgisayarda (geniş ekran) kartlar yeni sayfa yerine kartın hemen altında açılır ──
export const MASAUSTU = () => window.matchMedia && window.matchMedia('(min-width:900px)').matches;
const INLINE_ORG = {};
/** @param {string} pgId @param {boolean} grid */
function inlineYerlestir(pgId, anchor, grid) {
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
let INLINE_SINIF = null;
function sinifInlineGoster() {
  const id = INLINE_SINIF;
  if (!id) return;
  const kart = document.querySelector('#sinif-list .sinif-karti[onclick*="\'' + id + '\'"]');
  if (!kart || !S.siniflar.some(x => x.id === id)) {
    INLINE_SINIF = null;
    inlineKaldir('sinif-detay');
    return;
  }
  ata_CUR_SINIF(id);
  inlineYerlestir('sinif-detay', kart, false);
  document.querySelectorAll('#sinif-list .sinif-karti').forEach(k => k.classList.toggle('inline-acik', k === kart));
  renderSinifDetay(id);
}
export function sinifInlineToggle(id) {
  if (INLINE_SINIF === id) {
    INLINE_SINIF = null;
    inlineKaldir('sinif-detay');
    document.querySelectorAll('#sinif-list .sinif-karti').forEach(k => k.classList.remove('inline-acik'));
    return;
  }
  inlineKaldir('sinif-detay');
  INLINE_SINIF = id;
  sinifInlineGoster();
  const sl = document.querySelector('.inline-slot');
  if (sl && sl.scrollIntoView) setTimeout(() => sl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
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
export function ata_GG_INLINE(v) {
  return (GG_INLINE = v);
}
export function ata_INLINE_SINIF(v) {
  return (INLINE_SINIF = v);
}

export function baslat() {
  sarmala(
    'renderSiniflar',
    _renderSiniflarOrj =>
      function () {
        inlineKaldir('sinif-detay');
        _renderSiniflarOrj.apply(this, arguments);
        if (INLINE_SINIF) sinifInlineGoster();
      }
  );
}
