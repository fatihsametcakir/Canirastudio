// Paket saati ile düşülen derslerin karşılaştırılması (yalnız liste)
import { S } from '../cekirdek/durum.js';
import { yonetimSayfaAc } from '../yonetim/yonetim-gezinme.js';
import { openRaporSayfa } from '../ortak/tam-sayfa.js';
import { L3, LANG } from '../dil/ceviri.js';
import { waHtmlEsc } from '../ortak/metin.js';
import { formatDateTamYil } from '../cekirdek/tarih.js';

// Paketlerin kayıtlı "yapılan saat"i ile düşülmüş derslerin toplamını karşılaştırır.
// Kayıtlı saat dersler toplamından FAZLAYSA (çift düşme) tek tek sorup düzeltir.
// Özel paket saatleri denetimi: kayıtlı "yapılan saat" ile takvimde düşülmüş derslerin toplamı arasındaki FARKI olan TÜM paketleri
// tek ekranda listeler (yalnızca gösterir; düzeltme/seçim yok).
function ozelSaatFarklari() {
  const dusulen = {};
  S.ozelSeanslar
    .filter(x => x.dusuldu)
    .forEach(x => {
      if (Array.isArray(x.dusumler))
        x.dusumler.forEach(d => {
          dusulen[d.paketId] = (dusulen[d.paketId] || 0) + (Number(d.saat) || 0);
        });
      else if (x.paketId) dusulen[x.paketId] = (dusulen[x.paketId] || 0) + (Number(x.sure) || 1);
    });
  return S.ozelPaketler
    .map(p => {
      const b = Math.round((dusulen[p.id] || 0) * 100) / 100,
        k = Math.round((Number(p.yapilanSaat) || 0) * 100) / 100;
      return { p, kayitli: k, dusulen: b, fark: Math.round((k - b) * 100) / 100 };
    })
    .filter(x => x.dusulen > 0 && Math.abs(x.fark) > 0.01)
    .sort((a, b) => Math.abs(b.fark) - Math.abs(a.fark));
}
export function ozelSaatDenetimi() {
  yonetimSayfaAc(() => openRaporSayfa('ozel-saat', 'ozel_saat_baslik', renderOzelSaatDenetim));
}
export function renderOzelSaatDenetim() {
  const el = document.getElementById('ozel-saat-content');
  if (!el) return;
  const sy = v => String(Math.round(v * 100) / 100).replace('.', LANG === 'tr' || LANG === 'ru' ? ',' : '.');
  const liste = ozelSaatFarklari();
  if (!liste.length) {
    el.innerHTML =
      '<div class="empty" style="padding:28px 0;"><div class="empty-icon">✓</div><div class="empty-text">' +
      L3(
        'Tüm paketlerde kayıtlı saat, düşülen derslerle uyumlu.',
        'All packages match: recorded hours equal the lessons deducted.',
        'Во всех пакетах записанные часы совпадают со списанными занятиями.'
      ) +
      '</div></div>';
    return;
  }
  const fazla = liste.filter(x => x.fark > 0).length,
    eksik = liste.length - fazla;
  const ozet = L3(
    liste.length +
      ' pakette fark var · ' +
      fazla +
      ' pakette kayıtlı saat fazla, ' +
      eksik +
      ' pakette eksik. Bu ekran yalnızca gösterir, hiçbir şeyi değiştirmez.',
    liste.length +
      ' packages differ · recorded hours too high in ' +
      fazla +
      ', too low in ' +
      eksik +
      '. This screen only displays; it changes nothing.',
    'Расхождения в ' +
      liste.length +
      ' пакетах · записано больше: ' +
      fazla +
      ', меньше: ' +
      eksik +
      '. Экран только показывает, ничего не меняет.'
  );
  /** @param {unknown} [renk] */
  const satir = (e, d, renk) =>
    '<div style="display:flex;justify-content:space-between;gap:10px;padding:5px 0;font-size:13px;"><span style="color:var(--text3);">' +
    e +
    '</span><span style="font-weight:600;' +
    (renk ? 'color:' + renk + ';' : '') +
    '">' +
    d +
    '</span></div>';
  el.innerHTML =
    '<div style="font-size:12px;color:var(--text3);line-height:1.5;">' +
    ozet +
    '</div>' +
    liste
      .map(x => {
        const p = x.p,
          og = S.ogrenciler.find(o => o.id === p.ogrenciId);
        const ad = og ? ((og.ad || '') + ' ' + (og.soyad || '')).trim() : '?';
        const eg = (p.egitmenIds || [])
          .map(id => {
            const e = S.egitmenler.find(z => z.id === id);
            return e ? e.ad : null;
          })
          .filter(Boolean)
          .join(' & ');
        const renk = x.fark > 0 ? 'var(--amber)' : 'var(--accent)';
        const farkM = (x.fark > 0 ? '+' : '−') + sy(Math.abs(x.fark)) + ' ' + L3('saat', 'h', 'ч');
        return (
          '<div class="card" style="padding:12px 14px;border-left:3px solid ' +
          renk +
          ';"><div style="font-size:15px;font-weight:700;">' +
          waHtmlEsc(ad) +
          '</div>' +
          '<div style="font-size:12px;color:var(--text3);margin:2px 0 6px;">' +
          L3(
            sy(Number(p.toplamSaat) || 0) + ' saatlik paket',
            sy(Number(p.toplamSaat) || 0) + '-hour package',
            'пакет на ' + sy(Number(p.toplamSaat) || 0) + ' ч'
          ) +
          ' · ' +
          formatDateTamYil(p.tarih) +
          (eg ? ' · ' + waHtmlEsc(eg) : '') +
          '</div>' +
          satir(
            L3('Kayıtlı yapılan', 'Recorded as done', 'Записано как проведено'),
            sy(x.kayitli) + ' ' + L3('saat', 'h', 'ч')
          ) +
          satir(
            L3('Düşülen derslerin toplamı', 'Sum of lessons deducted', 'Сумма списанных занятий'),
            sy(x.dusulen) + ' ' + L3('saat', 'h', 'ч')
          ) +
          satir(
            L3('Fark (kayıtlı − düşülen)', 'Difference (recorded − deducted)', 'Разница (записано − списано)'),
            farkM,
            renk
          ) +
          '</div>'
        );
      })
      .join('');
}
