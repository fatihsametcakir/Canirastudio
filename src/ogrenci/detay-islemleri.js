import { S, ata_CUR_KAYIT, ata_CUR_SINIF } from '../cekirdek/durum.js';
import { L3 } from '../dil/ceviri.js';
import { dondurmaAc } from './dondurma.js';
import { toggleOgrenciDurum } from './ogrenci-durumu.js';
import { closeModal, confirm_, openModal } from '../ortak/pencere.js';
import { odemeSatirSigdir } from '../ortak/sigdirma.js';
import { ekraniCiz, renderAll } from '../cekirdek/cizim.js';
import { ogDetayHak } from '../ortak/hak-metni.js';
import { donmaCozMetni } from './dondurma-metni.js';
import { ata__DONMA_COZ_ONAY, toggleDondur } from './dondur-coz.js';
import { dondurmaEngeli, ogDondurmaEngeli } from './dondurma-hak-sarti.js';
import { pasifDondurEngel } from './dondur-pasif-engeli.js';

/* Öğrenci Detayı işlem düğmeleri (20-og-detay-islem-dugmeleri) */
/** @param {string} id */
export function ogDetayDurumDegistir(id) {
  toggleOgrenciDurum(id);
}
/** @param {string} siId @param {string} kayitId */
export function ogDetayDondurKayit(siId, kayitId) {
  var si = /** @type {Sinif} */ (
    S.siniflar.find(function (x) {
      return x.id === siId;
    })
  );
  var k = /** @type {Kayit} */ (
    si &&
      si.kayitlar.find(function (x) {
        return x.id === kayitId;
      })
  );
  if (!k || dondurmaEngeli(k, siId) || pasifDondurEngel(k.ogrenciId, k)) return;
  var og = S.ogrenciler.find(function (o) {
    return o.id === k.ogrenciId;
  });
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
      ogDetayHak(k.ogrenciId, siId) +
      '. ' +
      L3('Kayıt yeniden başlatılacak.', 'The registration will be resumed.', 'Участие будет возобновлено.') +
      donmaCozMetni(k.ogrenciId, siId),
    async function () {
      ata_CUR_SINIF(siId);
      ata_CUR_KAYIT(kayitId);
      ata__DONMA_COZ_ONAY(true);
      await toggleDondur();
      closeModal('m-kayit-islem');
      try {
        renderAll();
        ekraniCiz('ogrenci-detayi');
      } catch (e) {}
    }
  );
}
/** @param {string} ogId */
export function ogDetayDondur(ogId) {
  if (ogDondurmaEngeli(ogId)) return;
  var liste = [];
  S.siniflar.forEach(function (si) {
    if ((si.durum || 'aktif') === 'pasif') return;
    var k = (si.kayitlar || []).find(function (x) {
      return x.ogrenciId === ogId;
    });
    if (k) liste.push({ si: si, k: k });
  });
  if (!liste.length) return;
  if (liste.length === 1) {
    ogDetayDondurKayit(liste[0].si.id, liste[0].k.id);
    return;
  }
  document.getElementById('dondur-sec-baslik').textContent = L3('Hangi sınıf?', 'Which class?', 'Какая группа?');
  document.getElementById('dondur-sec-liste').innerHTML = liste
    .map(function (x) {
      var d = !!x.k.donduruldu;
      return (
        '<button class="btn ' +
        (d ? 'btn-green' : 'btn-cyan') +
        '" style="width:100%;justify-content:space-between;display:flex;align-items:center;gap:10px;padding:12px 16px;min-height:48px;" onclick="closeModal(\'m-dondur-sec\');ogDetayDondurKayit(\'' +
        x.si.id +
        "','" +
        x.k.id +
        '\')">' +
        '<span style="min-width:0;flex:1;text-align:left;display:flex;flex-direction:column;gap:2px;"><span class="tek-satir-sigdir" style="white-space:nowrap;">' +
        x.si.ad +
        '</span><span class="tek-satir-sigdir" style="white-space:nowrap;font-size:11px;opacity:.85;font-weight:500;">' +
        ogDetayHak(ogId, x.si.id) +
        '</span></span>' +
        '<span style="flex-shrink:0;white-space:nowrap;">' +
        (d ? L3('▶ Çöz', '▶ Unfreeze', '▶ Разморозить') : L3('🥶 Dondur', '🥶 Freeze', '🥶 Заморозить')) +
        '</span></button>'
      );
    })
    .join('');
  openModal('m-dondur-sec');
  try {
    odemeSatirSigdir();
  } catch (e) {}
}
