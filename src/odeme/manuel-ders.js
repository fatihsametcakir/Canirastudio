import { S } from '../cekirdek/durum.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3, t } from '../dil/ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { manuelKuralEkle } from '../hesap/ogrenci-donemleri.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { bitisKisa } from '../ortak/kalan-ders-metni.js';
import { confirm_ } from '../ortak/pencere.js';
import { renderAll, setSyncing } from '../cekirdek/cizim.js';
import { veriKontrolAc } from '../yonetim/veri-kontrolu.js';
import { YAZMA_RED_MESAJ, yazabilir } from '../cekirdek/yetki.js';
import { ogrenciOlayEkle } from '../ogrenci/olay-kaydi.js';

// Kalan manuel dersleri aynı sayıda HEDİYE derse çevirir. Önce bellekte dener: hak ya da bitiş değişiyorsa hiçbir şey yazmaz.
/** @param {string} siId @param {string} ogId */
export function manuelHediyePlan(siId, ogId) {
  const si = S.siniflar.find(x => x.id === siId),
    k = si && (si.kayitlar || []).find(x => x.ogrenciId === ogId);
  if (!k) return null;
  const once = /** @type {HakSonucu} */ (hesaplaKayit(ogId, siId)),
    n = once && /** @type {number} */ (once.manuel) > 0 ? once.manuel : 0;
  if (!n) return null;
  const kayitlar = si.kayitlar.map(x =>
    x !== k
      ? x
      : {
          ...x,
          manuelHak: (x.manuelHak || 0) - n,
          manuelGecmis: [
            ...(x.manuelGecmis || []),
            { tur: 'hediyeye_cevrildi', adet: -n, tarih: bugunTarih(), zaman: Date.now() }
          ]
        }
  );
  const eskiK = si.kayitlar,
    eskiO = S.odemeler;
  let /** @type {any} */ od, sonra;
  try {
    si.kayitlar = kayitlar;
    od = {
      ogrenciId: ogId,
      sinifId: siId,
      tutar: 0,
      hediye: true,
      tarih: bugunTarih(),
      yontem: 'nakit',
      odTip: 'tekders',
      aylar: [],
      dersSayisiOzel: n,
      not: L3('Manuel dersten çevrildi', 'Converted from manual lessons', 'Из ручных уроков'),
      olusturma: Date.now(),
      tip: 'grup',
      zincirDevam: true
    };
    manuelKuralEkle(od);
    S.odemeler = [...eskiO, { .../** @type {Odeme} */ (od), id: '_dene' }];
    sonra = hesaplaKayit(ogId, siId);
  } finally {
    si.kayitlar = eskiK;
    S.odemeler = eskiO;
  }
  return {
    si,
    k,
    n,
    once,
    sonra,
    kayitlar,
    od,
    uygun:
      !!sonra &&
      sonra.hak === once.hak &&
      sonra.bitisTarih === once.bitisTarih &&
      !(/** @type {number} */ (sonra.manuel) > 0)
  };
}
/** @param {string} siId @param {string} ogId */
export function manuelHediyeyeCevir(siId, ogId) {
  if (!yazabilir('sinif')) {
    showToast(YAZMA_RED_MESAJ, 'error');
    return;
  }
  const p = manuelHediyePlan(siId, ogId);
  if (!p) return;
  if (!p.uygun) {
    showToast(
      L3(
        'Çevrilmedi: ders hakkı değişirdi.',
        'Not converted: lessons would change.',
        'Не изменено: число уроков изменилось бы.'
      ),
      'error'
    );
    return;
  }
  const o = S.ogrenciler.find(x => x.id === ogId);
  confirm_(
    L3('Hediyeye Çevrilsin mi?', 'Convert To Gift?', 'Сделать подарком?'),
    (o ? o.ad + ' ' + (o.soyad || '') : '').trim() +
      ' · ' +
      p.si.ad +
      '\n' +
      p.n +
      ' ' +
      L3(
        'manuel ders → hediye ders. Toplam değişmez: ',
        'manual → gift lessons. Total stays: ',
        'ручных → подарочных. Всего без изменений: '
      ) +
      /** @type {HakSonucu} */ (p.once).hak +
      ' ' +
      t('ders') +
      ' · ' +
      bitisKisa(/** @type {HakSonucu} */ (p.once).bitisTarih),
    async () => {
      const q = manuelHediyePlan(siId, ogId);
      if (!q || !q.uygun) return;
      setSyncing(true);
      try {
        await db.collection('siniflar').doc(siId).update({ kayitlar: q.kayitlar });
        let r;
        try {
          r = await db.collection('odemeler').add(q.od);
        } catch (e) {
          await db.collection('siniflar').doc(siId).update({ kayitlar: q.si.kayitlar });
          throw e;
        }
        q.si.kayitlar = q.kayitlar;
        S.odemeler.push({ .../** @type {Odeme} */ (q.od), id: r.id });
        await ogrenciOlayEkle(ogId, siId, q.si.ad, 'hak_degisti', null, null, {
          ozet: q.n + ' manuel ders hediye derse çevrildi',
          manuel: { tur: 'cikar', adet: -q.n, once: q.k.manuelHak || 0, sonra: (q.k.manuelHak || 0) - q.n }
        });
        _poll('siniflar');
        _poll('odemeler');
        renderAll();
        showToast(L3('Hediyeye çevrildi ✓', 'Converted to gift ✓', 'Сделано подарком ✓'), 'success');
      } catch (e) {
        showToast(L3('Çevrilemedi: ', 'Not converted: ', 'Не удалось: ') + e.message, 'error');
      }
      setSyncing(false);
      veriKontrolAc();
    }
  );
}
// Bir öğrencinin bir sınıftaki TÜM paket ödemelerine paketTipi:true işler —
// kayıt sınıftan kaldırılmadan ÖNCE çağrılmalı. Böylece kayıt silindikten
// sonra bile hesaplaOdemeDersTarihleri/sinifGelirDonemProrated bu öğrencinin
// (o ana kadar) GERÇEKTEN KAZANILMIŞ hakedişini eğitmenin raporunda saymaya
// devam eder — "sınıftan çıkarınca eğitmenin hakedişi kaybolmasın" kuralı.
/** @param {string} ogId @param {string} siId */
export async function paketOdemeleriniIsaretle(ogId, siId) {
  const dokunulacaklar = S.odemeler.filter(o => o.ogrenciId === ogId && o.sinifId === siId && !o.paketTipi);
  for (const od of dokunulacaklar) {
    try {
      await db.collection('odemeler').doc(od.id).update({ paketTipi: true });
      const idx = S.odemeler.findIndex(o => o.id === od.id);
      if (idx >= 0) S.odemeler[idx] = { ...S.odemeler[idx], paketTipi: true };
    } catch (e) {
      /* işaretleme başarısız olursa ana işlemi engellemez */
    }
  }
}
