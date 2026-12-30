import { kisiAdi } from '../yonetim/kisi-adi.js';
import { S } from '../cekirdek/durum.js';
import { kayitEkle } from '../cekirdek/havuz.js';
import { AUTH } from '../cekirdek/oturum.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { db } from '../cekirdek/veritabani.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { openModal } from '../ortak/pencere.js';
import { odemeSatirSigdir } from '../ortak/sigdirma.js';
import { waHtmlEsc } from '../ortak/metin.js';

// Sınıf geçmişi günlüğü — ad/gün/saat/eğitmen/ücret/pasife-alma değişikliklerini tarihiyle tutar
/** @param {string} sinifId @param {string} olay */
export async function sinifOlayEkle(sinifId, olay, eskiDeger, yeniDeger, ek) {
  try {
    const yeniKayit = {
      sinifId,
      olay,
      eskiDeger: eskiDeger ?? null,
      yeniDeger: yeniDeger ?? null,
      tarih: bugunTarih(),
      olusturma: Date.now(),
      kullanici: (typeof AUTH !== 'undefined' && AUTH && AUTH.email) || null,
      ...(ek || {})
    };
    const result = await db.collection('sinifGecmisi').add(yeniKayit);
    kayitEkle('sinifGecmisi', { ...yeniKayit, id: result.id });
  } catch (e) {
    /* günlük tutulamazsa sessizce geç, ana işlemi engellemez */
  }
}
/** @param {string} sinifId */
export function openSinifGecmisi(sinifId) {
  const si = S.siniflar.find(s => s.id === sinifId);
  if (!si) return;
  document.getElementById('m-sinif-gecmisi-title').textContent = '📜 ' + si.ad + ' — ' + t('gecmis');
  setTimeout(() => {
    try {
      odemeSatirSigdir();
    } catch (e) {}
  }, 0);
  const olaylar = S.sinifGecmisi
    .filter(g => g.sinifId === sinifId)
    .sort((a, b) => b.tarih.localeCompare(a.tarih) || (b.olusturma || 0) - (a.olusturma || 0));
  const el = document.getElementById('sinif-gecmisi-content');
  if (!olaylar.length) {
    el.innerHTML =
      '<div class="empty" style="padding:28px 0;"><div class="empty-text">' + t('gecmis_kaydi_yok') + '</div></div>';
    openModal('m-sinif-gecmisi');
    return;
  }
  const olayBilgi = {
    ad_degisti: { ikon: '✎', renk: 'var(--cyan)', metin: t('olay_ad_degisti') },
    seviye_degisti: {
      ikon: '📊',
      renk: 'var(--cyan)',
      metin: L3('Sınıf seviyesi değişti', 'Class level changed', 'Уровень группы изменён')
    },
    gun_degisti: { ikon: '📅', renk: 'var(--cyan)', metin: t('olay_gun_degisti') },
    donem_kayma: {
      ikon: '📅',
      renk: 'var(--purple)',
      metin: L3(
        'Yeni gündeki ilk ders (eğitmen dönemi)',
        'First lesson on the new day (instructor period)',
        'Первый урок в новый день (период педагога)'
      )
    },
    saat_degisti: { ikon: '🕐', renk: 'var(--cyan)', metin: t('olay_saat_degisti') },
    egitmen_degisti: { ikon: '👤', renk: 'var(--purple)', metin: t('olay_egitmen_degisti') },
    kira_degisti: { ikon: '₺', renk: 'var(--amber)', metin: t('olay_kira_degisti') },
    paket_ucreti_degisti: { ikon: '₺', renk: 'var(--amber)', metin: t('olay_paket_ucreti_degisti') },
    tekders_ucreti_degisti: { ikon: '₺', renk: 'var(--amber)', metin: t('olay_tekders_ucreti_degisti') },
    sinif_pasif: { ikon: '🔒', renk: 'var(--accent)', metin: t('olay_sinif_pasif') },
    sinif_aktif: { ikon: '✓', renk: 'var(--green)', metin: t('olay_sinif_aktif') },
    sinif_birlesti: { ikon: '🔗', renk: 'var(--purple)', metin: t('olay_sinif_birlesti') },
    ders_iptal: { ikon: '🚫', renk: 'var(--amber)', metin: t('olay_ders_iptal') },
    telafi: { ikon: '⏱', renk: 'var(--green)', metin: L3('Telafi dersi', 'Make-up lesson', 'Отработка') }
  };
  let _zcAy = '';
  el.innerHTML =
    '<div class="zc">' +
    olaylar
      .map(g => {
        const bilgi = olayBilgi[g.olay] || { ikon: '•', renk: 'var(--text3)', metin: g.olay };
        const dObj = new Date(g.tarih + 'T00:00:00');
        let _ayBas = '';
        const _ayk = String(g.tarih || '').slice(0, 7);
        if (_ayk !== _zcAy) {
          _zcAy = _ayk;
          _ayBas = '<div class="zc-ay">' + dObj.toLocaleDateString(LC(), { month: 'long', year: 'numeric' }) + '</div>';
        }
        const degisimVar = g.eskiDeger != null && g.yeniDeger != null;
        return `${_ayBas}<div class="zc-olay">
      <div style="width:26px;height:26px;border-radius:50%;background:${bilgi.renk}22;color:${bilgi.renk};display:flex;align-items:center;justify-content:center;font-size:13px;flex-shrink:0;">${bilgi.ikon}</div>
      <div style="flex:1;min-width:0;">
        <div style="font-size:14px;font-weight:500;color:${bilgi.renk};">${bilgi.metin}</div>
        ${degisimVar ? `<div style="font-size:12px;color:var(--text2);margin-top:2px;">${g.eskiDeger} → ${g.yeniDeger}</div>` : ''}
        ${g.gunler ? `<div style="font-size:12px;color:var(--text2);margin-top:2px;">${L3('Ders günü', 'Class day', 'День занятия')}: <span>${g.gunler.eski}</span> → <span>${g.gunler.yeni}</span></div>` : ''}
        ${g.ozet ? `<div style="font-size:12px;color:var(--text2);margin-top:2px;">${waHtmlEsc(g.ozet)}</div>` : ''}
        ${g.talepEden ? `<div style="font-size:11px;color:var(--text3);margin-top:2px;">${t('onay_isteyen')}: ${waHtmlEsc(kisiAdi(g.talepEden))}${g.onaylayan ? ' · ' + t('onay_onaylayan') + ': ' + waHtmlEsc(kisiAdi(g.onaylayan)) : ''}</div>` : ''}
        <div style="font-size:11px;color:var(--text3);margin-top:1px;">${dObj.toLocaleDateString(LC(), { day: 'numeric', month: 'long', year: 'numeric' })}${g.olusturma ? ' · ' + new Date(g.olusturma).toLocaleTimeString(LC(), { hour: '2-digit', minute: '2-digit' }) : ''}${g.kullanici ? ' · 👤 ' + waHtmlEsc(kisiAdi(g.kullanici)) : ''}</div>
      </div>
    </div>`;
      })
      .join('') +
    '</div>';
  openModal('m-sinif-gecmisi');
}
