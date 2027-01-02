// Dondur / Çöz düğmesi
import { CUR_KAYIT, CUR_SINIF, S, ata_CUR_KAYIT, ata_CUR_SINIF } from '../cekirdek/durum.js';
import { dondurmaAc } from './dondurma.js';
import { donmaAktif } from '../hesap/dondurma-kurallari.js';
import { closeModal, confirm_ } from '../ortak/pencere.js';
import { L3 } from '../dil/ceviri.js';
import { donmaCozMetni } from './dondurma-metni.js';
import { setSyncing } from '../cekirdek/cizim.js';
import { donmaKaydet, paketOdemeleriniYenidenEtiketle } from './dondurma-kaydi.js';
import { ogrenciOlayKaydi } from './olay-kaydi.js';
import { dersSiniri } from '../hesap/ders-saati.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { _poll } from '../cekirdek/veritabani.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { openKayitIslem } from './kayit-islemleri.js';
import { dondurmaEngeli } from './dondurma-hak-sarti.js';
import { pasifDondurEngel } from './dondur-pasif-engeli.js';

export let _DONMA_COZ_ONAY = false;
export async function toggleDondur() {
  const si = /** @type {Sinif} */ (S.siniflar.find(s => s.id === CUR_SINIF));
  const k = /** @type {Kayit} */ (si.kayitlar.find(x => x.id === CUR_KAYIT));
  if (dondurmaEngeli(k, CUR_SINIF) || pasifDondurEngel(k.ogrenciId, k)) return;
  if (!k.donduruldu) {
    dondurmaAc(CUR_SINIF, CUR_KAYIT);
    return;
  }
  const onayli = _DONMA_COZ_ONAY;
  _DONMA_COZ_ONAY = false;
  if (!onayli && donmaAktif(k.ogrenciId, CUR_SINIF)) {
    const sId = CUR_SINIF,
      kId = CUR_KAYIT;
    confirm_(
      L3('Dondurma çözülsün mü?', 'Unfreeze?', 'Разморозить?'),
      si.ad + donmaCozMetni(k.ogrenciId, CUR_SINIF),
      () => {
        ata_CUR_SINIF(sId);
        ata_CUR_KAYIT(kId);
        _DONMA_COZ_ONAY = true;
        return toggleDondur();
      }
    );
    return;
  }
  setSyncing(true);
  try {
    await donmaKaydet(
      CUR_SINIF,
      CUR_KAYIT,
      (/** @type {Kayit} */ x) => {
        const { donmaBas, donmaSon, ...kal } = x;
        return { ...kal, donduruldu: false };
      },
      ogrenciOlayKaydi(
        k.ogrenciId,
        CUR_SINIF,
        si.ad,
        'coz',
        null,
        null,
        dersSiniri(si) > bugunTarih() ? { dersYapildi: true } : null
      )
    );
    await paketOdemeleriniYenidenEtiketle(k.ogrenciId, CUR_SINIF); // çözüldü — etiketleri güncel tarihlere göre yenile
    _poll('siniflar');
    _poll('odemeler');
  } catch (e) {
    showToast(L3('İşlem tamamlanamadı: ', 'Could not complete: ', 'Не удалось: ') + e.message, 'error');
  }
  setSyncing(false);
  openKayitIslem(CUR_SINIF, CUR_KAYIT);
}
/** @param {string} siId @param {string} kayitId */
export function anaKayitDondur(siId, kayitId) {
  const si = S.siniflar.find(x => x.id === siId);
  const k = si && si.kayitlar.find(x => x.id === kayitId);
  if (!k || dondurmaEngeli(k, siId)) return;
  const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
  if (!k.donduruldu) {
    dondurmaAc(siId, kayitId);
    return;
  }
  confirm_(
    'Devam Ettir',
    (og ? og.ad + ' ' + (og.soyad || '') : '') +
      ' · ' +
      si.ad +
      '\n' +
      L3('Kayıt yeniden başlatılacak.', 'The registration will be resumed.', 'Участие будет возобновлено.') +
      donmaCozMetni(k.ogrenciId, siId),
    async () => {
      ata_CUR_SINIF(siId);
      ata_CUR_KAYIT(kayitId);
      _DONMA_COZ_ONAY = true;
      await toggleDondur();
      closeModal('m-kayit-islem');
    }
  );
}

// Başka modüllerden değiştirilebilen değerler
/** @param {boolean} v */
export function ata__DONMA_COZ_ONAY(v) {
  return (_DONMA_COZ_ONAY = v);
}
