// Pasife almada kalan derslerin listesi ve metni
import { S } from '../cekirdek/durum.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { L3, LC, t } from '../dil/ceviri.js';

/* Pasife alma anındaki dersler: açık sınıflardaki paket kayıtları, +N / −N (0 olanlar yok) */
/** @param {string} ogId */
export function pasifHakListe(ogId) {
  /** @type {any[]} */ const r = [];
  S.siniflar.forEach(si => {
    if ((si.durum || 'aktif') === 'pasif') return;
    const k = (si.kayitlar || []).find(x => x.ogrenciId === ogId);
    if (!k || k.tip !== 'paket') return;
    const h = hesaplaKayit(ogId, si.id);
    if (!h) return;
    const v = h.hak > 0 ? h.hak : -(h.borc || 0);
    if (v) r.push({ sinifId: si.id, ad: si.ad || '', v });
  });
  return r;
}
/** @param {number} v */
export function pasifHakSayi(v) {
  return (v > 0 ? '+' : '−') + Math.abs(v);
}
/** @param {{ ad: string, sinifId: string, v: number }[]} l */
export function pasifSifirMetni(l) {
  // onay penceresindeki not
  if (!l.length) return '';
  return (
    L3('Ders hakları sıfırlanacaktır: ', 'Lessons will be reset to 0: ', 'Уроки будут обнулены: ') +
    l.map(x => x.ad + ' ' + pasifHakSayi(x.v) + ' ' + t('ders')).join(' · ') +
    '.'
  );
}
/** @param {GecmisOlay} g */
export function pasifOlayMetin(g) {
  // geçmiş satırı
  const p = g.olay === 'pasif' && g.pasifHak;
  if (!p) return null;
  const l = p.liste || [],
    s = l.length === 1 ? pasifHakSayi(l[0].v) : '';
  const arti = l.some((/** @type {{ ad: string, sinifId: string, v: number }} */ x) => x.v > 0),
    iade =
      p.iade > 0
        ? L3('İade yapıldı: ', 'Refunded: ', 'Возврат: ') + Number(p.iade).toLocaleString(LC()) + ' ₺'
        : arti
          ? L3('İade yapılmadı', 'No refund', 'Без возврата') +
            (p.hakedis
              ? ' · ' +
                L3(
                  Number(p.hakedis).toLocaleString(LC()) + ' ₺ hak edişe yazıldı',
                  Number(p.hakedis).toLocaleString(LC()) + ' ₺ credited to instructor',
                  Number(p.hakedis).toLocaleString(LC()) + ' ₺ засчитано педагогу'
                )
              : '')
          : '';
  return {
    ikon: '✕',
    renk: 'var(--accent)',
    baslik: s
      ? L3(s + ' Dersi Varken Pasife Alındı', 'Deactivated With ' + s + ' Lessons', 'Отключён с уроками: ' + s)
      : t('olay_genel_pasif'),
    alt: [
      l
        .map(
          (/** @type {{ ad: string, sinifId: string, v: number }} */ x) =>
            x.ad + (s ? '' : ' ' + pasifHakSayi(x.v) + ' ' + t('ders'))
        )
        .join(' · '),
      iade,
      l.length ? L3('Dersler sıfırlandı', 'Lessons reset', 'Уроки обнулены') : '',
      g.ozet || ''
    ]
      .filter(Boolean)
      .join(' · ')
  };
}
