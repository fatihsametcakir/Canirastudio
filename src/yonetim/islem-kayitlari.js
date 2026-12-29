import { GIDER_AYARLARI, giderDocId } from '../parametre/gider-ayarlari.js';
import { kisiAdi } from './kisi-adi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { onayKendiEposta } from '../onay/onay-talebi.js';
import { sarmala } from '../cekirdek/ekler.js';
import { PAGE, S, S_RAW } from '../cekirdek/durum.js';
import { FS_API, FS_KEY, FS_PROJECT } from '../cekirdek/ortam.js';
import { authToken } from '../cekirdek/oturum.js';
import { formatDate } from '../cekirdek/tarih.js';
import { fromFS, fsFetch, toFS } from '../cekirdek/veritabani.js';
import { L3, LANG, LC, t } from '../dil/ceviri.js';
import { TRANSLATIONS } from '../dil/sozluk.js';
import { setTopbar } from '../ortak/gezinme.js';
import { farkSatiri } from '../ortak/fark-satiri.js';
import { waHtmlEsc } from '../ortak/whatsapp.js';
import { studyoAd } from '../sube/studyo.js';
import { openRaporSayfa } from '../rapor/rapor-gezinme.js';
import { pasifHakListe } from '../ogrenci/ogrenci-durumu.js';
import { SUBE } from '../sube/sube.js';
import { YETKI_SAHIP_MI } from './yetkiler.js';

/* İŞLEM KAYITLARI (append-only audit log): veritabanına giden her yazma TEK yerden (fsFetch) geçer. Burada yazmadan önceki hal okunur,
   eski → yeni farkı çıkarılır ve asıl yazmayla AYNI istekte (atomic commit) `islem_kayitlari`na eklenir: ya ikisi de yazılır ya hiçbiri.
   Kişisel bilgi (öğrenci adı, telefon, not) maskeli tutulur, ad ekranda öğrenci kaydından okunur: kayıt silinemediği için yıldızlama bozulmasın. */
