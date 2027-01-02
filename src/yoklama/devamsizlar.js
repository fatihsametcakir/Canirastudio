import { ogrenciAdet } from '../ortak/metin.js';
import { S } from '../cekirdek/durum.js';
import { t } from '../dil/ceviri.js';
import { sinifSonDersTarihleri } from '../hesap/sinif-gunleri.js';
import { RENK_BAR } from '../ortak/renkler.js';
import { waBtnPopup } from '../ortak/whatsapp-dugmesi.js';

// ── DEVAMSIZ ÖĞRENCİLER ──────────────────────────────────
function devamsizOgrencileriHesapla() {
  const grup2 = {},
    grup3 = {};
  S.siniflar
    .filter(si => (si.durum || 'aktif') !== 'pasif')
    .forEach(si => {
      const sonTarihler = sinifSonDersTarihleri(si, 3); // en yeniden eskiye [t1,t2,t3]
      if (sonTarihler.length < 2) return; // yeterli ders geçmişi yok
      const aktifOgList = /** @type {Ogrenci[]} */ (
        (si.kayitlar || [])
          .map(k => S.ogrenciler.find(o => o.id === k.ogrenciId))
          .filter(o => o && (o.durum || 'aktif') === 'aktif')
      );
      aktifOgList.forEach(og => {
        /** @param {Tarih} tarih */
        const geldiMi = tarih =>
          S.yoklamalar.some(y => y.sinifId === si.id && y.ogrenciId === og.id && y.tarih === tarih);
        const [t1, t2, t3] = sonTarihler;
        const son2Gelmedi = !geldiMi(t1) && !geldiMi(t2);
        if (!son2Gelmedi) return; // en az son 2 dersi kaçırmadıysa hiçbir listeye girmez
        const ucVeUzeri = t3 !== undefined && !geldiMi(t3);
        if (ucVeUzeri) {
          if (!grup3[si.id]) grup3[si.id] = { si, ogrenciler: [] };
          grup3[si.id].ogrenciler.push(og);
        } else {
          if (!grup2[si.id]) grup2[si.id] = { si, ogrenciler: [] };
          grup2[si.id].ogrenciler.push(og);
        }
      });
    });
  return { iki: Object.values(grup2), uc: Object.values(grup3) };
}
export let DEVAMSIZ_TAB = '2';
export let DEVAMSIZ_ACIK = new Set();
/** @param {string} tab */
export function devamsizTabSec(tab) {
  DEVAMSIZ_TAB = tab;
  document.getElementById('devamsiz-tab-2').classList.toggle('active', tab === '2');
  document.getElementById('devamsiz-tab-3').classList.toggle('active', tab === '3');
  renderDevamsiz();
}
/** @param {string} key */
export function toggleDevamsizGrup(key) {
  if (DEVAMSIZ_ACIK.has(key)) DEVAMSIZ_ACIK.delete(key);
  else DEVAMSIZ_ACIK.add(key);
  const body = document.getElementById('devamsiz-body-' + key),
    chev = document.getElementById('devamsiz-chev-' + key);
  if (!body || !chev) return;
  const a = DEVAMSIZ_ACIK.has(key);
  body.classList.toggle('open', a);
  chev.classList.toggle('open', a);
}
function renderDevamsiz() {
  const { iki, uc } = devamsizOgrencileriHesapla();
  const liste = DEVAMSIZ_TAB === '2' ? iki : uc;
  const el = document.getElementById('devamsiz-content');
  const toplamKisi = liste.reduce((s, g) => s + g.ogrenciler.length, 0);
  if (!toplamKisi) {
    el.innerHTML =
      '<div class="empty" style="padding:28px 0;"><div class="empty-icon">✓</div><div class="empty-text">' +
      t('devamsiz_ogrenci_yok') +
      '</div></div>';
    return;
  }
  el.innerHTML = liste
    .filter(g => g.ogrenciler.length)
    .map(grp => {
      const key = DEVAMSIZ_TAB + '_' + grp.si.id;
      const acik = DEVAMSIZ_ACIK.has(key);
      const grupRenk = RENK_BAR[S.siniflar.indexOf(grp.si) % RENK_BAR.length] || 'var(--border2)';
      return `<div class="odeme-sinif-grup">
      <div class="odeme-sinif-baslik" onclick="toggleDevamsizGrup('${key}')" style="--grup-renk:${grupRenk};">
        <div><div class="odeme-sinif-adi">${grp.si.ad}</div><div style="display:flex;gap:5px;margin-top:3px;flex-wrap:wrap;"><span class="badge badge-red" style="font-size:10px;">${ogrenciAdet(grp.ogrenciler.length)}</span></div></div>
        <span class="odeme-sinif-chevron${acik ? ' open' : ''}" id="devamsiz-chev-${key}">›</span>
      </div>
      <div class="odeme-sinif-body${acik ? ' open' : ''}" id="devamsiz-body-${key}">
        ${grp.ogrenciler
          .map(
            (/** @type {Ogrenci} */ og) => `
          <div style="display:flex;align-items:center;gap:10px;padding:11px;margin-bottom:7px;border-radius:var(--radius-sm);background:#ff6b6b1e;border:1.5px solid #ff6b6b;">
            <div style="flex:1;min-width:0;">
              <div style="font-size:14px;font-weight:600;color:var(--accent);">${og.ad} ${og.soyad || ''}</div>
            </div>
            ${waBtnPopup(og.tel, og.ad + ' ' + (og.soyad || ''), grp.si.ad)}
          </div>`
          )
          .join('')}
      </div>
    </div>`;
    })
    .join('');
}

// Başka modüllerden değiştirilebilen değerler
/** @param {Set<any>} v */
export function ata_DEVAMSIZ_ACIK(v) {
  return (DEVAMSIZ_ACIK = v);
}
