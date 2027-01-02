import { EDIT_ODEME, S } from '../cekirdek/durum.js';
import { listeDene } from '../cekirdek/havuz.js';
import { L3, t } from '../dil/ceviri.js';
import { onayGonderildiPopup, onayOdemeOzet } from '../onay/onay-talebi.js';
import { closeModal } from '../ortak/pencere.js';
import { nedenSor } from '../yonetim/iptal-nedeni.js';
import { kisiAd } from '../yonetim/silme-kilidi-metin.js';
import { hakSayi } from './odeme-iptal-kaydi.js';
import { onayKapaliMi } from '../onay/onay-durumu.js';
import { setSyncing } from '../cekirdek/cizim.js';
import { onayTalepGonder } from './odeme-onayi.js';

/** @param {Odeme} od */
function odemeIptalEtki(od) {
  // ödeme iptal edilirse kalan ders: önce → sonra (bellekte denenir)
  const a = hakSayi(od.ogrenciId, od.sinifId),
    b = listeDene(
      'odemeler',
      S.odemeler.filter(x => x.id !== od.id),
      () => hakSayi(od.ogrenciId, od.sinifId)
    );
  return a === null || b === null ? null : [a, b];
}
/** @param {number} n */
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
