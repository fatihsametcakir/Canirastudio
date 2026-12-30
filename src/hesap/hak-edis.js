import {
  BOL_YENI_BASLANGIC,
  bolunenDonemKalemleri,
  bolunmusPay,
  pratikBolunurMu,
  pratikCmtPay,
  pratikEskiKural
} from './gider-bolusumu.js';
import { pratikCumartesiSayisi, pratikKiraTarihte, sinifKiraTarihte } from './kira.js';
import { egDonemAraligi, egDonemIndex } from './sinif-donemleri.js';
import { sinifGelirDonemProrated, sinifIadeEtkisiDonem } from './sinif-geliri.js';
import { S } from '../cekirdek/durum.js';

/**
 * @param {Sinif} si
 * @param {Ay} ay
 * @param {number} sinifGelir
 * @param {number} pratikPay
 * @param {boolean} gelecek
 * @param {{ a1: number, a2: number }} as
 * @param {number} [bolPay]
 * @returns {PayDagilimi}
 */
export function sinifAyPayHesapla(si, ay, sinifGelir, pratikPay, gelecek, as, bolPay) {
  const egitmen = S.egitmenler.find(e => e.id === si.egitmenId);
  const egitmen2 = S.egitmenler.find(e => e.id === si.egitmen2Id);
  const [y, m] = ay.split('-').map(Number);
  const kira = sinifKiraTarihte(si, ay + '-01'); // gelecek ayda da güncel kira geçerli (tarihçeye göre)
  const kalan = sinifGelir - (kira + pratikPay + (bolPay || 0)); // eksi olabilir (zarar)
  let asistanOdeme = 0,
    asistan2Odeme = 0,
    asistanAd = null,
    asistan2Ad = null,
    basEgitmenKar = 0,
    karPaylari;
  const ikiBasEgitmen = !!(egitmen && egitmen.basEgitmen && egitmen2 && egitmen2.basEgitmen);
  if (ikiBasEgitmen) {
    const pay1 = Math.round(kalan / 2);
    karPaylari = [
      { egitmenId: egitmen.id, ad: egitmen.ad, tutar: pay1 },
      { egitmenId: egitmen2.id, ad: egitmen2.ad, tutar: kalan - pay1 }
    ];
    basEgitmenKar = kalan;
  } else {
    // Asistan payı: 4 haftalık dönem ödemeleri; ödeme günü bu ayda olan dönemlerin toplamı
    if (egitmen && !egitmen.basEgitmen) {
      asistanAd = egitmen.ad;
      asistanOdeme = as.a1;
    }
    if (
      egitmen2 &&
      (si.asistan2Pct || 0) > 0 &&
      (!(/** @type {Egitmen} */ (egitmen).basEgitmen) || /** @type {Egitmen} */ (egitmen).basEgitmen)
    ) {
      if (egitmen2) {
        asistan2Ad = egitmen2.ad;
        asistan2Odeme = as.a2;
      }
    }
    basEgitmenKar = kalan - asistanOdeme - asistan2Odeme;
    karPaylari = [
      {
        egitmenId: egitmen && egitmen.basEgitmen ? egitmen.id : null,
        ad: egitmen && egitmen.basEgitmen ? egitmen.ad : null,
        tutar: basEgitmenKar
      }
    ];
  }
  return {
    si,
    egitmen,
    egitmen2,
    sinifGelir,
    iade: { toplam: 0, kalemler: [] },
    kira,
    pratikPay,
    bolunenPay: bolPay || 0,
    bolunenKalemler: [],
    asistanOdeme,
    asistanAd,
    asistanPct: si.asistanPct || 0,
    asistan2Odeme,
    asistan2Ad,
    asistan2Pct: si.asistan2Pct || 0,
    ikiBasEgitmen,
    karPaylari,
    basEgitmenKar,
    donemIdx: ay,
    donemAralik: { bas: new Date(y, m - 1, 1), bitis: new Date(y, m, 0) }
  };
}
// Bir sınıfın belirli bir DÖNEMİ için kira, asistan payı ve baş eğitmen kârı dağılımı.
// Gider Raporu ve eğitmen paneli gelir özeti aynı hesabı kullanır (rakamlar birebir aynı olsun diye tek yerde).
/** @param {Sinif} si @param {number} donemIdx @param {number} aktifSinifSayisi @returns {PayDagilimi | null} */
export function sinifDonemPayHesapla(si, donemIdx, aktifSinifSayisi) {
  const egitmen = S.egitmenler.find(e => e.id === si.egitmenId);
  const egitmen2 = S.egitmenler.find(e => e.id === si.egitmen2Id);
  const asistanPct = (si.asistanPct || 0) / 100;
  const asistan2Pct = (si.asistan2Pct || 0) / 100;

  // Eğitmen payı hesaplaması, TAKVİM AYINA göre değil sınıfın KENDİ döneminin
  // (Dönem Başlangıç Tarihi'nden itibaren 4 haftalık bloklar) hangi bloğu
  // gösteriliyorsa ona göre, o dönemde GERÇEKTEN verilen derslere göre yapılır.
  const donemAralik = egDonemAraligi(si, donemIdx);
  const sinifGelir = sinifGelirDonemProrated(si, donemIdx);
  // Kira da o dönemde GEÇERLİ OLAN tutar üzerinden hesaplanır (kira geçmişi
  // varsa) — kira sonradan artmışsa eski dönemler eski tutarla hesaplanır.
  const donemBasStr =
    donemAralik.bas.getFullYear() +
    '-' +
    String(donemAralik.bas.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(donemAralik.bas.getDate()).padStart(2, '0');
  const kira = Math.round((sinifKiraTarihte(si, donemBasStr) * 12) / 13); // dönem kirası = aylık kira × 12 ÷ 13
  // Cumartesi pratik kirası — STÜDYO KİRASIYLA TAMAMEN AYNI MANTIK: bu da
  // önceliklidir, eğitmenlere pay dağıtılmadan ÖNCE toplam gelirden düşülür.
  // 28 günlük dönem normalde tam 4 Cumartesi içerir, ama pratiğin yapılmadığı
  // (tatil, iptal vb.) Cumartesiler "Eğitmenler & Giderler" bölümünden
  // işaretlenebilir — o hafta için ücret hesaba katılmaz.
  // Dönemin GEÇERLİ tarihindeki (kira geçmişiyle aynı mantık) saat×saatlik
  // ücret tutarı, gerçekleşen Cumartesi sayısıyla çarpılıp aktif tüm grup
  // sınıfları arasında eşit bölünür.
  const pratikBilgi = pratikKiraTarihte(donemBasStr);
  const pratikCumartesiSay = pratikCumartesiSayisi(donemAralik.bas, donemAralik.bitis);
  const pratikDonemTutari = (pratikBilgi.saat || 0) * (pratikBilgi.saatlikUcret || 0) * pratikCumartesiSay;
  // BOL_YENI_BASLANGIC'ten itibaren başlayan dönemlerde pratik, sınıfların açık kaldığı gün oranında (ve "bölünür" ise) paylaşılır;
  // öncesi eski mantık: aktif sınıf sayısına eşit bölünür. Bu ikisi artık yalnız eski kuralla kapanmış dönemler içindir (pratikEskiKural).
  let pratikPay;
  if (!pratikEskiKural(si, donemIdx, donemAralik.bitis))
    pratikPay = pratikBolunurMu(donemBasStr)
      ? pratikCmtPay(si, donemAralik.bas, donemAralik.bitis, (pratikBilgi.saat || 0) * (pratikBilgi.saatlikUcret || 0))
      : 0;
  else if (donemBasStr >= BOL_YENI_BASLANGIC)
    pratikPay = pratikBolunurMu(donemBasStr)
      ? bolunmusPay(si, donemAralik.bas, donemAralik.bitis, pratikDonemTutari) || 0
      : 0;
  else pratikPay = aktifSinifSayisi > 0 ? Math.round(pratikDonemTutari / aktifSinifSayisi) : 0;
  // Özel ders stüdyo kirası ve ek giderlerden "bölünür" işaretli olanların dönem payı (aylık × 12 ÷ 13, gün oranlı)
  /** @type {Kalem[]} */
  const bolunenKalemler = [];
  if (donemBasStr >= BOL_YENI_BASLANGIC)
    bolunenDonemKalemleri(donemBasStr).forEach(k => {
      const v = bolunmusPay(si, donemAralik.bas, donemAralik.bitis, k.tutar);
      if (v) bolunenKalemler.push({ ad: k.ad, tutar: v });
    });
  const bolunenPay = bolunenKalemler.reduce((s, k) => s + k.tutar, 0);
  const kiraToplam = kira + pratikPay + bolunenPay;

  if (!sinifGelir && !kiraToplam) return null;

  let asistanOdeme = 0;
  let asistanAd = null;
  let asistan2Odeme = 0;
  let asistan2Ad = null;
  let basEgitmenKar = 0;
  /** @type {KarPayi[]} */
  let karPaylari = []; // [{egitmenId, ad, tutar}] — bu sınıfın kâr/kalan tutarının kime ne kadar gittiği
  const ikiBasEgitmen = !!(egitmen && egitmen.basEgitmen && egitmen2 && egitmen2.basEgitmen);

  if (ikiBasEgitmen) {
    // İki baş eğitmen birlikte atanmış — form bu durumda yüzde sormaz,
    // kira (+ pratik kirası) düştükten sonra kalan TAMAMI ikisi arasında
    // her zaman %50-%50 bölünür (tek baş eğitmende olduğu gibi, burada da
    // yüzde girilmez).
    const kalanKiraSonrasi = Math.max(0, sinifGelir - kiraToplam);
    const pay1 = Math.round(kalanKiraSonrasi / 2);
    const pay2 = kalanKiraSonrasi - pay1;
    karPaylari = [
      { egitmenId: egitmen.id, ad: egitmen.ad, tutar: pay1 },
      { egitmenId: egitmen2.id, ad: egitmen2.ad, tutar: pay2 }
    ];
    basEgitmenKar = kalanKiraSonrasi;
  } else {
    const kalanKiraSonrasi = Math.max(0, sinifGelir - kiraToplam);
    if (egitmen && !egitmen.basEgitmen) {
      // Asistan ders veriyor — KİRA (+ PRATİK KİRASI) ÖNCELİKLİDİR, önce
      // toplam gelirden düşülür. Kalan tutar üzerinde asistan(lar)ın hedef
      // yüzdeleri hesaplanır.
      const denenenOdeme = Math.round(sinifGelir * asistanPct);
      asistanAd = egitmen.ad;
      if (egitmen2 && asistan2Pct > 0) {
        // İkinci eğitmen de kendi yüzdesi kadar sabit bir pay istiyor — o da
        // asistan1 kadar önceliklidir, biri diğerinin önüne geçmez. Kalan
        // tutar ikisinin istediği toplamı karşılamıyorsa, ORANLI olarak
        // (istedikleri tutarlar oranında) bölüşülür.
        const denenenOdeme2 = Math.round(sinifGelir * asistan2Pct);
        const toplamIstenilen = denenenOdeme + denenenOdeme2;
        if (toplamIstenilen <= kalanKiraSonrasi) {
          asistanOdeme = denenenOdeme;
          asistan2Odeme = denenenOdeme2;
        } else if (toplamIstenilen > 0) {
          asistanOdeme = Math.round(kalanKiraSonrasi * (denenenOdeme / toplamIstenilen));
          asistan2Odeme = kalanKiraSonrasi - asistanOdeme;
        }
        asistan2Ad = egitmen2.ad;
        basEgitmenKar = kalanKiraSonrasi - asistanOdeme - asistan2Odeme;
      } else {
        asistanOdeme = Math.min(denenenOdeme, kalanKiraSonrasi);
        basEgitmenKar = kalanKiraSonrasi - asistanOdeme;
      }
    } else {
      // Baş eğitmen veya eğitmen atanmamış — kalan tutarın tamamı önce onun
      // (ya da sahipsizse "stüdyo"nun) kârı sayılır; ikinci eğitmen (varsa)
      // buradan sabit yüzdesi kadar pay alır, kalanı baş eğitmen alır.
      basEgitmenKar = kalanKiraSonrasi;
      if (egitmen2 && asistan2Pct > 0) {
        const kalanIkinciIcin = Math.max(0, basEgitmenKar);
        const denenenOdeme2 = Math.round(sinifGelir * asistan2Pct);
        asistan2Odeme = Math.min(denenenOdeme2, kalanIkinciIcin);
        asistan2Ad = egitmen2.ad;
        basEgitmenKar -= asistan2Odeme;
      }
    }
    karPaylari = [
      {
        egitmenId: egitmen && egitmen.basEgitmen ? egitmen.id : null,
        ad: egitmen && egitmen.basEgitmen ? egitmen.ad : null,
        tutar: basEgitmenKar
      }
    ];
  }

  return {
    si,
    egitmen,
    egitmen2,
    sinifGelir,
    iade: sinifIadeEtkisiDonem(si, donemIdx),
    kira,
    pratikPay,
    bolunenPay,
    bolunenKalemler,
    asistanOdeme,
    asistanAd,
    asistanPct: si.asistanPct || 0,
    asistan2Odeme,
    asistan2Ad,
    asistan2Pct: si.asistan2Pct || 0,
    ikiBasEgitmen,
    karPaylari,
    basEgitmenKar: basEgitmenKar,
    donemIdx,
    donemAralik
  };
}

// O ay ÖDEME GÜNÜ gelen (dönem bitişinin ertesi günü o ayda olan) asistan dönem ödemeleri toplamı
/** @param {Sinif} si @param {Ay} ay @param {number} aktifSay @returns {{ a1: number, a2: number }} */
export function sinifAsistanOdemeleriAyda(si, ay, aktifSay) {
  const eg1 = S.egitmenler.find(e => e.id === si.egitmenId),
    eg2 = S.egitmenler.find(e => e.id === si.egitmen2Id);
  if (!((eg1 && !eg1.basEgitmen) || (eg2 && !eg2.basEgitmen && (si.asistan2Pct || 0) > 0))) return { a1: 0, a2: 0 };
  const [y, m] = ay.split('-').map(Number);
  const ds = /** @param {Date} x */ x =>
    x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  const i0 = Math.max(0, egDonemIndex(si, ds(new Date(y, m - 1, 1))) - 1),
    i1 = egDonemIndex(si, ds(new Date(y, m, 0))) + 1;
  let a1 = 0,
    a2 = 0;
  for (let idx = i0; idx <= i1; idx++) {
    const ar = egDonemAraligi(si, idx);
    const og = new Date(ar.bitis);
    og.setDate(og.getDate() + 1);
    if (ds(og).slice(0, 7) !== ay) continue;
    let d;
    try {
      d = sinifDonemPayHesapla(si, idx, aktifSay);
    } catch (e) {
      continue;
    }
    if (!d) continue;
    a1 += d.asistanOdeme;
    a2 += d.asistan2Odeme;
  }
  return { a1, a2 };
}
