import { kisiAdi } from '../yonetim/kisi-adi.js';
import { S } from '../cekirdek/durum.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { openModal } from '../ortak/pencere.js';
import { odemeSatirSigdir } from '../ortak/sigdirma.js';
import { farkSatiri } from '../ortak/fark-satiri.js';
import { manuelGecmisTopla, manuelOlayMetin } from '../odeme/manuel-metni.js';
import { waHtmlEsc } from '../ortak/metin.js';
import { pasifOlayMetin } from './pasif-metni.js';
import { donmaOlayAlt } from './dondurma-metni.js';

/** @param {string} ogId */
export function openOgrenciGecmisi(ogId) {
  const og = S.ogrenciler.find(o => o.id === ogId);
  if (!og) return;
  document.getElementById('m-ogrenci-gecmisi-title').textContent =
    '📜 ' + og.ad + ' ' + (og.soyad || '') + ' — ' + t('gecmis');
  setTimeout(() => {
    try {
      odemeSatirSigdir();
    } catch (e) {}
  }, 0);
  let olaylar = S.ogrenciGecmisi.filter(g => g.ogrenciId === ogId);
  const _mn = manuelGecmisTopla(ogId, olaylar);
  olaylar = [...olaylar, ..._mn.ek].sort(
    (a, b) => b.tarih.localeCompare(a.tarih) || (b.olusturma || 0) - (a.olusturma || 0)
  );
  const el = document.getElementById('ogrenci-gecmisi-content');
  if (!olaylar.length && !_mn.kayitsiz) {
    el.innerHTML =
      '<div class="empty" style="padding:28px 0;"><div class="empty-text">' + t('gecmis_kaydi_yok') + '</div></div>';
    openModal('m-ogrenci-gecmisi');
    return;
  }
  const olayBilgi = {
    ogrenci_eklendi: { ikon: '🆕', renk: 'var(--green)', metin: t('olay_ogrenci_eklendi') },
    giris: { ikon: '➕', renk: 'var(--green)', metin: t('olay_giris') },
    cikis: { ikon: '➖', renk: 'var(--accent)', metin: t('olay_cikis') },
    dondur: { ikon: '🥶', renk: 'var(--amber)', metin: t('olay_dondur') },
    coz: { ikon: '▶', renk: 'var(--cyan)', metin: t('olay_coz') },
    aktif: { ikon: '✓', renk: 'var(--green)', metin: t('olay_genel_aktif') },
    pasif: { ikon: '✕', renk: 'var(--accent)', metin: t('olay_genel_pasif') },
    ad_degisti: { ikon: '✎', renk: 'var(--cyan)', metin: t('olay_ad_degisti_og') },
    soyad_degisti: { ikon: '✎', renk: 'var(--cyan)', metin: t('olay_soyad_degisti_og') },
    tel_degisti: { ikon: '📞', renk: 'var(--cyan)', metin: t('olay_tel_degisti') },
    cinsiyet_degisti: { ikon: '✎', renk: 'var(--purple)', metin: t('olay_cinsiyet_degisti') },
    sifre_gecici: {
      ikon: '🔑',
      renk: 'var(--amber)',
      metin: L3('Geçici Şifre Verildi', 'Temporary Password Set', 'Выдан временный пароль')
    },
    uye_turu_degisti: {
      ikon: '✎',
      renk: 'var(--purple)',
      metin: L3('Üye türü değişti', 'Member type changed', 'Тип участника изменён')
    },
    odeme_eklendi: { ikon: '💳', renk: 'var(--green)', metin: t('olay_odeme_eklendi') },
    odeme_duzenlendi: { ikon: '✎', renk: 'var(--amber)', metin: t('olay_odeme_duzenlendi') },
    odeme_silindi: { ikon: '🗑', renk: 'var(--accent)', metin: t('olay_odeme_silindi') },
    odeme_iptal: {
      ikon: '✕',
      renk: 'var(--accent)',
      metin: L3('Ödeme iptal edildi', 'Payment cancelled', 'Платёж отменён')
    },
    ozel_odeme_iptal: {
      ikon: '✕',
      renk: 'var(--accent)',
      metin: L3('Özel ders ödemesi iptal edildi', 'Private lesson payment cancelled', 'Платёж за частные уроки отменён')
    },
    ozel_paket_iptal: {
      ikon: '✕',
      renk: 'var(--accent)',
      metin: L3('Özel ders paketi iptal edildi', 'Private lesson package cancelled', 'Пакет частных уроков отменён')
    },
    ozel_ders_iptal: {
      ikon: '✕',
      renk: 'var(--accent)',
      metin: L3('Yapılmayan özel ders iptal edildi', 'Missed private lesson cancelled', 'Несостоявшийся урок отменён')
    },
    bilgi_yildizlandi: {
      ikon: '✱',
      renk: 'var(--text2)',
      metin: L3('Bilgiler yıldızlandı', 'Details masked', 'Данные скрыты')
    },
    odeme_talep_red: { ikon: '⛔', renk: 'var(--text2)', metin: t('olay_odeme_red') },
    odeme_iade: { ikon: '↩', renk: 'var(--amber)', metin: t('olay_odeme_iade') },
    ozel_paket_silindi: { ikon: '🗑', renk: 'var(--accent)', metin: t('olay_ozel_paket_silindi') },
    ozel_paket_duzenlendi: {
      ikon: '✎',
      renk: 'var(--amber)',
      metin: L3('Özel ders paketi düzenlendi', 'Private lesson package edited', 'Пакет частных уроков изменён')
    },
    ozel_paket_esitlendi: { ikon: '⚖', renk: 'var(--cyan)', metin: t('olay_ozel_paket_esitlendi') },
    ozel_odeme_eklendi: { ikon: '💳', renk: 'var(--green)', metin: t('olay_ozel_odeme_eklendi') },
    ozel_odeme_duzenlendi: { ikon: '✎', renk: 'var(--amber)', metin: t('olay_ozel_odeme_duzenlendi') },
    ozel_odeme_silindi: { ikon: '🗑', renk: 'var(--accent)', metin: t('olay_ozel_odeme_silindi') },
    hak_degisti: { ikon: '±', renk: 'var(--cyan)', metin: t('olay_hak_degisti') },
    ozel_ders_silindi: { ikon: '🗑', renk: 'var(--accent)', metin: t('olay_ozel_ders_silindi') }
  };
  let _zcAy = '';
  /** @param {string} ad @param {number} n */
  const _mnSatir = (ad, n) =>
    '<div style="display:flex;justify-content:space-between;gap:10px;font-size:13px;color:var(--text2);margin-top:4px;"><span style="min-width:0;overflow-wrap:anywhere;">' +
    ad +
    '</span><b style="color:var(--text);flex-shrink:0;">' +
    n +
    '</b></div>';
  const _mnKart =
    _mn.siniflar.length || _mn.kayitsiz
      ? '<div class="og-manuel-ozet" style="border:1px solid var(--border2);border-left:4px solid var(--purple);border-radius:var(--radius-sm);background:var(--surface2);padding:8px 12px;margin:8px 0 10px;"><div style="font-size:13px;font-weight:600;color:var(--text);">' +
        L3('Verilen Manuel Dersler', 'Manual Lessons Given', 'Выданные ручные уроки') +
        '</div>' +
        _mn.siniflar.map(x => _mnSatir(waHtmlEsc(x.ad), x.n)).join('') +
        (_mn.kayitsiz
          ? _mnSatir(
              waHtmlEsc(_mn.kayitsizSinif) +
                ' · ' +
                L3('giriş tarihi ve kişisi kayıtlı değil', 'date and user not recorded', 'дата и автор не записаны'),
              _mn.kayitsiz
            )
          : '') +
        '</div>'
      : '';
  el.innerHTML =
    _mnKart +
    '<div class="zc">' +
    olaylar
      .map(g => {
        const _mo = g.dusum
          ? {
              ikon: '−',
              renk: 'var(--accent)',
              baslik: L3('Ders Düşüldü: −', 'Lessons Removed: −', 'Уроки списаны: −') + g.dusum.adet,
              alt:
                L3('Kalan ders: ', 'Lessons left: ', 'Осталось уроков: ') +
                g.dusum.once +
                ' → ' +
                g.dusum.sonra +
                (g.dusum.hediye
                  ? ' · ' +
                    (g.dusum.paket ? g.dusum.paket + ' ' + L3('paket', 'paid', 'платных') + ' + ' : '') +
                    g.dusum.hediye +
                    ' ' +
                    L3('hediye', 'gift', 'подарочных')
                  : '') +
                (g.dusum.neden ? ' · ' + L3('Neden', 'Reason', 'Причина') + ': ' + g.dusum.neden : '')
            }
          : g.olay === 'aktif_hak'
            ? {
                ikon: '⚠',
                renk: 'var(--amber)',
                baslik: L3(
                  (g.aktifHak < 0 ? '−' + -g.aktifHak : '+' + g.aktifHak) + ' Ders Hakkıyla Aktif Edildi',
                  'Activated With ' + (g.aktifHak < 0 ? '−' + -g.aktifHak : '+' + g.aktifHak) + ' Lessons',
                  'Активирован с уроками: ' + (g.aktifHak < 0 ? '−' + -g.aktifHak : '+' + g.aktifHak)
                ),
                alt: ''
              }
            : pasifOlayMetin(g) || manuelOlayMetin(g);
        const bilgi = _mo
          ? { ikon: _mo.ikon, renk: _mo.renk, metin: _mo.baslik }
          : olayBilgi[g.olay] || { ikon: '•', renk: 'var(--text3)', metin: g.olay };
        if (_mo) g = { ...g, ozet: _mo.alt };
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
        <div style="font-size:14px;font-weight:500;color:${bilgi.renk};">${bilgi.metin}${g.sinifAdi ? ' · ' + g.sinifAdi : ''}</div>
        ${degisimVar ? `<div style="font-size:12px;color:var(--text2);margin-top:2px;">${g.eskiDeger} → ${g.yeniDeger}</div>` : ''}
        ${donmaOlayAlt(g) ? `<div style="font-size:12px;color:var(--text2);margin-top:2px;">${donmaOlayAlt(g)}</div>` : ''}
        ${g.ozet ? `<div style="font-size:12px;color:var(--text2);margin-top:2px;">${waHtmlEsc(g.ozet)}</div>` : ''}
        ${Array.isArray(g.detay) ? g.detay.map(d => `<div style="font-size:12px;color:var(--text2);margin-top:2px;overflow-wrap:anywhere;">${farkSatiri(d.ad, d.eski, d.yeni)}</div>`).join('') : ''}
        ${g.talepEden ? `<div style="font-size:11px;color:var(--text3);margin-top:2px;">${t('onay_isteyen')}: ${waHtmlEsc(kisiAdi(g.talepEden))}${g.onaylayan ? ' · ' + t('onay_onaylayan') + ': ' + waHtmlEsc(kisiAdi(g.onaylayan)) : ''}</div>` : ''}
        <div style="font-size:11px;color:var(--text3);margin-top:1px;">${dObj.toLocaleDateString(LC(), { day: 'numeric', month: 'long', year: 'numeric' })}${g.olusturma ? ' · ' + new Date(g.olusturma).toLocaleTimeString(LC(), { hour: '2-digit', minute: '2-digit' }) : ''}${g.kullanici ? ' · 👤 ' + waHtmlEsc(kisiAdi(g.kullanici)) : ''}</div>
      </div>
    </div>`;
      })
      .join('') +
    '</div>';
  openModal('m-ogrenci-gecmisi');
}
