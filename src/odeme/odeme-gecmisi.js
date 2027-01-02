import { S } from '../cekirdek/durum.js';
import { formatDate, formatDateTamYil } from '../cekirdek/tarih.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { odemelerIadeToplami } from '../hesap/iade.js';
import { ogDonemNoG } from '../hesap/ogrenci-donemleri.js';
import { ogSiOd } from '../hesap/sinif-donemleri.js';
import { odTutarMetni } from './odeme-formu.js';
import { ogTasinmisMi } from '../ogrenci/sinif-degistirme.js';
import { openModal } from '../ortak/pencere.js';
import { waHtmlEsc } from '../ortak/metin.js';

// Geçmiş/paket ekranı başlık standardı: öğrenci adı (en çok 2 satır) + altında sınıf/konu adı (en çok 2 satır)
/** @param {string} ad @param {string} alt */
export function odemeDetayBaslik(ad, alt) {
  const tt = document.getElementById('m-odeme-detay-title');
  if (!tt) return;
  tt.style.whiteSpace = '';
  tt.style.overflow = '';
  tt.style.fontSize = '';
  tt.innerHTML = '<span class="odt-ad"></span>' + (alt ? '<span class="odt-sinif"></span>' : '');
  const a = tt.querySelector('.odt-ad');
  a.textContent = ad;
  a.title = ad;
  if (alt) {
    const e = tt.querySelector('.odt-sinif');
    e.textContent = alt;
    e.title = alt;
  }
}
/** @param {string} ogId @param {string} siId */
export function openOdemeDetay(ogId, siId) {
  const og = S.ogrenciler.find(o => o.id === ogId),
    si = S.siniflar.find(s => s.id === siId);
  const list = ogSiOd(ogId, siId).sort((a, b) => (b.olusturma || 0) - (a.olusturma || 0));
  odemeDetayBaslik(og ? (og.ad + ' ' + (og.soyad || '')).trim() : '', si ? si.ad : '');
  const el = document.getElementById('m-odeme-detay-content');
  const tl = (/** @type {number | undefined} */ n) => (Number(n) || 0).toLocaleString(LC()) + ' ₺',
    yontemAd = { nakit: '💵 Nakit', kart: '💳 Kart', havale: '🏦 Havale/EFT' };
  const AY = [
    'Ocak',
    'Şubat',
    'Mart',
    'Nisan',
    'Mayıs',
    'Haziran',
    'Temmuz',
    'Ağustos',
    'Eylül',
    'Ekim',
    'Kasım',
    'Aralık'
  ];
  const net = list.reduce((t, o) => t + (o.tutar || 0), 0) - odemelerIadeToplami(list);
  const sonTarih = list
    .map(o => o.tarih || '')
    .sort()
    .pop();
  const _ilkOdId = (
    [...list].sort((x, y) => (x.tarih || '').localeCompare(y.tarih || ''))[0] || /** @type {Partial<Odeme>} */ ({})
  ).id;
  const ozet =
    '<div class="odg-ozet"><div><div class="odg-et">Toplam ödenen</div><div class="odg-buyuk">' +
    tl(net) +
    '</div></div><div style="text-align:right;"><div class="odg-et">' +
    list.length +
    ' ödeme</div><div class="odg-kucuk">Son: ' +
    (sonTarih ? formatDateTamYil(sonTarih) : '—') +
    '</div></div></div>';
  let _zcAy = '';
  const _sirali = [...list].sort(
    (a, b) => (b.tarih || '').localeCompare(a.tarih || '') || (b.olusturma || 0) - (a.olusturma || 0)
  );
  el.innerHTML =
    ozet +
    '<div class="zc odz">' +
    _sirali
      .map(od => {
        const _sonrasiYok = !list.some(
          x => x.id !== od.id && ((x.olusturma || 0) > (od.olusturma || 0) || (x.tarih || '') > (od.tarih || ''))
        );
        const tasima =
          _sonrasiYok &&
          (((od.not || '').indexOf('Sınıf değişikliği') >= 0 && si && (od.not || '').indexOf('→ ' + si.ad) >= 0) ||
            (od.id === _ilkOdId && ogTasinmisMi(ogId, siId)));
        const dn =
          od.aylar && od.aylar.length
            ? [...new Set(od.aylar.map(a => ogDonemNoG(a, ogId, siId)))]
                .map(x => '<span class="gk-donem">' + x + '</span>')
                .join('')
            : '';
        const dObj = od.tarih ? new Date(od.tarih + 'T00:00:00') : null;
        let _ayBas = '';
        const _ayk = String(od.tarih || '').slice(0, 7);
        if (dObj && !isNaN(dObj) && _ayk !== _zcAy) {
          _zcAy = _ayk;
          _ayBas = '<div class="zc-ay">' + dObj.toLocaleDateString(LC(), { month: 'long', year: 'numeric' }) + '</div>';
        }
        const renk = od.iade ? 'var(--amber)' : 'var(--green)',
          ikon = od.iade ? '↩' : '💳';
        return (
          _ayBas +
          '<div class="zc-olay">' +
          '<div style="width:26px;height:26px;border-radius:50%;background:' +
          renk +
          '22;color:' +
          renk +
          ';display:flex;align-items:center;justify-content:center;font-size:13px;flex-shrink:0;">' +
          ikon +
          '</div>' +
          '<div class="gk-orta" style="flex:1;min-width:0;"><div class="gk-tutar" style="color:' +
          renk +
          '">' +
          odTutarMetni(od) +
          '</div>' +
          '<div class="gk-meta"><span>' +
          (yontemAd[od.yontem] || od.yontem || '—') +
          '</span>' +
          dn +
          '</div>' +
          (od.iade
            ? '<div class="gk-iade">↩ ' +
              L3('İade', 'Refund', 'Возврат') +
              ': −' +
              tl(od.iade.tutar) +
              ' · ' +
              od.iade.ders +
              ' ' +
              t('ders') +
              ' · ' +
              formatDate(od.iade.tarih) +
              '</div>'
            : '') +
          (od.not ? '<div class="gk-not">' + waHtmlEsc(od.not) + '</div>' : '') +
          (tasima
            ? '<button class="btn btn-sm btn-ghost gk-tas" onclick="tasimaBilgiAc(\'' +
              od.id +
              '\')">ℹ ' +
              L3('Taşıma bilgisi', 'Transfer info', 'Информация о переносе') +
              '</button>'
            : '') +
          '<div style="font-size:11px;color:var(--text3);margin-top:3px;">' +
          formatDateTamYil(od.tarih) +
          '</div>' +
          '</div>' +
          '<button class="btn btn-ghost gk-duz" aria-label="Düzenle" title="Düzenle" onclick="closeModal(\'m-odeme-detay\');openOdemeModal(\'' +
          ogId +
          "','" +
          siId +
          "','" +
          od.id +
          '\')">✎</button>' +
          '</div>'
        );
      })
      .join('') +
    '</div>';
  openModal('m-odeme-detay');
}
