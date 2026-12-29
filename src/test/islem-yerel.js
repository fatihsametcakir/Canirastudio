import { ikDepo } from '../yonetim/islem-kaydi-yazma.js';

/* TEST: caniratest veritabanının kuralları yeni koleksiyonu tanımaz; işlem kayıtları bu telefonda tutulur (en yeni 500) */
const AD = 'test_islem';
export function islemYerelOku() {
  try {
    return JSON.parse(localStorage.getItem(AD) || '[]');
  } catch (e) {
    return [];
  }
}
export function baslat() {
  Object.assign(ikDepo, {
    yaz: () => null,
    yazildi: (id, k) => {
      const l = [{ ...k, id }, ...islemYerelOku()].slice(0, 500);
      for (let n = l.length; n > 0; n = Math.floor(n / 2)) {
        try {
          localStorage.setItem(AD, JSON.stringify(l.slice(0, n)));
          return;
        } catch (e) {}
      }
    },
    getir: async (konu, son, bas, bit) => {
      const g = z => new Date(z + 10800000).toISOString().slice(0, 10);
      return islemYerelOku()
        .filter(k => k.konu === konu && g(k.zaman) >= bas && g(k.zaman) <= bit)
        .filter((k, i) => i >= (Number(son) || 0))
        .map((k, i) => ({ ...k, imlec: String((Number(son) || 0) + i + 1) }))
        .slice(0, 100);
    }
  });
}
