// Özel ders saatinin paketten düşülmesi (veritabanına yazar)
import { db } from '../../../cekirdek/veritabani.js';
import { S } from '../../../cekirdek/durum.js';
import { alanYaz, listeDene } from '../../../cekirdek/havuz.js';
import { ozelDusumPlani } from '../../../hesap/ozel-ders.js';

/** @typedef {{ liste: OzelPaket[], surum: Record<string, string> }} TazePaketler */

// Yazmadan önce paketi sunucudan taze okur: ekrandaki kopya eskiyse (başka cihaz/ekran saat düştüyse)
// üzerine yazıp düşümü kaybetmeyi önler.
/** @param {OzelPaket} p */
export async function ozelPaketTazele(p) {
  try {
    const d = await db.collection('ozelPaketler').doc(p.id).get();
    if (d.exists) {
      const v = d.data();
      alanYaz(p, { yapilanSaat: v.yapilanSaat, toplamSaat: v.toplamSaat, aktif: v.aktif });
    }
  } catch (e) {}
  return p;
}

/* ── TEK SEFERDE VE SÜRÜM KONTROLÜYLE YAZMA (atomic write + optimistic concurrency) ──
 * Ders işareti ile paket saati aynı istekte yazılır: ya ikisi ya hiçbiri. Her belge, okunduğu sürümde duruyorsa yazılır;
 * arada başka telefon değiştirdiyse veritabanı reddeder, her şey yeniden okunup yeniden hesaplanır. */
const CAKISMA = ['FAILED_PRECONDITION', 'ABORTED', 'ALREADY_EXISTS', 'NOT_FOUND'];
/** hazirla her denemede veritabanını taze okur; yazılacakları ya da (yapacak iş kalmadıysa) null döndürür
 * @template {{ ops: any[] }} T @param {() => Promise<T | null>} hazirla @returns {Promise<T | null>} */
export async function cakismadanYaz(hazirla) {
  for (let deneme = 0; ; deneme++) {
    const is = await hazirla();
    if (!is) return null;
    try {
      await db.atomik(is.ops);
      return is;
    } catch (e) {
      if (deneme >= 4 || !CAKISMA.includes(/** @type {any} */ (e).kod)) throw e;
      await new Promise(z => setTimeout(z, 120 + Math.random() * 400 * (deneme + 1))); // iki telefon aynı anda yeniden denemesin
    }
  }
}
/** Öğrencinin paketlerini veritabanından taze okur; okunamazsa hata verir (eski bilgiyle yazılmaz).
 * Hesap ekrandaki ortak kopyadan değil bu listeden yapılır: aynı anda süren başka bir işin geç gelen cevabı ortak kopyayı eskitebilir.
 * @param {string | undefined} ogId @returns {Promise<TazePaketler>} */
export async function ozelPaketleriOku(ogId) {
  /** @type {TazePaketler} */
  const taze = { liste: [], surum: {} };
  for (const p of S.ozelPaketler.filter(x => x.ogrenciId === ogId)) {
    const d = await db.collection('ozelPaketler').doc(p.id).get();
    if (!d.exists) continue;
    const v = d.data();
    taze.liste.push({ ...p, yapilanSaat: v.yapilanSaat, toplamSaat: v.toplamSaat, aktif: v.aktif });
    taze.surum[p.id] = d.surum;
  }
  return taze;
}
/** Hangi paketten kaç saat düşecek ve paketlere ne yazılacak
 * @param {TazePaketler} taze @param {string} ogId @param {number} saat @param {string} paketId @param {Tarih} [sonDersTarihi] */
export function dusumHazirla(taze, ogId, saat, paketId, sonDersTarihi) {
  const plan = listeDene('ozelPaketler', taze.liste, () => ozelDusumPlani(ogId, saat, paketId));
  const ops = plan.dusumler.map(d => {
    const p = /** @type {OzelPaket} */ (taze.liste.find(x => x.id === d.paketId)),
      toplamS = Number(p.toplamSaat) || 0,
      yeni = Math.round(Math.max(0, Math.min(toplamS, (Number(p.yapilanSaat) || 0) + d.saat)) * 10) / 10;
    return {
      col: 'ozelPaketler',
      id: p.id,
      surum: taze.surum[p.id],
      update: { yapilanSaat: yeni, aktif: yeni < toplamS, ...(sonDersTarihi ? { sonDersTarihi } : {}) }
    };
  });
  return { plan, ops };
}
/** Yazılan paket saatlerini ekrandaki kopyaya işler @param {any[]} ops */
export function paketleriIsle(ops) {
  ops
    .filter(o => o.col === 'ozelPaketler')
    .forEach(o => {
      const p = S.ozelPaketler.find(x => x.id === o.id);
      if (p) alanYaz(p, o.update);
    });
}
