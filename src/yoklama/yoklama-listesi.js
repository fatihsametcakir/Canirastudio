import { S } from '../cekirdek/durum.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { donmaOlaylari, ogrenciDonukAraliklariniHesapla, tarihDondurulmusMu } from '../hesap/dondurma-kurallari.js';

// ── Yoklama Al — seçilen sınıf/tarih için toplu işaretleme ─
// Bir öğrencinin bir sınıftaki kaydının, belirli bir tarihte "dondurulmuş" olup olmadığını
// kayıt geçmişi günlüğünden hesaplar. Günlükte kayıt yoksa (eski/geçmiş veri) dondurulmamış varsayılır.
// Aynı gün birden çok olay (pasif → aktif → pasif) olabilir: önce tarih, sonra kayıt saati; yalnız tarihe bakılırsa sonuncusu bilinemez
/** @param {GecmisOlay} a @param {GecmisOlay} b */
function olaySirala(a, b) {
  return a.tarih.localeCompare(b.tarih) || (a.olusturma || 0) - (b.olusturma || 0);
}
/** @param {Sinif} si @param {string} ogrenciId @param {string} tarih */
export function kayitOTarihteDonukMu(si, ogrenciId, tarih) {
  if (donmaOlaylari(ogrenciId, si.id).length)
    return tarihDondurulmusMu(ogrenciDonukAraliklariniHesapla(ogrenciId, si.id), tarih);
  const olaylar = S.ogrenciGecmisi
    .filter(
      g =>
        g.sinifId === si.id &&
        g.ogrenciId === ogrenciId &&
        (g.olay === 'dondur' || g.olay === 'coz') &&
        g.tarih <= tarih
    )
    .sort(olaySirala);
  if (!olaylar.length) return false;
  return olaylar[olaylar.length - 1].olay === 'dondur';
}
// Bir öğrencinin GENEL (sınıftan bağımsız) aktif/pasif durumunu, belirli bir tarih için hesaplar.
// O tarihe kadar kaydedilmiş bir aktif/pasif geçmişi varsa ona göre; hiç geçmiş yoksa (bu takip
// başlamadan önceki tarihler için) şu anki duruma göre karar verir.
/** @param {string} ogrenciId @param {string} tarih */
function ogrenciOTarihteAktifMi(ogrenciId, tarih) {
  const tumOlaylar = S.ogrenciGecmisi
    .filter(g => g.ogrenciId === ogrenciId && (g.olay === 'aktif' || g.olay === 'pasif') && g.tarih)
    .sort(olaySirala);
  // Hiç kayıt yok, bugünün dersi ya da saati kayıtlı olmayan aynı gün olayları: şu anki durum esas
  const _sn = tumOlaylar[tumOlaylar.length - 1];
  if (
    !tumOlaylar.length ||
    tarih >= bugunTarih() ||
    (_sn.tarih <= tarih &&
      tumOlaylar.some(o => o !== _sn && o.tarih === _sn.tarih && (o.olusturma || 0) === (_sn.olusturma || 0)))
  ) {
    const og = S.ogrenciler.find(o => o.id === ogrenciId);
    return (og?.durum || 'aktif') === 'aktif';
  }
  const geceriliOlaylar = tumOlaylar.filter(o => o.tarih <= tarih);
  if (geceriliOlaylar.length) return geceriliOlaylar[geceriliOlaylar.length - 1].olay === 'aktif';
  // Sorgulanan tarih, ilk kayıtlı değişiklikten bile önce — o değişiklikten hemen önceki durum, değişikliğin tersidir
  return tumOlaylar[0].olay === 'pasif';
}
// Bir sınıf + tarih için yoklamada gösterilecek öğrenci listesini hesaplar.
// Her kayıt için, o TARİHTEKİ gerçek durum (öğrenci geçmişi günlüğüne göre) dikkate alınır —
// şu anki dondurulmuş/çıkarılmış/pasif olması geçmiş tarihleri etkilemez.
/** @param {Sinif} si @param {string} tarih @param {string} yokId */
export function yoklamaOgrenciListesi(si, tarih, yokId) {
  const eklenenIds = new Set();
  const liste = [];
  // 1) Hâlâ sınıfta kayıtlı olanlar
  (si.kayitlar || []).forEach(k => {
    const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
    if (!og) return;
    if (k.basTarih && k.basTarih > tarih) return; // o tarihte henüz kayıtlı değildi
    if (kayitOTarihteDonukMu(si, og.id, tarih)) return; // o tarihte dondurulmuştu
    if (!ogrenciOTarihteAktifMi(og.id, tarih)) return; // o tarihte genel olarak pasifti
    if (!eklenenIds.has(og.id)) {
      eklenenIds.add(og.id);
      liste.push(og);
    }
  });
  // 2) Artık sınıfta kayıtlı olmayan ama o tarihte hâlâ kayıtlıyken sonradan çıkmış olanlar (öğrenci geçmişinden)
  S.ogrenciGecmisi
    .filter(g => g.sinifId === si.id && g.olay === 'cikis' && g.tarih > tarih)
    .forEach(g => {
      if (eklenenIds.has(g.ogrenciId)) return;
      if ((si.kayitlar || []).some(k => k.ogrenciId === g.ogrenciId)) return; // hâlâ kayıtlıysa 1. adımda zaten işlendi
      if (!ogrenciOTarihteAktifMi(g.ogrenciId, tarih)) return; // o tarihte genel olarak pasifti
      const og = S.ogrenciler.find(o => o.id === g.ogrenciId);
      if (og) {
        eklenenIds.add(og.id);
        liste.push(og);
      }
    });
  // 3) O tarihte zaten bir yoklama kaydı varsa (son güvence)
  S.yoklamalar
    .filter(y => y.sinifId === (yokId || si.id) && y.tarih === tarih)
    .forEach(y => {
      if (eklenenIds.has(y.ogrenciId)) return;
      const og = S.ogrenciler.find(o => o.id === y.ogrenciId);
      if (og) {
        eklenenIds.add(og.id);
        liste.push(og);
      }
    });
  return liste.sort((a, b) => (a.ad + (a.soyad || '')).localeCompare(b.ad + (b.soyad || ''), 'tr'));
}