export let IK = {
  konu: '',
  kayit: [],
  son: null,
  bitti: false,
  ara: '',
  kisi: '',
  bas: '',
  bit: '',
  yuk: false,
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
  yazildi: () => {},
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
const IK_MASKE = ['tel', 'not', 'eposta', 'acil', 'veli', 'dogum', 'mesaj', 'linkNot', 'ogrenci', 'imza', 'yas'],
  IK_YOK = ['hash', 'tuz', 'iter', 'kanit', 'metinKopya', 'metinKopyaTR', 'surum', 'guncelleme'],
  IK_ADLI = ['ogrenciler', 'ozelOgrenciler', 'kayit_basvurulari', 'kayit_linkleri', 'ogrenci_notlar'];
function ikMaske(col, k, v) {
  if (v === null || v === undefined || v === '') return null;
  if (k === 'tel') return '•••' + String(v).slice(-4);
  if (IK_MASKE.includes(k)) return '•••';
  if ((k === 'ad' || k === 'soyad') && IK_ADLI.includes(col)) return String(v).slice(0, 1) + '•••';
  if (typeof v === 'string') return v.slice(0, 4000);
  return v;
}
const ikAyni = (a, b) =>
  ikSira(a === undefined || a === '' ? null : a) === ikSira(b === undefined || b === '' ? null : b);
const ikMap = v => v && typeof v === 'object' && !Array.isArray(v);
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
function ikSade(o) {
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
const ikKiraOnceki = (l, tarih) =>
  (l || [])
    .filter(g => g && g.tarih < tarih)
    .sort((p, q) => (p.tarih < q.tarih ? -1 : 1))
    .pop();
function ikAlan(col, k, e, y) {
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
function ikFark(col, id, e, y, mask) {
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
const ikOlayOz = g =>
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
async function ikYaz(asil, url, opts) {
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
export async function ikOlay(ad, ek) {
  try {
    IK.dokunus = Date.now();
    const k = ikKayitlar([{ c: '_olay', id: ad, t: 'e', a: [], ...(ek ? { b: ek } : {}) }]).map(([id, x]) => [
      id,
      { ...x, konu: 'giris' }
    ]);
    await ikGonder(fsFetch, [], k);
  } catch (e) {
    console.warn('işlem kaydı', e);
  }
}

/* ── 2) Ekran ── */
export const IK_KONU = [
  [
    'ogrenci',
    '🎓',
    'var(--green)',
    ['Öğrenciler', 'Students', 'Ученики'],
    [
      'Bilgi, sınıf, dondurma, pasif ve aktif',
      'Details, class, freeze, inactive and active',
      'Данные, группа, заморозка, статус'
    ]
  ],
  [
    'odeme',
    '💳',
    'var(--amber)',
    ['Ödemeler ve Paketler', 'Payments & Packages', 'Платежи и пакеты'],
    [
      'Grup ve özel ders ödemeleri, iptal, iade',
      'Group and private payments, cancellations, refunds',
      'Платежи, отмены, возвраты'
    ]
  ],
  [
    'sinif',
    '🎵',
    'var(--cyan)',
    ['Sınıflar', 'Classes', 'Группы'],
    ['Ücret, gün, saat, eğitmen, tatil, telafi', 'Price, day, time, instructor, holidays', 'Цена, время, выходные']
  ],
  [
    'ozel',
    '⭐',
    'var(--cyan)',
    ['Özel Dersler', 'Private Lessons', 'Частные уроки'],
    ['Planlama, saat değişikliği, silme', 'Planning, time changes, deletions', 'Планирование, перенос, удаление']
  ],
  [
    'yoklama',
    '✅',
    'var(--green)',
    ['Yoklama', 'Attendance', 'Посещаемость'],
    ['Kim eklendi, kim çıkarıldı', 'Who was added or removed', 'Кто добавлен, кто убран']
  ],
  [
    'egitmen',
    '👨‍🏫',
    'var(--purple)',
    ['Eğitmenler', 'Instructors', 'Преподаватели'],
    ['Bilgi, yüzde ve ödemeleri', 'Details, rates and payouts', 'Данные, ставки и выплаты']
  ],
  [
    'gider',
    '🧾',
    'var(--accent)',
    ['Kira ve Giderler', 'Rent & Expenses', 'Аренда и расходы'],
    ['Kira, pratik, ek gider, ek gelir', 'Rent, practice, other costs and income', 'Аренда, практика, прочее']
  ],
  [
    'ayar',
    '⚙️',
    'var(--amber)',
    ['Ayarlar', 'Settings', 'Настройки'],
    ['Şube, stüdyo, dans türü, metinler', 'Branch, studio, dance styles, texts', 'Филиал, студия, стили, тексты']
  ],
  [
    'yetki',
    '🔒',
    'var(--accent)',
    ['Kullanıcılar ve Yetkiler', 'Users & Permissions', 'Пользователи и права'],
    ['Yetki, onay ayarları, şifre işlemleri', 'Permissions, approvals, passwords', 'Права, подтверждения, пароли']
  ],
  [
    'giris',
    '🔑',
    'var(--purple)',
    ['Girişler ve Yedek', 'Sign-Ins & Backup', 'Входы и копии'],
    [
      'Giriş, yedek indirme, geri yükleme, Excel',
      'Sign-in, backup, restore, Excel',
      'Вход, копии, восстановление, Excel'
    ]
  ]
];
export const ikGorebilir = () => !!(YETKI_SAHIP_MI || IK.izin);
/* Tarih aralığı: varsayılan son 7 gün, en fazla 1 yıl (bugün dahil) */
const IK_GUN = 7,
  IK_EN_COK = 365,
  ikGunEkle = (g, n) => new Date(Date.parse(g + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10),
  ikBugun = () => new Date(Date.now() + 10800000).toISOString().slice(0, 10), // kayıt saati gerçektir: 'Test tarihi' buraya karışmaz
  ikSonGunler = n => ({ bas: ikGunEkle(ikBugun(), 1 - n), bit: ikBugun() }),
  ikHazir = () => [
    [1, L3('Bugün', 'Today', 'Сегодня')],
    [7, L3('7 Gün', '7 Days', '7 дней')],
    [30, L3('30 Gün', '30 Days', '30 дней')],
    [365, L3('1 Yıl', '1 Year', '1 год')]
  ];
export function islemKayitAc() {
  if (!ikGorebilir()) return;
  Object.assign(IK, { konu: '', ...ikSonGunler(IK_GUN) });
  openRaporSayfa('islem', 'ik_baslik', ikCiz);
}
function ikCiz() {
  const el = document.getElementById('islem-content');
  if (!el) return;
  if (IK.konu) return ikKonuCiz(el);
  el.innerHTML =
    '<div class="dd-not ik-not">' +
    L3(
      'Bir konu seçin. Bu kayıtlar silinemez ve değiştirilemez.',
      'Pick a topic. These records cannot be deleted or changed.',
      'Выберите тему. Эти записи нельзя удалить или изменить.'
    ) +
    '</div><div class="ik-konular">' +
    IK_KONU.map(
      k =>
        '<button class="ik-konu" style="--k:' +
        k[2] +
        ';" onclick="ikKonuAc(\'' +
        k[0] +
        '\')"><span class="ik-ik">' +
        k[1] +
        '</span><span class="ik-tx"><b>' +
        L3(...k[3]) +
        '</b><small>' +
        L3(...k[4]) +
        '</small></span><span class="ik-ok">›</span></button>'
    ).join('') +
    '</div>';
}
export function ikKonuAc(k) {
  Object.assign(IK, { konu: k, kayit: [], son: null, bitti: false, ara: '', kisi: '', yuk: false, hata: '' });
  setTopbar(true, L3(...IK_KONU.find(x => x[0] === k)[3]));
  ikCiz();
  window.scrollTo(0, 0);
  ikYukle();
}
function ikKonuCiz(el) {
  el.innerHTML =
    '<div class="search-wrap"><input id="ik-ara" type="text" autocomplete="off" placeholder="' +
    L3('İsim, sınıf ya da işlem ara', 'Search name, class or action', 'Поиск: имя, группа, действие') +
    '" oninput="ikAra(this.value)"/><button type="button" class="search-clear" id="ik-ara-clear" aria-label="✕" onclick="document.getElementById(\'ik-ara\').value=\'\';ikAra(\'\')">✕</button><span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;pointer-events:none;">🔍</span></div>' +
    '<div class="ik-hazir" id="ik-hazir"></div><div class="ik-suz"><div class="field"><label>' +
    L3('Başlangıç', 'From', 'С') +
    '</label><input type="date" id="ik-bas" onchange="ikAralik(\'bas\',this.value)"/></div><div class="field"><label>' +
    L3('Bitiş', 'To', 'По') +
    '</label><input type="date" id="ik-bit" onchange="ikAralik(\'bit\',this.value)"/></div></div><div class="field ik-kisi"><select id="ik-kisi" aria-label="' +
    L3('Kişi', 'Person', 'Кто') +
    '" onchange="ikKisi(this.value)"></select></div><div id="ik-liste"></div>';
  ikTarihYaz();
  ikListe();
}
function ikTarihYaz() {
  ['bas', 'bit'].forEach(k => {
    const e = document.getElementById('ik-' + k);
    if (!e) return;
    e.max = ikBugun();
    if (e.value !== IK[k]) e.value = IK[k];
  });
  const h = document.getElementById('ik-hazir');
  if (h)
    h.innerHTML = ikHazir()
      .map(([n, ad]) => {
        const a = ikSonGunler(n);
        return `<button type="button" class="${a.bas === IK.bas && a.bit === IK.bit ? 'act' : ''}" onclick="ikSon(${n})">${ad}</button>`;
      })
      .join('');
}
function ikAralikKur(a) {
  Object.assign(IK, a, { kayit: [], son: null, bitti: false });
  ikTarihYaz();
  ikYukle();
}
export const ikSon = n => ikAralikKur(ikSonGunler(n));
export function ikAralik(hangi, v) {
  if (!v) return ikTarihYaz(); // tarih boş bırakılamaz
  const a = { bas: IK.bas, bit: IK.bit };
  a[hangi] = v > ikBugun() ? ikBugun() : v;
  if (a.bas > a.bit) a[hangi === 'bas' ? 'bit' : 'bas'] = a[hangi];
  if (ikGunEkle(a.bas, IK_EN_COK - 1) < a.bit) {
    if (hangi === 'bas') a.bit = ikGunEkle(a.bas, IK_EN_COK - 1);
    else a.bas = ikGunEkle(a.bit, 1 - IK_EN_COK);
    showToast(L3('En fazla 1 yıl seçilebilir', 'Up to 1 year can be selected', 'Не более 1 года'), 'error');
  }
  ikAralikKur(a);
}
export function ikKisi(v) {
  IK.kisi = v;
  ikListe();
  ikTamamla();
}
/* Arama ve kişi seçimi, aralığın henüz inmemiş kayıtlarında da arasın */
function ikTamamla() {
  if ((IK.ara.trim() || IK.kisi) && IK.konu && !IK.yuk && !IK.hata && !IK.bitti && IK.kayit.length < 3000) ikYukle();
}
export function ikAra(v) {
  IK.ara = v;
  const c = document.getElementById('ik-ara-clear');
  if (c) c.style.display = v ? 'block' : 'none';
  ikListe();
  ikTamamla();
}
export async function ikYukle() {
  const konu = IK.konu,
    { bas, bit } = IK,
    is = konu + bas + bit;
  if (IK.yuk === is) return;
  IK.yuk = is;
  IK.hata = '';
  ikListe();
  let l = null;
  try {
    l = await ikDepo.getir(konu, IK.son, bas, bit);
  } catch (e) {
    l = null;
  }
  if (IK.yuk !== is) return;
  IK.yuk = false;
  if (!l) IK.hata = 1;
  else {
    const var_ = new Set(IK.kayit.map(x => x.id));
    IK.kayit = IK.kayit.concat(l.filter(x => !var_.has(x.id)));
    IK.bitti = l.length < 100;
    if (l.length) IK.son = l[l.length - 1].imlec;
  }
  ikListe();
  ikTamamla();
}
const ikNorm = x =>
  String(x || '')
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
/* Yönetici e-postayla, panelden girenler 'egitmen:<id>' / 'asistan:<id>' / 'ogrenci:<id>' ile yazılır (sunucu: functions/islem-kaydi.js) */
const ikKisiAd = k => {
  if (!k) return '—';
  const [, tip, id] = /^(egitmen|asistan|ogrenci):(.+)$/.exec(k) || [];
  if (!tip) return k === String(onayKendiEposta() || '').toLowerCase() ? L3('Siz', 'You', 'Вы') : kisiAdi(k);
  const ad = (IK.kayit.find(x => x.kisi === k && x.kisiAd) || {}).kisiAd;
  if (tip === 'ogrenci') return ikOg(id) + ' (' + L3('Öğrenci', 'Student', 'Ученик') + ')';
  if (tip === 'asistan') return (ad || '—') + ' (' + L3('Asistan', 'Assistant', 'Ассистент') + ')';
  return (ad || ikEg(id)) + ' (' + L3('Eğitmen', 'Instructor', 'Преподаватель') + ')';
};
function ikKartlar() {
  const r = [],
    grup = []; // aynı işlemin parçaları (ör. bir yoklamadaki öğrenciler) birlikte anlatılır
  IK.kayit.forEach(k => {
    if (IK.kisi && k.kisi !== IK.kisi) return;
    let l = [];
    try {
      l = JSON.parse(k.deg || '[]')
        .map(ikSade)
        .filter(Boolean);
      l.forEach(f => (f.z = k.zaman));
    } catch (e) {}
    if (!l.length) return;
    const son = grup[grup.length - 1];
    if (son && k.is && son.k.is === k.is && !son.k.oto === !k.oto) son.l = l.concat(son.l);
    else grup.push({ k, l });
  });
  grup.forEach(({ k, l }) =>
    ikAnlat(l)
      .reverse()
      .forEach(x => r.push({ ...x, k }))
  );
  const q = ikNorm(IK.ara).trim();
  return q
    ? r.filter(x => ikNorm([x.is, x.ad, ...(x.hap || []), ...x.sat.map(s => s.join(' '))].join(' ')).includes(q))
    : r;
}
export function ikListe() {
  const el = document.getElementById('ik-liste');
  if (!el || !IK.konu) return;
  const ks = document.getElementById('ik-kisi');
  if (ks) {
    const h =
      '<option value="">' +
      L3('Tüm Kişiler', 'Everyone', 'Все сотрудники') +
      '</option>' +
      [...new Set(IK.kayit.map(x => x.kisi).filter(Boolean))]
        .sort()
        .map(x => '<option value="' + waHtmlEsc(x) + '">' + waHtmlEsc(ikKisiAd(x)) + '</option>')
        .join('');
    if (ks.dataset.h !== h) {
      ks.innerHTML = h;
      ks.dataset.h = h;
      ks.value = IK.kisi;
    }
  }
  const l = ikKartlar();
  let gun = '';
  const renk = IK_KONU.find(x => x[0] === IK.konu)[2];
  el.innerHTML =
    l
      .map(x => {
        const z = new Date(x.k.zaman),
          g = z.toLocaleDateString(LC(), {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            timeZone: 'Europe/Istanbul'
          }),
          bas = g !== gun ? '<div class="ik-gun">' + g + '</div>' : '';
        gun = g;
        const kim = x.k.oto
          ? L3('Otomatik', 'Automatic', 'Автоматически')
          : ikKisiAd(x.k.kisi) +
            (x.k.talep && x.k.talep !== x.k.kisi
              ? ' · ' + L3('İsteyen', 'Requested by', 'Запросил(а)') + ': ' + ikKisiAd(x.k.talep)
              : '');
        return (
          bas +
          '<div class="ik-kart" style="--k:' +
          (x.renk || renk) +
          ';"><div class="ik-ust"><b>' +
          waHtmlEsc(x.is) +
          '</b><span>' +
          z.toLocaleTimeString(LC(), { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }) +
          '</span></div>' +
          (x.ad ? '<div class="ik-ad">' + waHtmlEsc(x.ad) + '</div>' : '') +
          (x.hap && x.hap.length
            ? '<div class="ik-haplar bld-haplar">' +
              x.hap.map(h => '<span>' + waHtmlEsc(h) + '</span>').join('') +
              '</div>'
            : '') +
          x.sat.map(([a, e, y]) => '<div class="ik-sat">' + farkSatiri(a, e, y) + '</div>').join('') +
          '<div class="ik-alt">' +
          waHtmlEsc(kim) +
          '</div></div>'
        );
      })
      .join('') +
    (IK.yuk
      ? '<div class="ik-bos">' + t('yukleniyor') + '</div>'
      : IK.hata
        ? '<div class="ik-bos">' +
          L3('Kayıtlar okunamadı.', 'Records could not be loaded.', 'Не удалось загрузить записи.') +
          '</div><button class="btn b-nt ik-daha" onclick="ikYukle()">' +
          L3('Yeniden Dene', 'Try Again', 'Повторить') +
          '</button>'
        : (l.length
            ? ''
            : '<div class="empty" style="padding:28px 0;"><div class="empty-icon">📋</div><div class="empty-text">' +
              L3('Bu tarihlerde kayıt yok', 'No records in these dates', 'За эти даты записей нет') +
              '</div></div>') +
          (IK.bitti || !IK.kayit.length
            ? ''
            : '<button class="btn b-nt ik-daha" onclick="ikYukle()">' +
              L3('Daha Eski Kayıtlar', 'Older Records', 'Более ранние записи') +
              '</button>'));
}

/* ── 3) Kaydı insan diline çevir ── */
const ikHam = k => S_RAW[k] || S[k] || [];
const ikOg = id => {
  const o = id && ikHam('ogrenciler').find(x => x.id === id);
  return o
    ? (o.ad + ' ' + (o.soyad || '')).trim()
    : id
      ? L3('Silinmiş öğrenci', 'Deleted student', 'Удалённый ученик')
      : '';
};
const ikSi = id =>
  (ikHam('siniflar').find(x => x.id === String(id).split('~')[0]) || {}).ad ||
  L3('Silinmiş sınıf', 'Deleted class', 'Удалённая группа');
const ikEg = id => (ikHam('egitmenler').find(x => x.id === id) || {}).ad || '—';
const ikTl = v => (Number(v) || 0).toLocaleString(LC()) + ' ₺',
  ikTar = v =>
    /^\d{4}-\d\d-\d\d/.test(v) ? formatDate(String(v).slice(0, 10)) + ' ' + String(v).slice(0, 4) : String(v),
  ikEvet = v => (v ? L3('Evet', 'Yes', 'Да') : L3('Hayır', 'No', 'Нет')),
  ikSaat = v => String(Math.round((Number(v) || 0) * 10) / 10).replace('.', ',');
const ikYon = v =>
  ({
    nakit: L3('Nakit', 'Cash', 'Наличные'),
    kart: L3('Kart', 'Card', 'Карта'),
    havale: L3('Havale', 'Bank transfer', 'Перевод')
  })[v] || v;
const ikDonem = v =>
  /^d\d+$/.test(v) ? L3('Sınıf dönemi', 'Class period', 'Период группы') + ' ' + (+v.slice(1) + 1) : v;
const IK_ALAN = {
  ad: ['Ad', 'Name', 'Имя'],
  soyad: ['Soyad', 'Surname', 'Фамилия'],
  tel: ['Telefon', 'Phone', 'Телефон'],
  not: ['Not', 'Note', 'Заметка'],
  cinsiyet: [
    'Cinsiyet',
    'Gender',
    'Пол',
    v => ({ k: L3('Kadın', 'Female', 'Жен.'), e: L3('Erkek', 'Male', 'Муж.') })[v] || v
  ],
  asistan: ['Asistan', 'Assistant', 'Ассистент', ikEvet],
  sadeceOzelDers: ['Sadece özel ders', 'Private lessons only', 'Только частные уроки', ikEvet],
  okulOgrencisi: [
    'Üye türü',
    'Member type',
    'Тип участника',
    v => (v ? L3('Öğrenci', 'Student', 'Учащийся') : L3('Standart Üye', 'Standard', 'Обычный'))
  ],
  durum: [
    'Durum',
    'Status',
    'Статус',
    v =>
      ({
        aktif: L3('Aktif', 'Active', 'Активен'),
        pasif: L3('Pasif', 'Inactive', 'Неактивен'),
        beklemede: L3('Bekliyor', 'Pending', 'Ожидает'),
        onaylandi: L3('Onaylandı', 'Approved', 'Одобрено'),
        reddedildi: L3('Reddedildi', 'Rejected', 'Отклонено')
      })[v] || v
  ],
  tutar: ['Tutar', 'Amount', 'Сумма', ikTl],
  tarih: ['Tarih', 'Date', 'Дата', ikTar],
  yontem: ['Yöntem', 'Method', 'Способ', ikYon],
  aylar: ['Dönem', 'Period', 'Период', ikDonem],
  odTip: [
    'Ödeme türü',
    'Payment type',
    'Тип платежа',
    v => (v === 'tekders' ? L3('Tek ders', 'Single lesson', 'Разовый урок') : L3('Paket', 'Package', 'Пакет'))
  ],
  hediye: ['Hediye', 'Gift', 'Подарок', ikEvet],
  hastalik: ['Hastalık', 'Sick', 'Болезнь', ikEvet],
  dersSayisiOzel: ['Ders adedi', 'Lessons', 'Кол-во уроков'],
  ogrenciId: ['Öğrenci', 'Student', 'Ученик', v => ikOg(v)],
  sinifId: ['Sınıf', 'Class', 'Группа', v => ikSi(v)],
  toplamSaat: ['Toplam saat', 'Total hours', 'Всего часов', ikSaat],
  yapilanSaat: ['Yapılan saat', 'Hours used', 'Проведено часов', ikSaat],
  egitmenIds: ['Eğitmen', 'Instructor', 'Преподаватель', v => ikEg(v)],
  egitmenId: ['Eğitmen', 'Instructor', 'Преподаватель', v => ikEg(v)],
  egitmen2Id: ['İkinci eğitmen', '2nd instructor', 'Второй преподаватель', v => ikEg(v)],
  asistanPct: ['Pay oranı', 'Share rate', 'Доля', v => '%' + v],
  asistan2Pct: ['İkinci pay oranı', '2nd share rate', 'Вторая доля', v => '%' + v],
  ozelPayPct: ['Özel ders payı', 'Private lesson share', 'Доля за частные', v => '%' + v],
  basEgitmen: ['Baş eğitmen', 'Head instructor', 'Главный преподаватель', ikEvet],
  gun: ['Gün', 'Day', 'День'],
  saat: ['Saat', 'Time', 'Время'],
  sure: ['Süre (saat)', 'Duration (hours)', 'Длительность (ч)', ikSaat],
  studyo: ['Stüdyo', 'Studio', 'Студия', v => studyoAd(v)],
  paket: ['Paket ücreti', 'Package price', 'Цена пакета', ikTl],
  tekders: ['Tek ders ücreti', 'Single lesson price', 'Цена урока', ikTl],
  seviye: ['Seviye', 'Level', 'Уровень'],
  dansTuru: ['Dans türü', 'Dance style', 'Стиль танца'],
  donemBaslangic: ['Dönem başlangıcı', 'Period start', 'Начало периода', ikTar],
  acilisTarihi: ['Açılış tarihi', 'Opening date', 'Дата открытия', ikTar],
  kapanisTarihi: ['Kapanış tarihi', 'Closing date', 'Дата закрытия', ikTar],
  donemGunKayma: ['Yeni gündeki ilk ders', 'First lesson on new day', 'Первый урок в новый день', ikTar],
  iptalTarihleri: ['İptal / tatil günü', 'Cancelled / holiday', 'Отмена / выходной', ikTar],
  manuelHak: ['Manuel ders', 'Manual lessons', 'Ручные уроки'],
  tip: [
    'Kayıt türü',
    'Enrolment type',
    'Тип записи',
    v =>
      v === 'paket'
        ? L3('Paket', 'Package', 'Пакет')
        : v === 'grup'
          ? L3('Grup', 'Group', 'Группа')
          : L3('Tek ders', 'Single lesson', 'Разовый урок')
  ],
  ekGiderler: ['Ek gider', 'Other expense', 'Прочий расход'],
  ekGelirler: ['Ek gelir', 'Other income', 'Прочий доход'],
  grupKiraGecmisi: ['Grup dersleri kirası', 'Group class rent', 'Аренда групп'],
  pratikKiraGecmisi: ['Cumartesi pratik kirası', 'Saturday practice rent', 'Аренда субботней практики'],
  ozelKiraGecmisi: ['Özel ders kirası', 'Private lesson rent', 'Аренда частных уроков'],
  kira: ['Özel ders kirası (eski alan)', 'Private lesson rent (old field)', 'Аренда частных (старое поле)', ikTl],
  basEgitmenPayPct: ['Baş eğitmen payı', 'Head instructor share', 'Доля главного преподавателя', v => '%' + v],
  pratikIptalTarihleri: ['Pratik yapılmayan gün', 'No-practice day', 'День без практики', ikTar],
  pratikIptalAciklamalari: ['Pratik açıklaması', 'Practice note', 'Примечание к практике'],
  kullanici: ['Kullanıcı adı', 'Username', 'Имя пользователя'],
  email: ['E-posta', 'Email', 'Эл. почта'],
  kapali: ['Erişim', 'Access', 'Доступ', v => (v ? L3('Kapalı', 'Closed', 'Закрыт') : L3('Açık', 'Open', 'Открыт'))],
  islemKayit: [
    'İşlem Kayıtları',
    'Activity Log',
    'Журнал действий',
    v => (v ? L3('Görebilir', 'Can view', 'Видит') : L3('Göremez', 'Cannot view', 'Не видит'))
  ],
  aktif: ['Hesap', 'Account', 'Аккаунт', v => (v ? L3('Açık', 'Open', 'Открыт') : L3('Kapalı', 'Closed', 'Закрыт'))],
  playlistId: ['Oynatma listesi', 'Playlist', 'Плейлист']
};
const IK_SESSIZ = [
  'bazSaat',
  'saatGecmis',
  'paketTipi',
  'zincirDevam',
  'zincirBas',
  'sinir4',
  'manuelKural',
  'manuelHavuz',
  'olusturma',
  'dersDusum',
  'dersBas',
  'subeId',
  'subeIds',
  'gunGecmisi',
  'kayitTarihi',
  'pasifTarih',
  'kaynak',
  'dusuldu',
  'dusumler',
  'fazla',
  'migrasyonTamamlandi',
  'migrasyonHedefId',
  'kayitBasvuruId',
  'guncelleyen',
  'zaman',
  'ekleyen',
  'odemeler',
  'kayitlar',
  'telafiler',
  'iptalGiris',
  'iade',
  'gecici',
  'sonGiris',
  'egOdemeler',
  'egOdemeTutarlari',
  'gizli',
  'yazma'
];
/* Nesne değer (kira, ek gider, stüdyo…): ad · tutar · tarih */
function ikDeger(v) {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'boolean') return ikEvet(v);
  if (typeof v !== 'object') return String(v).length > 160 ? String(v).slice(0, 160) + '…' : String(v);
  if (Array.isArray(v)) return v.map(ikDeger).filter(Boolean).join(', ');
  const p = [
    v.ad,
    v.tutar !== undefined && v.tutar !== null && !v.gecmis ? ikTl(v.tutar) : '',
    v.saatlikUcret ? (v.saat || 0) + ' ' + L3('Saat', 'Hours', 'ч') + ' × ' + ikTl(v.saatlikUcret) : '',
    v.tarih ? ikTar(v.tarih) : '',
    v.aciklama,
    v.pasif ? L3('Pasif', 'Inactive', 'Неактивен') : ''
  ];
  if (v.gecmis) p.push(v.gecmis.map(g => ikItibar(g.tarih) + ' ' + ikTl(g.tutar)).join(', '));
  if (v.studyolar)
    p.push(v.studyolar.map(s => s.ad + (s.pasif ? ' (' + L3('Pasif', 'Inactive', 'Неактивен') + ')' : '')).join(', '));
  return p.filter(Boolean).join(' · ') || JSON.stringify(v).slice(0, 160);
}
const ikItibar = d => L3(ikTar(d) + ' itibarıyla', 'from ' + ikTar(d), 'с ' + ikTar(d));
/* Uzun metinde (WhatsApp şablonu, form metni) baştaki ve sondaki aynı kelimeler yazılmaz */
function ikKirp(e, y) {
  const kes = v => (v.length > 160 ? v.slice(0, 160) + '…' : v);
  if (e.length < 60 || y.length < 60) return [kes(e), kes(y)];
  const E = e.split(' '),
    Y = y.split(' ');
  let b = 0,
    s = 0;
  while (b < E.length && b < Y.length && E[b] === Y[b]) b++;
  while (s < E.length - b && s < Y.length - b && E[E.length - 1 - s] === Y[Y.length - 1 - s]) s++;
  b = Math.max(0, b - 2);
  s = Math.max(0, s - 2);
  const al = L => (b ? '… ' : '') + kes(L.slice(b, L.length - s).join(' ')) + (s ? ' …' : '');
  return [al(E), al(Y)];
}
/* İki hali de olan nesnede (kira, ek gider, ek gelir, taksit, şube, stüdyo…) YALNIZ değişen parça: [[alan, eski, yeni]…].
   Eski ve yeni halin tamamı yan yana yazılmaz (Fatih 29 Aralık 22:14) */
function ikIc(k, ad, e, y) {
  const r = [],
    kira = /KiraGecmisi$/.test(k),
    ait = x => [ad, x].filter(Boolean).join(' · '),
    kim = y.ad || (kira ? ikTar(y.tarih) : ''),
    alan = a => ait([kim, a].filter(Boolean).join(' · ')),
    yok = L3('Kaldırıldı', 'Removed', 'Удалено'),
    bolMu = x => (x.bol === undefined || x.bol === null ? k === 'pratikKiraGecmisi' : !!x.bol),
    bol = x =>
      bolMu(x)
        ? L3('Sınıflara Bölünür', 'Split Across Classes', 'Делится на группы')
        : L3('Sınıflara Bölünmez', 'Not Split', 'Не делится'),
    bosMu = v => v === undefined || v === null || v === '',
    tek = (z, a, f) => {
      if (!ikAyni(e[z], y[z]))
        r.push([a, bosMu(e[z]) ? '' : f(e[z]), bosMu(y[z]) ? (bosMu(e[z]) ? '' : yok) : f(y[z])]);
    };
  tek('ad', ad, String);
  if (e.gecmis || y.gecmis) {
    const sirala = l => [...(l || [])].sort((p, q) => (p.tarih < q.tarih ? -1 : 1));
    let E = sirala(e.gecmis).filter(g => !(y.gecmis || []).some(q => ikAyni(g, q))),
      Y = sirala(y.gecmis).filter(g => !(e.gecmis || []).some(q => ikAyni(g, q)));
    const al = (p, q) => {
      E = E.filter(g => g !== p);
      Y = Y.filter(g => g !== q);
    };
    Y.slice().forEach(q => {
      const p = E.find(g => g.tarih === q.tarih);
      if (!p) return;
      al(p, q);
      if (Number(p.tutar) !== Number(q.tutar)) r.push([alan(ikItibar(q.tarih)), ikTl(p.tutar), ikTl(q.tutar)]);
      if (bolMu(p) !== bolMu(q)) r.push([alan(ikItibar(q.tarih)), bol(p), bol(q)]);
    });
    Y.slice().forEach(q => {
      const p = E.find(g => Number(g.tutar) === Number(q.tutar) && bolMu(g) === bolMu(q));
      if (!p) return;
      al(p, q);
      r.push([alan(L3('Başlangıç tarihi', 'Start date', 'Дата начала')), ikTar(p.tarih), ikTar(q.tarih)]);
    });
    E.forEach(p => r.push([alan(ikItibar(p.tarih)), ikTl(p.tutar), yok]));
    Y.forEach(q => {
      const p = sirala(e.gecmis)
        .filter(g => g.tarih < q.tarih)
        .pop();
      r.push([alan(ikItibar(q.tarih)), p ? ikTl(p.tutar) : '', ikTl(q.tutar)]);
    });
  }
  const TUT = L3(...IK_ALAN.tutar);
  tek('tutar', kim ? alan('') : alan(TUT), ikTl);
  tek('saat', alan(kira ? L3('Süre (saat)', 'Duration (hours)', 'Длительность (ч)') : L3(...IK_ALAN.saat)), String);
  tek('saatlikUcret', alan(L3('Saat ücreti', 'Hourly rate', 'Цена часа')), ikTl);
  if (!ikAyni(e.tarih, y.tarih) && kira)
    r.push([ait(L3('Başlangıç tarihi', 'Start date', 'Дата начала')), ikTar(e.tarih), ikTar(y.tarih)]);
  else tek('tarih', alan(L3(...IK_ALAN.tarih)), ikTar);
  tek('yontem', alan(L3(...IK_ALAN.yontem)), ikYon);
  tek('aciklama', alan(L3('Açıklama', 'Note', 'Примечание')), String);
  if ((kira || k === 'ekGiderler') && !e.gecmis && bolMu(e) !== bolMu(y)) r.push([alan(''), bol(e), bol(y)]);
  if (!!e.pasif !== !!y.pasif) {
    const d = x => L3(...(x.pasif ? ['Pasif', 'Inactive', 'Неактивно'] : ['Aktif', 'Active', 'Активно']));
    r.push([alan(L3(...IK_ALAN.durum)), d(e), d(y)]);
  }
  if (!ikAyni(e.studyolar, y.studyolar)) {
    const a = alan(L3('Stüdyo', 'Studio', 'Студия')),
      f = ikAlan('ayarlar', 'studyolar', e.studyolar, y.studyolar);
    ((f && f[3]) || []).forEach(x => r.push(...ikCift('studyolar', a, x[0], x[1])));
  }
  return r.length ? r : [[alan(''), '', L3('Değişti', 'Changed', 'Изменено')]];
}
/* Listedeki bir satır: eklendi, kaldırıldı ya da içinden bir parçası değişti */
function ikCift(k, ad, e, y, once) {
  if (ikMap(e) && ikMap(y)) return ikIc(k, ad, e, y);
  const kira = /KiraGecmisi$/.test(k),
    v = y || e;
  if (!ikMap(v)) return [[ad, ikDeger(e), ikDeger(y) || L3('Kaldırıldı', 'Removed', 'Удалено')]];
  if (kira) {
    const deger = ikDeger({ ...v, tarih: '' }),
      p = y && ikKiraOnceki(once, v.tarih);
    if (p && ikDeger({ ...p, tarih: '' }) !== deger) {
      const kim = { tarih: v.tarih, ad: ikItibar(v.tarih) };
      return ikIc(k, ad, { ...p, ...kim }, { ...v, ...kim });
    }
    return [
      y
        ? [ad + ' · ' + ikItibar(v.tarih), '', deger]
        : [ad + ' · ' + ikItibar(v.tarih), deger, L3('Kaldırıldı', 'Removed', 'Удалено')]
    ];
  }
  if (!y) return [[ad, ikDeger(e), L3('Kaldırıldı', 'Removed', 'Удалено')]];
  return [[[ad, L3('Eklendi', 'Added', 'Добавлено')].filter(Boolean).join(' · '), '', ikDeger(y)]];
}
/* Kira / gider onay isteğinde de aynı satırlar: fark isteğin içinde durur, bakan kişinin dilinde yazılır */
export function giderFarki(eski, yeni, alanlar) {
  return alanlar.map(k => ikAlan('ayarlar', k, eski[k], yeni[k])).filter(Boolean);
}
export function giderFarkSatirlari(x) {
  const f = x && x.islem === 'gider_ayar' && x.args && x.args.fark;
  if (!f) return null;
  const o = ikSade({ t: 'd', a: typeof f === 'string' ? JSON.parse(f) : f });
  return o ? ikSatirlar(o).map(([ad, eski, yeni]) => ({ ad, eski, yeni })) : null;
}
function ikSatirlar(o, atla) {
  const r = [];
  o.a.forEach(([k, e, y, l, onceki]) => {
    // Önceki tutarı saklanmamış eski kayıtta o şubenin kira listesine bakılır
    const once = onceki || (/KiraGecmisi$/.test(k) && o.id && o.id === giderDocId() ? GIDER_AYARLARI[k] : null);
    if (IK_SESSIZ.includes(k) || IK_YOK.includes(k) || (atla || []).includes(k)) return;
    const al = IK_ALAN[k],
      ad = k === 'liste' ? '' : al ? L3(al[0], al[1], al[2]) : k,
      f = v =>
        v === null || v === undefined || v === ''
          ? ''
          : al && al[3] && typeof v !== 'object'
            ? String(al[3](v))
            : ikDeger(v);
    if (l) {
      if (
        l.every(
          x =>
            x.length === 2 && (typeof x[0] !== 'object' || x[0] === null) && (typeof x[1] !== 'object' || x[1] === null)
        )
      ) {
        const bir = i =>
            l
              .map(x => x[i])
              .filter(x => x !== null)
              .map(f)
              .map((x, n) => (k === 'aylar' && n ? x.replace(/^.* (?=\d+$)/, '') : x)) // 'Sınıf dönemi 4, 5, 6'
              .join(', '),
          es = bir(0),
          yn = bir(1);
        r.push(o.t === 's' ? [ad, '', es] : [ad, es, yn || L3('Kaldırıldı', 'Removed', 'Удалено')]);
      } else
        l.forEach(x => {
          const a = ad + (x[2] ? ' · ' + (/^\d{4}-/.test(x[2]) ? ikTar(x[2]) : x[2]) : '');
          if (typeof x[0] === 'string' && typeof x[1] === 'string' && !(al && al[3]))
            r.push([a, ...ikKirp(x[0], x[1])]);
          else if (ikMap(x[0]) || ikMap(x[1])) r.push(...ikCift(k, a, x[0], x[1], once));
          else r.push([a, f(x[0]), f(x[1]) || L3('Kaldırıldı', 'Removed', 'Удалено')]);
        });
      return;
    }
    if (e && e === y) r.push([ad, '', L3('Değişti', 'Changed', 'Изменено')]);
    else if (typeof e === 'string' && typeof y === 'string' && !(al && al[3])) r.push([ad, ...ikKirp(e, y)]);
    else if (o.t !== 's' && !(o.t === 'e' && (y === false || y === 0))) r.push([ad, f(e), f(y)]);
    else if (o.t === 's' && e !== false && e !== 0) r.push([ad, '', f(e)]);
  });
  return r;
}
const ikVar = (o, k) => o.a.find(x => x[0] === k);
/* Kayda eklenmiş ayrıntı; yoksa (eski kayıt ya da ayrı yazılan geçmiş) aynı andaki öğrenci geçmişi satırından okunur */
function ikAyr(o, ogId, olay) {
  const x = (o.d || []).find(y => y[0] === ogId && olay.includes(y[1].olay));
  if (x) return x[1];
  const g = ikHam('ogrenciGecmisi').find(
    y =>
      y.ogrenciId === ogId &&
      olay.includes(y.olay) &&
      (o.c === 'ogrenciler' || y.sinifId === o.id) &&
      Math.abs((y.olusturma || 0) - (o.z || 0)) < 15000
  );
  return g ? ikOlayOz(g) : null;
}
const ikDersYaz = n =>
  LANG === 'en' ? n + ' Lesson' + (Math.abs(n) === 1 ? '' : 's') : LANG === 'ru' ? n + ' ур.' : n + ' Ders';
const ikHakYaz = l => l.map(([si, v]) => (v > 0 ? '+' : '−') + Math.abs(v) + ' · ' + ikSi(si));
/* Aktife alma başlığı ve satırları: mevcut dersiyle mi, dersi sıfırlanarak mı, 0 dersle mi */
function ikAktifBas(d) {
  if (!d || !d.hak) return L3('Aktife Alındı', 'Made Active', 'Активирован');
  if (d.hak.length)
    return L3('Mevcut Dersiyle Aktife Alındı', 'Made Active, Lessons Kept', 'Активирован, уроки сохранены');
  if ((d.once || []).length && !(d.iade > 0))
    return L3('Dersi Sıfırlanarak Aktife Alındı', 'Made Active, Lessons Reset', 'Активирован, уроки обнулены');
  return L3('0 Dersle Aktife Alındı', 'Made Active With 0 Lessons', 'Активирован с 0 уроков');
}
function ikAktifSat(d) {
  if (!d || !d.hak) return [];
  const once = d.once || [],
    ayni = JSON.stringify(once) === JSON.stringify(d.hak),
    ders = L3('Ders hakkı', 'Lessons', 'Уроки'),
    bir = d.gun && d.gun[0] === d.gun[1];
  return [
    ...(d.once && !ayni
      ? (once.length ? ikHakYaz(once) : ['0']).map(x => [
          L3('Pasife alınırken', 'When made inactive', 'При отключении'),
          '',
          x
        ])
      : []),
    ...(d.hak.length ? ikHakYaz(d.hak) : ['0']).map(x => [ders, '', x]),
    ...(d.gun
      ? [
          [
            L3('Pasife alındığı gün', 'Made inactive on', 'Отключён'),
            '',
            bir ? L3('Aynı gün', 'Same day', 'В тот же день') : ikTar(d.gun[0])
          ]
        ]
      : []),
    ...(d.iade > 0 ? [[L3('Yapılan iade', 'Refund made', 'Возврат'), '', ikTl(d.iade)]] : [])
  ];
}
function ikPasifSat(d) {
  const l = d.hak || [];
  return [
    ...l.map(([si, v]) => [
      L3('Kalan ders', 'Lessons left', 'Осталось уроков'),
      '',
      (v > 0 ? '+' : '−') + Math.abs(v) + ' · ' + ikSi(si)
    ]),
    [
      L3('İade', 'Refund', 'Возврат'),
      '',
      d.iade > 0
        ? ikTl(d.iade)
        : l.some(x => x[1] > 0)
          ? L3('Yapılmadı', 'None', 'Не сделан')
          : L3('Yok (kalan dersi yoktu)', 'None (no lessons left)', 'Нет (уроков не осталось)')
    ],
    ...(d.hakedis > 0 && !(d.iade > 0)
      ? [[L3('Hak edişe yazılan', 'Credited to instructor', 'Засчитано педагогу'), '', ikTl(d.hakedis)]]
      : [])
  ];
}
/* Süre: açılacağı güne kadar geçen tam hafta (tatil haftaları dahil) ve donan ders sayısı */
function ikDonmaSat(bas, son, d) {
  if (!bas || !son) return [];
  const ac = ikGunEkle(son, 1),
    h = Math.max(1, Math.floor((Date.parse(ac) - Date.parse(bas)) / 604800000)),
    hf = LANG === 'en' ? h + ' Week' + (h === 1 ? '' : 's') : LANG === 'ru' ? h + ' нед.' : h + ' Hafta';
  return [
    [L3('Süre', 'Duration', 'Срок'), '', hf + (d && d.ders ? ' · ' + ikDersYaz(d.ders) : '')],
    [L3('Başlangıç', 'From', 'С'), '', ikTar(bas)],
    [
      L3('Açılacağı gün', 'Reopens on', 'Откроется'),
      '',
      ikTar(ac) + (d && d.acik ? ' ' + L3('(bitiş seçilmedi)', '(no end date chosen)', '(без даты окончания)') : '')
    ],
    ...(d && d.ogr != null
      ? [
          [
            L3('Üye türü', 'Member type', 'Тип участника'),
            '',
            d.ogr ? L3('Öğrenci', 'Student', 'Учащийся') : L3('Standart Üye', 'Standard', 'Обычный')
          ]
        ]
      : [])
  ];
}
function ikAnlat(l) {
  const r = [],
    yok = {},
    ekle = (is, o, x) => r.push({ is, ad: '', hap: [], sat: [], ...x, o });
  l.forEach(o => {
    const e = o.t === 'e',
      s = o.t === 's',
      b = o.b || {},
      og = o.og ? ikOg(o.og) : '',
      sd = ikVar(o, 'durum');
    switch (o.c) {
      case '_olay':
        ekle(
          {
            giris: L3('Giriş Yapıldı', 'Signed In', 'Выполнен вход'),
            sifre: L3('Şifre Değiştirildi', 'Password Changed', 'Пароль изменён'),
            yedek_indir: L3('Yedek İndirildi', 'Backup Downloaded', 'Копия скачана'),
            yedek_yukle: L3('Yedekten Geri Yüklendi', 'Restored From Backup', 'Восстановлено из копии'),
            excel: L3("Excel'e Aktarıldı", 'Exported to Excel', 'Экспорт в Excel')
          }[o.id] || o.id,
          o,
          {
            sat: b.tarih ? [[L3('Yedek tarihi', 'Backup date', 'Дата копии'), '', ikTar(b.tarih)]] : [],
            renk: o.id === 'yedek_yukle' ? 'var(--accent)' : ''
          }
        );
        return;
      case 'ogrenciler': {
        // Dondururken seçilen üye türü 'Donduruldu' kartında yazar, ayrı satır olmaz
        if (
          o.t === 'd' &&
          o.a.every(x => x[0] === 'okulOgrencisi') &&
          l.some(q => q.c === 'siniflar' && (q.d || []).some(y => y[0] === o.id && y[1].olay === 'dondur'))
        )
          return;
        const pd = sd && sd[2] === 'pasif' && !e && !s ? ikAyr(o, o.id, ['pasif']) : null,
          ak = sd && sd[2] === 'aktif' && !e && !s ? ikAyr(o, o.id, ['aktif']) : null;
        ekle(
          e
            ? L3('Öğrenci Eklendi', 'Student Added', 'Ученик добавлен')
            : s
              ? L3('Öğrenci Silindi', 'Student Deleted', 'Ученик удалён')
              : sd
                ? sd[2] === 'pasif'
                  ? pd && pd.iade > 0
                    ? L3('İadeli Pasife Alındı', 'Made Inactive With Refund', 'Стал неактивным, с возвратом')
                    : pd && (pd.hak || []).some(x => x[1] > 0)
                      ? L3('İadesiz Pasife Alındı', 'Made Inactive, No Refund', 'Стал неактивным, без возврата')
                      : L3('Pasife Alındı', 'Made Inactive', 'Стал неактивным')
                  : ikAktifBas(ak)
                : L3('Öğrenci Bilgisi Değişti', 'Student Details Changed', 'Данные ученика изменены'),
          o,
          {
            ad: s ? b.ad || '' : og,
            sat: e || s ? [] : (pd ? ikPasifSat(pd) : ikAktifSat(ak)).concat(ikSatirlar(o, ['durum'])),
            renk: s || (sd && sd[2] === 'pasif') ? 'var(--accent)' : ''
          }
        );
        return;
      }
      case 'siniflar': {
        const kay = ikVar(o, 'kayitlar'),
          tel = ikVar(o, 'telafiler'),
          ip = ikVar(o, 'iptalTarihleri'),
          si = b.ad || ikSi(o.si);
        if (kay && kay[3] && !e && !s)
          kay[3].forEach(([x, y]) => {
            const v = y || x,
              f = x && y ? ikFark('kayit', '', x, y) : null;
            if (x && y && !f) return;
            // Başlangıcı ileri tarihli dondurmada 'donduruldu' değişmez, yalnız tarihler yazılır
            const dBas = f && ikVar(f, 'donmaBas'),
              dy = f && (ikVar(f, 'donduruldu') || dBas) ? ikAyr(o, v.ogrenciId, ['dondur', 'coz']) : null,
              dh = f && ikVar(f, 'donduruldu'),
              dn = dh && !!dh[1] !== !!dh[2] ? dh : null, // boş → false gerçek çözülme değildir
              plan = !dn && dBas ? (dBas[2] ? 'var' : 'iptal') : '',
              tp = f && ikVar(f, 'tip'),
              sat = f
                ? ikSatirlar(f, [
                    'hak',
                    'basTarih',
                    'bitisTarih',
                    'donduruldu',
                    'donmaBas',
                    'donmaSon',
                    'manuelGecmis',
                    'paketeGecis',
                    'id'
                  ])
                : [];
            ekle(
              !x
                ? L3('Sınıfa Eklendi', 'Added to Class', 'Добавлен в группу')
                : !y
                  ? L3('Sınıftan Çıkarıldı', 'Removed From Class', 'Убран из группы')
                  : plan
                    ? plan === 'var'
                      ? L3('Dondurma Planlandı', 'Freeze Planned', 'Заморозка запланирована')
                      : L3('Planlı Dondurma İptal Edildi', 'Planned Freeze Cancelled', 'План заморозки отменён')
                    : dn
                      ? dn[2]
                        ? L3('Donduruldu', 'Frozen', 'Заморожен')
                        : dy && dy.oto
                          ? L3('Süresi Doldu, Çözüldü', 'Time Was Up, Unfrozen', 'Срок истёк, разморожен')
                          : L3('Çözüldü', 'Unfrozen', 'Разморожен')
                      : tp
                        ? L3('Kayıt Türü Değişti', 'Enrolment Type Changed', 'Тип записи изменён')
                        : L3('Sınıf Kaydı Değişti', 'Enrolment Changed', 'Запись изменена'),
              o,
              {
                ad: ikOg(v.ogrenciId),
                hap: [si],
                sat:
                  (dn && dn[2]) || plan === 'var'
                    ? ikDonmaSat(y.donmaBas, y.donmaSon, dy).concat(sat)
                    : dn || plan
                      ? ikDonmaSat(x.donmaBas, x.donmaSon, null).concat(sat)
                      : sat,
                renk: !y ? 'var(--accent)' : (dn && dn[2]) || plan === 'var' ? 'var(--cyan)' : ''
              }
            );
          });
        if (tel && tel[3])
          tel[3].forEach(([x, y]) => {
            const v = y || x;
            ekle(
              y
                ? L3('Telafi Dersi Girildi', 'Make-Up Lesson Set', 'Отработка назначена')
                : L3('Telafi Dersi Kaldırıldı', 'Make-Up Lesson Removed', 'Отработка удалена'),
              o,
              { ad: si, hap: [ikTar(v.tarih), v.saat || ''].filter(Boolean), renk: y ? '' : 'var(--accent)' }
            );
          });
        if (ip && ip[3])
          ip[3].forEach(([x, y]) =>
            ekle(
              y
                ? L3('Ders İptal / Tatil', 'Lesson Cancelled / Holiday', 'Отмена / выходной')
                : L3('Ders İptali Kaldırıldı', 'Cancellation Removed', 'Отмена снята'),
              o,
              { ad: si, hap: [ikTar(y || x)], renk: y ? 'var(--accent)' : '' }
            )
          );
        const sat = ikSatirlar(o, ['kayitlar', 'telafiler', 'iptalTarihleri', 'durum']);
        if (e || s || sd || sat.length)
          ekle(
            e
              ? L3('Sınıf Açıldı', 'Class Created', 'Группа создана')
              : s
                ? L3('Sınıf Silindi', 'Class Deleted', 'Группа удалена')
                : sd
                  ? sd[2] === 'pasif'
                    ? L3('Sınıf Kapatıldı', 'Class Closed', 'Группа закрыта')
                    : L3('Sınıf Yeniden Açıldı', 'Class Reopened', 'Группа снова открыта')
                  : L3('Sınıf Düzenlendi', 'Class Edited', 'Группа изменена'),
            o,
            {
              ad: si,
              sat: s ? [] : sat.filter(x => !e || x[0] !== L3(...IK_ALAN.ad)),
              renk: s || (sd && sd[2] === 'pasif') ? 'var(--accent)' : ''
            }
          );
        return;
      }
      case 'tatiller':
        ekle(
          e
            ? L3('Tatil Eklendi', 'Holiday Added', 'Выходной добавлен')
            : s
              ? L3('Tatil Silindi', 'Holiday Removed', 'Выходной удалён')
              : L3('Tatil Değişti', 'Holiday Changed', 'Выходной изменён'),
          o,
          { ad: b.ad || '', hap: b.tarih ? [ikTar(b.tarih)] : [], renk: s ? 'var(--accent)' : '' }
        );
        return;
      case 'odemeler': {
        const ia = ikVar(o, 'iade'),
          dd = ikVar(o, 'dersDusum');
        ekle(
          e
            ? b.hediye
              ? L3('Hediye Ders Girildi', 'Gift Lessons Added', 'Подарочные уроки внесены')
              : L3('Grup Dersi Ödemesi Alındı', 'Group Payment Received', 'Платёж за группу получен')
            : s
              ? L3('Ödeme İptal Edildi', 'Payment Cancelled', 'Платёж отменён')
              : dd
                ? L3('Ders Düşüldü', 'Lessons Removed', 'Уроки списаны')
                : ia
                  ? L3('İade Yapıldı', 'Refund Made', 'Сделан возврат')
                  : L3('Ödeme Düzenlendi', 'Payment Edited', 'Платёж изменён'),
          o,
          {
            ad: og,
            hap: [o.si ? ikSi(o.si) : '', L3('Grup Dersi', 'Group', 'Группа')].filter(Boolean),
            sat: ikSatirlar(o, ['ogrenciId', 'sinifId', 'tip']).filter(
              x => !(e && x[0] === L3(...IK_ALAN.hediye).toString())
            ),
            renk: s ? 'var(--accent)' : e ? 'var(--green)' : ''
          }
        );
        return;
      }
      case 'ozelPaketler': {
        const od = ikVar(o, 'odemeler'),
          ph = [L3('Özel Ders', 'Private', 'Частный')],
          tk = x => [ikTl(x.tutar), x.tarih ? ikTar(x.tarih) : '', ikYon(x.yontem)].filter(Boolean).join(' · ');
        const sat = ikSatirlar(o, ['ogrenciId', 'aktif', e ? 'yapilanSaat' : '', ...(od && !e ? ['tarih'] : [])]);
        if (e || s || sat.length)
          ekle(
            e
              ? L3('Özel Ders Paketi Alındı', 'Private Package Sold', 'Частный пакет оформлен')
              : s
                ? L3('Paket İptal Edildi', 'Package Cancelled', 'Пакет отменён')
                : o.a.every(x => ['yapilanSaat', 'aktif', 'bazSaat'].includes(x[0]))
                  ? L3('Paket Saati Değişti', 'Package Hours Changed', 'Часы пакета изменены')
                  : L3('Paket Düzenlendi', 'Package Edited', 'Пакет изменён'),
            o,
            {
              ad: og,
              hap: ph,
              sat: sat.concat(
                e && od && od[3] ? od[3].map(x => [L3('Alınan ödeme', 'Paid', 'Оплачено'), '', tk(x[1])]) : []
              ),
              renk: s ? 'var(--accent)' : e ? 'var(--green)' : ''
            }
          );
        if (od && od[3] && !e && !s)
          od[3].forEach(([x, y]) =>
            ekle(
              !x
                ? L3('Özel Ders Taksiti Alındı', 'Private Payment Received', 'Платёж за частные получен')
                : !y
                  ? L3('Taksit İptal Edildi', 'Instalment Cancelled', 'Платёж отменён')
                  : L3('Taksit Düzenlendi', 'Instalment Edited', 'Платёж изменён'),
              o,
              {
                ad: og,
                hap: ph,
                sat: x && y ? ikIc('odemeler', '', x, y) : [['', x ? tk(x) : '', y ? tk(y) : '']],
                renk: !y ? 'var(--accent)' : !x ? 'var(--green)' : ''
              }
            )
          );
        return;
      }
      case 'ozelSeanslar': {
        const du = ikVar(o, 'dusuldu');
        ekle(
          e
            ? L3('Özel Ders Planlandı', 'Private Lesson Planned', 'Урок запланирован')
            : s
              ? L3('Özel Ders Silindi', 'Private Lesson Deleted', 'Урок удалён')
              : du && du[2]
                ? L3('Paketten Düşüldü', 'Deducted From Package', 'Списано с пакета')
                : L3('Özel Ders Değişti', 'Private Lesson Changed', 'Урок изменён'),
          o,
          {
            ad: og || (o.a.length ? '' : '—'),
            hap: [
              b.tarih ? ikTar(b.tarih) : '',
              b.saat || '',
              b.sure ? ikSaat(b.sure) + ' ' + L3('Saat', 'Hours', 'ч') : ''
            ].filter(Boolean),
            sat: ikSatirlar(o, e || s ? ['tarih', 'saat', 'sure', 'ogrenciId', 'paketId'] : ['ogrenciId', 'paketId']),
            renk: s ? 'var(--accent)' : ''
          }
        );
        return;
      }
      case 'yoklamalar': {
        const a = (yok[o.si + b.tarih] = yok[o.si + b.tarih] || { o, g: [], c: [] });
        (s ? a.c : a.g).push(og);
        return;
      }
      case 'egitmenler':
        ekle(
          e
            ? L3('Eğitmen Eklendi', 'Instructor Added', 'Преподаватель добавлен')
            : s
              ? L3('Eğitmen Silindi', 'Instructor Deleted', 'Преподаватель удалён')
              : sd
                ? sd[2] === 'pasif'
                  ? L3('Eğitmen Pasife Alındı', 'Instructor Made Inactive', 'Преподаватель деактивирован')
                  : L3('Eğitmen Aktife Alındı', 'Instructor Made Active', 'Преподаватель активирован')
                : L3('Eğitmen Düzenlendi', 'Instructor Edited', 'Преподаватель изменён'),
          o,
          {
            ad: b.ad || ikEg(o.id),
            sat: s ? [] : ikSatirlar(o, e ? ['ad', 'durum'] : ['durum']),
            renk: s ? 'var(--accent)' : ''
          }
        );
        return;
      case 'yoneticiler': {
        const g = ikVar(o, 'gizli'),
          y = ikVar(o, 'yazma'),
          li = (f, i) =>
            ((f && f[3]) || [])
              .map(x => x[i])
              .filter(Boolean)
              .map(ikYetkiAd)
              .join(', '),
          sat = ikSatirlar(o, e || s ? ['email', 'ad'] : []);
        [
          [li(g, 0), L3('Menü açıldı', 'Menu opened', 'Меню открыто')],
          [li(g, 1), L3('Menü kapatıldı', 'Menu closed', 'Меню закрыто')],
          [li(y, 1), L3('Yazma yetkisi verildi', 'Write access given', 'Право записи дано')],
          [li(y, 0), L3('Yazma yetkisi alındı', 'Write access removed', 'Право записи снято')]
        ].forEach(([v, a]) => v && sat.push([a, '', v]));
        ekle(
          e
            ? L3('Kullanıcı Eklendi', 'User Added', 'Пользователь добавлен')
            : s
              ? L3('Kullanıcı Kaldırıldı', 'User Removed', 'Пользователь удалён')
              : ikVar(o, 'kapali')
                ? L3('Erişim Değişti', 'Access Changed', 'Доступ изменён')
                : L3('Yetki Değişti', 'Permissions Changed', 'Права изменены'),
          o,
          { ad: b.ad || '', sat }
        );
        return;
      }
      case 'ogrenci_hesaplar':
      case 'egitmen_hesaplar':
        ekle(
          s
            ? L3('Şifre Sıfırlandı', 'Password Reset', 'Пароль сброшен')
            : L3('Geçici Şifre Verildi', 'Temporary Password Set', 'Выдан временный пароль'),
          o,
          { ad: o.c === 'ogrenci_hesaplar' ? ikOg(o.id) : ikEg(o.id) }
        );
        return;
      case 'asistan_hesaplar':
        ekle(
          e
            ? L3('Asistan Eklendi', 'Assistant Added', 'Ассистент добавлен')
            : s
              ? L3('Asistan Silindi', 'Assistant Deleted', 'Ассистент удалён')
              : ikVar(o, 'hash')
                ? L3('Asistana Şifre Verildi', 'Assistant Password Set', 'Ассистенту задан пароль')
                : L3('Asistan Hesabı Değişti', 'Assistant Account Changed', 'Аккаунт ассистента изменён'),
          o,
          { ad: b.ad || '', sat: s ? [] : ikSatirlar(o, e ? ['ad'] : []) }
        );
        return;
      case 'ogrenciGecmisi':
      case 'sinifGecmisi':
        ekle(L3('Geçmiş Satırı Silindi', 'History Entry Deleted', 'Запись истории удалена'), o, {
          ad: o.og ? og : o.si ? ikSi(o.si) : '',
          renk: 'var(--accent)'
        });
        return;
      case 'kayit_linkleri':
        ekle(
          s
            ? L3('Kayıt Bağlantısı Silindi', 'Sign-Up Link Deleted', 'Ссылка удалена')
            : L3('Kayıt Bağlantısı Oluşturuldu', 'Sign-Up Link Created', 'Ссылка создана'),
          o,
          {}
        );
        return;
      case 'kayit_basvurulari':
        ekle(
          s
            ? L3('Başvuru Silindi', 'Application Deleted', 'Заявка удалена')
            : sd && sd[2] === 'reddedildi'
              ? L3('Başvuru Reddedildi', 'Application Rejected', 'Заявка отклонена')
              : L3('Başvuru Onaylandı', 'Application Approved', 'Заявка одобрена'),
          o,
          { ad: og, renk: s ? 'var(--accent)' : '' }
        );
        return;
      case 'ogrenci_notlar':
        ekle(L3('Öğrenci Mesajı Silindi', 'Student Message Deleted', 'Сообщение удалено'), o, {
          ad: og,
          hap: b.tarih ? [ikTar(b.tarih)] : [],
          renk: 'var(--accent)'
        });
        return;
      case 'videoSiniflar':
        ekle(
          e
            ? L3('Ders Videosu Eklendi', 'Lesson Video Added', 'Видео добавлено')
            : s
              ? L3('Ders Videosu Silindi', 'Lesson Video Deleted', 'Видео удалено')
              : L3('Ders Videosu Düzenlendi', 'Lesson Video Edited', 'Видео изменено'),
          o,
          { ad: b.ad || '', sat: e || s ? [] : ikSatirlar(o) }
        );
        return;
      case 'ayarlar': {
        const eo = ikVar(o, 'egOdemeler'),
          et = ikVar(o, 'egOdemeTutarlari');
        if (eo && eo[3])
          eo[3].forEach(([x, y, k]) => {
            const [si, i, eg] = String(k).split('|'),
              tu = ((et && et[3]) || []).find(z => z[2] === k);
            ekle(
              y
                ? L3('Eğitmen Ödemesi Yapıldı', 'Instructor Paid', 'Выплата преподавателю')
                : L3('Ödendi İşareti Kaldırıldı', 'Paid Mark Removed', 'Отметка выплаты снята'),
              o,
              {
                ad: ikEg(eg),
                hap: [ikSi(si), +i + 1 + '. ' + L3('Dönem', 'Period', 'Период')],
                sat: tu ? [[L3(...IK_ALAN.tutar), '', ikTl(y ? tu[1] : tu[0])]] : [],
                renk: y ? 'var(--green)' : 'var(--accent)'
              }
            );
          });
        else if (et && et[3])
          et[3].forEach(([x, y, k]) => {
            const [si, i, eg] = String(k).split('|');
            ekle(L3('Eğitmen Tutarı Güncellendi', 'Instructor Amount Updated', 'Сумма обновлена'), o, {
              ad: ikEg(eg),
              hap: [ikSi(si), +i + 1 + '. ' + L3('Dönem', 'Period', 'Период')],
              sat: [[L3(...IK_ALAN.tutar), x ? ikTl(x) : '', ikTl(y)]]
            });
          });
        const kp = o.id === 'onayAyarlari' && ikVar(o, 'kapali'),
          sat = kp
            ? (kp[3] || []).map(([, y, k]) => [
                ikOnayAd(k),
                '',
                y
                  ? L3('Onay kapatıldı', 'Approval off', 'Без подтверждения')
                  : L3('Onay açıldı', 'Approval on', 'С подтверждением')
              ])
            : ikSatirlar(o);
        if (sat.length)
          ekle(
            /^giderAyarlari/.test(o.id)
              ? L3('Kira / Gider Değişti', 'Rent / Expense Changed', 'Аренда / расход изменены')
              : {
                  subeler: L3('Şube / Stüdyo Değişti', 'Branch / Studio Changed', 'Филиал / студия изменены'),
                  ozelStudyolar: L3('Özel Ders Stüdyosu Değişti', 'Private Studio Changed', 'Студия частных изменена'),
                  danslar: L3('Dans Türü Değişti', 'Dance Style Changed', 'Стиль танца изменён'),
                  waSablon: L3('WhatsApp Şablonu Değişti', 'WhatsApp Template Changed', 'Шаблон WhatsApp изменён'),
                  kayitFormu: L3('Kayıt Formu Metni Değişti', 'Sign-Up Form Text Changed', 'Текст формы изменён'),
                  onayAyarlari: L3('Onay Ayarı Değişti', 'Approval Setting Changed', 'Настройка подтверждений'),
                  sahipProfil: L3('Ad Değişti', 'Name Changed', 'Имя изменено')
                }[o.id] || L3('Ayar Değişti', 'Setting Changed', 'Настройка изменена'),
            o,
            { sat: sat.map(x => (x[0] === 'liste' ? ['', x[1], x[2]] : x)) }
          );
        return;
      }
    }
    ekle(L3('Kayıt Değişti', 'Record Changed', 'Запись изменена'), o, { ad: b.ad || og, sat: ikSatirlar(o) });
  });
  Object.values(yok).forEach(({ o, g, c }) =>
    ekle(L3('Yoklama Kaydedildi', 'Attendance Saved', 'Посещаемость сохранена'), o, {
      ad: ikSi(o.si),
      hap: [ikTar((o.b || {}).tarih || '')],
      sat: [
        g.length ? [L3('Geldi', 'Present', 'Был(а)'), '', g.join(', ')] : null,
        c.length ? [L3('Çıkarıldı', 'Removed', 'Убран(а)'), '', c.join(', ')] : null
      ].filter(Boolean)
    })
  );
  return r;
}
const ikYetkiAd = k => {
  const m = {
    ogrenci: ['Öğrenci', 'Students', 'Ученики'],
    sinif: ['Sınıf', 'Classes', 'Группы'],
    odeme: ['Ödeme', 'Payments', 'Платежи'],
    yoklama: ['Yoklama', 'Attendance', 'Посещаемость'],
    ozel: ['Özel Ders', 'Private', 'Частные'],
    video: ['Ders Videoları', 'Videos', 'Видео'],
    videolar: ['Ders Videoları', 'Videos', 'Видео'],
    ayar: ['Ayarlar', 'Settings', 'Настройки'],
    takvim: ['Takvim', 'Calendar', 'Календарь'],
    devamsiz: ['Devamsız', 'Absentees', 'Пропуски'],
    wasablon: ['WhatsApp Şablonları', 'WhatsApp Templates', 'Шаблоны WhatsApp'],
    yarisma: ['Yarışma', 'Competition', 'Конкурс'],
    tema: ['Tema', 'Theme', 'Тема'],
    guvenlik: ['Güvenlik', 'Security', 'Безопасность'],
    yedek: ['Yedekleme', 'Backup', 'Копии'],
    excel: ['Excel', 'Excel', 'Excel'],
    pwa: ['Uygulamayı Yükle', 'Install App', 'Установка'],
    veri: ['Veri Yönetimi', 'Data Management', 'Данные'],
    kayitformu: ['Kayıt Formu', 'Sign-Up Form', 'Форма записи'],
    ogrmesaj: ['Öğrenci Mesajları', 'Student Messages', 'Сообщения'],
    gelirgider: ['Raporlar ve Yönetim', 'Reports & Management', 'Отчёты и управление'],
    birlestir: ['Birleştirme', 'Merge', 'Объединение'],
    rp_aylik: ['Aylık Gelir', 'Monthly Income', 'Доход за месяц'],
    rp_gider: ['Gider Raporu', 'Expense Report', 'Расходы'],
    rp_sinif: ['Sınıf Detayları', 'Class Details', 'Детали групп'],
    rp_trend: ['Gelir Trendi', 'Income Trend', 'Динамика'],
    rp_tutma: ['Tutma Oranı', 'Retention', 'Удержание'],
    rp_doluluk: ['Haftalık Doluluk', 'Occupancy', 'Загрузка'],
    rp_dans: ['Dans Türü Geliri', 'Income by Style', 'Доход по стилям'],
    rp_pasif: ['Pasif Öğrenciler', 'Inactive Students', 'Неактивные'],
    rp_telek: ['Numarası Eksik', 'Missing Numbers', 'Без номера']
  }[k];
  return m ? L3(...m) : k;
};
const ikOnayAd = k => {
  const m = {
    odeme_duzenle: ['Ödeme düzenleme (grup)', 'Payment edit (group)', 'Изменение платежа (группа)'],
    odeme_sil: ['Ödeme iptali (grup)', 'Payment cancellation (group)', 'Отмена платежа (группа)'],
    ozel_odeme_duzenle: ['Özel ders ödemesi düzenleme', 'Private payment edit', 'Изменение платежа (частные)'],
    ozel_odeme_sil: ['Özel ders ödemesi iptali', 'Private payment cancellation', 'Отмена платежа (частные)'],
    ozel_paket_sil: ['Özel ders paketi iptali', 'Private package cancellation', 'Отмена пакета'],
    ogrenci_pasif: ['Pasife alma', 'Making inactive', 'Деактивация'],
    sinif_cikar: ['Sınıftan çıkarma', 'Removing from class', 'Удаление из группы'],
    ogrenci_tasi: ['Öğrenci taşıma', 'Moving a student', 'Перевод ученика'],
    sinif_duzenle: ['Sınıf düzenleme', 'Class edit', 'Изменение группы'],
    sinif_kapat: ['Sınıf kapatma / açma', 'Closing / reopening class', 'Закрытие / открытие группы'],
    gider_ayar: ['Kira / gider', 'Rent / expenses', 'Аренда / расходы'],
    egitmen_duzenle: ['Eğitmen düzenleme', 'Instructor edit', 'Изменение преподавателя'],
    sube_ayar: ['Şube ayarları', 'Branch settings', 'Филиалы'],
    studyo_ayar: ['Stüdyo ayarları', 'Studio settings', 'Студии'],
    ozel_studyo_ayar: ['Özel stüdyo ayarları', 'Private studio settings', 'Частные студии'],
    dans_ayar: ['Dans türü ayarları', 'Dance style settings', 'Стили танца']
  }[k];
  return m ? L3(...m) : k;
};
export function ikMenu() {
  const b = document.getElementById('drawerBtnIslem');
  if (b) b.style.display = ikGorebilir() ? '' : 'none';
}

export function baslat() {
  [
    ['tr', 'İşlem Kayıtları'],
    ['en', 'Activity Log'],
    ['ru', 'Журнал действий']
  ].forEach(([d, v]) => (TRANSLATIONS[d].ik_baslik = v));
  ['pointerdown', 'keydown'].forEach(o =>
    document.addEventListener(o, () => (IK.dokunus = Date.now()), { capture: true, passive: true })
  );
  sarmala('fsFetch', asil => (url, opts) => ikYaz(asil, url, opts));
  ['donmaIsle', 'ozelPaketAktifOnar', 'ozelPaketTutarlilikOnar'].forEach(ad =>
    sarmala(
      ad,
      asil =>
        function () {
          IK.oto++;
          let r;
          try {
            r = asil.apply(this, arguments);
          } finally {
            if (!(r && r.then)) IK.oto--;
          }
          return r && r.then ? r.finally(() => IK.oto--) : r;
        }
    )
  );
  sarmala(
    'onayKarar',
    asil =>
      async function () {
        try {
          return await asil.apply(this, arguments);
        } finally {
          IK.talep = '';
        }
      }
  );
  sarmala(
    'goBack',
    asil =>
      function () {
        if (PAGE === 'islem' && IK.konu) {
          IK.konu = '';
          setTopbar(true, t('ik_baslik'));
          ikCiz();
          window.scrollTo(0, 0);
          return;
        }
        return asil.apply(this, arguments);
      }
  );
  sarmala(
    'applyLang',
    asil =>
      function () {
        const r = asil.apply(this, arguments);
        if (PAGE === 'islem') {
          setTopbar(true, IK.konu ? L3(...IK_KONU.find(x => x[0] === IK.konu)[3]) : t('ik_baslik'));
          ikCiz();
        }
        return r;
      }
  );
  sarmala(
    'yetkiUygula',
    asil =>
      function () {
        const r = asil.apply(this, arguments);
        ikMenu();
        return r;
      }
  );
}
