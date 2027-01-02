import { FS_API, FS_KEY, FS_PROJECT } from './ortam.js';
import { docToObj, fsFetch, fsTopluCommit, objToFields } from './firestore.js';
import { yazmaReddi } from './yetki.js';

export let db, _firebaseReady;
// Polling tabanlı realtime (Firestore REST stream desteği yoktur, 3sn polling yeterli)
const _listeners = {};
/** @param {string} col */
export function _poll(col) {
  // Tüm dokümanları say sayfalı çek (Firestore REST max 300/sayfa)
  const taban = `${FS_API}/${col}?pageSize=300&key=${FS_KEY}`;
  /** @param {string} url */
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
    .then((/** @type {unknown} */ docs) => {
      if (_listeners[col]) _listeners[col](docs);
    })
    .catch(() => {});
}
const _intervals = {};
export let _paused = false;
/** @param {string} col @param {Function} cb */
function _startPoll(col, cb) {
  _listeners[col] = cb;
  _poll(col);
  _intervals[col] = setInterval(() => {
    if (!_paused) _poll(col);
  }, 30000); // 4sn → 30sn
}

// Başka modüllerden değiştirilebilen değerler
/** @param {typeof _poll} v */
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
    collection: (/** @type {string} */ col) => ({
      onSnapshot: (/** @type {Function} */ cb, /** @type {Function} */ errCb) => {
        _startPoll(col, docs => {
          cb({ docs: docs.map(d => ({ id: d.id, data: () => ({ ...d }), exists: true })), empty: docs.length === 0 });
        });
        return () => {
          clearInterval(_intervals[col]);
          delete _listeners[col];
        };
      },
      add: (/** @type {Record<string, any>} */ data) =>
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
      doc: (/** @type {string} */ id) => ({
        update: (/** @type {Record<string, any>} */ data) => {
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
        set: (/** @type {{ doldu: string, genel: string, hatirla: string, kampanya: string, yakin: string }} */ data) =>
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
            if (r.ok) return r.json().then(d => ({ exists: true, data: () => docToObj(d), id, surum: d.updateTime }));
            if (r.status === 404) return { exists: false, data: () => ({}), id, surum: /** @type {any} */ ('') };
            throw new Error('Firestore okuma hatası (' + r.status + ')'); // yetki/ağ hatası "belge yok" sayılmaz
          }),
        _col: col,
        _id: id
      })
    }),
    // surum (okunan belgenin updateTime'ı) verilirse belge o sürümde değilse hiçbir şey yazılmaz.
    // Hepsi birden ya da hiçbiri. ops=[{col,id,update}|{col,add}]; yeni belgenin numarası burada üretilir, tekrar denemede ikinci kayıt açılmaz
    atomik: async (/** @type {any[]} */ ops) => {
      const kok = 'projects/' + FS_PROJECT + '/databases/(default)/documents/',
        H = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
      for (const o of ops) {
        const red = yazmaReddi(o.col, o.sil ? 'delete' : o.add ? 'add' : 'update', o.add || o.update);
        if (red) await red;
      }
      const ids = ops.map(
        (
          /** @type {{ col: string, id?: string, update?: { kayitlar?: any, durum?: Durum, pasifTarih?: number, iade?: Iade, okulOgrencisi?: boolean }, add?: any }} */ o
        ) => (o.add && !o.id ? Array.from(crypto.getRandomValues(new Uint8Array(20)), b => H[b % 62]).join('') : o.id)
      );
      await fsTopluCommit(
        ops.map((o, /** @type {SayiYaziOlabilir} */ i) =>
          o.sil
            ? {
                delete: kok + o.col + '/' + o.id,
                currentDocument: o.surum ? { updateTime: o.surum } : { exists: true }
              }
            : o.add
              ? {
                  update: { name: kok + o.col + '/' + ids[i], fields: objToFields(o.add) },
                  ...(o.id ? { currentDocument: { exists: false } } : {})
                }
              : {
                  update: { name: kok + o.col + '/' + o.id, fields: objToFields(o.update) },
                  updateMask: { fieldPaths: Object.keys(o.update) },
                  currentDocument: o.surum ? { updateTime: o.surum } : { exists: true }
                }
        )
      );
      return ids;
    },
    batch: () => {
      const ops = [];
      return {
        update: (/** @type {{ _col: string, _id: string }} */ ref, /** @type {Record<string, any>} */ data) =>
          ops.push({ type: 'update', col: ref._col, id: ref._id, data }),
        delete: (/** @type {{ _col: string, _id: string }} */ ref) =>
          ops.push({ type: 'delete', col: ref._col, id: ref._id }),
        set: (/** @type {{ _col: string, _id: string }} */ ref, /** @type {Record<string, any>} */ data) =>
          ops.push({ type: 'set', col: ref._col, id: ref._id, data }),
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
