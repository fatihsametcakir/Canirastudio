import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { bugunTarihDe, cozGun } from './ders-saati.js';
import { _gunStr, sinifGunNo, sinifIlkDers, sinifSonrakiDers } from './sinif-gunleri.js';
import { sinifBulTum } from '../sube/sube-siniflari.js';

// ── SÜRELİ DONDURMA ── kural: 12 ayda sınıf başına standart 4 ders (tek seferde), okul öğrencisi 8 ders (bölünebilir). Tatil/iptal günü haktan düşmez.
// Olay: ogrenciGecmisi 'dondur' + donma:{son (son donuk gün), ders (verilen ders), acik (bitiş seçilmedi), onceki (taşınan dondurma)}; tarih = başlangıç
const DONMA_HAK = 4,
  DONMA_HAK_OGR = 8,
  DONMA_EN_AZ = 2;
export const donmaEnAz = /** @param {number} kalan */ kalan => Math.max(1, Math.min(DONMA_EN_AZ, kalan)); // en az 2 ders; hakkı 1 ders kalan o 1 dersi dondurabilir
/** @param {Tarih} t @param {number} n */
export function donmaGun(t, n) {
  const d = new Date(t + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return _gunStr(d);
}
/** @param {Sinif} si @param {Tarih} bas @param {(gun: Tarih) => boolean | void} fn */
export function donmaDersYuru(si, bas, fn) {
  // başlangıçtan itibaren geçerli (tatil/iptal olmayan) ders günleri; fn true dönünce durur
  const no = sinifGunNo(si),
    kapali = new Set([...(S.tatiller || []).map(t => t.tarih), ...((si && si.iptalTarihleri) || [])]);
  let d = sinifIlkDers(si, bas, no >= 0 ? no : 1);
  for (let i = 0; i < 300; i++) {
    const t = _gunStr(d);
    if (!kapali.has(t) && fn(t)) return t;
    d = sinifSonrakiDers(si, d);
  }
  return null;
}
/** @param {Sinif} si @param {Tarih} bas @param {Tarih} bit @returns {number} */
export function donmaDersSay(si, bas, bit) {
  let n = 0;
  if (si && bas < bit)
    donmaDersYuru(si, bas, t => {
      if (t >= bit) return true;
      n++;
    });
  return n;
} // [bas,bit)
/** @param {Sinif} si @param {Tarih} bas @param {number} n @returns {Tarih} */
export function donmaSonu(si, bas, n) {
  let k = 0;
  const donus = donmaDersYuru(si, bas, () => k++ === n);
  return donmaGun(donus || donmaGun(bas, n * 7), -1);
} // n ders donunca son donuk gün = dönüş dersinden bir önceki gün
/** @param {string} ogId @param {string} siId */
export function donmaOlaylari(ogId, siId) {
  return S.ogrenciGecmisi.filter(
    g => g.ogrenciId === ogId && g.sinifId === siId && g.olay === 'dondur' && g.donma && g.tarih
  );
}
/** @param {GecmisOlay} g @returns {Tarih} */
export function donmaBitisi(g) {
  // ilk donuk OLMAYAN gün: elle çözme / sınıftan ayrılma / süre sonu, hangisi önceyse
  let b = donmaGun(/** @type {Donma} */ (g.donma).son, 1);
  S.ogrenciGecmisi.forEach(x => {
    if (
      x.ogrenciId === g.ogrenciId &&
      x.sinifId === g.sinifId &&
      (x.olay === 'coz' || x.olay === 'cikis') &&
      x.tarih &&
      (x.olusturma || 0) >= (g.olusturma || 0) &&
      x !== g &&
      cozGun(x) < b
    )
      b = cozGun(x);
  });
  return b < g.tarih ? g.tarih : b;
}
// Günü henüz gelmemiş otomatik çözme sayılmaz: tarihi ileri olan bir cihaz erken çözdüyse dondurma sürer (donmaEsitle geri düzeltir)
/** @param {GecmisOlay} g */
export function donmaErkenCoz(g) {
  return S.ogrenciGecmisi.find(x => x.otomatik && x.olay === 'coz' && x.id === 'coz_' + g.id && x.tarih > bugunTarih());
}
/** @param {GecmisOlay} g */
function donmaKapandiMi(g) {
  return S.ogrenciGecmisi.some(
    x =>
      !(x.otomatik && x.olay === 'coz' && x.tarih > bugunTarih()) &&
      x.ogrenciId === g.ogrenciId &&
      x.sinifId === g.sinifId &&
      (x.olay === 'coz' || x.olay === 'cikis') &&
      (x.olusturma || 0) >= (g.olusturma || 0)
  );
}
/** @param {string} ogId @param {string} siId */
export function donmaAktif(ogId, siId) {
  const l = donmaOlaylari(ogId, siId)
    .filter(g => !donmaKapandiMi(g))
    .sort((a, b) => (a.olusturma || 0) - (b.olusturma || 0));
  return l.length ? l[l.length - 1] : null;
} // süren ya da planlı
/** @param {string} ogId @param {string} siId */
export function donmaPlan(ogId, siId) {
  const g = donmaAktif(ogId, siId);
  return g && g.tarih > bugunTarih() ? g : null;
}
/** @param {Ogrenci | undefined} og @param {Tarih} tarih */
function donmaDonemi(og, tarih) {
  // öğrencinin stüdyoya kayıt tarihinden itibaren 12 aylık dönem [bas,bit)
  const k = og && og._ct ? bugunTarihDe(new Date(og._ct)) : tarih.slice(0, 4) + '-01-01',
    p = k.split('-').map(Number),
    yil = /** @param {number} y */ y => _gunStr(new Date(y, p[1] - 1, p[2]));
  let y = +tarih.slice(0, 4);
  if (yil(y) > tarih) y--;
  if (y < p[0]) y = p[0];
  return { bas: yil(y), bit: yil(y + 1) };
}
/** @param {string} ogId @param {string} siId @param {Tarih} [tarih] @param {boolean} [ogrenciMi] */
export function donmaKullanim(ogId, siId, tarih, ogrenciMi) {
  // o tarihin 12 aylık döneminde bu sınıfta (taşındığı sınıflar dahil) kullanılan ve kalan dondurma hakkı
  const og = S.ogrenciler.find(o => o.id === ogId),
    don = donmaDonemi(og, tarih || bugunTarih()),
    ids = new Set(donmaOlaylari(ogId, siId).map(g => g.id));
  S.ogrenciGecmisi.forEach(g => {
    if (g.ogrenciId === ogId && g.sinifId === siId && g.olay === 'giris') (g.donmaDevir || []).forEach(i => ids.add(i));
  });
  let ders = 0;
  S.ogrenciGecmisi.forEach(g => {
    if (!ids.has(g.id) || !g.donma || g.tarih < don.bas || g.tarih >= don.bit) return;
    const si = sinifBulTum(g.sinifId);
    ders += si ? donmaDersSay(si, g.tarih, donmaBitisi(g)) : g.donma.ders || 0;
  });
  const ogr = ogrenciMi == null ? !!(og && og.okulOgrencisi) : !!ogrenciMi,
    hak = ogr ? DONMA_HAK_OGR : DONMA_HAK;
  let kalan = Math.max(0, hak - ders);
  if (!ogr && ders > 0) kalan = 0; // standart: tek seferde, bölünmez
  return { ogr, hak, ders, kalan, donem: don, ids: [...ids] };
}
/** @param {string} ogId @param {string} siId @returns {Aralik[]} */
export function ogrenciDonukAraliklariniHesapla(ogId, siId) {
  const olaylar = S.ogrenciGecmisi
    .filter(
      g =>
        g.ogrenciId === ogId &&
        g.sinifId === siId &&
        (g.olay === 'dondur' || g.olay === 'coz' || g.olay === 'cikis') &&
        g.tarih
    )
    .sort((a, b) => a.tarih.localeCompare(b.tarih) || (a.olusturma || 0) - (b.olusturma || 0));
  /** @type {Aralik[]} */
  const araliklar = [];
  let acikBaslangic = /** @type {Tarih | null} */ (null),
    sonGun = /** @type {Tarih | null} */ (null); // sonGun: süreli dondurmanın son donuk günü (eski, süresiz dondurmada null)
  const kapat = /** @param {Tarih} t */ t => {
    const b = sonGun ? donmaGun(sonGun, 1) : t;
    araliklar.push([/** @type {Tarih} */ (acikBaslangic), b < t ? b : t]);
    acikBaslangic = null;
    sonGun = null;
  };
  olaylar.forEach(g => {
    if (g.olay === 'dondur') {
      if (sonGun && sonGun < g.tarih) kapat(g.tarih); // süresi dolmuş, sonra yeniden dondurulmuş
      if (acikBaslangic == null) acikBaslangic = g.tarih; // zaten dondurulmuşsa yinelenen olayı yok say
      if (g.donma && g.donma.son) sonGun = g.donma.son;
    } else if (acikBaslangic != null && (g.olay === 'coz' || sonGun)) kapat(cozGun(g)); // süreli dondurma sınıftan ayrılınca da biter
  });
  if (acikBaslangic != null && sonGun) kapat('9999-12-31');
  if (acikBaslangic != null) {
    // Hâlâ dondurulmuş (çözülmemiş) — ileriye açık, ama nDersSonra/nDersTarihleri'nin
    // haftalık arama döngüsü sonsuza kadar (yıl 9999'a kadar!) dönmesin diye makul
    // bir ufuk (bugünden 2 yıl) ile sınırlıyoruz. Çözüldüğü an gerçek "çöz" tarihi
    // bu sınırın yerini alır ve tarihler doğru şekilde yeniden hesaplanır.
    const simdi = simdikiZaman();
    const sinir = new Date(simdi.getFullYear() + 2, simdi.getMonth(), simdi.getDate());
    const sinirStr =
      sinir.getFullYear() +
      '-' +
      String(sinir.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(sinir.getDate()).padStart(2, '0');
    araliklar.push([acikBaslangic, sinirStr]);
  }
  return araliklar;
}
/** @param {Aralik[]} araliklar @param {Tarih} tarihStr */
export function tarihDondurulmusMu(araliklar, tarihStr) {
  return araliklar.some(
    a => (tarihStr >= a[0] && tarihStr < a[1] && !(a.d0 && tarihStr === a[0])) || (a.d1 && tarihStr === a[1])
  );
}
