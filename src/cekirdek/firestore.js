// Firestore REST: istek, değer dönüştürme, toplu okuma ve yazma
import { AUTH, authGerekli, authToken } from './oturum.js';
import { _GUVENLI_ATLA_KOLEKSIYON, guvenliDeger } from './guvenli-metin.js';
import { FS_API, FS_KEY, FS_PROJECT } from './ortam.js';

/** @param {string} url @param {any} [opts] */
export async function fsFetch(url, opts) {
  opts = opts || {};
  let tok = await authToken();
  if (!tok && AUTH.refresh && !AUTH.gecersiz) {
    await new Promise(z => setTimeout(z, 700));
    tok = await authToken();
  } // iPhone arka plandan dönünce ağ geç gelebilir: bir kez daha dene
  if (tok) opts = { ...opts, headers: { ...(opts.headers || {}), Authorization: 'Bearer ' + tok } };
  const r = await fetch(url, opts);
  if ((r.status === 401 || r.status === 403) && !tok) authGerekli();
  return r;
}
// Firestore değer dönüştürücüleri
/** @param {unknown} val */
export function toFS(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  if (typeof val === 'string') return { stringValue: val };
  if (Array.isArray(val)) return { arrayValue: { values: val.map(toFS) } };
  if (typeof val === 'object') {
    const fields = {};
    for (const k in val) fields[k] = toFS(val[k]);
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}
/** @param {{ stringValue?: string, arrayValue?: any, mapValue?: any, booleanValue?: boolean, nullValue?: any, integerValue?: string }} val */
export function fromFS(val) {
  if (!val) return null;
  if ('nullValue' in val) return null;
  if ('booleanValue' in val) return val.booleanValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return val.doubleValue;
  if ('stringValue' in val) return val.stringValue;
  if ('arrayValue' in val) return (val.arrayValue.values || []).map(fromFS);
  if ('mapValue' in val) {
    const o = {};
    // Veritabanı alan sırasını her okumada değiştirebilir; sabit sıra olmazsa aynı veri 'değişti' sanılır (teknik adı: canonicalization)
    for (const k of Object.keys(val.mapValue.fields || {}).sort()) o[k] = fromFS(val.mapValue.fields[k]);
    return o;
  }
  return null;
}
export function docToObj(doc) {
  const yol = doc.name.split('/');
  const kol = yol[yol.length - 2];
  const atla = _GUVENLI_ATLA_KOLEKSIYON.includes(kol);
  const id = yol[yol.length - 1];
  const o = { id: atla ? id : id.replace(/[<>"'`\\]/g, '_') };
  for (const k of Object.keys(doc.fields || {}).sort()) {
    const v = fromFS(doc.fields[k]);
    o[k] = atla ? v : guvenliDeger(v, k);
  }
  if (kol === 'ogrenciler' && doc.createTime) {
    const _t = Date.parse(doc.createTime);
    if (_t) o._ct = _t;
  }
  if (kol === 'ogrenciler' && o.kayitTarihi) {
    const _k = Date.parse(o.kayitTarihi);
    if (_k) o._ct = _k;
  } // Son/İlk Eklenen sıralaması için Firestore oluşturma zamanı (veritabanına geri yazılmaz)
  return o;
}
export function objToFields(obj) {
  const f = {};
  for (const k in obj) if (k !== 'id' && k !== '_ct') f[k] = toFS(obj[k]);
  return f;
}

// Bir koleksiyondaki TÜM belgeleri (300 belge sınırını sayfalayarak aşar) çeker
/** @param {string} col */
export async function fsTumBelgeler(col) {
  let acc = [];
  let url = `${FS_API}/${col}?pageSize=300&key=${FS_KEY}`;
  while (true) {
    const r = await fsFetch(url);
    const data = await r.json();
    if (data.error) throw new Error(data.error.message || 'Firestore hatası');
    acc = acc.concat((data.documents || []).map(docToObj));
    if (!data.nextPageToken) break;
    url = `${FS_API}/${col}?pageSize=300&pageToken=${encodeURIComponent(data.nextPageToken)}&key=${FS_KEY}`;
  }
  return acc;
}
// ── Yedekten geri yükleme yardımcıları: toplu commit + ilerleme göstergesi ──
/** @param {any[]} writes */
export async function fsTopluCommit(writes) {
  const url = `https://firestore.googleapis.com/v1/projects/${FS_PROJECT}/databases/(default)/documents:commit?key=${FS_KEY}`;
  let son = null;
  for (let d = 0; d < 4; d++) {
    let kalici = false;
    try {
      const r = await fsFetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ writes })
      });
      if (r.ok) return;
      const j = await r.json().catch(() => ({}));
      son = Object.assign(new Error((j.error && j.error.message) || 'HTTP ' + r.status), {
        kod: j.error && j.error.status
      });
      kalici = r.status >= 400 && r.status < 500 && r.status !== 429; // yetki/format hatası: tekrar denemenin anlamı yok
    } catch (e) {
      son = e;
    }
    if (kalici) throw son;
    await new Promise(z => setTimeout(z, 900 * (d + 1))); // kısa ağ kopmalarında yeniden dene
  }
  throw son || new Error('Toplu yazma başarısız');
}
// Başka modüllerden değiştirilebilen değerler
/** @param {Function} v */
export function ata_fsTumBelgeler(v) {
  return (fsTumBelgeler = v);
}
