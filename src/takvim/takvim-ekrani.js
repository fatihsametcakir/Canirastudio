import { ogrenciAdet } from '../ortak/metin.js';
import { gunDersSaati, gunOturumlari, gunTelafi, telafiSatir } from './ders-oturumlari.js';
import { GUN_KISA_PAZ_BASI_F } from './gunler.js';
import { renderTatilListe } from './tatiller.js';
import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { bugunTarih, otTarihStr } from '../cekirdek/tarih.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { sinifGunTarihte } from '../hesap/sinif-gunleri.js';
import { RENK_BAR } from '../ortak/renkler.js';
import { sinifAcikMi } from '../sinif/sinif-acilisi.js';
import { yoklamaOgrenciListesi } from '../yoklama/yoklama-listesi.js';

let TAK_MOD = 'hafta'; // 'hafta' | 'ay'
/** @type {any} */ export let TAK_SEL_GUN = null; // seçili gün ISO string (YYYY-MM-DD)
let TAK_HAFTA_OFFSET = 0; // bu haftadan kaç hafta ileri/geri
let TAK_AY_OFFSET = 0;
// O tarihte ders olan sınıfları getir
/** @param {string} tarihStr */
function gunDersleri(tarihStr) {
  const d = new Date(tarihStr + 'T00:00:00');
  const gunNo = d.getDay();
  return S.siniflar
    .filter(
      si =>
        (si.durum || 'aktif') !== 'pasif' &&
        (gunTelafi(si, tarihStr) ||
          (sinifGunTarihte(si, tarihStr) === gunNo &&
            sinifAcikMi(si, tarihStr) &&
            !(si.iptalTarihleri || []).includes(tarihStr)))
    )
    .sort((a, b) => gunDersSaati(a, tarihStr).localeCompare(gunDersSaati(b, tarihStr)));
}
// Bu hafta için Pzt-Paz tarih dizisi
/** @param {number} [offset] */
function haftaGunleri(offset = 0) {
  const bugun = simdikiZaman();
  const gun = bugun.getDay(); // 0=Paz
  const pztFark = gun === 0 ? -6 : 1 - gun;
  const pzt = new Date(bugun);
  pzt.setDate(bugun.getDate() + pztFark + offset * 7);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(pzt);
    d.setDate(pzt.getDate() + i);
    return otTarihStr(d);
  });
}
export function renderTakvim() {
  const el = document.getElementById('takvim-content');
  if (!el) return;
  if (!TAK_SEL_GUN) TAK_SEL_GUN = bugunTarih();

  let html = `<div class="takvim-mod-row">
    <button class="takvim-mod-btn${TAK_MOD === 'hafta' ? ' active' : ''}" onclick="takMod('hafta')">${t('haftalik')}</button>
    <button class="takvim-mod-btn${TAK_MOD === 'ay' ? ' active' : ''}" onclick="takMod('ay')">${t('aylik')}</button>
  </div>`;

  if (TAK_MOD === 'hafta') {
    html += renderTakvimHafta();
  } else {
    html += renderTakvimAy();
  }

  el.innerHTML = html;
  renderTakvimGunDetay();
  renderTatilListe();
}
/** @param {string} m */
export function takMod(m) {
  TAK_MOD = m;
  renderTakvim();
}
/** @param {number} d */
export function takHaftaDegis(d) {
  TAK_HAFTA_OFFSET += d;
  if (d === 0) TAK_HAFTA_OFFSET = 0;
  renderTakvim();
}
/** @param {number} d */
export function takAyDegis(d) {
  TAK_AY_OFFSET += d;
  if (d === 0) TAK_AY_OFFSET = 0;
  renderTakvim();
}
function renderTakvimHafta() {
  const gunler = haftaGunleri(TAK_HAFTA_OFFSET);
  const bugun = bugunTarih();

  // Hafta label
  const bas = new Date(gunler[0] + 'T00:00:00');
  const bit = new Date(gunler[6] + 'T00:00:00');
  const haftaLabel =
    bas.toLocaleDateString(LC(), { day: 'numeric', month: 'long' }) +
    ' – ' +
    bit.toLocaleDateString(LC(), { day: 'numeric', month: 'long', year: 'numeric' });

  let html = `<div class="hafta-nav">
    <button class="btn btn-ghost btn-sm" onclick="takHaftaDegis(-1)">‹</button>
    <div style="font-size:13px;font-weight:600;cursor:pointer;" onclick="takHaftaDegis(0)">${TAK_HAFTA_OFFSET === 0 ? t('bu_hafta') : haftaLabel}</div>
    <button class="btn btn-ghost btn-sm" onclick="takHaftaDegis(1)">›</button>
  </div>
  <div class="hafta-gunler">`;

  gunler.forEach((tarih, i) => {
    const d = new Date(tarih + 'T00:00:00');
    const sayi = d.getDate();
    const dersVar = gunDersleri(tarih).length > 0;
    const isBugun = tarih === bugun;
    const isSecili = tarih === TAK_SEL_GUN;
    let cls = 'hafta-gun-btn';
    if (isBugun) cls += ' bugun';
    if (isSecili) cls += ' secili';
    html += `<button class="${cls}" onclick="takGunSec('${tarih}')">
      <div class="hafta-gun-ad">${GUN_KISA_PAZ_BASI_F()[i]}</div>
      <div class="hafta-gun-sayi">${sayi}</div>
      ${dersVar ? '<div class="hafta-gun-nokta"></div>' : '<div style="width:5px;height:5px;"></div>'}
    </button>`;
  });

  html += '</div><div id="takvim-gun-detay"></div>';
  return html;
}
function renderTakvimAy() {
  const bugun = simdikiZaman();
  const hedefAy = new Date(bugun.getFullYear(), bugun.getMonth() + TAK_AY_OFFSET, 1);
  const yil = hedefAy.getFullYear();
  const ay = hedefAy.getMonth();
  const bugunStr = otTarihStr(bugun);

  const ayLabel = hedefAy.toLocaleDateString(LC(), { month: 'long', year: 'numeric' });

  // Ayın ilk günü hangi gün (Pazartesi bazlı)
  const ilkGun = new Date(yil, ay, 1).getDay(); // 0=Paz
  const ilkGunPzt = ilkGun === 0 ? 6 : ilkGun - 1; // Pzt bazlı offset
  const ayinGunSayisi = new Date(yil, ay + 1, 0).getDate();

  let html = `<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
    <button class="btn btn-ghost btn-sm ay-nav-btn" onclick="takAyDegis(-1)">‹</button>
    <div style="font-size:17px;font-weight:600;cursor:pointer;font-family:Inter,sans-serif;background:linear-gradient(90deg,var(--accent),var(--purple,#a78bfa));-webkit-background-clip:text;background-clip:text;color:transparent;" onclick="takAyDegis(0)">${ayLabel}</div>
    <button class="btn btn-ghost btn-sm ay-nav-btn" onclick="takAyDegis(1)">›</button>
  </div>
  <div class="ay-grid-wrap">
    <div class="ay-grid-baslik">`;

  GUN_KISA_PAZ_BASI_F().forEach((/** @type {string} */ g, /** @type {number} */ i) => {
    html += `<div class="ay-grid-gun-baslik${i >= 5 ? ' hafta-sonu' : ''}">${g}</div>`;
  });
  html += '</div><div class="ay-grid-body">';

  // Önceki aydan dolgu
  for (let i = 0; i < ilkGunPzt; i++) {
    html += '<div class="ay-gun dis-ay"></div>';
  }

  for (let g = 1; g <= ayinGunSayisi; g++) {
    const tarih = `${yil}-${String(ay + 1).padStart(2, '0')}-${String(g).padStart(2, '0')}`;
    const dersler = gunDersleri(tarih);
    const isBugun = tarih === bugunStr;
    const isSecili = tarih === TAK_SEL_GUN;
    const tatil = S.tatiller.find(tt => tt.tarih === tarih);
    const gunNoHaftasonu = new Date(tarih + 'T00:00:00').getDay();
    const haftaSonu = gunNoHaftasonu === 0 || gunNoHaftasonu === 6;
    let cls = 'ay-gun';
    if (isBugun) cls += ' bugun';
    if (isSecili) cls += ' secili';
    if (tatil) cls += ' tatil-gun';
    if (haftaSonu && !tatil) cls += ' haftasonu-gun';
    if (dersler.length && !tatil) cls += ' dolu-gun';

    const yoklamaDurumu = dersler
      .map((si, idx) => {
        const aktifOgSay = (si.kayitlar || []).filter(k => {
          const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
          return og && (og.durum || 'aktif') === 'aktif';
        }).length;
        const gelenSay = S.yoklamalar.filter(y => y.sinifId === si.id && y.tarih === tarih).length;
        const renk = gelenSay > 0 ? RENK_BAR[S.siniflar.indexOf(si) % RENK_BAR.length] : 'var(--border2)';
        return `<div class="ay-gun-dot" style="background:${renk};${gelenSay > 0 ? `box-shadow:0 0 4px ${renk};` : ''}" title="${si.ad}"></div>`;
      })
      .join('');

    html += `<div class="${cls}" onclick="takGunSec('${tarih}')" title="${tatil ? '🎌 ' + tatil.ad : ''}">
      ${tatil ? '<div class="ay-gun-tatil-ikon">🎌</div>' : ''}
      <div class="ay-gun-sayi"><div class="ay-gun-sayi-inner">${g}</div></div>
      <div class="ay-gun-dotlar">${yoklamaDurumu}</div>
    </div>`;
  }

  // Sonraki aydan dolgu
  const toplamHucre = ilkGunPzt + ayinGunSayisi;
  const kalanHucre = (7 - (toplamHucre % 7)) % 7;
  for (let i = 0; i < kalanHucre; i++) html += '<div class="ay-gun dis-ay"></div>';

  html += `</div></div>
  <div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:10px;padding:0 2px;font-size:10.5px;color:var(--text3);">
    <div style="display:flex;align-items:center;gap:4px;"><span style="width:8px;height:8px;border-radius:2px;background:var(--accentbg);border:1px solid #ff6b6b40;display:inline-block;"></span>${t('bugun') || 'Bugün'}</div>
    <div style="display:flex;align-items:center;gap:4px;"><span style="font-size:10px;">🎌</span>${t('tatil') || 'Tatil'}</div>
    <div style="display:flex;align-items:center;gap:4px;"><span style="width:6px;height:6px;border-radius:50%;background:var(--cyan);display:inline-block;box-shadow:0 0 4px var(--cyan);"></span>${t('ders_var') || 'Ders var'}</div>
  </div>
  <div id="takvim-gun-detay" style="margin-top:14px;"></div>`;
  return html;
}
/** @param {string} tarih */
export function takGunSec(tarih) {
  TAK_SEL_GUN = tarih;
  // Hafta modunda, seçilen gün hafta offset'ini güncelle
  if (TAK_MOD === 'hafta') {
    const sel = new Date(tarih + 'T00:00:00');
    const bugun = simdikiZaman();
    const gun = bugun.getDay();
    const pztFark = gun === 0 ? -6 : 1 - gun;
    const bugunPzt = new Date(bugun);
    bugunPzt.setDate(bugun.getDate() + pztFark);
    bugunPzt.setHours(0, 0, 0, 0);
    const diff = Math.floor(
      Math.round((sel - bugunPzt) / 86400000) / 7
    ); /* saat farkı yüzünden bu haftanın Pazartesi'si önceki hafta sayılıyordu */
    TAK_HAFTA_OFFSET = diff;
  }
  renderTakvim();
}
function renderTakvimGunDetay() {
  const el = document.getElementById('takvim-gun-detay');
  if (!el) return;
  const tarih = TAK_SEL_GUN;
  if (!tarih) return;

  const d = new Date(tarih + 'T00:00:00');
  const tarihFmt = d.toLocaleDateString(LC(), { weekday: 'long', day: 'numeric', month: 'long' });
  const bugun = bugunTarih();
  const gecmis = tarih < bugun;

  const dersler = gunDersleri(tarih);

  let html = `<div style="font-size:12px;font-weight:600;color:var(--text3);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">${tarihFmt}</div>`;

  if (!dersler.length) {
    html += `<div style="text-align:center;padding:24px 16px;color:var(--text3);font-size:14px;">${t('bu_gun_ders_yok')}</div>`;
    el.innerHTML = html;
    return;
  }

  dersler
    .flatMap(si => gunOturumlari(si, tarih))
    .sort((a, b) => a.saat.localeCompare(b.saat))
    .forEach(o => {
      const si = o.si;
      const origIdx = S.siniflar.indexOf(si);
      const renk = RENK_BAR[origIdx % RENK_BAR.length];
      const aktifOgList = yoklamaOgrenciListesi(si, tarih, o.id);
      const gelenler = S.yoklamalar.filter(y => y.sinifId === o.id && y.tarih === tarih);
      const yoklamaYapildi = gelenler.length > 0;
      const egitmen = S.egitmenler.find(e => e.id === si.egitmenId);

      const durumRozet =
        gecmis || tarih === bugun
          ? `<span class="badge ${yoklamaYapildi ? 'badge-green' : 'badge-gray'}">${yoklamaYapildi ? `✓ ${gelenler.length} ${L3('katıldı', 'attended', 'пришли')}` : t('yoklama_henuz_alinmadi')}</span>`
          : '';
      html += `<div class="yk-kart" style="--kc:${renk};" onclick="yoklamaAlBaslat('${o.id}','${tarih}')">
      <div class="yk-ust"><div class="yk-ad tek-satir-sigdir">${si.ad}</div><span class="chev-btn" style="--kart-renk:var(--k)">›</span></div>
      <div class="yk-orta"><span class="yk-saat">${o.saat}</span><span class="yk-say">${egitmen ? egitmen.ad + ' · ' : ''}${ogrenciAdet(aktifOgList.length)}</span>${durumRozet}</div>${telafiSatir(o)}
      ${yoklamaYapildi ? `<div class="yk-alt"><button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();yoklamaAlBaslat('${o.id}','${tarih}',true)">✎ ${t('duzenle')}</button></div>` : ''}
    </div>`;
    });

  // Bugün veya gelecekse yoklama butonu
  if (!gecmis) {
    html += `<button class="btn btn-cyan" style="width:100%;margin-top:4px;" onclick="goTo('yoklama',null)">✓ Yoklama Sayfasına Git</button>`;
  }

  el.innerHTML = html;
}
