import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { ayKey, daysLeft } from '../cekirdek/tarih.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { manuelKisa } from '../hesap/hediye-etiketi.js';
import { odemeAyiKapsiyorMu } from '../hesap/odeme-ders-tarihleri.js';
import { hakGoster } from '../ortak/hak-metni.js';
import { bitisKisa } from '../ortak/kalan-ders-metni.js';
import { donmaHakMetni, donmaKisa } from './dondurma-metni.js';

/* Kayıt özeti (kart düzeni standardı, Fatih 14 Aralık): sağ üstte P/T harf hapı + renkli kalan ders rozeti, altında Bitiş / Son Ödeme / Ders Detayı hapları.
   Sınıf detayı kartıyla aynı kurallar; arama sonucu ve Öğrenci Detayı → Sınıflar kullanır. Yalnızca gösterim. */
/** @param {string} ogId @param {string} siId @param {boolean} [donmaGoster] */
export function kayitOzet(ogId, siId, donmaGoster) {
  var si = S.siniflar.find(function (x) {
    return x.id === siId;
  });
  if (!si) return null;
  var k = (si.kayitlar || []).find(function (x) {
    return x.ogrenciId === ogId;
  });
  if (!k) return null;
  var h = null;
  try {
    h = hesaplaKayit(ogId, siId);
  } catch (e) {}
  var gh = h ? h.hak : k.hak,
    gb = h ? h.bitisTarih : k.bitisTarih;
  var dl = daysLeft(gb),
    dond = !!k.donduruldu,
    paket = k.tip === 'paket';
  var kapali = (si.durum || 'aktif') === 'pasif';
  var bk = ayKey(simdikiZaman().getFullYear(), simdikiZaman().getMonth() + 1);
  var ods = S.odemeler.filter(function (o) {
    return o.ogrenciId === ogId && o.sinifId === siId;
  });
  var buAy = ods.some(function (o) {
    return odemeAyiKapsiyorMu(o, bk);
  });
  var hic = !kapali && !ods.length;
  var odendi = buAy || (paket && gh > 0) || kapali;
  var bc =
    !paket && !dond && !kapali && ods.length
      ? 'badge-cyan'
      : kapali
        ? 'badge-gray'
        : dond
          ? 'badge-amber'
          : hic
            ? 'badge-red'
            : !odendi
              ? 'badge-red'
              : dl <= 0 && gh === 0
                ? 'badge-red'
                : dl <= 0 && gh > 0
                  ? 'badge-amber'
                  : dl <= 3
                    ? 'badge-amber'
                    : dl <= 7
                      ? 'badge-cyan'
                      : 'badge-green';
  var txt = dond
    ? hakGoster(h, gh) + ' ' + t('ders')
    : hic
      ? t('odeme_bekleniyor')
      : !paket
        ? L3('Tek ders', 'Drop-in', 'Разовое')
        : hakGoster(h, gh) + ' ' + t('ders');
  var harf = paket ? L3('P', 'P', 'П') : L3('T', 'D', 'Р');
  var sag =
    '<span class="cs-sag"><span class="oc-tip" title="' +
    (paket ? L3('Paket', 'Package', 'Пакет') : L3('Tek ders', 'Drop-in', 'Разовое')) +
    '">' +
    harf +
    '</span><span class="badge ' +
    bc +
    '" style="font-size:' +
    (hic ? '10' : '11') +
    'px;white-space:nowrap;">' +
    txt +
    '</span></span>';
  var hap = [];
  if (dond) hap.push(t('donduruldu'));
  else if (hic) hap.push(t('henuz_odeme_yok'));
  else if (paket) {
    if (gb) hap.push(bitisKisa(gb));
  } else {
    var so = ods
      .filter(function (o) {
        return o.tarih;
      })
      .map(function (o) {
        return o.tarih;
      })
      .sort()
      .pop();
    if (so)
      hap.push(
        L3('Son Ödeme', 'Last Payment', 'Последняя оплата') +
          ': ' +
          new Date(so + 'T00:00:00').toLocaleDateString(LC(), { day: 'numeric', month: 'long' })
      );
  }
  if (paket && !hic && manuelKisa(h))
    hap.push(L3('Ders Detayı', 'Lesson Breakdown', 'Состав уроков') + ': ' + manuelKisa(h));
  if (!kapali && donmaGoster) {
    var _dk = donmaKisa(ogId, siId);
    if (_dk) hap.push(_dk);
    hap.push(donmaHakMetni(ogId, siId));
  }
  var alt =
    '<div class="bil-satir bil-sar" style="font-size:11px;margin-top:4px;">' +
    hap
      .map(function (x) {
        return '<span class="bil-hap">' + x + '</span>';
      })
      .join('') +
    '</div>';
  return { sag: sag, alt: alt };
}
