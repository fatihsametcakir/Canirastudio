import { S } from '../cekirdek/durum.js';

// ── ÖZEL DERS / GRUP ÖĞRENCİ BİRLEŞTİRME ────────────────
// Bir öğrencinin "özel ders öğrencisi" sayılması için tek koşul:
// S.ogrenciler içindeki kaydına bağlı en az bir ozelPaketler kaydı olması.
// Asistan: sınıfa eklenmez, ödeme alınmaz, aktif öğrenci sayılmaz (yalnız özel ders girilebilir)
export function ogAsistanMi(o) {
  return !!(o && o.asistan);
}
/** @param {Ogrenci} o */
export function ogSayilanAktifMi(o) {
  return !!o && (o.durum || 'aktif') === 'aktif' && !o.asistan;
}
// Aktif öğrenci, açık bir sınıfta dondurulmuş kaydı varsa true (🥶 filtresi ve liste simgesi)
/** @param {string} ogId */
export function ogAcikKayitlar(ogId) {
  const r = [];
  S.siniflar.forEach(si => {
    if ((si.durum || 'aktif') === 'pasif') return;
    const k = (si.kayitlar || []).find(x => x.ogrenciId === ogId);
    if (k) r.push({ si, k });
  });
  return r;
}
/** @param {Ogrenci} og */
export function ogDonukMu(og) {
  return (
    (og.durum || 'aktif') === 'aktif' &&
    S.siniflar.some(
      si => (si.durum || 'aktif') !== 'pasif' && (si.kayitlar || []).some(k => k.ogrenciId === og.id && k.donduruldu)
    )
  );
}
