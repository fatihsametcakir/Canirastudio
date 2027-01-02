// Ödeme iptalinin tek yazımda kaydedilmesi
import { S } from '../cekirdek/durum.js';
import { kayitCikar, kayitEkle } from '../cekirdek/havuz.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { NEDEN, saf } from '../yonetim/silme-kilidi-metin.js';
import { ogrenciOlayKaydi } from '../ogrenci/olay-kaydi.js';
import { onayOdemeOzet, onayTL } from '../onay/onay-talebi.js';
import { db } from '../cekirdek/veritabani.js';

/* ═══ ÖDEME İPTALİ ═══ */
/** @param {string} o @param {string} s */
export function hakSayi(o, s) {
  const si = S.siniflar.find(x => x.id === s),
    k = si && (si.kayitlar || []).find(x => x.ogrenciId === o);
  if (!k || k.tip !== 'paket') return null;
  try {
    const h = hesaplaKayit(o, s);
    return h ? (h.hak > 0 ? h.hak : -(h.borc || 0)) : null;
  } catch (e) {
    return null;
  }
}
/** @param {Odeme} od @param {string} sinifAd @param {OnayEki} ek */
export async function odemeIptalEt(od, sinifAd, ek) {
  const veri = saf(od),
    neden = veri.iptalNeden || '';
  delete veri.iptalNeden;
  const g = ogrenciOlayKaydi(od.ogrenciId, od.sinifId, sinifAd, 'odeme_iptal', null, null, {
    ...ek,
    ozet:
      onayOdemeOzet(veri) +
      (veri.iade ? ' · ↩ ' + onayTL(veri.iade.tutar) : '') +
      (neden ? ' · ' + NEDEN() + ': ' + neden : ''),
    iptal: { tur: 'odeme', neden, veri }
  });
  const ids = await db.atomik([
    { col: 'odemeler', id: od.id, sil: true },
    { col: 'ogrenciGecmisi', add: g }
  ]);
  kayitCikar('odemeler', o => o.id === od.id);
  kayitEkle('ogrenciGecmisi', { ...g, id: ids[1] });
}
