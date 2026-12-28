import { S } from '../cekirdek/durum.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { renderOgDetay } from '../ogrenci/ogrenci-detayi.js';
import { ogrenciSinifCikarCekirdek } from '../ogrenci/siniftan-cikarma.js';
import { geriAlBildirimi } from '../ortak/bildirim-kutusu.js';
import { renderAll } from '../uygulama/veri-akisi.js';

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
      const d = (h[c] || []).find(x => x.id === id);
      return d ? [c, JSON.parse(JSON.stringify(d))] : null;
    })
    .filter(Boolean);
}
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
  [...new Set(yedek.map(y => y[0]))].forEach(c => _poll(c));
  try {
    renderAll();
  } catch (e) {}
  if (sonra)
    try {
      sonra();
    } catch (e) {}
}
export const seansYedegi = s =>
  yedekAl([
    ['ozelSeanslar', s.id],
    ...(Array.isArray(s.dusumler) ? s.dusumler.map(d => ['ozelPaketler', d.paketId]) : []),
    ['ozelPaketler', s.paketId]
  ]);
// Öğrenciyi sınıftan çıkarır; geri alınabilir (sınıf kaydı + işaretlenen ödemeler + geçmiş olayı)
async function sinifCikarGeriAlli(siId, kayitId) {
  const si = S.siniflar.find(s => s.id === siId);
  const k = si && (si.kayitlar || []).find(x => x.id === kayitId);
  const yedek = k
    ? yedekAl([
        ['siniflar', siId],
        ...S.odemeler.filter(o => o.ogrenciId === k.ogrenciId && o.sinifId === siId).map(o => ['odemeler', o.id])
      ])
    : [];
  const ogId = k && k.ogrenciId,
    ad = si && si.ad;
  const sonuc = await ogrenciSinifCikarCekirdek(siId, kayitId);
  if (sonuc && yedek.length)
    geriAlBildirimi((ad || 'Sınıf') + ' sınıfından çıkarıldı', async () => {
      await yedegiGeriYukle(yedek);
      const olay = [...(S.ogrenciGecmisi || [])]
        .reverse()
        .find(x => x.ogrenciId === ogId && x.sinifId === siId && x.olay === 'cikis');
      if (olay) {
        try {
          await db.collection('ogrenciGecmisi').doc(olay.id).delete();
          S.ogrenciGecmisi = S.ogrenciGecmisi.filter(x => x.id !== olay.id);
        } catch (e) {}
      }
      try {
        renderOgDetay();
      } catch (e) {}
    });
  return sonuc;
}
async function odemeGeriYukle(kopya) {
  const { id, ...veri } = kopya;
  await db.collection('odemeler').doc(id).set(veri);
  if (!S.odemeler.some(o => o.id === id)) S.odemeler.push(kopya);
  _poll('odemeler');
  try {
    renderAll();
  } catch (e) {}
}
