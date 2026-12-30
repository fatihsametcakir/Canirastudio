// Özel ders saatinin paketten düşülmesi (veritabanına yazar)
import { db } from '../cekirdek/veritabani.js';
import { S } from '../cekirdek/durum.js';
import { alanYaz } from '../cekirdek/havuz.js';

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
/** @param {DusumPlani} plan @param {Tarih} [sonDersTarihi] */
export async function ozelDusumUygula(plan, sonDersTarihi) {
  for (const d of plan.dusumler) {
    const p = S.ozelPaketler.find(x => x.id === d.paketId);
    if (!p) continue;
    await ozelPaketTazele(p);
    const toplamS = Number(p.toplamSaat) || 0;
    const yeni = Math.round(Math.max(0, Math.min(toplamS, (Number(p.yapilanSaat) || 0) + d.saat)) * 10) / 10;
    /** @type {Partial<OzelPaket>} */
    const alanlar = { yapilanSaat: yeni, aktif: yeni < toplamS };
    if (sonDersTarihi) alanlar.sonDersTarihi = sonDersTarihi;
    await db.collection('ozelPaketler').doc(p.id).update(alanlar);
    alanYaz(p, { yapilanSaat: yeni, aktif: yeni < toplamS }); // ekran poll'u beklemeden güncellensin
  }
}
