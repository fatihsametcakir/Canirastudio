import { AUTH, yetkiJwtUid } from '../cekirdek/oturum.js';
import { db } from '../cekirdek/veritabani.js';
import { LC } from '../dil/ceviri.js';
import { toastGoster } from '../ortak/bildirim-kutusu.js';
import { confirm_, openModal } from '../ortak/pencere.js';
import { YETKI_GIZLI, YETKI_SAHIP_MI } from '../cekirdek/yetki.js';

// ── HATA GÜNLÜĞÜ (veri: localStorage 'hataGunlugu', yakalama en baştaki script'te) ──
function hataOkunmamis() {
  let son = 0;
  try {
    son = +(/** @type {string} */ (localStorage.getItem('hataOkunduZaman'))) || 0;
  } catch (e) {}
  return (window.hataListeOku ? hataListeOku() : []).filter(h => h.z > son).length;
}
export function hataRozetGuncelle() {
  const gorunur =
    (typeof YETKI_SAHIP_MI !== 'undefined' && YETKI_SAHIP_MI) ||
    (typeof YETKI_GIZLI !== 'undefined' && !YETKI_GIZLI.has('veri'));
  const n = gorunur ? hataOkunmamis() : 0;
  const txt = n > 99 ? '99+' : String(n);
  ['hata-badge', 'hata-badge-acc', 'hata-badge-btn'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    const _d = n ? (id === 'hata-badge' ? 'flex' : '') : 'none';
    if (el.textContent !== txt) el.textContent = txt;
    if (el.style.display !== _d) el.style.display = _d;
  });
}
let HATA_BULUT = null; // ortak koleksiyondan gelen kayıtlar (null = henüz yüklenmedi / okunamadı)
async function hataBulutYukle() {
  try {
    const snap = await db.collection('hata_log').get();
    HATA_BULUT = snap.docs
      .map(d => ({ ...(d.data ? d.data() : {}), _id: d.id }))
      .filter(x => x && x.m)
      .sort((a, b) => (b.z || 0) - (a.z || 0))
      .slice(0, 200);
  } catch (e) {
    HATA_BULUT = null;
  }
  hataLogCiz();
}
// Bu cihazın kayıtları + diğer yöneticilerin cihazlarından gelenler (aynı hata iki kez gösterilmez)
function hataListeBirlesik() {
  const yerel = hataListeOku();
  if (!HATA_BULUT) return yerel;
  let uid = '';
  try {
    uid = yetkiJwtUid(AUTH.idToken);
  } catch (e) {}
  const bulut = HATA_BULUT.map(x => ({ ...x, n: x.n || 1 }));
  const var_ = new Set(HATA_BULUT.filter(x => x.uid === uid).map(x => x.m + '|' + (x.k || '')));
  const yerelEk = yerel.filter(h => !var_.has(h.m + '|' + (h.k || ''))).map(h => ({ ...h, kullanici: '', cihaz: '' }));
  return bulut.concat(yerelEk).sort((a, b) => (b.z || 0) - (a.z || 0));
}
export function hataLogAc() {
  openModal('m-hata-log');
  hataLogCiz();
  hataBulutYukle();
  try {
    localStorage.setItem('hataOkunduZaman', String(Date.now()));
  } catch (e) {}
  hataRozetGuncelle();
}
function hataLogCiz() {
  const el = document.getElementById('hata-log-content');
  if (!el) return;
  const l = hataListeBirlesik();
  try {
    const tb = document.querySelector('#pg-hata-log .btn-danger');
    if (tb) tb.style.display = YETKI_SAHIP_MI ? '' : 'none';
  } catch (e) {}
  if (!l.length) {
    el.innerHTML = '<div class="empty" style="padding:30px 0;"><div class="empty-text">Hata kaydı yok. 🎉</div></div>';
    return;
  }
  /** @param {string} x */
  const esc = x =>
    String(x == null ? '' : x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  el.innerHTML = l
    .map(h => {
      let zaman = '';
      try {
        zaman = new Date(h.z).toLocaleString(LC(), {
          day: 'numeric',
          month: 'long',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });
      } catch (e) {}
      return `<div style="padding:11px 12px;margin-bottom:8px;border-radius:var(--radius-sm);background:color-mix(in srgb,var(--b-no-k) 8%,var(--surface));border:1px solid color-mix(in srgb,var(--b-no-k) 24%,var(--border2));border-left:4px solid var(--b-no-k);">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;"><span class="badge badge-red">${esc(h.tur)}</span>${h.kullanici ? `<span class="badge badge-purple">${esc(h.kullanici)}${h.cihaz ? ' · ' + esc(h.cihaz) : ''}</span>` : ''}${h.n > 1 ? `<span class="badge badge-purple">×${h.n}</span>` : ''}<span style="font-size:12px;color:var(--text3);margin-left:auto;">${esc(zaman)}</span></div>
      <div style="font-size:13px;font-weight:600;margin-top:6px;word-break:break-word;">${esc(h.m)}</div>
      <div style="font-size:11px;color:var(--text3);margin-top:3px;">${h.k ? esc(h.k) + ' · ' : ''}sayfa: ${esc(h.s || '—')}</div>
      ${h.y ? `<details style="margin-top:6px;"><summary style="font-size:12px;color:var(--text2);cursor:pointer;">Ayrıntı</summary><pre style="font-size:10.5px;white-space:pre-wrap;word-break:break-all;color:var(--text3);margin:6px 0 0;">${esc(h.y)}</pre></details>` : ''}
    </div>`;
    })
    .join('');
}
export function hataLogTemizle() {
  confirm_(
    'Hata Günlüğü',
    'Tüm hata kayıtları silinsin mi? Diğer yöneticilerin cihazlarından gelen kayıtlar da silinir.',
    async () => {
      hataListeYaz([]);
      try {
        if (YETKI_SAHIP_MI && HATA_BULUT) {
          for (const x of HATA_BULUT) {
            await db.collection('hata_log').doc(x._id).delete();
          }
          HATA_BULUT = [];
        }
      } catch (e) {
        toastGoster('Bazı kayıtlar silinemedi');
      }
      hataLogCiz();
      hataRozetGuncelle();
    }
  );
}
export function hataLogKopyala() {
  const l = hataListeBirlesik();
  const metin =
    l
      .map(h => {
        let z = '';
        try {
          z = new Date(h.z).toLocaleString(LC());
        } catch (e) {}
        return `[${z}] ${h.tur}${h.n > 1 ? ' ×' + h.n : ''} — ${h.m}${h.k ? ' (' + h.k + ')' : ''}${h.kullanici ? ' · ' + h.kullanici + (h.cihaz ? ' / ' + h.cihaz : '') : ''} · sayfa: ${h.s || '—'}${h.y ? '\n' + h.y : ''}`;
      })
      .join('\n\n') || 'Hata kaydı yok';
  const ok = () => toastGoster('📋 Kopyalandı');
  if (navigator.clipboard && navigator.clipboard.writeText)
    navigator.clipboard.writeText(metin).then(ok, () => toastGoster('Kopyalanamadı'));
  else toastGoster('Kopyalanamadı');
}

export function baslat() {
  setInterval(hataRozetGuncelle, 3000);
  document.addEventListener('DOMContentLoaded', hataRozetGuncelle);
}
