// İşlem kaydında eski ve yeni değerin karşılaştırılması
import { IK_ALAN } from './islem-kaydi-alanlari.js';

export const IK_MASKE = ['tel', 'not', 'eposta', 'acil', 'veli', 'dogum', 'mesaj', 'linkNot', 'ogrenci', 'imza', 'yas'],
  IK_YOK = ['hash', 'tuz', 'iter', 'kanit', 'metinKopya', 'metinKopyaTR', 'surum', 'guncelleme'],
  IK_ADLI = ['ogrenciler', 'ozelOgrenciler', 'kayit_basvurulari', 'kayit_linkleri', 'ogrenci_notlar'];
/** @param {string} k @param {string} col @param {unknown} v */
function ikMaske(col, k, v) {
  if (v === null || v === undefined || v === '') return null;
  if (k === 'tel') return '•••' + String(v).slice(-4);
  if (IK_MASKE.includes(k)) return '•••';
  if ((k === 'ad' || k === 'soyad') && IK_ADLI.includes(col)) return String(v).slice(0, 1) + '•••';
  if (typeof v === 'string') return v.slice(0, 4000);
  return v;
}
/** @param {unknown} a @param {unknown} b */
export const ikAyni = (a, b) =>
  ikSira(a === undefined || a === '' ? null : a) === ikSira(b === undefined || b === '' ? null : b);
/** @param {unknown} v */
export const ikMap = v => v && typeof v === 'object' && !Array.isArray(v);
/* Kayıtta gerçekte değişmeyen parçaları ayıklar (29 Aralık öncesi kayıtlar: veritabanı alanları farklı sırayla verince 'değişti' sanılıyordu).
   Aynı günlü kaldırılan + eklenen tarih satırı (kira) tek 'eski → yeni' satırı olur */
/** @param {unknown} v */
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
/** @param {any[]} a */
const ikSirala = a => {
  const l = Object.keys(IK_ALAN),
    y = (/** @type {string} */ k) => l.indexOf(k) + 1 || 999;
  return a.sort((/** @type {any[]} */ p, /** @type {any[]} */ q) => y(p[0]) - y(q[0]) || (p[0] < q[0] ? -1 : 1));
};
export function ikSade(o) {
  /** @param {unknown} x */
  const nes = x => x && typeof x === 'object';
  const a = [];
  (o.a || []).forEach(f => {
    if (!f[3]) return a.push(f);
    let l = f[3].filter((/** @type {number} */ x) => !(nes(x[0]) && nes(x[1]) && ikSira(x[0]) === ikSira(x[1])));
    /** @param {Function} ayni */
    const esle = ayni => {
      l.slice().forEach(x => {
        if (!nes(x[0]) || x[1] !== null || x.length > 2 || !l.includes(x)) return;
        const y = l.find(
          (
            /** @type {({ tarih?: Tarih, tutar?: number, bol?: boolean, saat?: number, saatlikUcret?: number, ad?: string, gecmis?: any, id?: string } | null)[]} */ z
          ) => z[0] === null && nes(z[1]) && z.length === 2 && ayni(x[0], z[1])
        );
        if (!y) return;
        l = l.filter(
          (
            /** @type {({ tarih: Tarih, tutar?: number, bol?: boolean, saat?: number, saatlikUcret?: number } | null)[]} */ z
          ) => z !== y
        );
        l =
          ikSira(x[0]) === ikSira(y[1])
            ? l.filter(
                (
                  /** @type {({ bol?: boolean, saat?: number, saatlikUcret?: number, tarih: Tarih, tutar?: number } | null)[]} */ z
                ) => z !== x
              )
            : l.map(
                (
                  /** @type {({ tarih: Tarih, tutar?: number, bol?: boolean, saat?: number, saatlikUcret?: number } | null)[]} */ z
                ) => (z === x ? [x[0], y[1]] : z)
              );
      });
    };
    esle(
      (
        /** @type {{ tarih: Tarih, tutar?: number, bol?: boolean, saat?: number, saatlikUcret?: number }} */ p,
        /** @type {{ tarih: Tarih, tutar?: number, bol?: boolean, saat?: number, saatlikUcret?: number }} */ q
      ) => ikSira(p) === ikSira(q)
    );
    if (/KiraGecmisi$/.test(f[0])) {
      esle(
        (
          /** @type {{ tarih: Tarih, tutar?: number, bol?: boolean, saat?: number, saatlikUcret?: number }} */ p,
          /** @type {{ tarih: Tarih, tutar?: number, bol?: boolean, saat?: number, saatlikUcret?: number }} */ q
        ) => p.tarih === q.tarih
      );
      esle(
        (/** @type {TarihliTutar} */ p, /** @type {TarihliTutar} */ q) =>
          ikSira({ ...p, tarih: '' }) === ikSira({ ...q, tarih: '' })
      ); // yalnız tarihi düzeltilmiş
    }
    if (l.length) a.push([f[0], f[1], f[2], l, ...f.slice(4)]);
  });
  return o.t === 'd' && !a.length && (o.a || []).length && !o.d ? null : { ...o, a: ikSirala(a) };
}
/* Alan farkı: [ad, eski, yeni] ya da listelerde/haritalarda yalnız değişen parçalar [ad, null, null, [[eski, yeni, anahtar?]…]] */
/* Kira geçmişinde verilen tarihten önce geçerli olan satır */
/** @param {Tarih} tarih @param {{ bol?: boolean, tarih: Tarih, tutar?: number, saat?: number, saatlikUcret?: number }[]} l */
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
    E.forEach((/** @type {any[]} */ x, /** @type {number} */ i) => {
      if (yJ.includes(eJ[i])) return;
      const es = no(x) !== undefined ? Y.find((/** @type {any[]} */ z) => no(z) === no(x)) : undefined;
      l.push([x, es === undefined ? null : es]);
    });
    Y.forEach((/** @type {any[]} */ x, /** @type {number} */ i) => {
      if (!eJ.includes(yJ[i]) && !(no(x) !== undefined && E.some((/** @type {any[]} */ z) => no(z) === no(x))))
        l.push([null, x]);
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
/** @param {string} col @param {string} id @param {boolean} [mask] @param {unknown} e */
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
