import { EDIT_ODEME, S } from '../cekirdek/durum.js';
import { db } from '../cekirdek/veritabani.js';
import { L3, t } from '../dil/ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { ogrenciOlayKaydi } from '../ogrenci/ogrenci-gecmisi.js';
import { onayKapaliMi } from '../onay/onay-ayarlari.js';
import { onayGonderildiPopup, onayOdemeOzet, onayTL, onayTalepGonder } from '../onay/onay-talebi.js';
import { closeModal } from '../ortak/pencere.js';
import { setSyncing } from '../uygulama/veri-akisi.js';
import { nedenSor } from '../yonetim/iptal-nedeni.js';
import { NEDEN, kisiAd, saf } from '../yonetim/silme-kilidi-metin.js';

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
/** @param {Odeme} od */
function odemeIptalEtki(od) {
  // ödeme iptal edilirse kalan ders: önce → sonra (bellekte denenir)
  const a = hakSayi(od.ogrenciId, od.sinifId),
    l = S.odemeler;
  let b;
  try {
    S.odemeler = l.filter(x => x.id !== od.id);
    b = hakSayi(od.ogrenciId, od.sinifId);
  } finally {
    S.odemeler = l;
  }
  return a === null || b === null ? null : [a, b];
}
const eksi = n => (n < 0 ? '−' + -n : String(n));
export async function silOdeme() {
  if (!EDIT_ODEME) return;
  const od = S.odemeler.find(o => o.id === EDIT_ODEME);
  if (!od) return;
  const og = S.ogrenciler.find(o => o.id === od.ogrenciId),
    e = odemeIptalEtki(od);
  const n = await nedenSor({
    baslik: L3('Ödeme İptal Edilsin mi?', 'Cancel This Payment?', 'Отменить этот платёж?'),
    mesaj: kisiAd(og) + ' · ' + onayOdemeOzet(od),
    satirlar: [
      e && {
        a: L3('Kalan Ders', 'Lessons Left', 'Осталось уроков'),
        b: eksi(e[0]) + ' → ' + eksi(e[1]),
        uyari: e[0] !== e[1]
      },
      L3(
        'Gelirden düşer. Listede "İptal Edildi" diye kalır.',
        'Removed from income. It stays in the list as "Cancelled".',
        'Вычитается из дохода. Остаётся в списке как «Отменён».'
      ),
      onayKapaliMi('odeme_sil') ? null : t('onay_gonderilecek')
    ]
  });
  if (n === null) return;
  setSyncing(true);
  const ok = await onayTalepGonder('odeme_sil', { ...od, iptalNeden: n }, null);
  setSyncing(false);
  if (ok) {
    closeModal('m-odeme');
    onayGonderildiPopup();
  }
}
/** @param {Odeme} od @param {string} sinifAd */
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
  S.odemeler = S.odemeler.filter(o => o.id !== od.id);
  S.ogrenciGecmisi.push({ ...g, id: ids[1] });
}
