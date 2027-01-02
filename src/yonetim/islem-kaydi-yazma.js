/* İşlem kaydı: veritabanına giden her yazmada eski → yeni farkını çıkarır ve kaydı asıl yazmayla birlikte gönderir */
import { FS_API, FS_KEY, FS_PROJECT } from '../cekirdek/ortam.js';
import { ikHam } from './islem-kaydi-alanlari.js';
import { S } from '../cekirdek/durum.js';
import { alanDene, listeDene } from '../cekirdek/havuz.js';
import { authToken, onayKendiEposta } from '../cekirdek/oturum.js';
import { fromFS, fsFetch, toFS } from '../cekirdek/firestore.js';
import { IK } from './islem-kaydi-durumu.js';
import { SUBE } from '../sube/sube-verisi.js';
import { pasifHakListe } from '../ogrenci/pasif-metni.js';
import { ikFark } from './islem-kaydi-karsilastirma.js';

const IK_KOL = 'islem_kayitlari',
  IK_ATLA = ['hata_log', 'portal_oturum', 'portal_kilit', 'yoklama_log', 'onay_talepleri', 'sifre_talepleri', IK_KOL],
  IK_KOK = () => 'projects/' + FS_PROJECT + '/databases/(default)/documents/';
const ikNo = () => {
  const h = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(20)), b => h[b % 62]).join('');
};
/* Kaydın nerede tutulduğu tek yerde (test sayfası bunu telefona yönlendirir) */
export let ikDepo = {
  yaz: (/** @type {string} */ id, k) => ({
    update: {
      name: IK_KOK() + IK_KOL + '/' + id,
      fields: Object.fromEntries(Object.entries(k).map(([a, v]) => [a, toFS(v)]))
    },
    updateTransforms: [{ fieldPath: 's.' + k.konu, setToServerValue: 'REQUEST_TIME' }],
    currentDocument: { exists: false }
  }),
  yazildi: /** @type {(id: string, k: any) => void} */ (() => {}),
  getir: async (konu, /** @type {unknown} */ son, /** @type {unknown} */ bas, /** @type {unknown} */ bit) => {
    const al = { fieldPath: 's.' + konu },
      z = (/** @type {string | number} */ ms) => ({ timestampValue: new Date(ms).toISOString() }),
      f = (/** @type {unknown} */ op, /** @type {unknown} */ v) => ({ fieldFilter: { field: al, op, value: v } }),
      s = { from: [{ collectionId: IK_KOL }], orderBy: [{ field: al, direction: 'DESCENDING' }], limit: 100 };
    // Türkiye saatiyle ilk günün başından son günün sonuna
    const z1 = Date.parse(bas + 'T00:00:00+03:00'),
      z2 = Date.parse(bit + 'T00:00:00+03:00') + 86400000;
    s.where = {
      compositeFilter: { op: 'AND', filters: [f('GREATER_THAN_OR_EQUAL', z(z1)), f('LESS_THAN', z(z2))] }
    };
    if (son) s.startAt = { values: [{ timestampValue: son }], before: false };
    const r = await fsFetch(FS_API + ':runQuery?key=' + FS_KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ structuredQuery: s })
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return (await r.json())
      .filter(x => x.document)
      .map(x => {
        const d = x.document.fields,
          o = { id: x.document.name.split('/').pop() };
        for (const k in d) if (k !== 's') o[k] = fromFS(d[k]);
        o.imlec = (((d.s || {}).mapValue || {}).fields || {})[konu]?.timestampValue || '';
        o.zaman = Date.parse(o.imlec) || o.zaman;
        return o;
      });
  }
};

