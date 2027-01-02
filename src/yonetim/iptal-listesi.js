import { kisiAdi } from './kisi-adi.js';
import { NEDEN, esc, tl } from './silme-kilidi-metin.js';
import { S } from '../cekirdek/durum.js';
import { formatDate } from '../cekirdek/tarih.js';
import { L3 } from '../dil/ceviri.js';
import { dersOzet } from '../ozel-ders/ders-durumu.js';

/* ═══ İptal edilenler listelerde kalır ═══ */
const TURAD = () => ({
  odeme: L3('Ödeme', 'Payment', 'Платёж'),
  ozel_odeme: L3('Özel Ders Ödemesi', 'Private Lesson Payment', 'Платёж за частные уроки'),
  ozel_paket: L3('Özel Ders Paketi', 'Private Lesson Package', 'Пакет частных уроков'),
  ozel_ders: L3('Özel Ders', 'Private Lesson', 'Частный урок')
});
/** @param {Function} suz */
export function iptalListeHtml(suz) {
  const L = (S.ogrenciGecmisi || [])
    .filter(g => g.iptal && suz(g, g.iptal))
    .sort((a, b) => (b.olusturma || 0) - (a.olusturma || 0));
  return L.length
    ? '<div class="ipt-bas">' +
        L3('İptal Edilenler', 'Cancelled', 'Отменённые') +
        ' · ' +
        L.length +
        '</div>' +
        L.map(g => {
          const i = g.iptal,
            v = i.veri || {},
            si = v.sinifId && S.siniflar.find(x => x.id === v.sinifId);
          return (
            '<div class="ipt-satir"><div class="ipt-ust"><s>' +
            (i.tur === 'ozel_ders' ? esc(dersOzet(v)) : tl(v.tutar)) +
            '</s><span class="ipt-hap">' +
            L3('İptal Edildi', 'Cancelled', 'Отменён') +
            '</span></div><div>' +
            [TURAD()[i.tur], si && si.ad, i.tur !== 'ozel_ders' && v.tarih && formatDate(v.tarih)]
              .filter(Boolean)
              .map(esc)
              .join(' · ') +
            '</div>' +
            (i.neden ? '<div>' + NEDEN() + ': ' + esc(i.neden) + '</div>' : '') +
            '<div>' +
            esc(formatDate(g.tarih)) +
            (g.kullanici ? ' · ' + esc(kisiAdi(g.kullanici)) : '') +
            '</div></div>'
          );
        }).join('')
    : '';
}
