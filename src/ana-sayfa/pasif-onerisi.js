import { S } from '../cekirdek/durum.js';
import { L3, t } from '../dil/ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { ogAsistanMi } from '../ogrenci/ogrenci-bilgi.js';
import { waHtmlEsc } from '../ortak/metin.js';
import { waBtnPopup } from '../ortak/whatsapp-dugmesi.js';

export let PASIF_ONERI_ACIK;
/* Ana Sayfa pasife alma önerisi akordeonu (22-pasif-onerisi-karti) */
export function togglePasifOneri() {
  PASIF_ONERI_ACIK = !PASIF_ONERI_ACIK;
  var b = document.getElementById('pasif-oneri-body'),
    c = document.getElementById('pasif-oneri-chev');
  if (b) b.style.display = PASIF_ONERI_ACIK ? 'block' : 'none';
  if (c) c.classList.toggle('open', !!PASIF_ONERI_ACIK);
}
// Pasife Alma Önerisi kartı
export function pasifOneriHtml() {
  let html = '';
  // Pasife alma önerisi: gecikmesi 2+ ders olan aktif öğrenciler (yalnızca öneri, otomatik işlem yok)
  try {
    const _po = [];
    S.siniflar.forEach(si => {
      if ((si.durum || 'aktif') === 'pasif') return;
      (si.kayitlar || [])
        .filter((k, i, a) => a.findIndex(x => x.ogrenciId === k.ogrenciId) === i)
        .forEach(k => {
          if (k.tip !== 'paket' || k.donduruldu) return;
          const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
          if (!og || (og.durum || 'aktif') !== 'aktif' || ogAsistanMi(og)) return;
          const h = hesaplaKayit(k.ogrenciId, si.id);
          if (h && (h.hak || 0) <= 0 && (h.borc || 0) >= 1) _po.push({ og, si, borc: h.borc });
        });
    });
    _po.sort(
      (a, b) =>
        b.borc - a.borc ||
        ((a.og.ad || '') + ' ' + (a.og.soyad || '')).localeCompare((b.og.ad || '') + ' ' + (b.og.soyad || ''), 'tr')
    );
    if (_po.length) {
      const _ac = !!PASIF_ONERI_ACIK;
      html +=
        `<div class="odeme-sinif-grup" style="margin:10px 0 8px;overflow:hidden;--grup-renk:var(--accent);">
        <div class="odeme-sinif-baslik" onclick="togglePasifOneri()" style="padding:12px 14px;">
          <div style="min-width:0;">
            <div style="font-size:14px;font-weight:600;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${L3('Pasife Alma Önerisi', 'Suggested to Deactivate', 'Предложено отключить')} <span style="color:var(--accent);font-family:Inter,sans-serif;">(${_po.length})</span></div>
            <div class="tek-satir-sigdir" style="font-size:11.5px;color:var(--text3);margin-top:2px;">${L3('Dersi eksiye düşenler', 'Lessons overdue', 'Есть долг по занятиям')}</div>
          </div>
          <span class="odeme-sinif-chevron${_ac ? ' open' : ''}" id="pasif-oneri-chev">›</span>
        </div>
        <div id="pasif-oneri-body" style="padding:8px 10px 4px;display:${_ac ? 'block' : 'none'};">` +
        _po
          .map(
            ({ og, si, borc }) => `<div class="pay-alert soon" style="margin-bottom:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 auto;">
              <div class="glow-dot gd-red"></div>
              <div style="min-width:0;flex:1 1 auto;"><div style="font-size:14px;font-weight:600;">${waHtmlEsc((og.ad || '') + ' ' + (og.soyad || ''))}</div>
              <div class="tek-satir-sigdir" style="font-size:12px;color:var(--text3);">${waHtmlEsc(si.ad)}</div></div>
            </div>
            <span class="badge badge-red" style="flex-shrink:0;white-space:nowrap;">−${borc} ${t('ders')}</span>
          </div>
          <div class="yen-btn-satir" style="margin-top:6px;">${waBtnPopup(og.tel, (og.ad || '') + ' ' + (og.soyad || ''), si.ad)}<button class="btn btn-amber btn-sm" onclick="toggleOgrenciDurum('${og.id}')">⏸ ${L3('Pasife Al', 'Deactivate', 'В пассив')}</button></div>
        </div>`
          )
          .join('') +
        `</div></div>`;
    }
  } catch (e) {
    console.error('Pasife alma önerisi', e);
  }
  return html;
}
