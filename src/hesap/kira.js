import { GIDER_AYARLARI } from '../parametre/gider-ayarlari.js';

// Sınıfın verilen bir tarihte GEÇERLİ OLAN kira tutarını döndürür.
// Öncelik sırası:
//  1) Sınıfın kendi veritabanı kaydında (artık sınıf formunda alanı yok, ama
//     eski/legacy bir kayıtta hâlâ doluysa) si.kira set edilmişse — sabit,
//     tarihsiz bir geçersiz kılma olarak kullanılır.
//  2) Değilse, TÜM grup sınıfları için ortak olan "Grup Dersleri Kirası"
//     geçmişine bakılır (Eğitmenler & Giderler bölümünde tek yerden yönetilir):
//     sorgulanan tarihe kadarki (o tarih dahil) en güncel değişiklik kullanılır;
//     sorgulanan tarih listedeki en eski kayıttan da önceyse, bilinen en eski
//     değer kullanılır (öncesi hakkında bilgimiz yok).
/** @param {Sinif} si @param {Tarih} tarihStr @returns {number} */
export function sinifKiraTarihte(si, tarihStr) {
  if (si.kira) return si.kira;
  const gecmis = (GIDER_AYARLARI && GIDER_AYARLARI.grupKiraGecmisi) || [];
  if (!gecmis.length) return 0;
  const siralı = gecmis.slice().sort((a, b) => a.tarih.localeCompare(b.tarih));
  let uygun = null;
  for (const g of siralı) {
    if (g.tarih <= tarihStr) uygun = g;
    else break;
  }
  return uygun ? uygun.tutar || 0 : siralı[0].tutar || 0;
}
// Özel ders stüdyo kirası için verilen bir tarihte GEÇERLİ OLAN tutarı döndürür
// — "Grup Dersleri Kirası" geçmişiyle birebir aynı mantık. Henüz hiç geçmiş
// kaydı girilmemişse (özellik yeni kullanılmaya başlanıyorsa) eski sabit
// GIDER_AYARLARI.kira değerine düşer; geçmiş bir kez girildiyse artık o
// tarihe göre değişen değerler kullanılır (sabit değer bir daha öncelikli olmaz).
/** @param {Tarih} tarihStr @returns {number} */
export function ozelStudyoKiraTarihte(tarihStr) {
  const gecmis = (GIDER_AYARLARI && GIDER_AYARLARI.ozelKiraGecmisi) || [];
  if (!gecmis.length) return (GIDER_AYARLARI && GIDER_AYARLARI.kira) || 0;
  const siralı = gecmis.slice().sort((a, b) => a.tarih.localeCompare(b.tarih));
  let uygun = null;
  for (const g of siralı) {
    if (g.tarih <= tarihStr) uygun = g;
    else break;
  }
  return uygun ? uygun.tutar || 0 : siralı[0].tutar || 0;
}
// Cumartesi pratik günü için verilen bir tarihte GEÇERLİ OLAN {saat, saatlikUcret}
// bilgisini döndürür — "Grup Dersleri Kirası" geçmişiyle birebir aynı mantık
// (Eğitmenler & Giderler bölümünde tek yerden yönetilir, tüm sınıflar için ortak).
/** @param {Tarih} tarihStr @returns {{ saat: number, saatlikUcret: number }} */
export function pratikKiraTarihte(tarihStr) {
  const gecmis = (GIDER_AYARLARI && GIDER_AYARLARI.pratikKiraGecmisi) || [];
  if (!gecmis.length) return { saat: 0, saatlikUcret: 0 };
  const siralı = gecmis.slice().sort((a, b) => a.tarih.localeCompare(b.tarih));
  let uygun = null;
  for (const g of siralı) {
    if (g.tarih <= tarihStr) uygun = g;
    else break;
  }
  const kayit = uygun || siralı[0];
  return { saat: kayit.saat || 0, saatlikUcret: kayit.saatlikUcret || 0 };
}
// [bas,bitis] tarih aralığındaki (ikisi de dahil) Cumartesi sayısını döndürür —
// "Eğitmenler & Giderler" bölümünde pratik yapılmadığı işaretlenen tarihler
// (tatil, iptal vb.) sayılmaz. Normalde 28 günlük bir dönemde tam 4 Cumartesi
// olur; bir/birkaç tanesi iptal işaretliyse o kadar eksik sayılır.
/** @param {Date} bas @param {Date} bitis @returns {number} */
export function pratikCumartesiSayisi(bas, bitis) {
  const iptaller = new Set((GIDER_AYARLARI && GIDER_AYARLARI.pratikIptalTarihleri) || []);
  let sayac = 0;
  const d = new Date(bas);
  while (d <= bitis) {
    if (d.getDay() === 6) {
      const ds =
        d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      if (!iptaller.has(ds)) sayac++;
    }
    d.setDate(d.getDate() + 1);
  }
  return sayac;
}
// Takvim ayı bazlı (Ana Sayfa / Gelir sekmesi / Gelir Trendi gibi dönem değil
// takvim ayı kullanan ekranlar için) o aydaki toplam Cumartesi pratik kirası.
// ayBasStr = 'YYYY-MM-01' formatında, o ayın ilk günü.
/** @param {Tarih} ayBasStr @returns {number} */
export function pratikKiraAyToplami(ayBasStr) {
  const bas = new Date(ayBasStr + 'T00:00:00');
  const bitis = new Date(bas.getFullYear(), bas.getMonth() + 1, 0);
  const bilgi = pratikKiraTarihte(ayBasStr);
  const sayisi = pratikCumartesiSayisi(bas, bitis);
  return (bilgi.saat || 0) * (bilgi.saatlikUcret || 0) * sayisi;
}
