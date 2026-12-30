// Ek gider ve ek gelirlerin aylık tutarı
import { GIDER_AYARLARI } from '../parametre/gider-verisi.js';
import { L3 } from '../dil/ceviri.js';

// ── EK GİDERLER ───────────────────────────────────────────────────────────────
export function ekGiderlerListe() {
  return (GIDER_AYARLARI && GIDER_AYARLARI.ekGiderler) || [];
}
// Bir ek giderin verilen ayda ('YYYY-MM') geçerli aylık tutarı: tarihi o aya (ya da öncesine) denk gelen son kayıt
/** @param {EkGider} g @param {string} ay */
export function ekGiderTutarAyda(g, ay) {
  let tutar = 0;
  (g.gecmis || [])
    .slice()
    .sort((a, b) => (a.tarih || '').localeCompare(b.tarih || ''))
    .forEach(x => {
      if ((x.tarih || '').slice(0, 7) <= ay) tutar = Number(x.tutar) || 0;
    });
  return tutar;
}
/** @param {string} ay */
export function ekGiderAyToplami(ay) {
  const liste = ekGiderlerListe().map(g => ({ id: g.id, ad: g.ad, tutar: ekGiderTutarAyda(g, ay) }));
  return { liste, toplam: liste.reduce((s, x) => s + x.tutar, 0) };
}

// ── Ek Gelirler (tek seferlik, girildiği ayın gelirine eklenir) ──
export function ekGelirlerListe() {
  return (GIDER_AYARLARI && GIDER_AYARLARI.ekGelirler) || [];
}
/** @param {EkGelir} g */
export function ekGelirAdGoster(g) {
  return g && g.ad ? g.ad : L3('Ek gelir', 'Extra income', 'Доп. доход');
}
/** @param {string} ay */
export function ekGelirAyToplami(ay) {
  const liste = ekGelirlerListe()
    .filter(g => (g.tarih || '').slice(0, 7) === ay && (Number(g.tutar) || 0) > 0)
    .map(g => ({
      id: g.id,
      ad: ekGelirAdGoster(g),
      tutar: Number(g.tutar) || 0,
      tarih: g.tarih,
      aciklama: g.aciklama || ''
    }))
    .sort((a, b) => a.tarih.localeCompare(b.tarih));
  return { liste, toplam: liste.reduce((s, x) => s + x.tutar, 0) };
}
