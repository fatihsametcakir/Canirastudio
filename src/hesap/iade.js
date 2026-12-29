import { hesaplaKayit } from './ders-hakki.js';
import { dersSiniri } from './ders-saati.js';
import { hesaplaOdemeDersTarihleri } from './odeme-ders-tarihleri.js';
import { S } from '../cekirdek/durum.js';

/** @param {Odeme[]} liste @returns {number} */
export function odemelerIadeToplami(liste) {
  return liste.reduce((s, o) => s + ((o.iade && o.iade.tutar) || 0), 0);
}
// ── İADE VE PASİFE ALMA ────────────────────────────────────────────────
// Öğrenci paketi bitmeden ayrılırsa (pasife alınırsa) kalan ders hakkı için
// iade hesaplanır: ödeme tutarı ÷ o ödemenin kapsadığı ders sayısı × kalan ders.
// Her sınıf ve her ödeme ayrı hesaplanır. "Kalan" = bugün ve sonrasındaki
// dersler (hesaplaKayit'teki "kalan ders" ile aynı tanım). Sadece paket kayıtlar.
/**
 * @param {string} ogId
 * @returns {{ siniflar: IadeSinifi[], digerler: { si: Sinif, hak: number, manuel: number }[], toplam: number }}
 */
export function ogrenciIadeHesapla(ogId) {
  /** @type {IadeSinifi[]} */
  const siniflar = [];
  /** @type {{ si: Sinif, hak: number, manuel: number }[]} */
  const digerler = []; // ödemesi alınmış kalan dersi olmayan ama (manuel) hakkı sürenler: iade yok
  let toplam = 0;
  S.siniflar.forEach(si => {
    const k = (si.kayitlar || []).find(x => x.ogrenciId === ogId);
    if (!k || k.tip !== 'paket') return;
    const bugunStr = dersSiniri(si); // saati gelmiş ders yapılmıştır, iadeye girmez
    const hk = hesaplaKayit(ogId, si.id); // toplam hak manuel hakkı da içerir (diğer ekranlarla aynı)
    /** @type {IadeKalemi[]} */
    const kalemler = [];
    hesaplaOdemeDersTarihleri(ogId, si.id).forEach(({ od, tarihler, dusum }) => {
      if (!tarihler.length) return;
      const _top = tarihler.length + (dusum ? dusum.length : 0);
      const kalan = tarihler.filter(t => t >= bugunStr).length;
      if (!kalan) return;
      const dersBasi = (od.tutar || 0) / _top;
      // Tüm dersler kalmışsa yuvarlama farkı çıkmasın diye ödemenin tamamı iade edilir
      const tutar = kalan === _top ? od.tutar || 0 : Math.round(dersBasi * kalan);
      kalemler.push({
        odemeId: od.id,
        odemeTarih: od.tarih,
        odemeTutar: od.tutar || 0,
        toplamDers: _top,
        kalanDers: kalan,
        dersBasi,
        tutar
      });
    });
    if (!kalemler.length) {
      if (hk && hk.hak > 0) digerler.push({ si, hak: hk.hak, manuel: hk.manuel || 0 });
      return;
    }
    const sTutar = kalemler.reduce((s, x) => s + x.tutar, 0);
    const sKalan = kalemler.reduce((s, x) => s + x.kalanDers, 0);
    siniflar.push({
      si,
      kalemler,
      kalanDers: sKalan,
      tutar: sTutar,
      toplamHak: hk ? hk.hak : sKalan,
      manuel: hk ? hk.manuel || 0 : k.manuelHak || 0
    });
    toplam += sTutar;
  });
  return { siniflar, digerler, toplam };
}
