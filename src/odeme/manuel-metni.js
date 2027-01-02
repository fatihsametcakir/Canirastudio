import { S, S_RAW } from '../cekirdek/durum.js';
import { L3, t } from '../dil/ceviri.js';
import { bugunTarihDe } from '../hesap/ders-saati.js';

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
  const log = olaylar.filter((/** @type {GecmisOlay} */ g) => {
      const m = manuelOlay(g);
      return m && (m.tur === 'ekle' || m.tur === 'cikar');
    }),
    kul = new Set(),
    ek = [];
  kl.forEach(([si, k]) =>
    (k.manuelGecmis || []).forEach((/** @type {ManuelKayit} */ e) => {
      if (!e.adet || e.tur === 'kullanildi') return;
      const z = e.zaman || 0,
        b = log.find(
          (/** @type {GecmisOlay} */ g) =>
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
        if (
          olaylar.some(
            (/** @type {GecmisOlay} */ g) => g.olay === 'giris' && g.sinifId === si.id && (g.olusturma || 0) > _za
          )
        ) {
          const c = olaylar
            .filter((/** @type {GecmisOlay} */ g) => g.olay === 'cikis' && g.sinifId && (g.olusturma || 0) > _za)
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
    (n, x) =>
      n +
      (x[1].manuelGecmis || []).reduce(
        (/** @type {number} */ a, /** @type {ManuelKayit} */ e) => a + (e.tur === 'kullanildi' ? -(e.adet || 0) : 0),
        0
      ),
    0
  );
  const cikan =
    kulT +
    olaylar.reduce(
      (/** @type {number} */ n, /** @type {GecmisOlay} */ g) =>
        n + (g.manuel && g.manuel.tur === 'sil' ? g.manuel.adet : 0),
      0
    );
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
