import { ekraniCiz, setSyncing } from '../cekirdek/cizim.js';
import { S } from '../cekirdek/durum.js';
import { AYLAR, formatDate } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { LC, t } from '../dil/ceviri.js';
import { geriAlBildirimi } from '../ortak/bildirim-kutusu.js';
import { closeModal, confirm_, openModal } from '../ortak/pencere.js';
import { yedegiGeriYukle, yedekAl } from '../yonetim/geri-alma.js';

// ── YouTube Data API (Ders Videoları için) ──
const YT_API_KEY = 'AIzaSyBZYwTKXPhvaetOj8qMCuMbbrqbKyWt0BE';
const YT_CACHE_MS = 10 * 60 * 1000; // 10 dakika cache, kota tasarrufu için
export const VIDEO_CACHE = {};
// ── DERS VİDEOLARI ──────────────────────────────────────
let EDIT_VIDEO_SINIF = null;
export let VS_ACIK = new Set();
/** @param {string} [id] */
export function openVideoSinifModal(id) {
  EDIT_VIDEO_SINIF = id || null;
  if (id) {
    const vs = S.videoSiniflar.find(v => v.id === id);
    document.getElementById('vs-ad').value = vs ? vs.ad : '';
    document.getElementById('vs-playlist').value = vs ? vs.playlistId : '';
    document.getElementById('m-video-sinif-title').textContent = t('sinifi_duzenle');
  } else {
    document.getElementById('vs-ad').value = '';
    document.getElementById('vs-playlist').value = '';
    document.getElementById('m-video-sinif-title').textContent = t('sinif_playlist_ekle_baslik');
  }
  openModal('m-video-sinif');
}
export async function saveVideoSinif() {
  const ad = document.getElementById('vs-ad').value.trim();
  const playlistId = document.getElementById('vs-playlist').value.trim();
  if (!ad || !playlistId) return;
  const btn = document.getElementById('btn-save-vs');
  btn.disabled = true;
  setSyncing(true);
  const data = { ad, playlistId, sinifId: (document.getElementById('vs-sinif') || {}).value || null };
  try {
    if (EDIT_VIDEO_SINIF) {
      await db.collection('videoSiniflar').doc(EDIT_VIDEO_SINIF).update(data);
      delete VIDEO_CACHE[playlistId];
    } else {
      await db.collection('videoSiniflar').add(data);
    }
    closeModal('m-video-sinif');
    _poll('videoSiniflar');
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  btn.disabled = false;
  setSyncing(false);
}
/** @param {string} id */
export async function silVideoSinif(id) {
  confirm_('Sınıfı Sil', "Bu sınıf kaydı silinecek (YouTube'daki videolar etkilenmez).", async () => {
    setSyncing(true);
    const _y = yedekAl([['videoSiniflar', id]]);
    await db.collection('videoSiniflar').doc(id).delete();
    _poll('videoSiniflar');
    setSyncing(false);
    if (_y.length) geriAlBildirimi('Sınıf silindi', () => yedegiGeriYukle(_y));
  });
}
/** @param {string} id */
export function toggleVideoSinif(id) {
  if (VS_ACIK.has(id)) VS_ACIK.delete(id);
  else VS_ACIK.add(id);
  ekraniCiz('videolar');
}
export let VS_MENU_OPEN = null;
export function toggleVideoMenu(id) {
  VS_MENU_OPEN = VS_MENU_OPEN === id ? null : id;
  ekraniCiz('videolar');
}
let VS_SORT = {}; // id -> 'desc' (yeni->eski, varsayılan) | 'asc' (eski->yeni)
/** @param {string} id */
export function setVideoSort(id, playlistId, order) {
  VS_SORT[id] = order;
  renderCardVideos(id, playlistId);
}
// Başlığın başındaki "4 Ağustos 2026" gibi Türkçe tarihi ayrıştırır
/** @param {string} title */
function parseTitleDate(title) {
  if (!title) return null;
  const m = title.match(
    /(\d{1,2})\s+(Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)\s+(\d{4})/i
  );
  if (!m) return null;
  const gun = parseInt(m[1]);
  const ayIdx = AYLAR.findIndex(a => a.toLocaleLowerCase(LC()) === m[2].toLocaleLowerCase(LC()));
  const yil = parseInt(m[3]);
  if (ayIdx < 0 || isNaN(gun) || isNaN(yil)) return null;
  return new Date(yil, ayIdx, gun).getTime();
}
/** @param {string} id @param {string} playlistId */
export async function loadPlaylistInto(playlistId, id) {
  const elId = 'vs-videos-' + id;
  const el = document.getElementById(elId);
  if (!el) return;
  const cached = VIDEO_CACHE[playlistId];
  if (cached && Date.now() - cached.ts < YT_CACHE_MS) {
    renderCardVideos(id, playlistId);
    return;
  }
  el.innerHTML =
    '<div style="padding:14px 0;font-size:13px;color:var(--text3);">' + t('videolar_yukleniyor') + '</div>';
  try {
    const items = await fetchPlaylistVideos(playlistId);
    VIDEO_CACHE[playlistId] = { items, ts: Date.now() };
    renderCardVideos(id, playlistId);
  } catch (e) {
    el.innerHTML =
      '<div style="padding:14px 0;font-size:13px;color:var(--text3);">' +
      t('videolar_yuklenemedi') +
      '<br><span style="opacity:.7;">' +
      (e.message || '') +
      '</span></div>';
  }
}
/** @param {string} id @param {string} playlistId */
function renderCardVideos(id, playlistId) {
  const el = document.getElementById('vs-videos-' + id);
  if (!el) return;
  const cached = VIDEO_CACHE[playlistId];
  const items = cached ? cached.items : [];
  const order = VS_SORT[id] || 'desc';
  const sorted = [...items].sort((a, b) => (order === 'asc' ? a.parsedTs - b.parsedTs : b.parsedTs - a.parsedTs));
  const sortRow = items.length
    ? `<div style="display:flex;gap:8px;margin-bottom:10px;">
    <button class="btn ${order === 'desc' ? 'btn-accent' : 'btn-ghost'} btn-sm" style="flex:1;" onclick="event.stopPropagation();setVideoSort('${id}','${playlistId.replace(/'/g, "\\'")}','desc')">↓ ${t('yeniden_eskiye')}</button>
    <button class="btn ${order === 'asc' ? 'btn-accent' : 'btn-ghost'} btn-sm" style="flex:1;" onclick="event.stopPropagation();setVideoSort('${id}','${playlistId.replace(/'/g, "\\'")}','asc')">↑ ${t('eskiden_yeniye')}</button>
  </div>`
    : '';
  el.innerHTML = sortRow + renderVideoListHtml(sorted);
}
/** @param {string} playlistId */
async function fetchPlaylistVideos(playlistId) {
  const url = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${encodeURIComponent(playlistId)}&key=${YT_API_KEY}`;
  const r = await fetch(url);
  const data = await r.json();
  if (data.error) throw new Error(data.error.message || 'YouTube API hatası');
  return (data.items || [])
    .filter(it => it.snippet && it.snippet.resourceId)
    .map(it => {
      const title = it.snippet.title;
      const tarih = it.snippet.publishedAt ? it.snippet.publishedAt.slice(0, 10) : '';
      const parsedTs = parseTitleDate(title) ?? (tarih ? new Date(tarih + 'T00:00:00').getTime() : 0);
      return {
        videoId: it.snippet.resourceId.videoId,
        title,
        thumb:
          ((it.snippet.thumbnails && (it.snippet.thumbnails.medium || it.snippet.thumbnails.default)) || {}).url || '',
        tarih,
        parsedTs
      };
    });
}
/** @param {string} id */
function updateCardBadge(id) {
  const vs = S.videoSiniflar.find(v => v.id === id);
  if (!vs) return;
  const cached = VIDEO_CACHE[vs.playlistId];
  const badgeEl = document.getElementById('vs-badge-' + id);
  if (badgeEl && cached)
    badgeEl.textContent = cached.items.length ? cached.items.length + ' ' + t('video') : t('henuz_video_yok');
}
/** @param {string} id @param {string} playlistId */
export async function ensureVideoCount(id, playlistId) {
  const cached = VIDEO_CACHE[playlistId];
  if (cached && Date.now() - cached.ts < YT_CACHE_MS) {
    updateCardBadge(id);
    return;
  }
  try {
    const items = await fetchPlaylistVideos(playlistId);
    VIDEO_CACHE[playlistId] = { items, ts: Date.now() };
    updateCardBadge(id);
    if (VS_ACIK.has(id)) renderCardVideos(id, playlistId);
  } catch (e) {
    const badgeEl = document.getElementById('vs-badge-' + id);
    if (badgeEl) badgeEl.textContent = '—';
  }
}
function renderVideoListHtml(items) {
  if (!items.length)
    return '<div style="padding:14px 0;font-size:13px;color:var(--text3);">' + t('playlist_bos') + '</div>';
  return (
    '<div style="display:flex;flex-direction:column;gap:8px;">' +
    items
      .map(
        v => `
    <a href="https://www.youtube.com/watch?v=${v.videoId}" target="_blank" rel="noopener" onclick="event.stopPropagation();" style="display:flex;gap:10px;text-decoration:none;color:inherit;background:var(--surface2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:8px;">
      <img src="${v.thumb}" style="width:88px;height:50px;object-fit:cover;border-radius:6px;flex-shrink:0;background:var(--border);" loading="lazy"/>
      <div style="min-width:0;flex:1;">
        <div style="font-size:13px;font-weight:500;line-height:1.3;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;">${v.title}</div>
        <div style="font-size:11px;color:var(--text3);margin-top:3px;">${formatDate(v.tarih)}</div>
      </div>
    </a>`
      )
      .join('') +
    '</div>'
  );
}

export function baslat() {
  document.addEventListener('click', e => {
    if (VS_MENU_OPEN && !e.target.closest('.vk-dots') && !e.target.closest('.vk-menu')) {
      VS_MENU_OPEN = null;
      ekraniCiz('videolar');
    }
  });
}
