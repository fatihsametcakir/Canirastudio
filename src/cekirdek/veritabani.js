import { _GUVENLI_ATLA_KOLEKSIYON, guvenliDeger } from './guvenli-metin.js';
import { FS_API, FS_KEY, FS_PROJECT } from './ortam.js';
import { AUTH, authGerekli, authToken } from './oturum.js';
import { fsTopluCommit } from '../yonetim/yedekleme.js';
import { yazmaReddi } from '../yonetim/yetkiler.js';

export let db, _firebaseReady;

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
// Polling tabanlı realtime (Firestore REST stream desteği yoktur, 3sn polling yeterli)
const _listeners = {};
/** @param {string} col */
export function _poll(col) {
  // Tüm dokümanları say sayfalı çek (Firestore REST max 300/sayfa)
  const taban = `${FS_API}/${col}?pageSize=300&key=${FS_KEY}`;
  function fetchAll(url, acc) {
    return fsFetch(url)
      .then(r => r.json())
      .then(data => {
        if (data.error) throw new Error(data.error.message || 'Firestore hatası');
        const docs = (data.documents || []).map(docToObj);
        const all = [...acc, ...docs];
        // sonraki sayfa adresi her zaman tabandan kurulur (önceki sayfanın pageToken'ı adrese birikmesin)
        if (data.nextPageToken) return fetchAll(taban + '&pageToken=' + encodeURIComponent(data.nextPageToken), all);
        return all;
      });
  }
  fetchAll(taban, [])
    .then(docs => {
      if (_listeners[col]) _listeners[col](docs);
    })
    .catch(() => {});
}
const _intervals = {};
export let _paused = false;
function _startPoll(col, cb) {
  _listeners[col] = cb;
  _poll(col);
  _intervals[col] = setInterval(() => {
    if (!_paused) _poll(col);
  }, 30000); // 4sn → 30sn
}

// Başka modüllerden değiştirilebilen değerler
export function ata__poll(v) {
  return (_poll = v);
}

export function baslat() {
  // Sekme arka plana geçince polling'i durdur, öne gelince devam ettir
  document.addEventListener('visibilitychange', () => {
    _paused = document.hidden;
    if (!_paused) Object.keys(_listeners).forEach(col => _poll(col));
  });
  // db compat wrapper
  db = {
    collection: col => ({
      onSnapshot: (cb, errCb) => {
        _startPoll(col, docs => {
          cb({ docs: docs.map(d => ({ id: d.id, data: () => ({ ...d }), exists: true })), empty: docs.length === 0 });
        });
        return () => {
          clearInterval(_intervals[col]);
          delete _listeners[col];
        };
      },
      add: data =>
        yazmaReddi(col, 'add', data) ||
        fsFetch(`${FS_API}/${col}?key=${FS_KEY}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fields: objToFields(data) })
        })
          .then(r => r.json())
          .then(d => {
            if (d.error) throw new Error(d.error.message || 'Firestore hatası');
            return { id: d.name.split('/').pop() };
          }),
      get: async () => {
        // tüm sayfalar okunur (Firestore REST tek seferde en fazla 300 belge döndürür)
        const taban = `${FS_API}/${col}?pageSize=300&key=${FS_KEY}`;
        let url = taban,
          belgeler = [];
        for (let sayfa = 0; sayfa < 1000; sayfa++) {
          const data = await fsFetch(url).then(r => r.json());
          belgeler = belgeler.concat(data.documents || []);
          if (data.error || !data.nextPageToken) break;
          url = taban + '&pageToken=' + encodeURIComponent(data.nextPageToken);
        }
        return {
          docs: belgeler.map(d => ({
            id: d.name.split('/').pop(),
            data: () => docToObj(d),
            ref: { _col: col, _id: d.name.split('/').pop() }
          })),
          empty: !belgeler.length
        };
      },
      doc: id => ({
        update: data => {
          {
            const red = yazmaReddi(col, 'update', data);
            if (red) return red;
          }
          const mask = Object.keys(data)
            .filter(k => k !== 'id')
            .map(k => `updateMask.fieldPaths=${k}`)
            .join('&');
          return fsFetch(`${FS_API}/${col}/${id}?${mask}&key=${FS_KEY}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fields: objToFields(data) })
          })
            .then(r => r.json())
            .then(d => {
              if (d.error) throw new Error(d.error.message || 'Firestore hatası');
              return d;
            });
        },
        set: data =>
          yazmaReddi(col, 'set', data) ||
          fsFetch(`${FS_API}/${col}/${id}?key=${FS_KEY}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fields: objToFields(data) })
          })
            .then(r => r.json())
            .then(d => {
              if (d.error) throw new Error(d.error.message || 'Firestore hatası');
              return d;
            }),
        delete: () =>
          yazmaReddi(col, 'delete') || fsFetch(`${FS_API}/${col}/${id}?key=${FS_KEY}`, { method: 'DELETE' }),
        get: () =>
          fsFetch(`${FS_API}/${col}/${id}?key=${FS_KEY}`).then(r => {
            if (r.ok) return r.json().then(d => ({ exists: true, data: () => docToObj(d), id }));
            if (r.status === 404) return { exists: false, data: () => ({}), id };
            throw new Error('Firestore okuma hatası (' + r.status + ')'); // yetki/ağ hatası "belge yok" sayılmaz
          }),
        _col: col,
        _id: id
      })
    }),
    // Hepsi birden ya da hiçbiri. ops=[{col,id,update}|{col,add}]; yeni belgenin numarası burada üretilir, tekrar denemede ikinci kayıt açılmaz
    atomik: async ops => {
      const kok = 'projects/' + FS_PROJECT + '/databases/(default)/documents/',
        H = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
      for (const o of ops) {
        const red = yazmaReddi(o.col, o.sil ? 'delete' : o.add ? 'add' : 'update', o.add || o.update);
        if (red) await red;
      }
      const ids = ops.map(o =>
        o.add && !o.id ? Array.from(crypto.getRandomValues(new Uint8Array(20)), b => H[b % 62]).join('') : o.id
      );
      await fsTopluCommit(
        ops.map((o, i) =>
          o.sil
            ? { delete: kok + o.col + '/' + o.id, currentDocument: { exists: true } }
            : o.add
              ? {
                  update: { name: kok + o.col + '/' + ids[i], fields: objToFields(o.add) },
                  ...(o.id ? { currentDocument: { exists: false } } : {})
                }
              : {
                  update: { name: kok + o.col + '/' + o.id, fields: objToFields(o.update) },
                  updateMask: { fieldPaths: Object.keys(o.update) },
                  currentDocument: { exists: true }
                }
        )
      );
      return ids;
    },
    batch: () => {
      const ops = [];
      return {
        update: (ref, data) => ops.push({ type: 'update', col: ref._col, id: ref._id, data }),
        delete: ref => ops.push({ type: 'delete', col: ref._col, id: ref._id }),
        set: (ref, data) => ops.push({ type: 'set', col: ref._col, id: ref._id, data }),
        commit: async () => {
          for (const op of ops) {
            if (op.type === 'delete') await db.collection(op.col).doc(op.id).delete();
            else if (op.type === 'update') await db.collection(op.col).doc(op.id).update(op.data);
            else await db.collection(op.col).doc(op.id).set(op.data);
          }
        }
      };
    }
  };
  _firebaseReady = true;
}
