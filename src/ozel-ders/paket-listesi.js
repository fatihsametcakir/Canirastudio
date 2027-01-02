// Öğrencinin özel ders paketleri penceresi
import { S } from '../cekirdek/durum.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { LC, t } from '../dil/ceviri.js';
import { ozelPaketAktifMi, ozelPaketEksikTutar, ozelPaketKalan, ozelPaketOdenen } from '../hesap/ozel-ders.js';
import { openOzelOdemeModal } from './paket-odemesi.js';
import { odemeDetayBaslik } from '../odeme/odeme-gecmisi.js';
import { openModal } from '../ortak/pencere.js';
import { fmtSaat } from '../ortak/metin.js';
import { formatDateTamYil } from '../cekirdek/tarih.js';

// Ödemeler > Özel Dersler > Ödeme Al: ödemesi eksik tek paket varsa doğrudan onun ödeme ekranı, birden fazlaysa paket seçtirmek için paket listesi
/** @param {string} ogId */
export function ozelOdemeAl(ogId) {
  const paketler = S.ozelPaketler
    .filter(p => p.ogrenciId === ogId)
    .sort((a, b) => (b.olusturma || 0) - (a.olusturma || 0));
  if (!paketler.length) {
    showToast(t('henuz_paket_yok'), 'error');
    return;
  }
  const eksikli = paketler.filter(p => ozelPaketEksikTutar(p) > 0);
  const aday = eksikli.length ? eksikli : paketler.filter(ozelPaketAktifMi);
  if (aday.length === 1) {
    openOzelOdemeModal(aday[0].id);
    return;
  }
  if (!aday.length && paketler.length === 1) {
    openOzelOdemeModal(paketler[0].id);
    return;
  }
  ozelPaketleriAc(ogId); // hangi pakete ödeme alınacağı seçilsin
}
/** @param {string} ogId */
export function ozelPaketleriAc(ogId) {
  const og = S.ogrenciler.find(o => o.id === ogId);
  odemeDetayBaslik(og ? (og.ad + ' ' + (og.soyad || '')).trim() : '', t('ozel_dersler'));
  const el = document.getElementById('m-odeme-detay-content');
  /** @param {OzelPaket} p */
  const sira = p => (ozelPaketKalan(p) <= 0.0001 ? 2 : (Number(p.yapilanSaat) || 0) > 0 ? 0 : 1);
  const liste = S.ozelPaketler
    .filter(p => p.ogrenciId === ogId)
    .sort((a, b) => sira(a) - sira(b) || (b.olusturma || 0) - (a.olusturma || 0));
  if (!liste.length) {
    el.innerHTML =
      '<div class="empty"><div class="empty-icon">◎</div><div class="empty-text">' +
      t('henuz_paket_yok') +
      '</div></div>';
    openModal('m-odeme-detay');
    return;
  }
  let _zcAy = '';
  const _sirali = [...liste].sort(
    (a, b) => (b.tarih || '').localeCompare(a.tarih || '') || (b.olusturma || 0) - (a.olusturma || 0)
  );
  el.innerHTML =
    '<div class="zc odz">' +
    _sirali
      .map(p => {
        const od = ozelPaketOdenen(p),
          ek = ozelPaketEksikTutar(p),
          tp = Number(p.tutar) || 0;
        const kalan = Math.round(ozelPaketKalan(p) * 10) / 10,
          bitti = kalan <= 0.0001;
        const renk = bitti ? 'var(--text2)' : kalan <= 1 ? 'var(--amber)' : 'var(--cyan)';
        const dObj = p.tarih ? new Date(p.tarih + 'T00:00:00') : null;
        let _ayBas = '';
        const _ayk = String(p.tarih || '').slice(0, 7);
        if (dObj && !isNaN(dObj) && _ayk !== _zcAy) {
          _zcAy = _ayk;
          _ayBas = '<div class="zc-ay">' + dObj.toLocaleDateString(LC(), { month: 'long', year: 'numeric' }) + '</div>';
        }
        return (
          _ayBas +
          '<div class="zc-olay">' +
          '<div style="width:26px;height:26px;border-radius:50%;background:' +
          renk +
          '22;color:' +
          renk +
          ';display:flex;align-items:center;justify-content:center;font-size:13px;flex-shrink:0;">🎓</div>' +
          '<div class="gk-orta" style="flex:1;min-width:0;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;"><div class="gk-tutar tek-satir-sigdir" style="min-width:0;font-size:17px;">' +
          fmtSaat(Number(p.toplamSaat) || 0) +
          ' ' +
          t('saatlik_paket') +
          '</div>' +
          '<span class="badge ' +
          (bitti ? 'badge-gray' : kalan <= 1 ? 'badge-amber' : 'badge-cyan') +
          '" style="flex-shrink:0;">' +
          (bitti ? t('tamamlandi') : fmtSaat(kalan) + ' ' + t('saat_kaldi')) +
          '</span></div>' +
          '<div class="gk-meta"><span class="gk-donem">' +
          fmtSaat(Number(p.yapilanSaat) || 0) +
          '/' +
          fmtSaat(Number(p.toplamSaat) || 0) +
          ' ' +
          t('saat_yapildi') +
          '</span></div>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;">' +
          '<div><span style="color:var(--green);font-size:14px;font-weight:600;white-space:nowrap;">' +
          od.toLocaleString(LC()) +
          ' / ' +
          tp.toLocaleString(LC()) +
          ' ₺</span>' +
          (ek > 0
            ? '<div style="font-size:11px;color:var(--accent);font-weight:600;">' +
              t('kalan_tl').replace('{n}', ek.toLocaleString(LC())) +
              '</div>'
            : '<div style="font-size:11px;color:var(--green);">' + t('odendi') + '</div>') +
          '</div>' +
          '<button class="btn btn-sm gk-ode" style="background:var(--greenbg);color:var(--green);border:1px solid #34d39950;flex-shrink:0;" onclick="closeModal(\'m-odeme-detay\');openOzelOdemeModal(\'' +
          p.id +
          '\')">💰 Ödemeler</button></div>' +
          '<div style="font-size:11px;color:var(--text3);margin-top:4px;">' +
          formatDateTamYil(p.tarih) +
          '</div>' +
          '</div></div>'
        );
      })
      .join('') +
    '</div>';
  openModal('m-odeme-detay');
}
