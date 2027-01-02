import { S } from '../cekirdek/durum.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { bosCta } from '../ortak/metin.js';
import { RENK_BAR } from '../ortak/renkler.js';
import {
  DANS_SATIR,
  SINIF_DANS_FILTRE,
  ata_SINIF_DANS_FILTRE,
  dansAd,
  dansAdCevir,
  dansFiltreGoster,
  dansTuruId
} from './dans-turleri.js';
import {
  SINIF_SEVIYE_FILTRE,
  ata_SINIF_SEVIYE_FILTRE,
  seviyeAd,
  seviyeHap,
  seviyeSecici,
  seviyeUygun,
  sinifHaftaMetni
} from './sinif-seviyesi.js';
import { inlineKaldir } from '../ortak/masaustu.js';
import { sinifInlineGoster } from './masaustu-detayi.js';

// Sınıflar sekmesi gün filtresi (varsayılan: Hepsi — en sonda)
export let SINIF_GUN_FILTRE = 'hepsi';
export const SINIF_GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
function sinifGorunenGunler() {
  const hs = ['Cumartesi', 'Pazar'].filter(g => S.siniflar.some(x => x.gun === g && (x.durum || 'aktif') !== 'pasif'));
  return SINIF_GUNLER.slice(0, 5).concat(hs);
}
const SINIF_GUN_KISA = {
  tr: ['Pzt', 'Sal', 'Çar', 'Per', 'Cum'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  ru: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт']
};
export let SINIF_EGITMEN_FILTRE = 'hepsi';
/** @param {string} g */
export function setSinifGunFiltre(g) {
  SINIF_GUN_FILTRE = g;
  renderSiniflar();
}
/** @param {string} g */
export function setSinifEgitmenFiltre(g) {
  SINIF_EGITMEN_FILTRE = g;
  renderSiniflar();
}
/** @param {string | undefined} s */
export function saatSiraDegeri(s) {
  const m = String(s || '').match(/(\d{1,2})[:.](\d{2})/);
  return m ? +m[1] * 60 + +m[2] : 9999;
}
let SINIF_KAPALI_ACIK = false;
export function toggleSinifKapali() {
  SINIF_KAPALI_ACIK = !SINIF_KAPALI_ACIK;
  renderSiniflar();
}
export function renderSiniflar() {
  inlineKaldir('sinif-detay'); // masaüstünde açık detay listenin içindedir; çizimden önce çıkar, sonra yerine konur
  sinifListesiCiz();
  sinifInlineGoster();
}
function sinifListesiCiz() {
  const el = document.getElementById('sinif-list');
  const aramaEl = document.getElementById('si-arama');
  const arama = (aramaEl ? aramaEl.value : '').toLowerCase().trim();
  let liste = [...S.siniflar].sort((a, b) => {
    const gi = x => {
      const k = SINIF_GUNLER.indexOf(x.gun);
      return k < 0 ? 99 : k;
    };
    return gi(a) - gi(b) || saatSiraDegeri(a.saat) - saatSiraDegeri(b.saat) || a.ad.localeCompare(b.ad, 'tr');
  });
  if (arama)
    liste = liste.filter(
      s =>
        s.ad.toLowerCase().includes(arama) ||
        (s.kayitlar || []).some(k => {
          const o = S.ogrenciler.find(x => x.id === k.ogrenciId);
          return o && ((o.ad || '') + ' ' + (o.soyad || '')).toLowerCase().includes(arama);
        })
    );
  // Eğitmen ve gün seçim kutuları (gün sayıları: aktif sınıf adedi, arama + eğitmen filtresi uygulanmış)
  if (SINIF_EGITMEN_FILTRE !== 'hepsi' && !S.egitmenler.some(e => e.id === SINIF_EGITMEN_FILTRE))
    SINIF_EGITMEN_FILTRE = 'hepsi';
  if (SINIF_EGITMEN_FILTRE !== 'hepsi')
    liste = liste.filter(s => s.egitmenId === SINIF_EGITMEN_FILTRE || s.egitmen2Id === SINIF_EGITMEN_FILTRE);
  if (!(typeof dansFiltreGoster === 'function' && dansFiltreGoster())) ata_SINIF_DANS_FILTRE('hepsi');
  if (SINIF_DANS_FILTRE !== 'hepsi') liste = liste.filter(s => dansTuruId(s) === SINIF_DANS_FILTRE);
  if (SINIF_SEVIYE_FILTRE === 'yok' && !S.siniflar.some(x => !seviyeAd(x.seviye))) ata_SINIF_SEVIYE_FILTRE('hepsi');
  liste = liste.filter(seviyeUygun);
  const chipEl = document.getElementById('sinif-gun-chips');
  if (chipEl) {
    const aktifL = liste.filter(s => (s.durum || 'aktif') !== 'pasif');
    const stil =
      'flex:1 1 0;min-width:0;background:var(--surface2);color:var(--text);border:1.5px solid #d9ac52a6;border-radius:var(--radius-sm);padding:10px 10px;font-size:13px;font-family:inherit;';
    const egOps =
      '<option value="hepsi"' +
      (SINIF_EGITMEN_FILTRE === 'hepsi' ? ' selected' : '') +
      '>' +
      L3('Tüm eğitmenler', 'All instructors', 'Все преподаватели') +
      '</option>' +
      [...S.egitmenler]
        .sort((a, b) => (a.ad || '').localeCompare(b.ad || '', 'tr'))
        .map(e => `<option value="${e.id}"${SINIF_EGITMEN_FILTRE === e.id ? ' selected' : ''}>${e.ad}</option>`)
        .join('');
    const gunOps =
      '<option value="hepsi"' +
      (SINIF_GUN_FILTRE === 'hepsi' ? ' selected' : '') +
      '>' +
      L3('Tüm günler', 'All days', 'Все дни') +
      '</option>' +
      sinifGorunenGunler()
        .map(
          g =>
            `<option value="${g}"${SINIF_GUN_FILTRE === g ? ' selected' : ''}>${g} (${aktifL.filter(s => s.gun === g).length})</option>`
        )
        .join('');
    chipEl.innerHTML = `<select class="tema-sel" style="${stil}" onchange="setSinifEgitmenFiltre(this.value)" aria-label="Eğitmen">${egOps}</select><select class="tema-sel" style="${stil}" onchange="setSinifGunFiltre(this.value)" aria-label="Gün">${gunOps}</select>`;
  }
  if (SINIF_GUN_FILTRE !== 'hepsi') {
    liste = liste
      .filter(s => s.gun === SINIF_GUN_FILTRE)
      .sort((a, b) => saatSiraDegeri(a.saat) - saatSiraDegeri(b.saat) || a.ad.localeCompare(b.ad, 'tr'));
  }

  const aktifler = liste.filter(s => (s.durum || 'aktif') !== 'pasif');
  const pasifler = liste.filter(s => s.durum === 'pasif');

  if (!liste.length) {
    el.innerHTML =
      '<div class="empty"><div class="empty-icon">◈</div><div class="empty-text">' +
      (arama
        ? t('no_result')
        : SINIF_GUN_FILTRE !== 'hepsi'
          ? t('bu_gun_ders_yok')
          : SINIF_EGITMEN_FILTRE !== 'hepsi' || SINIF_DANS_FILTRE !== 'hepsi' || SINIF_SEVIYE_FILTRE !== 'hepsi'
            ? t('no_result')
            : t('empty_sinif')) +
      '</div>' +
      (!arama && SINIF_GUN_FILTRE === 'hepsi' && SINIF_EGITMEN_FILTRE === 'hepsi' && !S.siniflar.length
        ? bosCta('İlk sınıfı oluştur', 'openSinifModal()')
        : '') +
      '</div>';
    try {
      sinifUstDuzenle();
    } catch (e) {} /* o günde sınıf yoksa da gün/eğitmen satırı sabit kalır (açılır liste kalmasın) */
    return;
  }

  const sinifKart = si => {
    const origIdx = S.siniflar.indexOf(si);
    const pasif = si.durum === 'pasif';
    // Aynı öğrenci iki kez kayıtlıysa (tekrarlı kayıt) listede tek sayılır
    const kayitlar = (si.kayitlar || []).filter(
      (k, /** @type {number} */ i, a) => a.findIndex(x => x.ogrenciId === k.ogrenciId) === i
    );
    const aktifOgList = kayitlar
      .map(k => S.ogrenciler.find(o => o.id === k.ogrenciId))
      .filter(o => o && (o.durum || 'aktif') === 'aktif')
      .sort((a, b) => (a.ad + (a.soyad || '')).localeCompare(b.ad + (b.soyad || ''), 'tr'));
    const pasifOgList = kayitlar
      .map(k => S.ogrenciler.find(o => o.id === k.ogrenciId))
      .filter(o => o && o.durum === 'pasif');
    const aktifSayi = aktifOgList.length;
    const toplamSayi = aktifSayi + pasifOgList.length;
    const kadinSayi = aktifOgList.filter(o => (o.cinsiyet || 'k') === 'k').length;
    const erkekSayi = aktifOgList.filter(o => o.cinsiyet === 'e').length;
    const cinsBilgi = aktifSayi > 0 ? ` · ♀${kadinSayi} ♂${erkekSayi}` : '';
    const cinsBadge =
      aktifSayi > 0
        ? '<span class="cins-k">' +
          kadinSayi +
          ' ' +
          t('ot_kadin').toLocaleLowerCase(LC()) +
          '</span><span class="cins-tire">-</span><span class="cins-e">' +
          erkekSayi +
          ' ' +
          t('ot_erkek').toLocaleLowerCase(LC()) +
          '</span>'
        : '';
    const kayitBadge = toplamSayi > aktifSayi ? ' (' + toplamSayi + ' ' + t('kayitli') + ')' : '';
    const kartRenk = pasif ? 'var(--border2)' : RENK_BAR[origIdx % RENK_BAR.length];
    return `<div class="sinif-karti" onclick="openSinifDetay('${si.id}')" style="${pasif ? 'opacity:.55;' : ''}--card-color:${kartRenk};">
      <div class="sinif-karti-renk-bar" style="background:${kartRenk};${pasif ? '' : `box-shadow:0 0 8px ${kartRenk};`}"></div>
      ${seviyeHap(si)}<div class="sinif-karti-ust" style="padding:5px 12px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div style="min-width:0;flex:1;">
            <div style="display:flex;align-items:baseline;gap:6px;min-width:0;margin-right:-44px;"><div style="min-width:0;font-family:Inter,sans-serif;font-size:16px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${si.ad}${pasif ? ' <span style="font-size:11px;font-family:Inter,sans-serif;color:var(--text3);font-weight:400;">(' + t('kapali_kisa') + ')</span>' : ''}</div>${(h => (h ? '<span class="sinif-hafta" style="flex:none;margin-left:auto;font-size:12px;color:var(--text2);white-space:nowrap;">' + h + '</span>' : ''))(sinifHaftaMetni(si))}</div>
            <div style="font-size:11px;color:var(--text3);margin-top:1px;">${si.gun} · ${si.saat}</div>
          </div>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;">
          <span class="badge ${pasif ? 'badge-gray' : aktifSayi > 0 ? 'badge-green' : 'badge-gray'}" style="font-size:10px;">${aktifSayi} ${t('badge_aktif')}${cinsBadge}</span>
        </div>
      </div>
    </div>`;
  };

  let html = '';
  if (aktifler.length) html += aktifler.map(sinifKart).join('');

  if (pasifler.length) {
    // Kapalı sınıflar varsayılan olarak kapalı (katlanmış) gelir; başlığa dokununca açılır. Arama yapılıyorsa otomatik açık.
    const kapaliAcik = SINIF_KAPALI_ACIK || !!arama;
    html += `<div onclick="toggleSinifKapali()" style="margin-top:${aktifler.length ? '20' : '0'}px;margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;user-select:none;">
      <div style="font-size:11px;font-weight:600;color:var(--text3);text-transform:uppercase;letter-spacing:.08em;padding:0 2px;">${t('pasif_siniflar')} (${pasifler.length})</div>
      <span class="chev-btn" style="transition:transform .2s;transform:rotate(${kapaliAcik ? '90' : '0'}deg);">›</span>
    </div>`;
    if (kapaliAcik) html += pasifler.map(sinifKart).join('');
  }

  if (!html)
    html = '<div class="empty"><div class="empty-icon">◈</div><div class="empty-text">Sonuç bulunamadı</div></div>';
  else html = '<div class="og-gruplar-kutu">' + html + '</div>'; // sınıf listesi tek altın çerçevede (Öğrenciler ile aynı)
  el.innerHTML = html;
  try {
    sinifUstDuzenle();
  } catch (e) {}
}
function sinifUstDuzenle() {
  const el = document.getElementById('sinif-gun-chips');
  if (!el) return;
  const sels = el.querySelectorAll('select');
  if (sels.length < 2) return;
  const eg = sels[0];
  const KIS = {
    Pazartesi: 'Pzt',
    Salı: 'Sal',
    Çarşamba: 'Çar',
    Perşembe: 'Per',
    Cuma: 'Cum',
    Cumartesi: 'Cmt',
    Pazar: 'Paz'
  };
  let liste = S.siniflar.filter(x => (x.durum || 'aktif') !== 'pasif');
  if (SINIF_EGITMEN_FILTRE !== 'hepsi')
    liste = liste.filter(x => x.egitmenId === SINIF_EGITMEN_FILTRE || x.egitmen2Id === SINIF_EGITMEN_FILTRE);
  if (SINIF_DANS_FILTRE !== 'hepsi') liste = liste.filter(x => dansTuruId(x) === SINIF_DANS_FILTRE);
  liste = liste.filter(seviyeUygun);
  /** @param {string} g */
  const say = g => liste.filter(x => x.gun === g).length;
  const sonuc = document.querySelectorAll('#sinif-list .sinif-karti').length;
  const filtreli =
    SINIF_GUN_FILTRE !== 'hepsi' ||
    SINIF_EGITMEN_FILTRE !== 'hepsi' ||
    SINIF_DANS_FILTRE !== 'hepsi' ||
    SINIF_SEVIYE_FILTRE !== 'hepsi';
  /** @param {string} g @param {string} et @param {SayiYaziOlabilir} n */
  const chip = (g, et, n) =>
    '<button type="button" class="sg-chip' +
    (SINIF_GUN_FILTRE === g ? ' act' : '') +
    (n === 0 && g !== 'hepsi' ? ' bos' : '') +
    '" onclick="setSinifGunFiltre(\'' +
    g +
    '\')"><span>' +
    et +
    '</span><b>' +
    n +
    '</b></button>';
  const wrap = document.createElement('div');
  wrap.className = 'sg-kutu';
  const r1 = document.createElement('div');
  r1.className = 'sg-r1';
  eg.removeAttribute('style');
  eg.style.flex = '1 1 0';
  eg.style.minWidth = '0';
  if (SINIF_EGITMEN_FILTRE !== 'hepsi') eg.classList.add('og-durum-act');
  r1.appendChild(eg);
  r1.appendChild(seviyeSecici());
  const pill = document.createElement('div');
  pill.className = 'sg-sayac';
  pill.innerHTML =
    '<b>' +
    sonuc +
    '</b> ' +
    L3(
      'sınıf',
      sonuc === 1 ? 'class' : 'classes',
      sonuc % 10 === 1 && sonuc % 100 !== 11
        ? 'группа'
        : sonuc % 10 > 1 && sonuc % 10 < 5 && (sonuc % 100 < 12 || sonuc % 100 > 14)
          ? 'группы'
          : 'групп'
    );
  r1.appendChild(pill);
  const r2 = document.createElement('div');
  r2.className = 'sg-r2';
  r2.innerHTML =
    chip('hepsi', L3('Tümü', 'All', 'Все'), liste.length) +
    sinifGorunenGunler()
      .map(g => chip(g, KIS[g], say(g)))
      .join('');
  wrap.appendChild(r1);
  if (typeof DANS_SATIR === 'function') DANS_SATIR(wrap);
  wrap.appendChild(r2);
  if (filtreli) {
    const p = [];
    if (SINIF_GUN_FILTRE !== 'hepsi') p.push(SINIF_GUN_FILTRE);
    if (SINIF_EGITMEN_FILTRE !== 'hepsi') {
      const e = S.egitmenler.find(x => x.id === SINIF_EGITMEN_FILTRE);
      if (e) p.push(e.ad);
    }
    if (SINIF_DANS_FILTRE !== 'hepsi') p.push(dansAdCevir(dansAd(SINIF_DANS_FILTRE)));
    if (SINIF_SEVIYE_FILTRE !== 'hepsi')
      p.push(
        SINIF_SEVIYE_FILTRE === 'yok' ? L3('Seviyesi Boş', 'No Level Set', 'Без уровня') : seviyeAd(SINIF_SEVIYE_FILTRE)
      );
    const r3 = document.createElement('div');
    r3.className = 'sg-r3';
    r3.innerHTML =
      '<span>' +
      p.join(' · ') +
      ' → <b>' +
      sonuc +
      ' ' +
      L3(
        'sınıf',
        sonuc === 1 ? 'class' : 'classes',
        sonuc % 10 === 1 && sonuc % 100 !== 11
          ? 'группа'
          : sonuc % 10 > 1 && sonuc % 10 < 5 && (sonuc % 100 < 12 || sonuc % 100 > 14)
            ? 'группы'
            : 'групп'
      ) +
      "</b></span><button type=\"button\" class=\"btn btn-ghost btn-sm\" onclick=\"SINIF_GUN_FILTRE='hepsi';SINIF_EGITMEN_FILTRE='hepsi';SINIF_DANS_FILTRE='hepsi';SINIF_SEVIYE_FILTRE='hepsi';renderSiniflar()\">" +
      t('temizle_btn') +
      '</button>';
    wrap.appendChild(r3);
  }
  el.innerHTML = '';
  el.style.display = 'block';
  el.appendChild(wrap);
}
