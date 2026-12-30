import { S, ata_CUR_KAYIT, ata_CUR_SINIF } from '../cekirdek/durum.js';
import { L3 } from '../dil/ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { ata__DONMA_COZ_ONAY, donmaCozMetni, toggleDondur } from './dondurma-kaydi.js';
import { dondurmaAc } from './dondurma.js';
import { renderOgDetay } from './ogrenci-detayi.js';
import { toggleOgrenciDurum } from './ogrenci-durumu.js';
import { closeModal, confirm_, openModal } from '../ortak/pencere.js';
import { odemeSatirSigdir } from '../ortak/sigdirma.js';
import { renderAll } from '../uygulama/veri-akisi.js';

/* Öğrenci Detayı işlem düğmeleri (20-og-detay-islem-dugmeleri) */
export function ogDetayDurumDegistir(id) {
  toggleOgrenciDurum(id);
}
/** @param {string} ogId @param {string} siId */
export function ogDetayHak(ogId, siId) {
  var h = hesaplaKayit(ogId, siId);
  if (!h) return '';
  var _si = S.siniflar.find(function (x) {
      return x.id === siId;
    }),
    _k =
      _si &&
      (_si.kayitlar || []).find(function (x) {
        return x.ogrenciId === ogId;
      });
  if (_k && _k.tip !== 'paket')
    return L3(
      'Tek ders',
      'Drop-in',
      'Разовое занятие'
    ); /* tek ders kaydında paket hakkı yok; eski k.hak değeri '4 ders kaldı' diye görünüyordu */
  var n = h.hak || 0;
  if (n <= 0 && /** @type {number} */ (h.borc) > 0)
    return L3('Ödeme bekliyor (−' + h.borc + ')', 'Payment due (−' + h.borc + ')', 'Ждёт оплаты (−' + h.borc + ')');
  return L3(n + ' ders kaldı', n + ' lesson' + (n === 1 ? '' : 's') + ' left', 'Осталось занятий: ' + n);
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
  if (!k) return;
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
        renderOgDetay();
      } catch (e) {}
    }
  );
}
/** @param {string} ogId */
export function ogDetayDondur(ogId) {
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
