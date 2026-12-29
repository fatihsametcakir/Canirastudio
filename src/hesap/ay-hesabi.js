import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { ayKey } from '../cekirdek/tarih.js';
import {
  BOL_YENI_BASLANGIC,
  bolunmusPay,
  ekGiderBolunurAyda,
  ozelKiraBolunurMu,
  pratikBolunurMu,
  pratikCmtPay
} from './gider-bolusumu.js';
import { sinifAyPayHesapla } from './hak-edis.js';
import { ozelStudyoKiraTarihte, pratikCumartesiSayisi, pratikKiraAyToplami } from './kira.js';
import { ozelGelirKalemleri, ozelKomisyonPayToplam } from './ozel-ders.js';
import { ayBilgiHazirla, sinifAsistanOdemeleriAyda } from './sinif-geliri.js';
import { ekGelirAyToplami } from '../parametre/ek-gelirler.js';
import { ekGiderAyToplami } from '../parametre/ek-giderler.js';

// Bir takvim ayının tüm gelir/gider tablosu — Ana Sayfa, Aylık Gelir, Gider Raporu, Trend hep bunu kullanır
/** @param {Ay} ay @param {SinifAyBilgisi[]} [bilgi] @returns {AySonucu} */
export function ayHesapla(ay, bilgi) {
  bilgi = bilgi || ayBilgiHazirla();
  const simdi = simdikiZaman();
  const curAy = ayKey(simdi.getFullYear(), simdi.getMonth() + 1);
  const ayBas = ay + '-01';
  const gelecek = ay > curAy;
  const aktifSay = S.siniflar.filter(s => (s.durum || 'aktif') !== 'pasif').length;
  const kayit = bilgi.map(b => ({
    b,
    n: Math.round((b.n[ay] && b.n[ay].toplam) || 0),
    hak: Math.round((b.h[ay] && b.h[ay].toplam) || 0),
    as: sinifAsistanOdemeleriAyda(b.si, ay, aktifSay)
  }));
  const dahil = kayit.filter(x => {
    if (x.n !== 0 || x.as.a1 + x.as.a2 > 0) return true;
    return (x.b.si.durum || 'aktif') !== 'pasif' && x.b.ilk && x.b.ilk <= curAy && x.b.ilk <= ay; // çalışan sınıfın kirası, tahsilat olmasa da işler
  });
  const pratikToplam = dahil.length ? pratikKiraAyToplami(ayBas) : 0;
  const taban = dahil.length ? Math.floor(pratikToplam / dahil.length) : 0,
    artan = dahil.length ? pratikToplam - taban * dahil.length : 0;
  const [_ay_y, _ay_m] = ay.split('-').map(Number);
  const aBas = new Date(_ay_y, _ay_m - 1, 1),
    aBit = new Date(_ay_y, _ay_m, 0);
  const yeniMantik = ay >= BOL_YENI_BASLANGIC.slice(0, 7);
  const ozelKalemler = ozelGelirKalemleri().filter(p => p.tarih && p.tarih.slice(0, 7) === ay);
  const ozelGelir = ozelKalemler.reduce((s, p) => s + (p.tutar || 0), 0);
  const ozelIlk = ozelGelirKalemleri().reduce(
    (mm, p) => (p.tarih && (!mm || p.tarih.slice(0, 7) < mm) ? p.tarih.slice(0, 7) : mm),
    /** @type {Ay | null} */ (null)
  );
  const ozelStudyoKira =
    ozelGelir > 0 || (ozelIlk && ozelIlk <= curAy && ozelIlk <= ay) ? ozelStudyoKiraTarihte(ayBas) : 0;
  const _ek = ekGiderAyToplami(ay);
  const _eg = ekGelirAyToplami(ay);
  /** @type {Kalem[]} */
  const bolKalemler = []; // sınıflara bölünecek kalemler (aylık tutar)
  if (yeniMantik) {
    if (ozelStudyoKira > 0 && ozelKiraBolunurMu(ayBas))
      bolKalemler.push({ ad: 'Özel ders stüdyo kirası', tutar: ozelStudyoKira });
    _ek.liste.forEach(x => {
      if (x.tutar > 0 && ekGiderBolunurAyda(x.id, ay)) bolKalemler.push({ ad: x.ad, tutar: x.tutar });
    });
  }
  const pratikBol = yeniMantik && pratikToplam > 0 && pratikBolunurMu(ayBas);
  const siniflar = dahil.map((x, i) => {
    const si_ = x.b.si;
    let pp = yeniMantik ? 0 : taban + (i < artan ? 1 : 0);
    if (pratikBol) pp = pratikCmtPay(si_, aBas, aBit, pratikToplam / pratikCumartesiSayisi(aBas, aBit));
    /** @type {Kalem[]} */
    const kal = [];
    bolKalemler.forEach(k => {
      const v = bolunmusPay(si_, aBas, aBit, k.tutar);
      if (v) kal.push({ ad: k.ad, tutar: v });
    });
    const d = sinifAyPayHesapla(
      si_,
      ay,
      x.n,
      pp,
      gelecek,
      x.as,
      kal.reduce((s, k) => s + k.tutar, 0)
    );
    d.bolunenKalemler = kal;
    d.kalemler = (x.b.n[ay] && x.b.n[ay].kalemler) || [];
    d.hakedis = Math.round((x.b.h[ay] && x.b.h[ay].toplam) || 0);
    return d;
  });
  const hakedisGrup = bilgi.reduce((s, b) => s + Math.round((b.h[ay] && b.h[ay].toplam) || 0), 0);
  const ozelKom = ozelKomisyonPayToplam(ay);
  const grupGelir = siniflar.reduce((s, d) => s + d.sinifGelir, 0);
  const kira = siniflar.reduce((s, d) => s + d.kira, 0);
  const pratik = pratikToplam; // bölünen + bölünmeyen toplam pratik kirası
  const asistan = siniflar.reduce((s, d) => s + d.asistanOdeme + d.asistan2Odeme, 0);
  const toplamGelir = grupGelir + ozelGelir + _eg.toplam;
  const toplamGider = kira + pratik + asistan + ozelKom + ozelStudyoKira + _ek.toplam;
  return {
    ay,
    gelecek,
    siniflar,
    grupGelir,
    ozelGelir,
    toplamGelir,
    hakedis: hakedisGrup + ozelGelir,
    kira,
    pratik,
    asistan,
    ozelKom,
    ozelStudyoKira,
    ek: _ek.liste,
    ekToplam: _ek.toplam,
    ekGelir: _eg.liste,
    ekGelirToplam: _eg.toplam,
    toplamGider,
    net: toplamGelir - toplamGider
  };
}
