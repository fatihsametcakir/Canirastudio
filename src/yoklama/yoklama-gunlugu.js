import { S_RAW } from '../cekirdek/durum.js';
import { db } from '../cekirdek/veritabani.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { ata_DEVAMSIZ_SECIM } from '../rapor/pasif-ogrenciler.js';
import { telafiAd } from '../takvim/ders-oturumlari.js';
import { ata_DEVAMSIZ_ACIK, devamsizTabSec } from './devamsizlar.js';
import { SUBE, subeAktifMi, subeVarsayilanId } from '../sube/sube-verisi.js';

// ── Yoklama Günlüğü: kim, ne zaman, hangi sınıf/tarih için yoklama kaydetti (yönetici / eğitmen) ──
let YLOG = [],
  YLOG_FILTRE = 'hepsi';
/** @param {string} k */
export function yoklamaSekme(k) {
  ['yoklama', 'gunluk', 'devamsiz'].forEach(x => {
    const b = document.getElementById('yk-tab-' + x);
    if (b) b.classList.toggle('active', x === k);
  });
  document.getElementById('yoklama-content').style.display = k === 'yoklama' ? '' : 'none';
  document.getElementById('yk-gunluk').style.display = k === 'gunluk' ? '' : 'none';
  document.getElementById('yk-devamsiz').style.display = k === 'devamsiz' ? '' : 'none';
  if (k === 'gunluk') yoklamaLogAc();
  if (k === 'devamsiz') {
    ata_DEVAMSIZ_ACIK(new Set());
    ata_DEVAMSIZ_SECIM(new Set());
    devamsizTabSec('2');
  }
}
export async function yoklamaLogAc() {
  YLOG_FILTRE = 'hepsi';
  ['hepsi', 'egitmen', 'yonetici', 'asistan', 'ogrenci'].forEach(k =>
    document.getElementById('ylog-f-' + k).classList.toggle('active', k === 'hepsi')
  );
  document.getElementById('ylog-content').innerHTML =
    '<div style="padding:30px 0;text-align:center;color:var(--text3);">…</div>';
  try {
    const snap = await db.collection('yoklama_log').get();
    YLOG = snap.docs
      .map(d => ({ ...(d.data ? d.data() : {}), id: d.id }))
      .sort((a, b) => (b.zaman || 0) - (a.zaman || 0))
      .slice(0, 300);
    yoklamaLogCiz();
  } catch (e) {
    document.getElementById('ylog-content').innerHTML =
      '<div style="padding:24px 0;text-align:center;color:var(--accent);">Günlük yüklenemedi: ' +
      (e.message || e) +
      '</div>';
  }
}
/** @param {string} k */
export function yoklamaLogFiltre(k) {
  YLOG_FILTRE = k;
  ['hepsi', 'egitmen', 'yonetici', 'asistan', 'ogrenci'].forEach(x =>
    document.getElementById('ylog-f-' + x).classList.toggle('active', x === k)
  );
  yoklamaLogCiz();
}
function yoklamaLogCiz() {
  const el = document.getElementById('ylog-content');
  let liste = YLOG.filter(l => YLOG_FILTRE === 'hepsi' || l.kaydeden === YLOG_FILTRE);
  if (typeof subeAktifMi === 'function' && subeAktifMi()) {
    const sm = {};
    (S_RAW.siniflar || []).forEach(si => {
      sm[si.id] = si.subeId || subeVarsayilanId();
    });
    liste = liste.filter(l => (sm[l.sinifId] || subeVarsayilanId()) === SUBE.aktif);
  }
  if (!liste.length) {
    el.innerHTML =
      '<div class="empty" style="padding:30px 0;"><div class="empty-text">Henüz günlük kaydı yok. Bu özellikten sonra kaydedilen yoklamalar burada görünür.</div></div>';
    return;
  }
  /** @param {unknown} x */
  const esc = x =>
    String(x == null ? '' : x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  el.innerHTML = liste
    .map(l => {
      const eg = l.kaydeden === 'egitmen',
        asi = l.kaydeden === 'asistan',
        ogr = l.kaydeden === 'ogrenci';
      const renk = eg ? 'var(--cyan,#22d3ee)' : asi ? 'var(--green,#34d399)' : ogr ? 'var(--amber)' : 'var(--purple)';
      let tarih = '';
      try {
        tarih = new Date(l.tarih + 'T00:00:00').toLocaleDateString(LC(), {
          weekday: 'long',
          day: 'numeric',
          month: 'long'
        });
      } catch (e) {
        tarih = l.tarih || '';
      }
      let zaman = '';
      try {
        zaman = new Date(l.zaman).toLocaleString(LC(), {
          day: 'numeric',
          month: 'long',
          hour: '2-digit',
          minute: '2-digit'
        });
      } catch (e) {}
      const ozet = l.ilk
        ? 'İlk kez alındı'
        : (l.ekle ? '+' + l.ekle + ' geldi' : '') +
            (l.ekle && l.cikar ? ' · ' : '') +
            (l.cikar ? '−' + l.cikar + ' kaldırıldı' : '') || 'Değişiklik';
      return `<div style="padding:11px 12px;margin-bottom:8px;border-radius:var(--radius-sm);background:var(--surface2);border-left:3px solid ${renk};">
      <div style="display:flex;align-items:center;gap:8px;"><div class="tek-satir-sigdir" style="flex:1;min-width:0;font-weight:600;font-size:14px;">${esc(l.sinifAdi || 'Sınıf')}</div>
        <span class="badge ${eg ? 'badge-cyan' : asi ? 'badge-green' : ogr ? 'badge-amber' : 'badge-purple'}">${eg ? 'Eğitmen' : asi ? t('as_tab') : ogr ? L3('Öğrenci', 'Student', 'Ученик') : 'Yönetici'}</span></div>
      <div class="tek-satir-sigdir" style="font-size:12.5px;color:var(--text);margin-top:4px;font-weight:600;">📅 ${esc(tarih)}${l.telafi ? ' · ' + telafiAd() + (l.saat ? ' ' + esc(l.saat) : '') : ''}</div>
      <div style="font-size:12px;color:var(--text2);margin-top:2px;">${esc(l.kaydedenAd || '—')} · ${esc(zaman)}</div>
      <div style="font-size:12px;color:var(--text3);margin-top:2px;">${esc(ozet)} · toplam ${l.gelenSayisi || 0} kişi geldi</div></div>`;
    })
    .join('');
}
