import { db } from '../cekirdek/veritabani.js';

// ── WhatsApp şablon sistemi ────────────────────────────
export const WA_VARSAYILAN = {
  doldu: `Merhaba {ad}, {sinif} ders paketinizin süresi dolmuştur. Devam etmek için yenileme yapabilirsiniz 🎶`,
  yakin: `Merhaba {ad}, {sinif} ders paketiniz {gun} gün içinde dolacak. Yenileme için uygun bir zaman belirleyelim 🎶`,
  hatirla: `Merhaba {ad}, {sinif} ders paketiniz {gun} gün içinde doluyor. Hatırlatmak istedik 🎶`,
  genel: `Merhaba {ad}, Can & Irina Studio'dan yazıyoruz 🎶`,
  kampanya: `Merhaba {ad}, Can & Irina Studio'dan yazıyoruz 🎶`
};
export let WA_SABLON = { ...WA_VARSAYILAN };
export async function waSablonYukle() {
  // Önce Firestore'dan dene (tüm cihazlarda ortak)
  try {
    const snap = await db.collection('ayarlar').doc('waSablon').get();
    if (snap.exists) {
      WA_SABLON = { ...WA_VARSAYILAN, ...snap.data() };
      localStorage.setItem('wa_sablon', JSON.stringify(WA_SABLON)); // yerel önbelleği de güncelle
    } else {
      // Firestore'da yok — bu cihazda daha önce özelleştirilmiş mi bak, varsa Firestore'a taşı
      let yerel = null;
      try {
        const k = localStorage.getItem('wa_sablon');
        if (k) yerel = JSON.parse(k);
      } catch (e) {}
      if (yerel) {
        WA_SABLON = { ...WA_VARSAYILAN, ...yerel };
        try {
          await db.collection('ayarlar').doc('waSablon').set(WA_SABLON);
        } catch (e) {}
      }
    }
  } catch (e) {
    // Firestore'a erişilemedi — yerel önbelleğe düş
    try {
      const k = localStorage.getItem('wa_sablon');
      if (k) WA_SABLON = { ...WA_VARSAYILAN, ...JSON.parse(k) };
    } catch (e2) {}
  }
  // Ayarlar sayfasındaki alanları doldur
  /** @param {string} id */
  const el = id => document.getElementById(id);
  if (el('wa-tpl-doldu')) el('wa-tpl-doldu').value = WA_SABLON.doldu;
  if (el('wa-tpl-yakın')) el('wa-tpl-yakın').value = WA_SABLON.yakin;
  if (el('wa-tpl-hatirla')) el('wa-tpl-hatirla').value = WA_SABLON.hatirla;
  if (el('wa-tpl-genel')) el('wa-tpl-genel').value = WA_SABLON.genel;
  if (el('wa-tpl-kampanya')) el('wa-tpl-kampanya').value = WA_SABLON.kampanya;
}
