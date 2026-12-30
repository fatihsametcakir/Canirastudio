import { S, S_RAW } from '../cekirdek/durum.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3, t } from '../dil/ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { bugunTarihDe } from '../hesap/ders-saati.js';
import { manuelKuralEkle } from '../hesap/ogrenci-donemleri.js';
import { ogrenciOlayEkle } from '../ogrenci/ogrenci-gecmisi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { bitisKisa } from '../ortak/kalan-ders-metni.js';
import { confirm_ } from '../ortak/pencere.js';
import { renderAll, setSyncing } from '../uygulama/veri-akisi.js';
import { veriKontrolAc } from '../yonetim/veri-kontrolu.js';
import { YAZMA_RED_MESAJ, yazabilir } from '../yonetim/yetkiler.js';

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
// Öğrenci geçmişinde manuel dersler: kayıtlı olaylar + yalnızca sınıf kaydında duran eski girişler (veri yazmaz)
/** @param {GecmisOlay} g */
function manuelOlay(g) {
  if (g.manuel) return g.manuel;
  const m = g.olay === 'hak_degisti' && /^([+-]?\d+) ders hakkı \(manuel\)/.exec(g.ozet || '');
  return m ? { tur: +m[1] > 0 ? 'ekle' : 'cikar', adet: +m[1] } : null;
}
/** @param {string} ogId */
export function manuelGecmisTopla(ogId, olaylar) {
  const ham = (typeof S_RAW !== 'undefined' && S_RAW && S_RAW.siniflar) || [],
    sl = [...S.siniflar, ...ham.filter(x => !S.siniflar.some(y => y.id === x.id))];
  const kl = [];
  sl.forEach(si => {
    const k = (si.kayitlar || []).find(x => x.ogrenciId === ogId);
    if (k) kl.push([si, k]);
  });
  const log = olaylar.filter(g => {
      const m = manuelOlay(g);
      return m && (m.tur === 'ekle' || m.tur === 'cikar');
    }),
    kul = new Set(),
    ek = [];
  kl.forEach(([si, k]) =>
    (k.manuelGecmis || []).forEach(e => {
      if (!e.adet || e.tur === 'kullanildi') return;
      const z = e.zaman || 0,
        b = log.find(
          g =>
            !kul.has(g) &&
            manuelOlay(g).adet === e.adet &&
            (z ? Math.abs((g.olusturma || 0) - z) < 120000 : g.tarih === e.tarih)
        );
      if (b) {
        kul.add(b);
        return;
      }
      const t = e.tarih || (z ? bugunTarihDe(new Date(z)) : '');
      if (!t) return;
      // giriş anındaki sınıf: kayıtta yazılıysa o; değilse girişten sonra bu sınıfa taşındıysa taşınmadan önceki sınıf
      let _sid = e.sinifId || si.id,
        _sad = e.sinifAdi || si.ad;
      if (!e.sinifId) {
        const _za = z || new Date(t + 'T12:00:00').getTime();
        if (olaylar.some(g => g.olay === 'giris' && g.sinifId === si.id && (g.olusturma || 0) > _za)) {
          const c = olaylar
            .filter(g => g.olay === 'cikis' && g.sinifId && (g.olusturma || 0) > _za)
            .sort((a, b) => a.olusturma - b.olusturma)[0];
          if (c) {
            _sid = c.sinifId;
            _sad = c.sinifAdi || _sad;
          }
        }
      }
      ek.push({
        ogrenciId: ogId,
        sinifId: _sid,
        sinifAdi: _sad,
        olay: 'hak_degisti',
        tarih: t,
        olusturma: z || null,
        kullanici: e.ekleyen || null,
        manuel: { tur: e.adet > 0 ? 'ekle' : 'cikar', adet: e.adet }
      });
    })
  );
  const hepsi = [...log, ...ek],
    top = kl.reduce((n, x) => n + Math.max(0, x[1].manuelHak || 0), 0);
  const kulT = kl.reduce(
    (n, x) => n + (x[1].manuelGecmis || []).reduce((a, e) => a + (e.tur === 'kullanildi' ? -(e.adet || 0) : 0), 0),
    0
  );
  const cikan = kulT + olaylar.reduce((n, g) => n + (g.manuel && g.manuel.tur === 'sil' ? g.manuel.adet : 0), 0);
  const kayitsiz = Math.max(0, top - Math.max(0, hepsi.reduce((n, g) => n + manuelOlay(g).adet, 0) - cikan));
  const sinif = {};
  hepsi.forEach(g => {
    const c = g.sinifId || g.sinifAdi || '?';
    const o = (sinif[c] = sinif[c] || { ad: '', n: 0 });
    const si = sl.find(x => x.id === g.sinifId);
    o.ad = (si && si.ad) || g.sinifAdi || '?';
    o.n += manuelOlay(g).adet;
  });
  return {
    ek,
    kayitsiz,
    kayitsizSinif: kl
      .filter(x => x[1].manuelHak > 0)
      .map(x => x[0].ad)
      .join(', '),
    siniflar: Object.keys(sinif)
      .map(c => sinif[c])
      .filter(x => x.n > 0)
  };
}
/** @param {GecmisOlay} g */
export function manuelOlayMetin(g) {
  const m = manuelOlay(g);
  if (!m) return null;
  const n = Math.abs(m.adet);
  if (m.tur === 'tasi')
    return {
      ikon: '⇄',
      renk: 'var(--purple)',
      baslik: L3('Manuel Ders Taşındı: ', 'Manual Lessons Moved: ', 'Ручные уроки перенесены: ') + n,
      alt: (m.eskiSinif || '?') + ' → ' + (g.sinifAdi || '?')
    };
  if (m.tur === 'sil')
    return {
      ikon: '−',
      renk: 'var(--accent)',
      baslik:
        L3('Sınıftan Çıktı, Manuel Ders: ', 'Left Class, Manual Lessons: ', 'Выход из группы, ручные уроки: ') + n,
      alt: ''
    };
  return {
    ikon: m.adet > 0 ? '＋' : '−',
    renk: m.adet > 0 ? 'var(--green)' : 'var(--accent)',
    baslik:
      (m.adet > 0
        ? L3('Manuel Ders Eklendi: +', 'Manual Lesson Added: +', 'Ручной урок добавлен: +')
        : L3('Manuel Ders Düşüldü: −', 'Manual Lesson Removed: −', 'Ручной урок снят: −')) + n,
    alt:
      m.once != null && m.sonra != null
        ? L3('Toplam manuel: ', 'Total manual: ', 'Всего вручную: ') + m.once + ' → ' + m.sonra
        : ''
  };
}
