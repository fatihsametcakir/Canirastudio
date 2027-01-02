import { S } from '../cekirdek/durum.js';
import { L3, LC } from '../dil/ceviri.js';
import { ozelPaketOdemeleri } from '../hesap/ozel-ders.js';

/* İptal kaydındaki ödemeler (paket iptalinde paketin bütün taksitleri) */
/** @param {GecmisOlay} g */
function iptalOdemeleri(g) {
  const i = g.iptal,
    v = (i && i.veri) || {};
  if (!i || !['odeme', 'ozel_odeme', 'ozel_paket'].includes(i.tur)) return [];
  return (i.tur === 'ozel_paket' ? ozelPaketOdemeleri(v) : [v]).map(o => ({
    id: o.id,
    tarih: o.tarih || '',
    tutar: Number(o.tutar) || 0,
    paketId: i.paketId || null
  }));
}
/* 'Ödeme eklendi' bildirimi → onu iptal eden kayıt (Map). Ödeme numarası olmayan eski kayıtta (yeni paketin ilk ödemesi) tarih + tutarla bulunur;
   aynı tarih ve tutarda DURAN bir ödeme varsa hangisi olduğu bilinemez, işaretlenmez */
export function bildirimIptalHaritasi() {
  const m = new Map(),
    G = S.ogrenciGecmisi || [],
    kalan = [];
  G.forEach(g => iptalOdemeleri(g).forEach(o => kalan.push({ ...o, g })));
  if (!kalan.length) return m;
  const ekl = G.filter(g => g.olay === 'odeme_eklendi' || g.olay === 'ozel_odeme_eklendi'),
    bagla = (/** @type {GecmisOlay} */ e, /** @type {number} */ i) => {
      m.set(e.id, kalan[i].g);
      kalan.splice(i, 1);
    };
  ekl.forEach(e => {
    if (!e.odemeId) return;
    const i = kalan.findIndex(k => k.id === e.odemeId);
    if (i >= 0) bagla(e, i);
  });
  /** @param {SayiYaziOlabilir} n */
  const tutarYaz = n => n.toLocaleString('tr-TR') + ' ₺';
  ekl
    .filter(e => !e.odemeId && e.olay === 'ozel_odeme_eklendi')
    .forEach(e => {
      const ayni = o =>
        (o.tarih || '') === (e.odemeTarih || '') &&
        String(e.ozet || '').split(' · ')[0] === tutarYaz(Number(o.tutar) || 0);
      if ((S.ozelPaketler || []).some(p => p.ogrenciId === e.ogrenciId && ozelPaketOdemeleri(p).some(ayni))) return;
      const i = kalan.findIndex(
        k =>
          k.g.ogrenciId === e.ogrenciId &&
          k.g.olay !== 'odeme_iptal' &&
          (k.g.olusturma || 0) >= (e.olusturma || 0) &&
          ayni(k)
      );
      if (i >= 0) bagla(e, i);
    });
  return m;
}
/** @param {GecmisOlay} g */
export const iptalTutari = g =>
  iptalOdemeleri(g)
    .reduce((t, o) => t + o.tutar, 0)
    .toLocaleString(LC()) + ' ₺';
/** @param {GecmisOlay} g */
export const iptalTurAdi = g =>
  String(g.olay).startsWith('ozel') ? L3('Özel Ders', 'Private', 'Частный') : L3('Grup Dersi', 'Group', 'Группа');
/** @param {GecmisOlay} g */
export const iptalAdi = g =>
  g.olay === 'ozel_paket_iptal'
    ? L3('Paket İptal Edildi', 'Package Cancelled', 'Пакет отменён')
    : L3('Ödeme İptal Edildi', 'Payment Cancelled', 'Платёж отменён');
