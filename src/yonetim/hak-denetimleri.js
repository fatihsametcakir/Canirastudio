/* Veri Kontrolü: ders hakkı denetimleri (hiçbir şeyi değiştirmez) */
import { S } from '../cekirdek/durum.js';
import { alanDene, listeDene } from '../cekirdek/havuz.js';
import { ogAsistanMi } from '../ogrenci/ogrenci-bilgi.js';
import { L3, t } from '../dil/ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { manuelKisa } from '../hesap/hediye-etiketi.js';
import { bitisKisa } from '../ortak/kalan-ders-metni.js';
import { hakGoster } from '../ortak/hak-metni.js';
import { donenEksikDersler, manuelGeriGelen, manuelGeriMetin } from './manuel-ders-denetimi.js';
import { dersHareketleri } from '../hesap/ders-hareketleri.js';
import { bugunTarihDe } from '../hesap/ders-saati.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { pasifBaslangicTahmin } from '../hesap/pasif-kurallari.js';
import { formatDate } from '../cekirdek/tarih.js';

// ── VERİ KONTROLÜ: şüpheli/tekrarlı kayıtları listeler (hiçbir şeyi değiştirmez) ──
/** @param {string} id */
export const ogAd = id => {
  const o = S.ogrenciler.find(x => x.id === id);
  return o ? ((o.ad || '') + ' ' + (o.soyad || '')).trim() : '(silinmiş öğrenci)';
};
// Manuel haklar, pasiften dönenler, ders hareketleri
export function manuelHakDenetimi(r) {
  S.siniflar.forEach(si => {
    if ((si.durum || 'aktif') === 'pasif') return;
    (si.kayitlar || [])
      .filter((k, i, a) => a.findIndex(x => x.ogrenciId === k.ogrenciId) === i)
      .forEach(k => {
        const o = S.ogrenciler.find(x => x.id === k.ogrenciId);
        if (!o) return;
        if (k.tip === 'paket' && !ogAsistanMi(o)) {
          const pas =
            (o.durum || 'aktif') !== 'aktif'
              ? ' · ' + L3('Pasif', 'Inactive', 'Неактивен')
              : k.donduruldu
                ? ' · ' + L3('Donduruldu', 'Frozen', 'Заморожен')
                : '';
          const h = hesaplaKayit(k.ogrenciId, si.id),
            su =
              h && h.hak > 0
                ? L3('Şu an: ', 'Now: ', 'Сейчас: ') +
                  h.hak +
                  ' ' +
                  t('ders') +
                  (manuelKisa(h, true) ? ' ' + manuelKisa(h, true) : '') +
                  ' · ' +
                  bitisKisa(h.bitisTarih)
                : L3('Şu an: ', 'Now: ', 'Сейчас: ') + (h ? hakGoster(h, h.hak || 0) : 0);
          if (h && /** @type {number} */ (h.manuel) > 0)
            r.manuelListe.push({
              ad: ogAd(k.ogrenciId),
              sinif: si.ad + pas,
              not: su,
              ...(pas
                ? {}
                : {
                    islem: "manuelHediyeyeCevir('" + si.id + "','" + k.ogrenciId + "')",
                    islemEtiket: L3('Hediyeye Çevir', 'Convert To Gift', 'Сделать подарком')
                  })
            });
          const c = donenEksikDersler(k.ogrenciId, si.id);
          if (c)
            r.donenEksik.push({
              ad: ogAd(k.ogrenciId),
              sinif: si.ad + pas,
              not:
                su +
                '\n' +
                L3('Olması gereken: ', 'Should be: ', 'Должно быть: ') +
                c.olmasi +
                ' ' +
                t('ders') +
                ' · ' +
                L3('Eksik: ', 'Missing: ', 'Не хватает: ') +
                (c.olmasi - c.simdi)
            });
        }
        try {
          const dh = /** @type {any} */ (dersHareketleri(k.ogrenciId, si.id));
          if (dh && dh.fark)
            r.hareketFark.push({
              ad: ogAd(k.ogrenciId),
              sinif: si.ad,
              not:
                L3('Ekrandaki hak: ', 'Shown balance: ', 'На экране: ') +
                dh.bakiye +
                ' · ' +
                L3('Hareketlerin toplamı: ', 'Sum of activity: ', 'Сумма операций: ') +
                (dh.bakiye - dh.fark)
            });
        } catch (_) {}
        let x = null;
        try {
          x = manuelGeriGelen(k.ogrenciId, si, k);
        } catch (_) {}
        if (!x || x.simdi === x.olmasi) return;
        r.manuelGeri.push({
          fark: x.simdi - x.olmasi,
          ad: ogAd(k.ogrenciId),
          sinif: si.ad + ((o.durum || 'aktif') !== 'aktif' ? ' · ' + L3('Pasif', 'Inactive', 'Неактивен') : ''),
          not: manuelGeriMetin(x)
        });
      });
  });
  r.manuelGeri.sort(
    (
      /** @type {{ ad: string, fark: number, not: string, sinif: string }} */ a,
      /** @type {{ ad: string, fark: number, not: string, sinif: string }} */ b
    ) => ((a.fark < 0) - (b.fark < 0) ? (b.fark < 0) - (a.fark < 0) : b.fark - a.fark || a.ad.localeCompare(b.ad, 'tr'))
  );
  // Grup dersi manuel (+) haklar: her kayıt için manuel hakkın durumu
  S.siniflar.forEach(si => {
    if ((si.durum || 'aktif') === 'pasif') return;
    (si.kayitlar || [])
      .filter((k, i, a) => a.findIndex(x => x.ogrenciId === k.ogrenciId) === i)
      .forEach(k => {
        if (!(/** @type {number} */ (k.manuelHak) > 0)) return;
        const o = S.ogrenciler.find(x => x.id === k.ogrenciId);
        if (!o || (o.durum || 'aktif') !== 'aktif') return;
        const h = hesaplaKayit(k.ogrenciId, si.id) || { hak: 0, manuel: 0 };
        const odSay = S.odemeler.filter(x => x.ogrenciId === k.ogrenciId && x.sinifId === si.id).length;
        const kalanManuel = /** @type {number} */ (h.manuel) > 0 ? h.manuel : 0,
          odenenKalan = Math.max(0, (h.hak || 0) - /** @type {number} */ (kalanManuel));
        let durum;
        if (k.tip !== 'paket') durum = '⚠ paket tipi değil: manuel hak hesaba katılmıyor';
        else if (!odSay) durum = '⚠ hiç ödeme yok: manuel hak hesaba katılmıyor (0 ders görünür)';
        else if (k.donduruldu) durum = 'kayıt dondurulmuş, haklar işlemiyor';
        else if (kalanManuel === 0) durum = 'manuel haklar tükenmiş (ders günleri geçti)';
        else if (kalanManuel === k.manuelHak && odenenKalan > 0)
          durum =
            'manuel haklar ödenmiş paketin SONUNA ekleniyor; önce ödenmiş ' +
            odenenKalan +
            ' ders bitecek, sonra manuel haklar tükenmeye başlar';
        else durum = 'normal: tarih geçtikçe tükeniyor';
        if (durum.charAt(0) !== '⚠') return; // yalnızca sorunlu olanlar: manuel hak hesaba katılmıyor
        r.manuelHak.push({
          ad: ((o.ad || '') + ' ' + (o.soyad || '')).trim(),
          sinif: si.ad,
          not:
            'manuel ' +
            k.manuelHak +
            ' → kalan manuel ' +
            kalanManuel +
            ' · toplam kalan ' +
            (h.hak || 0) +
            ' · ödeme ' +
            odSay +
            ' adet · ' +
            durum
        });
      });
  });
}
// Pasif öğrencide kalan hak ya da gecikme
export function pasifHakDenetimi(r) {
  // Pasif öğrenciler: pasife alındığı andaki ders hakkı (+) ya da gecikme (−). Aktife alınınca bu değerden devam eder. Yalnızca gösterir.
  S.siniflar.forEach(si => {
    if ((si.durum || 'aktif') === 'pasif') return;
    (si.kayitlar || [])
      .filter((k, i, a) => a.findIndex(x => x.ogrenciId === k.ogrenciId) === i)
      .forEach(k => {
        const o = S.ogrenciler.find(x => x.id === k.ogrenciId);
        if (!o || (o.durum || 'aktif') !== 'pasif' || ogAsistanMi(o) || k.tip !== 'paket') return;
        const ev = [...(S.ogrenciGecmisi || [])]
          .reverse()
          .find(e => e.ogrenciId === o.id && e.olay === 'pasif' && e.tarih);
        const pt = (ev && ev.tarih) || (o.pasifTarih ? bugunTarihDe(new Date(o.pasifTarih)) : '');
        // Geçici: öğrenci "yarın aktife alınmış" gibi hesaplanır (pasif aralığı donar, borç sayılır); hesap bitince geçici olaylar ve durum geri alınır
        let h = null;
        const _gec = [];
        try {
          const y = simdikiZaman();
          y.setHours(0, 0, 0, 0);
          y.setDate(y.getDate() + 1);
          const ys = bugunTarihDe(y);
          if (!ev && pt) _gec.push({ id: '_gec1', ogrenciId: o.id, olay: 'pasif', tarih: pt });
          if (!ev && !pt) {
            const _t = pasifBaslangicTahmin(o);
            if (_t) _gec.push({ id: '_gec1', ogrenciId: o.id, olay: 'pasif', tarih: _t });
          }
          _gec.push({ id: '_gec2', ogrenciId: o.id, olay: 'aktif', tarih: ys, olusturma: Date.now() });
          h = listeDene('ogrenciGecmisi', [...(S.ogrenciGecmisi || []), ..._gec], () =>
            alanDene(o, { durum: 'aktif' }, () => hesaplaKayit(k.ogrenciId, si.id))
          );
        } catch (e) {}
        if (!h) return;
        const hak = h.hak || 0,
          borc = h.borc || 0;
        if (!(hak > 0) && !(borc > 0)) return;
        if (hak > 0)
          r.pasifArti.push({
            ad: ogAd(k.ogrenciId),
            sinif: si.ad,
            not:
              L3('+' + hak + ' ders hakkı var', '+' + hak + ' lessons left', '+' + hak + ' занятий осталось') +
              (pt ? ' · ' + L3('pasife alındı: ', 'deactivated: ', 'отключён: ') + String(pt).slice(0, 10) : '')
          }); // tarih sınırı yok: pasifken ödenmiş dersi kalan herkes
        // Yalnızca 3 aydan fazla süre önce pasife alınanlar listelenir (pasife alınma tarihi bilinmiyorsa da listelenir)
        if (pt) {
          const _s = simdikiZaman();
          _s.setHours(0, 0, 0, 0);
          _s.setMonth(_s.getMonth() - 3);
          if (String(pt).slice(0, 10) >= bugunTarihDe(_s)) return;
        }
        r.pasifHak.push({
          ad: ogAd(k.ogrenciId),
          sinif: si.ad,
          not:
            (hak > 0
              ? L3('+' + hak + ' ders hakkı var', '+' + hak + ' lessons left', '+' + hak + ' занятий осталось')
              : L3(
                  '−' + borc + ' (ödeme bekliyordu)',
                  '−' + borc + ' (payment was due)',
                  '−' + borc + ' (оплата была просрочена)'
                )) + (pt ? ' · ' + L3('pasife alındı: ', 'deactivated: ', 'отключён: ') + String(pt).slice(0, 10) : '')
        });
      });
  });
}
// Eski kuralla hesaplanan ödemeler
export function eskiKuralDenetimi(r) {
  // Eski kural (3 Aralık 2026 öncesi girilip düzenlenmemiş ödemeler, zincirDevam bayrağı yok) ile geç ödemede paket önceki paketin bitişinden
  // başlayan YENİ kuralın hak sonucu farklıysa gösterir. Yalnızca gösterir; hiçbir kayda dokunmaz.
  const _zincirMap = {};
  {
    const _orijOd = S.odemeler;
    S.siniflar.forEach(si => {
      if ((si.durum || 'aktif') === 'pasif') return;
      (si.kayitlar || [])
        .filter((k, i, a) => a.findIndex(x => x.ogrenciId === k.ogrenciId) === i)
        .forEach(k => {
          if (k.tip !== 'paket') return;
          const o = S.ogrenciler.find(x => x.id === k.ogrenciId);
          if (!o || (o.durum || 'aktif') !== 'aktif' || ogAsistanMi(o)) return;
          const eski = _orijOd.filter(
            x =>
              x.ogrenciId === k.ogrenciId &&
              x.sinifId === si.id &&
              x.tarih &&
              !x.zincirDevam &&
              !(x.odTip === 'tekders' && !x.hediye)
          );
          if (
            !eski.length ||
            _orijOd.filter(x => x.ogrenciId === k.ogrenciId && x.sinifId === si.id && x.tarih).length < 2
          )
            return;
          let a = null,
            b = null;
          try {
            a = hesaplaKayit(k.ogrenciId, si.id);
            b = listeDene(
              'odemeler',
              _orijOd.map(x =>
                x.ogrenciId === k.ogrenciId && x.sinifId === si.id && !x.zincirDevam ? { ...x, zincirDevam: true } : x
              ),
              () => hesaplaKayit(k.ogrenciId, si.id)
            );
          } catch (_) {}
          if (!a || !b) return;
          const gA = a.hak > 0 ? a.hak : -(a.borc || 0),
            gB = b.hak > 0 ? b.hak : -(b.borc || 0); // hak yoksa gecikme (−N) olarak kıyasla
          if (gA === gB) return;
          const fark = gB - gA,
            goster = (/** @type {number} */ v) => (v >= 0 ? String(v) : '−' + Math.abs(v));
          _zincirMap[k.ogrenciId + '|' + si.id] = { gA, gB };
          r.zincirFark.push({
            ad: ogAd(k.ogrenciId),
            sinif: si.ad,
            not:
              'şu an ' +
              goster(gA) +
              ' ders görünüyor, yeni kurala göre ' +
              goster(gB) +
              ' olmalı → hak ' +
              (fark > 0 ? 'EKSİK görünüyor (+' + fark + ')' : 'FAZLA görünüyor (' + fark + ')') +
              ' · eski kuralla hesaplanan ödeme: ' +
              eski.length +
              (k.donduruldu ? ' · dondurulmuş' : '')
          });
        });
    });
  }
  return _zincirMap;
}
// Ödemesi olup hakkı 0 görünenler
export function hakSifirDenetimi(r) {
  // Ödemesi olduğu halde hakkı 0 görünen paketli grup öğrencileri (neden: tarih/dönem eksik mi, paket mi bitmiş)
  S.siniflar.forEach(si => {
    if ((si.durum || 'aktif') === 'pasif') return;
    (si.kayitlar || [])
      .filter((k, i, a) => a.findIndex(x => x.ogrenciId === k.ogrenciId) === i)
      .forEach(k => {
        if (k.tip !== 'paket' || k.donduruldu) return;
        const o = S.ogrenciler.find(x => x.id === k.ogrenciId);
        if (!o || (o.durum || 'aktif') !== 'aktif') return;
        const ods = S.odemeler.filter(x => x.ogrenciId === k.ogrenciId && x.sinifId === si.id);
        if (!ods.length) return;
        const h = hesaplaKayit(k.ogrenciId, si.id);
        if (!h || h.hak > 0) return;
        const tarihsiz = ods.filter(x => !x.tarih).length,
          donemsiz = ods.filter(x => x.odTip !== 'tekders' && !(x.aylar && x.aylar.length)).length;
        const son = ods
          .map(x => x.tarih)
          .filter(Boolean)
          .sort()
          .pop();
        let neden;
        if (tarihsiz) neden = tarihsiz + ' ödemede tarih yok';
        else if (donemsiz) neden = donemsiz + ' ödemede dönem seçilmemiş (ders sayılmaz)';
        else return; // paket normal şekilde bitmiş: hata değil, bekleyen ödemelerde zaten görünür
        /* eski: */ if (0)
          neden =
            'ödenen dersler bitmiş' +
            (son
              ? ' (son ödeme ' + formatDate(son) + (h.bitisTarih ? ', bitiş ' + formatDate(h.bitisTarih) : '') + ')'
              : '') +
            ' — yeni ödeme bekleniyor olabilir';
        r.hakSifir.push({ ad: ogAd(k.ogrenciId), sinif: si.ad, not: ods.length + ' ödeme var, hak 0: ' + neden });
      });
  });
}
