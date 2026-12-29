import { S } from '../cekirdek/durum.js';
import { ozelStudyoKiraTarihte, pratikCumartesiSayisi } from './kira.js';
import { ozelGelirKalemleri } from './ozel-ders.js';
import { ekGiderTutarAyda, ekGiderlerListe } from '../parametre/ek-giderler.js';
import { GIDER_AYARLARI } from '../parametre/gider-ayarlari.js';

// ── GİDERLERİN SINIFLARA BÖLÜNMESİ (gün oranlı) ─────────────────────────────
// Pratik kirası, özel ders stüdyo kirası ve ek giderlerin her tarihli kaydında "bol" (sınıflara bölünsün) bayrağı vardır.
// Bölünür: açık kaldıkları gün oranında sınıflara paylaştırılır (sınıfın kâr ve asistan havuzundan düşer).
// Bölünmez: yalnızca toplam gelirden / net kârdan düşer. Kaydında bayrak yoksa: pratik = bölünür, diğerleri = bölünmez.
// Gün oranlı paylaşım ve pratikteki yeni sayım BOL_YENI_BASLANGIC'ten itibaren geçerlidir; öncesi eski mantık.
export const BOL_YENI_BASLANGIC = '2026-12-01';
/** @param {'pratik' | 'ozel' | 'ek'} tip @param {{ bol?: boolean | null } | null} k */
export function bolKayitDeger(tip, k) {
  return k && k.bol !== undefined && k.bol !== null ? !!k.bol : tip === 'pratik';
}
/** @template {{ tarih?: Tarih }} K @param {K[]} liste @param {Tarih} tarihStr */
function gecerliKayit(liste, tarihStr) {
  const s = (liste || []).slice().sort((a, b) => (a.tarih || '').localeCompare(b.tarih || ''));
  let u = null;
  for (const k of s) {
    if ((k.tarih || '') <= tarihStr) u = k;
    else break;
  }
  return u || s[0] || null;
}
/** @param {Tarih} tarihStr */
export function pratikBolunurMu(tarihStr) {
  const l = (GIDER_AYARLARI && GIDER_AYARLARI.pratikKiraGecmisi) || [];
  if (!l.length) return true;
  return bolKayitDeger('pratik', gecerliKayit(l, tarihStr));
}
/** @param {Tarih} tarihStr */
export function ozelKiraBolunurMu(tarihStr) {
  const l = (GIDER_AYARLARI && GIDER_AYARLARI.ozelKiraGecmisi) || [];
  if (!l.length) return false;
  return bolKayitDeger('ozel', gecerliKayit(l, tarihStr));
}
/** @param {string} id @param {Ay} ay @returns {boolean} */
export function ekGiderBolunurAyda(id, ay) {
  const g = ekGiderlerListe().find(x => x.id === id);
  if (!g) return false;
  let u = null;
  (g.gecmis || [])
    .slice()
    .sort((a, b) => (a.tarih || '').localeCompare(b.tarih || ''))
    .forEach(x => {
      if ((x.tarih || '').slice(0, 7) <= ay) u = x;
    });
  return u ? bolKayitDeger('ek', u) : false;
}
// Sınıfın [bas,bit] (Date, dahil) aralığında açık kaldığı gün sayısı. Açılış tarihi yoksa baştan beri açık sayılır;
// pasif ve kapanış tarihi olmayan eski sınıflar hesaba girmez.
/** @param {Sinif} si @param {Date} bas @param {Date} bit @returns {number} */
export function sinifAcikGun(si, bas, bit) {
  if ((si.durum || 'aktif') === 'pasif' && !si.kapanisTarihi) return 0;
  const a = si.acilisTarihi ? new Date(si.acilisTarihi + 'T00:00:00') : new Date(1900, 0, 1);
  const k = si.kapanisTarihi ? new Date(si.kapanisTarihi + 'T00:00:00') : null;
  const bs = a > bas ? a : bas,
    bt = k && k < bit ? k : bit;
  // @ts-expect-error: iki Date'in farkı (ms)
  const gun = Math.round((bt - bs) / 86400000) + 1;
  return gun > 0 ? gun : 0;
}
// ── Cumartesi pratik kirası: her Cumartesinin kirası yalnız o gün AÇIK olan sınıflara eşit bölünür (Fatih 26 Aralık 2026) ──
export const PRATIK_CMT_ZAMAN = new Date('2026-12-26T13:45:00+03:00').getTime();
// [{n: o gün açık sınıf sayısı, ben: bu sınıf o gün açık mı}] — pratik yapılmayan Cumartesiler hariç
/** @param {Sinif} si @param {Date} bas @param {Date} bit */
export function pratikCumartesileri(si, bas, bit) {
  const L = [],
    d = new Date(bas);
  for (; d <= bit; d.setDate(d.getDate() + 1)) {
    if (d.getDay() !== 6 || !pratikCumartesiSayisi(d, d)) continue;
    const g = new Date(d.getFullYear(), d.getMonth(), d.getDate()),
      acik = S.siniflar.filter(c => sinifAcikGun(c, g, g) > 0);
    L.push({ n: acik.length, ben: acik.some(c => c.id === si.id) });
  }
  return L;
}
// Bu sınıfın [bas,bit] aralığındaki payı. Kuruş yuvarlaması toplamı bozmaz: artan liralar küsuratı büyük sınıflara yazılır
/** @param {Sinif} si @param {Date} bas @param {Date} bit @param {number} cmtTutar @returns {number} */
export function pratikCmtPay(si, bas, bit, cmtTutar) {
  /** @type {{ id: string, p: number, t: number, f: number }[]} t: tam lira, f: küsurat (aşağıda yazılır) */
  const say = S.siniflar.map(c => /** @type {any} */ ({ id: c.id, p: 0 }));
  let top = 0;
  for (const d = new Date(bas); d <= bit; d.setDate(d.getDate() + 1)) {
    if (d.getDay() !== 6 || !pratikCumartesiSayisi(d, d)) continue;
    const g = new Date(d.getFullYear(), d.getMonth(), d.getDate()),
      ac = say.filter((x, i) => sinifAcikGun(S.siniflar[i], g, g) > 0);
    if (!ac.length) continue;
    top += cmtTutar;
    ac.forEach(x => {
      x.p += cmtTutar / ac.length;
    });
  }
  let kal = Math.round(top);
  say.forEach(x => {
    x.t = Math.floor(x.p + 1e-6);
    x.f = x.p - x.t;
    kal -= x.t;
  });
  say
    .slice()
    .sort((a, b) => b.f - a.f)
    .slice(0, Math.max(0, kal))
    .forEach(x => x.t++);
  const m = say.find(x => x.id === si.id);
  return m ? m.t : 0;
}
// Dönem eski hesapla mı kalır: kural gelmeden ödenmiş, ya da asistanı olmayan sınıfın kuraldan önce bitmiş dönemi
/** @param {Sinif} si @param {number} idx @param {Date} bit */
export function pratikEskiKural(si, idx, bit) {
  const o = (GIDER_AYARLARI && GIDER_AYARLARI.egOdemeler) || {},
    on = si.id + '|' + idx + '|';
  if (Object.keys(o).some(k => k.startsWith(on) && o[k] && Number(o[k]) < PRATIK_CMT_ZAMAN)) return true;
  const e1 = S.egitmenler.find(e => e.id === si.egitmenId),
    e2 = S.egitmenler.find(e => e.id === si.egitmen2Id);
  return (
    !((e1 && !e1.basEgitmen) || (e2 && !e2.basEgitmen && (si.asistan2Pct || 0) > 0)) &&
    bit.getTime() + 86400000 <= PRATIK_CMT_ZAMAN
  );
}
// Tutarı açık kalınan gün oranında sınıflara paylaştırır (toplam tam tutar eder); bu sınıfın payını döndürür
/** @param {Sinif} si @param {Date} bas @param {Date} bit @param {number} tutar @returns {number | null} */
export function bolunmusPay(si, bas, bit, tutar) {
  tutar = Math.round(tutar || 0);
  const ws = S.siniflar.map(c => ({ id: c.id, w: sinifAcikGun(c, bas, bit) })).filter(x => x.w > 0);
  const sg = ws.reduce((s, x) => s + x.w, 0);
  if (!(sg > 0)) return null;
  let dagit = 0;
  const pay = ws.map(x => {
    const p = Math.floor((tutar * x.w) / sg);
    dagit += p;
    return { id: x.id, p, fr: (tutar * x.w) / sg - p };
  });
  pay
    .slice()
    .sort((a, b) => b.fr - a.fr)
    .slice(0, Math.max(0, tutar - dagit))
    .forEach(x => x.p++);
  const m = pay.find(x => x.id === si.id);
  return m ? m.p : 0;
}
// Dönem (4 hafta) için bölünecek diğer kalemler: aylık tutar × 12 ÷ 13 (kiradaki gibi), dönem başlangıcındaki ay baz alınır
/** @param {Tarih} donemBasStr @returns {Kalem[]} */
export function bolunenDonemKalemleri(donemBasStr) {
  const ay = donemBasStr.slice(0, 7),
    out = [];
  const ozelIlk = ozelGelirKalemleri().reduce(
    (mm, p) => (p.tarih && (!mm || p.tarih.slice(0, 7) < mm) ? p.tarih.slice(0, 7) : mm),
    /** @type {Ay | null} */ (null)
  );
  if (ozelIlk && ozelIlk <= ay && ozelKiraBolunurMu(ay + '-01')) {
    const a = ozelStudyoKiraTarihte(ay + '-01');
    if (a > 0) out.push({ ad: 'Özel ders stüdyo kirası', tutar: Math.round((a * 12) / 13) });
  }
  ekGiderlerListe().forEach(g => {
    const a = ekGiderTutarAyda(g, ay);
    if (a > 0 && ekGiderBolunurAyda(g.id, ay)) out.push({ ad: g.ad, tutar: Math.round((a * 12) / 13) });
  });
  return out;
}
