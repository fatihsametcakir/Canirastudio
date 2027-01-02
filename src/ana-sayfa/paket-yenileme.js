import { S } from '../cekirdek/durum.js';
import { daysLeft } from '../cekirdek/tarih.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';

// ── RENDER ─────────────────────────────────────────────
// Paket yenileme: iki durum — paketi bitti (ders hakkı ≤0) ve son ders kaldı (ders hakkı 1). Ana Sayfa ve Ödemeler aynı kuralı kullanır
/** @param {YenilemeSatiri} x */
export function yenHak(x) {
  return x.hesap ? x.hesap.hak : x.kayit.hak;
}
/** @param {any[]} items */
export function yenSay(items) {
  const r = { bitti: 0, son: 0 };
  (items || []).forEach(x => {
    const gh = yenHak(x);
    if (gh <= 0) r.bitti++;
    else if (gh === 1) r.son++;
  });
  return r;
}
export function getYaklasanlar() {
  const res = [];
  S.siniflar.forEach(si => {
    if ((si.durum || 'aktif') === 'pasif') return;
    /* kapalı sınıflar paket yenileme listesinde görünmez */ const gorulen = new Set();
    (si.kayitlar || []).forEach(k => {
      if (k.tip !== 'paket') return;
      if (k.donduruldu) return;
      if (gorulen.has(k.ogrenciId)) return;
      gorulen.add(k.ogrenciId);
      const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
      if (!og || (og.durum || 'aktif') === 'pasif') return;
      if (!S.odemeler.some(o => o.ogrenciId === k.ogrenciId && o.sinifId === si.id)) return;
      const h = hesaplaKayit(k.ogrenciId, si.id);
      const b = h ? h.bitisTarih : k.bitisTarih;
      const dl = daysLeft(b);
      const _gh = h ? h.hak : k.hak;
      if (_gh <= 0 || _gh === 1) {
        res.push({ og, kayit: k, sinif: si, dl, hesap: h });
      }
    });
  });
  return res.sort((a, b) => a.dl - b.dl);
}