/* ── 1) Yazma isteğini tanı ve farkını çıkar ── */
/** @param {string} url */
function ikIstek(url, opts) {
  const m = String((opts && opts.method) || 'GET').toUpperCase();
  if (m === 'GET' || typeof url !== 'string') return null;
  if (url.includes('/documents:commit')) return { w: JSON.parse(opts.body).writes || [], toplu: true };
  if (!url.startsWith(FS_API + '/')) return null;
  const [yol, soru] = url.slice(FS_API.length + 1).split('?'),
    q = new URLSearchParams(soru || ''),
    p = yol.split('/');
  if (yol.includes(':') && p.length < 2) return null;
  const f = opts.body ? JSON.parse(opts.body).fields || {} : {};
  if (m === 'POST' && p.length === 1) {
    const no = q.get('documentId'),
      name = IK_KOK() + p[0] + '/' + (no || ikNo());
    return { w: [{ update: { name, fields: f }, currentDocument: { exists: false } }], name, yeni: true };
  }
  if (p.length !== 2) return null;
  const name = IK_KOK() + p[0] + '/' + p[1];
  if (m === 'DELETE') return { w: [{ delete: name }], name };
  const mask = q.getAll('updateMask.fieldPaths');
  return { w: [{ update: { name, fields: f }, ...(mask.length ? { updateMask: { fieldPaths: mask } } : {}) }], name };
}
/** @param {FsYazma} w */
const ikYer = w => {
  const p = (w.delete || (w.update && w.update.name) || '').split('/documents/')[1] || '';
  return p.split('/');
};
/** @param {unknown} f */
const ikNesne = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, fromFS(v)]));
function ikKonusu(o) {
  const k = o.a.map(x => x[0]),
    yalniz = (/** @type {string[]} */ l) => k.length > 0 && k.every((/** @type {string} */ x) => l.includes(x));
  switch (o.c) {
    case 'ogrenciler':
    case 'ogrenciGecmisi':
    case 'kayit_linkleri':
    case 'kayit_basvurulari':
    case 'ogrenci_notlar':
      return 'ogrenci';
    case 'siniflar':
      return o.t === 'd' && yalniz(['kayitlar']) ? 'ogrenci' : 'sinif';
    case 'sinifGecmisi':
    case 'tatiller':
      return 'sinif';
    case 'odemeler':
      return 'odeme';
    case 'ozelPaketler':
      return o.t === 'd' && yalniz(['yapilanSaat', 'aktif', 'bazSaat']) ? 'ozel' : 'odeme';
    case 'ozelSeanslar':
    case 'ozelOgrenciler':
      return 'ozel';
    case 'yoklamalar':
      return 'yoklama';
    case 'egitmenler':
      return 'egitmen';
    case 'gider_ayarlari':
      return 'gider';
    case 'yoneticiler':
    case 'ogrenci_hesaplar':
    case 'egitmen_hesaplar':
    case 'asistan_hesaplar':
      return 'yetki';
    case 'ayarlar':
      if (/^giderAyarlari/.test(o.id)) return yalniz(['egOdemeler', 'egOdemeTutarlari']) ? 'egitmen' : 'gider';
      return ['onayAyarlari', 'sahipProfil'].includes(o.id) ? 'yetki' : 'ayar';
  }
  return 'ayar';
}
/** @param {Function} asil @param {string[]} adlar */
async function ikOnceki(asil, adlar) {
  const m = {};
  for (let i = 0; i < adlar.length; i += 100) {
    const r = await asil(FS_API + ':batchGet?key=' + FS_KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ documents: adlar.slice(i, i + 100) })
    });
    if (!r.ok) return null; // bu kullanıcı okuyamıyor (ör. şifre belgesi): eski değer bilinmeden kaydedilir
    const l = await r.json();
    if (!Array.isArray(l)) return null;
    l.forEach(x => {
      if (x.found) m[x.found.name] = ikNesne(x.found.fields);
    });
  }
  return m;
}
/* Otomatik işler (dondurmanın çözülmesi, özel ders saatinin düşmesi…) kişinin üstüne yazılmasın */
const ikOtoMu = f => {
  if (IK.oto > 0 || Date.now() - IK.dokunus > 20000) return true;
  // Ders işareti ve paket saati artık aynı istekte gider: yalnız ikisi varsa otomatik düşmedir
  const yalnizca = (x, l) => x.t === 'd' && x.a.every(y => l.includes(y[0]));
  if (
    f.some(x => x.c === 'ozelSeanslar' && x.a.some(y => y[0] === 'dusuldu' && y[2] === true)) &&
    f.every(x =>
      x.c === 'ozelSeanslar'
        ? yalnizca(x, ['dusuldu', 'dusumler', 'fazla', 'paketId'])
        : x.c === 'ozelPaketler' && yalnizca(x, ['yapilanSaat', 'aktif'])
    )
  )
    return true;
  const x = f.length === 1 && f[0].t === 'd' ? f[0] : null;
  if (!x) return false;
  /** @param {string[]} l */
  const yalniz = l => x.a.every((/** @type {number} */ y) => l.includes(y[0]));
  // Ders saati gelince önce ders 'düşüldü' işaretlenir, hemen ardından paketin saati ilerler
  if (
    x.c === 'ozelSeanslar' &&
    yalniz(['dusuldu', 'dusumler', 'fazla', 'paketId']) &&
    x.a.some((/** @type {(boolean | string)[]} */ y) => y[0] === 'dusuldu' && y[2] === true)
  ) {
    IK.dusZ = Date.now();
    return true;
  }
  return x.c === 'ozelPaketler' && yalniz(['yapilanSaat', 'aktif']) && Date.now() - (IK.dusZ || 0) < 6000;
};
/** @param {any[]} farklar */
function ikKayitlar(farklar) {
  const g = {},
    z = Date.now();
  farklar.forEach((/** @type {any[]} */ f) => (g[ikKonusu(f)] = g[ikKonusu(f)] || []).push(f));
  if (z - IK.isZ > 4000) IK.is = ikNo().slice(0, 8);
  IK.isZ = z;
  return Object.entries(g).map(([konu, l]) => {
    let deg = JSON.stringify(l);
    if (deg.length > 300000) deg = JSON.stringify(l.map((/** @type {Date} */ f) => ({ ...f, a: [], cok: 1 })));
    return [
      ikNo(),
      {
        konu,
        zaman: z,
        kisi: String(onayKendiEposta() || '').toLowerCase(),
        is: IK.is,
        sube: (SUBE && SUBE.aktif) || null,
        ...(ikOtoMu(l) ? { oto: true } : {}),
        ...(IK.talep ? { talep: IK.talep } : {}),
        deg
      }
    ];
  });
}
/** @param {Function} asil @param {(FsYazma)[]} writes @param {any[]} kayitlar */
async function ikGonder(asil, writes, kayitlar) {
  writes = writes.concat(kayitlar.map(([id, k]) => ikDepo.yaz(id, k)).filter(Boolean));
  const r = !writes.length
    ? new Response('{}')
    : await asil('https://firestore.googleapis.com/v1/' + IK_KOK().slice(0, -1) + ':commit?key=' + FS_KEY, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ writes })
      });
  if (r.ok) kayitlar.forEach(([id, k]) => ikDepo.yazildi(id, k));
  return r;
}
/* Pasife alma, dondurma ve çözmenin ayrıntısı (iade, süre) aynı istekteki öğrenci geçmişi satırındadır: kayda kısa hali eklenir */
/** @param {GecmisOlay} g */
export const ikOlayOz = g =>
  g.olay === 'pasif' && g.pasifHak
    ? {
        olay: 'pasif',
        hak: (g.pasifHak.liste || []).map((/** @type {{ ad: string, sinifId: string, v: number }} */ x) => [
          x.sinifId,
          x.v
        ]),
        iade: g.pasifHak.iade || 0,
        hakedis: g.pasifHak.hakedis || 0
      }
    : g.olay === 'dondur' && g.donma
      ? { olay: 'dondur', bas: g.tarih, son: g.donma.son, ders: g.donma.ders, acik: !!g.donma.acik, ogr: g.donma.ogr }
      : g.olay === 'coz'
        ? { olay: 'coz', oto: !!g.otomatik, iptal: !!g.iptal }
        : g.olay === 'aktif'
          ? ikAktifOz(g)
          : null;
