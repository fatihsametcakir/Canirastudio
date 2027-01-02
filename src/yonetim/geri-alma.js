import { S } from '../cekirdek/durum.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { renderAll } from '../cekirdek/cizim.js';

// Silmeden ÖNCE etkilenecek kayıtların kopyasını alır; geri alınca aynen yazar
export function yedekAl(liste) {
  const h = {
    ozelPaketler: S.ozelPaketler,
    ozelSeanslar: S.ozelSeanslar,
    siniflar: S.siniflar,
    odemeler: S.odemeler,
    egitmenler: S.egitmenler,
    videoSiniflar: S.videoSiniflar,
    tatiller: S.tatiller
  };
  const gor = new Set();
  return liste
    .map(([c, id]) => {
      if (!id || gor.has(c + id)) return null;
      gor.add(c + id);
      const d = (h[c] || []).find(
        (/** @type {{ ad: string, id: string, tarih?: Tarih, baslangic?: Tarih, bitis?: Tarih }} */ x) => x.id === id
      );
      return d ? [c, JSON.parse(JSON.stringify(d))] : null;
    })
    .filter(Boolean);
}
/** @param {Function} [sonra] */
export async function yedegiGeriYukle(yedek, sonra) {
  for (const [c, d] of yedek) {
    const { id, ...veri } = d;
    await db.collection(c).doc(id).set(veri);
    const arr = S[c];
    if (Array.isArray(arr)) {
      const i = arr.findIndex(x => x.id === id);
      if (i >= 0) arr[i] = d;
      else arr.push(d);
    }
  }
  [...new Set(yedek.map((/** @type {any[]} */ y) => y[0]))].forEach(c => _poll(c));
  try {
    renderAll();
  } catch (e) {}
  if (sonra)
    try {
      sonra();
    } catch (e) {}
}
/** @param {OzelSeans} s */
export const seansYedegi = s =>
  yedekAl([
    ['ozelSeanslar', s.id],
    ...(Array.isArray(s.dusumler) ? s.dusumler.map(d => ['ozelPaketler', d.paketId]) : []),
    ['ozelPaketler', s.paketId]
  ]);
