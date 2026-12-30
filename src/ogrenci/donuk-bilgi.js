import { S } from '../cekirdek/durum.js';
import { L3 } from '../dil/ceviri.js';
import { ogAcikKayitlar } from './ogrenci-bilgi.js';
import { openModal } from '../ortak/pencere.js';
import { odemeSatirSigdir } from '../ortak/sigdirma.js';
import { ogDetayHak } from '../ortak/hak-metni.js';
import { donmaKisa } from './dondurma-metni.js';

/* Dondurma bilgisi: hangi sınıfta donuk, hangisinde aktif (99xzx) */
/** @param {string} ogId */
export function donukBilgiAc(ogId) {
  var og = S.ogrenciler.find(function (o) {
    return o.id === ogId;
  });
  if (!og) return;
  var l = ogAcikKayitlar(ogId);
  if (!l.length) return;
  l.sort(function (a, b) {
    return (b.k.donduruldu ? 1 : 0) - (a.k.donduruldu ? 1 : 0);
  });
  document.getElementById('donuk-bilgi-baslik').textContent = og.ad + ' ' + (og.soyad || '');
  document.getElementById('donuk-bilgi-liste').innerHTML =
    l
      .map(function (x) {
        var d = !!x.k.donduruldu;
        return (
          '<div class="db-satir' +
          (d ? ' donuk' : '') +
          '"><div class="db-orta"><div class="db-ad tek-satir-sigdir">' +
          x.si.ad +
          '</div><div class="db-hak">' +
          ogDetayHak(ogId, x.si.id) +
          (donmaKisa(ogId, x.si.id) ? '<br>' + donmaKisa(ogId, x.si.id) : '') +
          '</div></div>' +
          '<span class="badge ' +
          (d ? 'badge-amber' : 'badge-green') +
          '">' +
          (d ? '🥶 ' + L3('Donduruldu', 'Frozen', 'Заморожен') : L3('Aktif', 'Active', 'Активен')) +
          '</span></div>'
        );
      })
      .join('') +
    '<div class="db-not">' +
    L3(
      'Dondurulmuş hakkı olduğu için bu öğrenci pasife alınamaz. Pasife almak için önce dondurmayı çözün.',
      'This student has a frozen class, so they can’t be made inactive. Unfreeze it first.',
      'У ученика есть замороженная группа, поэтому его нельзя сделать неактивным. Сначала разморозьте.'
    ) +
    '</div>';
  openModal('m-donuk-bilgi');
  try {
    odemeSatirSigdir();
  } catch (e) {}
}