/* Aktife alma: hangi dersle döndü. `once` = pasife alındığı andaki dersler (geçmişte yazıyorsa), `hak` = döndüğü andaki dersler */
/** @param {GecmisOlay} g */
function ikAktifOz(g) {
  const gec = ikHam('ogrenciGecmisi').filter((/** @type {GecmisOlay} */ x) => x.ogrenciId === g.ogrenciId),
    z = g.olusturma || 0,
    p = gec
      .filter((/** @type {GecmisOlay} */ x) => x.olay === 'pasif' && x !== g && (x.olusturma || 0) <= z)
      .sort((a, b) => (b.olusturma || 0) - (a.olusturma || 0))[0],
    ph = p && p.pasifHak,
    o = { olay: 'aktif', iade: (ph && ph.iade) || 0, gun: p && p.tarih ? [p.tarih, g.tarih] : null };
  if (ph)
    o.once = (ph.liste || []).map((/** @type {{ ad: string, sinifId: string, v: number }} */ x) => [x.sinifId, x.v]);
  const og = S.ogrenciler.find(x => x.id === g.ogrenciId);
  if (og && og.durum === 'pasif' && !gec.some((/** @type {GecmisOlay} */ x) => x.id && x.id === g.id)) {
    // Kayıt anı: öğrenci aktife alınmış gibi hesaplanır, veri aynı satırda geri konur (ekran çizilmez)
    try {
      o.hak = listeDene('ogrenciGecmisi', [...S.ogrenciGecmisi, g], () =>
        alanDene(og, { durum: 'aktif' }, () => pasifHakListe(og.id).map(x => [x.sinifId, x.v]))
      );
    } catch (e) {
      delete o.hak;
    }
  } else {
    // Eski kayıt: aktife almanın hemen ardından yazılan 'N dersle aktif edildi' satırlarından; satır yoksa ders 0'dı
    const h = gec.filter(
      (/** @type {GecmisOlay} */ x) =>
        x.olay === 'aktif_hak' && (x.olusturma || 0) >= z && (x.olusturma || 0) - z < 60000
    );
    if (h.length || ph) o.hak = h.map((/** @type {GecmisOlay} */ x) => [x.sinifId, x.aktifHak]);
  }
  return o;
}
function ikAyrinti(f, olaylar) {
  if (f.t !== 'd' || !['ogrenciler', 'siniflar'].includes(f.c)) return;
  const og = f.c === 'ogrenciler';
  const l = olaylar
    .filter(g =>
      og
        ? ['pasif', 'aktif'].includes(g.olay) && g.ogrenciId === f.id
        : ['dondur', 'coz'].includes(g.olay) && g.sinifId === f.id
    )
    .map((/** @type {GecmisOlay} */ g) => [g.ogrenciId, ikOlayOz(g)])
    .filter((/** @type {string | number} */ x) => x[1]);
  if (l.length) f.d = l;
}
/** @param {Function} asil @param {string} url @param {{ body?: string, headers?: any, method: string }} [opts] */
export async function ikYaz(asil, url, opts) {
  const ist = IK.dur ? null : ikIstek(url, opts);
  if (!ist) return asil(url, opts);
  if (!onayKendiEposta()) await authToken(); // kişi, giriş anahtarından okunur
  const w = ist.w.filter((/** @type {FsYazma} */ x) => {
    const [c] = ikYer(x);
    return c && !IK_ATLA.includes(c) && !(['ogrenciGecmisi', 'sinifGecmisi'].includes(c) && !x.delete);
  });
  if (!w.length) return asil(url, opts);
  const once = ist.yeni
    ? {}
    : await ikOnceki(
        asil,
        w.map(x => x.delete || x.update.name)
      );
  const farklar = w
    .map(x => {
      const [c, id] = ikYer(x),
        e = once ? once[x.delete || x.update.name] : null,
        f = ikFark(c, id, e, x.delete ? null : ikNesne(/** @type {any} */ (x.update).fields), !!x.updateMask);
      if (f && !once) f.t = x.delete ? 's' : 'd';
      return (
        f || (!once && x.delete ? { c, id, t: 's', a: [], ...(c === 'ogrenci_hesaplar' ? { og: id } : {}) } : null)
      );
    })
    .filter(Boolean)
    .filter(f => !(f.c === 'ogrenci_notlar' && f.t === 'd')); // mesajı okundu yapmak işlem sayılmaz
  farklar.forEach(f => {
    if (f.c === 'ogrenci_hesaplar') f.og = f.id;
  });
  if (!farklar.length) return asil(url, opts);
  const olaylar = ist.w
    .filter((/** @type {FsYazma} */ x) => !x.delete && ikYer(x)[0] === 'ogrenciGecmisi')
    .map((/** @type {{ update: { fields: any } }} */ x) => ikNesne(x.update.fields));
  if (olaylar.length)
    farklar.forEach(
      (
        /** @type {{ a: any, c: string, id: string, si?: string, t: string, og?: string, b?: { ad?: string, tarih?: Tarih, tutar?: number, saat?: string } }} */ f
      ) => ikAyrinti(f, olaylar)
    );
  const r = await ikGonder(asil, ist.w, ikKayitlar(farklar));
  if (ist.toplu || !r.ok) return r;
  return new Response(JSON.stringify(ist.w[0].delete ? {} : { name: ist.name, fields: ist.w[0].update.fields }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}
/* Veritabanı değişmeyen işlemler: giriş, yedek indirme, geri yükleme, Excel */
/** @param {string} ad @param {any} [ek] */
export async function ikOlay(ad, ek) {
  try {
    IK.dokunus = Date.now();
    const k = ikKayitlar([{ c: '_olay', id: ad, t: 'e', a: [], ...(ek ? { b: ek } : {}) }]).map(([id, x]) => [
      id,
      { .../** @type {any} */ (x), konu: 'giris' }
    ]);
    await ikGonder(fsFetch, [], k);
  } catch (e) {
    console.warn('işlem kaydı', e);
  }
}
