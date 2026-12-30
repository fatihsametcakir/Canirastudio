/* İşlem kaydı: veritabanına giden her yazmada eski → yeni farkını çıkarır ve kaydı asıl yazmayla birlikte gönderir */
import { FS_API, FS_KEY, FS_PROJECT } from '../cekirdek/ortam.js';
import { fromFS, fsFetch, toFS } from '../cekirdek/veritabani.js';
import { IK_ALAN, ikHam } from './islem-kaydi-alanlari.js';
import { onayKendiEposta } from '../onay/onay-talebi.js';
import { SUBE } from '../sube/sube.js';
import { S } from '../cekirdek/durum.js';
import { pasifHakListe } from '../ogrenci/ogrenci-durumu.js';
import { authToken } from '../cekirdek/oturum.js';

/* İŞLEM KAYITLARI (append-only audit log): veritabanına giden her yazma TEK yerden (fsFetch) geçer. Burada yazmadan önceki hal okunur,
   eski → yeni farkı çıkarılır ve asıl yazmayla AYNI istekte (atomic commit) `islem_kayitlari`na eklenir: ya ikisi de yazılır ya hiçbiri.
   Kişisel bilgi (öğrenci adı, telefon, not) maskeli tutulur, ad ekranda öğrenci kaydından okunur: kayıt silinemediği için yıldızlama bozulmasın. */
export let IK = {
  konu: '',
  kayit: /** @type {any[]} */ ([]),
  son: null,
  bitti: false,
  ara: '',
  kisi: '',
  bas: '',
  bit: '',
  yuk: /** @type {string | boolean} */ (false),
  dokunus: 0,
  oto: 0,
  dur: 0,
  talep: '',
  is: '',
  isZ: 0,
  izin: false
};
const IK_KOL = 'islem_kayitlari',
  IK_ATLA = ['hata_log', 'portal_oturum', 'portal_kilit', 'yoklama_log', 'onay_talepleri', 'sifre_talepleri', IK_KOL],
  IK_KOK = () => 'projects/' + FS_PROJECT + '/databases/(default)/documents/';
const ikNo = () => {
  const h = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(20)), b => h[b % 62]).join('');
};
/* Kaydın nerede tutulduğu tek yerde (test sayfası bunu telefona yönlendirir) */
export let ikDepo = {
  yaz: (id, k) => ({
    update: {
      name: IK_KOK() + IK_KOL + '/' + id,
      fields: Object.fromEntries(Object.entries(k).map(([a, v]) => [a, toFS(v)]))
    },
    updateTransforms: [{ fieldPath: 's.' + k.konu, setToServerValue: 'REQUEST_TIME' }],
    currentDocument: { exists: false }
  }),
  yazildi: /** @type {(id: string, k: any) => void} */ (() => {}),
  getir: async (konu, son, bas, bit) => {
    const al = { fieldPath: 's.' + konu },
      z = ms => ({ timestampValue: new Date(ms).toISOString() }),
      f = (op, v) => ({ fieldFilter: { field: al, op, value: v } }),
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
const ikYer = w => {
  const p = (w.delete || (w.update && w.update.name) || '').split('/documents/')[1] || '';
  return p.split('/');
};
const ikNesne = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, fromFS(v)]));
export const IK_MASKE = ['tel', 'not', 'eposta', 'acil', 'veli', 'dogum', 'mesaj', 'linkNot', 'ogrenci', 'imza', 'yas'],
  IK_YOK = ['hash', 'tuz', 'iter', 'kanit', 'metinKopya', 'metinKopyaTR', 'surum', 'guncelleme'],
  IK_ADLI = ['ogrenciler', 'ozelOgrenciler', 'kayit_basvurulari', 'kayit_linkleri', 'ogrenci_notlar'];
/** @param {string} k @param {string} col */
function ikMaske(col, k, v) {
  if (v === null || v === undefined || v === '') return null;
  if (k === 'tel') return '•••' + String(v).slice(-4);
  if (IK_MASKE.includes(k)) return '•••';
  if ((k === 'ad' || k === 'soyad') && IK_ADLI.includes(col)) return String(v).slice(0, 1) + '•••';
  if (typeof v === 'string') return v.slice(0, 4000);
  return v;
}
export const ikAyni = (a, b) =>
  ikSira(a === undefined || a === '' ? null : a) === ikSira(b === undefined || b === '' ? null : b);
export const ikMap = v => v && typeof v === 'object' && !Array.isArray(v);
/* Kayıtta gerçekte değişmeyen parçaları ayıklar (29 Aralık öncesi kayıtlar: veritabanı alanları farklı sırayla verince 'değişti' sanılıyordu).
   Aynı günlü kaldırılan + eklenen tarih satırı (kira) tek 'eski → yeni' satırı olur */
const ikSira = v =>
  JSON.stringify(v, (k, x) =>
    ikMap(x)
      ? Object.fromEntries(
          Object.keys(x)
            .sort()
            .map(z => [z, x[z]])
        )
      : x
  );
