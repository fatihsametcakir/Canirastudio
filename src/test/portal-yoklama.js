import { S } from '../cekirdek/durum.js';
import { kayitEkle } from '../cekirdek/havuz.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { sinifGunTarihte } from '../hesap/sinif-gunleri.js';
import { otTarihStr } from '../cekirdek/tarih.js';
import { gunTelafi, suAnkiOturum, yokAlan } from '../takvim/ders-oturumlari.js';

/* TEST: portal yoklamasının sunucu karşılığı (yalnızca önizleme) */
export let PORTAL_YOKLAMA_YEREL = async function (sinifId, ogId) {
  var si = (S.siniflar || []).find(function (x) {
    return x.id === sinifId;
  });
  if (!si) throw new Error('Sınıf bulunamadı.');
  if ((si.durum || 'aktif') === 'pasif') throw new Error('Sınıf aktif değil.');
  var now = simdikiZaman(),
    tarih = otTarihStr(now);
  var tatil = (S.tatiller || []).some(function (t) {
    return t.tarih === tarih;
  });
  var o = suAnkiOturum(si);
  if (
    !gunTelafi(si, tarih) &&
    (sinifGunTarihte(si, tarih) !== new Date(tarih + 'T00:00:00').getDay() ||
      tatil ||
      (si.iptalTarihleri || []).indexOf(tarih) >= 0)
  )
    throw new Error('Bugün bu sınıfın dersi yok.');
  var var1 = (S.yoklamalar || []).some(function (y) {
    return y.sinifId === o.id && y.ogrenciId === ogId && y.tarih === tarih;
  });
  if (var1) return { ok: true, zatenVar: true, sinifAdi: si.ad || '', saat: o.saat };
  if (
    !(si.kayitlar || []).some(function (k) {
      return k.ogrenciId === ogId;
    })
  )
    throw new Error('Bu sınıfa kayıtlı görünmüyorsunuz.');
  var m = /^(\d{1,2}):(\d{2})/.exec(o.saat);
  if (m) {
    var simdi = now.getHours() * 60 + now.getMinutes(),
      bas = +m[1] * 60 + +m[2];
    if (simdi < bas - 60 || simdi > bas + 120)
      throw new Error('Yoklama, ders saatinden 1 saat önce açılır ve 2 saat sonra kapanır.');
  }
  var og =
    (S.ogrenciler || []).find(function (o) {
      return o.id === ogId;
    }) || /** @type {Partial<Ogrenci>} */ ({});
  var yeni = {
    ...yokAlan(o.id),
    ogrenciId: ogId,
    tarih: tarih,
    olusturma: Date.now(),
    kaydeden: 'ogrenci',
    kaydedenAd: ((og.ad || '') + ' ' + (og.soyad || '')).trim(),
    kaydedenId: ogId
  };
  var r = await db.collection('yoklamalar').add(yeni);
  kayitEkle('yoklamalar', Object.assign({ id: r.id }, yeni));
  try {
    _poll('yoklamalar');
  } catch (e) {}
  return { ok: true, zatenVar: false, sinifAdi: si.ad || '', saat: si.saat || '' };
};
