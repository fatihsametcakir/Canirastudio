import { S, S_RAW } from '../cekirdek/durum.js';
import { SUBE, subeVarsayilanId } from './sube-verisi.js';

// Dönup: {tasinanTam, bolunen, dokunulmayan} — sadece bilgilendirme/toast için.
// Taşıma listesi için: diğer şubelerin aktif sınıfları (2+ şube varsa)
export function digerSubeSinifleri() {
  if (!(SUBE.liste.length >= 2 && SUBE.aktif)) return [];
  return ((S_RAW && S_RAW.siniflar) || []).filter(
    x => sinifSubeIdsi(x) !== SUBE.aktif && (x.durum || 'aktif') !== 'pasif'
  );
}
// Aktif şubenin sınıfları: 2+ şube varsa şube adıyla gruplanır
/** @param {Sinif[]} liste */
export function buSubeSecenekHtml(liste) {
  const o = liste.map(x => '<option value="' + x.id + '">' + x.ad + '</option>').join('');
  if (!(SUBE.liste.length >= 2 && SUBE.aktif)) return o;
  const b = SUBE.liste.find(z => z.id === SUBE.aktif);
  return (
    '<optgroup label="' + String(b ? b.ad : '?').replace(/"/g, '&quot;') + ' şubesi (bu şube)">' + o + '</optgroup>'
  );
}
/** @param {Sinif} si */
export function subeAdiSinif(si) {
  const b = SUBE.liste.find(z => z.id === sinifSubeIdsi(si));
  return b ? b.ad : '';
}
export function digerSubeSecenekHtml() {
  const l = digerSubeSinifleri();
  if (!l.length) return '';
  const by = {};
  l.forEach(x => {
    const b = SUBE.liste.find(z => z.id === sinifSubeIdsi(x));
    const ad = b ? b.ad : '?';
    (by[ad] = by[ad] || []).push(x);
  });
  return Object.keys(by)
    .map(
      ad =>
        '<optgroup label="' +
        String(ad).replace(/"/g, '&quot;') +
        ' şubesi">' +
        by[ad].map(x => '<option value="' + x.id + '">' + x.ad + '</option>').join('') +
        '</optgroup>'
    )
    .join('');
}
// Sınıfı şubeden bağımsız bulur (aktif şube filtresi dışındaki sınıflar için S_RAW'a bakar)
/** @param {string | undefined} id */
export function sinifBulTum(id) {
  return S.siniflar.find(x => x.id === id) || ((S_RAW && S_RAW.siniflar) || []).find(x => x.id === id) || null;
}
/** @param {Sinif | null | undefined} si */
export function sinifSubeIdsi(si) {
  return (si && si.subeId) || subeVarsayilanId();
}