/* Satır sırası hep aynı (IK_ALAN sırası): veritabanının verdiği sıraya bırakılırsa kayıttan kayda yer değiştirir */
const ikSirala = a => {
  const l = Object.keys(IK_ALAN),
    y = k => l.indexOf(k) + 1 || 999;
  return a.sort((p, q) => y(p[0]) - y(q[0]) || (p[0] < q[0] ? -1 : 1));
};
export function ikSade(o) {
  const nes = x => x && typeof x === 'object';
  const a = [];
  (o.a || []).forEach(f => {
    if (!f[3]) return a.push(f);
    let l = f[3].filter(x => !(nes(x[0]) && nes(x[1]) && ikSira(x[0]) === ikSira(x[1])));
    const esle = ayni => {
      l.slice().forEach(x => {
        if (!nes(x[0]) || x[1] !== null || x.length > 2 || !l.includes(x)) return;
        const y = l.find(z => z[0] === null && nes(z[1]) && z.length === 2 && ayni(x[0], z[1]));
        if (!y) return;
        l = l.filter(z => z !== y);
        l = ikSira(x[0]) === ikSira(y[1]) ? l.filter(z => z !== x) : l.map(z => (z === x ? [x[0], y[1]] : z));
      });
    };
    esle((p, q) => ikSira(p) === ikSira(q));
    if (/KiraGecmisi$/.test(f[0])) {
      esle((p, q) => p.tarih === q.tarih);
      esle((p, q) => ikSira({ ...p, tarih: '' }) === ikSira({ ...q, tarih: '' })); // yalnız tarihi düzeltilmiş
    }
    if (l.length) a.push([f[0], f[1], f[2], l, ...f.slice(4)]);
  });
  return o.t === 'd' && !a.length && (o.a || []).length && !o.d ? null : { ...o, a: ikSirala(a) };
}
/* Alan farkı: [ad, eski, yeni] ya da listelerde/haritalarda yalnız değişen parçalar [ad, null, null, [[eski, yeni, anahtar?]…]] */
/* Kira geçmişinde verilen tarihten önce geçerli olan satır */
export const ikKiraOnceki = (l, tarih) =>
  (l || [])
    .filter(g => g && g.tarih < tarih)
    .sort((p, q) => (p.tarih < q.tarih ? -1 : 1))
    .pop();
/** @param {string} col @param {string} k */
export function ikAlan(col, k, e, y) {
  if (Array.isArray(e) || Array.isArray(y)) {
    const E = e || [],
      Y = y || [],
      no = x => (x && typeof x === 'object' ? x.id : undefined),
      eJ = E.map(ikSira),
      yJ = Y.map(ikSira),
      l = [];
    E.forEach((x, i) => {
      if (yJ.includes(eJ[i])) return;
      const es = no(x) !== undefined ? Y.find(z => no(z) === no(x)) : undefined;
      l.push([x, es === undefined ? null : es]);
    });
    Y.forEach((x, i) => {
      if (!eJ.includes(yJ[i]) && !(no(x) !== undefined && E.some(z => no(z) === no(x)))) l.push([null, x]);
    });
    if (!l.length) return null; // yalnız sıra değiştiyse fark yok
    // Yeni tarihli kira: o tarihten önce geçerli olan tutar da kayda girer (eski → yeni yazılabilsin)
    const once = /KiraGecmisi$/.test(k) ? l.filter(x => !x[0]).map(x => ikKiraOnceki(Y, x[1].tarih)) : [];
    return once.some(Boolean) ? [k, null, null, l, once.filter(Boolean)] : [k, null, null, l];
  }
  if ((ikMap(e) || ikMap(y)) && !IK_MASKE.includes(k)) {
    const l = [...new Set([...Object.keys(e || {}), ...Object.keys(y || {})])]
      .filter(z => !ikAyni((e || {})[z], (y || {})[z]))
      .map(z => [ikMaske(col, z, (e || {})[z]), ikMaske(col, z, (y || {})[z]), z]);
    return l.length ? [k, null, null, l] : null;
  }
  return [k, ikMaske(col, k, e), ikMaske(col, k, y)];
}
/** @param {string} col @param {string} id @param {boolean} [mask] */
export function ikFark(col, id, e, y, mask) {
  if (!e && !y) return null;
  const yeni = y && mask && e ? { ...e, ...y } : y,
    a = [];
  [...new Set([...Object.keys(e || {}), ...Object.keys(yeni || {})])].forEach(k => {
    if (k === 'id' || k === '_ct') return;
    if (ikAyni((e || {})[k], (yeni || {})[k])) return;
    if (IK_YOK.includes(k)) {
      a.push([k, null, null]);
      return;
    }
    const f = ikAlan(col, k, (e || {})[k], (yeni || {})[k]);
    if (f) a.push(f);
  });
  if (e && yeni && !a.length) return null;
  ikSirala(a);
  const v = yeni || e,
    o = { c: col, id, t: !e ? 'e' : !yeni ? 's' : 'd', a };
  if (v.ogrenciId || col === 'ogrenciler') o.og = v.ogrenciId || id;
  if (v.sinifId || col === 'siniflar') o.si = String(v.anaSinifId || v.sinifId || id);
  const b = {};
  ['tarih', 'saat', 'tutar', 'toplamSaat', 'sure', 'hediye'].forEach(k => {
    if (v[k] !== undefined && v[k] !== null && v[k] !== '') b[k] = v[k];
  });
  if (v.ad && !IK_ADLI.includes(col)) b.ad = String(v.ad).slice(0, 120);
  else if (v.ad && !yeni) b.ad = ikMaske(col, 'ad', v.ad) + (v.soyad ? ' ' + ikMaske(col, 'soyad', v.soyad) : '');
  if (Object.keys(b).length) o.b = b;
  return o;
}
function ikKonusu(o) {
  const k = o.a.map(x => x[0]),
    yalniz = l => k.length > 0 && k.every(x => l.includes(x));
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
  const x = f.length === 1 && f[0].t === 'd' ? f[0] : null;
  if (!x) return false;
  const yalniz = l => x.a.every(y => l.includes(y[0]));
  // Ders saati gelince önce ders 'düşüldü' işaretlenir, hemen ardından paketin saati ilerler
  if (
    x.c === 'ozelSeanslar' &&
    yalniz(['dusuldu', 'dusumler', 'fazla', 'paketId']) &&
    x.a.some(y => y[0] === 'dusuldu' && y[2] === true)
  ) {
    IK.dusZ = Date.now();
    return true;
  }
  return x.c === 'ozelPaketler' && yalniz(['yapilanSaat', 'aktif']) && Date.now() - (IK.dusZ || 0) < 6000;
};
function ikKayitlar(farklar) {
  const g = {},
    z = Date.now();
  farklar.forEach(f => (g[ikKonusu(f)] = g[ikKonusu(f)] || []).push(f));
  if (z - IK.isZ > 4000) IK.is = ikNo().slice(0, 8);
  IK.isZ = z;
  return Object.entries(g).map(([konu, l]) => {
    let deg = JSON.stringify(l);
    if (deg.length > 300000) deg = JSON.stringify(l.map(f => ({ ...f, a: [], cok: 1 })));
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
export const ikOlayOz = g =>
  g.olay === 'pasif' && g.pasifHak
    ? {
        olay: 'pasif',
        hak: (g.pasifHak.liste || []).map(x => [x.sinifId, x.v]),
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
function ikAktifOz(g) {
  const gec = ikHam('ogrenciGecmisi').filter(x => x.ogrenciId === g.ogrenciId),
    z = g.olusturma || 0,
    p = gec
      .filter(x => x.olay === 'pasif' && x !== g && (x.olusturma || 0) <= z)
      .sort((a, b) => (b.olusturma || 0) - (a.olusturma || 0))[0],
    ph = p && p.pasifHak,
    o = { olay: 'aktif', iade: (ph && ph.iade) || 0, gun: p && p.tarih ? [p.tarih, g.tarih] : null };
  if (ph) o.once = (ph.liste || []).map(x => [x.sinifId, x.v]);
  const og = S.ogrenciler.find(x => x.id === g.ogrenciId);
  if (og && og.durum === 'pasif' && !gec.some(x => x.id && x.id === g.id)) {
    // Kayıt anı: öğrenci aktife alınmış gibi hesaplanır, veri aynı satırda geri konur (ekran çizilmez)
    const liste = S.ogrenciGecmisi;
    try {
      S.ogrenciGecmisi = liste.concat([g]);
      og.durum = 'aktif';
      o.hak = pasifHakListe(og.id).map(x => [x.sinifId, x.v]);
    } catch (e) {
      delete o.hak;
    } finally {
      S.ogrenciGecmisi = liste;
      og.durum = 'pasif';
    }
  } else {
    // Eski kayıt: aktife almanın hemen ardından yazılan 'N dersle aktif edildi' satırlarından; satır yoksa ders 0'dı
    const h = gec.filter(x => x.olay === 'aktif_hak' && (x.olusturma || 0) >= z && (x.olusturma || 0) - z < 60000);
    if (h.length || ph) o.hak = h.map(x => [x.sinifId, x.aktifHak]);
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
    .map(g => [g.ogrenciId, ikOlayOz(g)])
    .filter(x => x[1]);
  if (l.length) f.d = l;
}
export async function ikYaz(asil, url, opts) {
  const ist = IK.dur ? null : ikIstek(url, opts);
  if (!ist) return asil(url, opts);
  if (!onayKendiEposta()) await authToken(); // kişi, giriş anahtarından okunur
  const w = ist.w.filter(x => {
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
        f = ikFark(c, id, e, x.delete ? null : ikNesne(x.update.fields), !!x.updateMask);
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
  const olaylar = ist.w.filter(x => !x.delete && ikYer(x)[0] === 'ogrenciGecmisi').map(x => ikNesne(x.update.fields));
  if (olaylar.length) farklar.forEach(f => ikAyrinti(f, olaylar));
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
