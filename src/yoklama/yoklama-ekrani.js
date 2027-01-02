import { ogrenciAdet } from '../ortak/metin.js';
import { yoklamaOgrenciListesi } from './yoklama-listesi.js';
import { S } from '../cekirdek/durum.js';
import { bugunTarih, otTarihStr } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { sinifGunNo, sinifGunTarihte } from '../hesap/sinif-gunleri.js';
import { RENK_BAR } from '../ortak/renkler.js';
import { sinifAcikMi } from '../sinif/sinif-acilisi.js';
import { gunOturumlari, gunTelafi, telafiSatir, yokAlan } from '../takvim/ders-oturumlari.js';
import { setSyncing } from '../cekirdek/cizim.js';

/** @param {string} sinifId @param {string} ogrenciId */
export async function yoklamaKaydet(sinifId, ogrenciId) {
  const tarih = bugunTarih();
  // Duplicate kontrol
  const var_ = S.yoklamalar.find(y => y.sinifId === sinifId && y.ogrenciId === ogrenciId && y.tarih === tarih);
  if (var_) return;
  setSyncing(true);
  try {
    await db.collection('yoklamalar').add({ ...yokAlan(sinifId), ogrenciId, tarih, olusturma: Date.now() });
    _poll('yoklamalar');
  } catch (e) {
    alert('Yoklama kaydedilemedi: ' + e.message);
  }
  setSyncing(false);
}
/** @param {string} sinifId @param {string} ogrenciId */
export function ogBugunGeldiMi(sinifId, ogrenciId) {
  const tarih = bugunTarih();
  return S.yoklamalar.find(y => y.sinifId === sinifId && y.ogrenciId === ogrenciId && y.tarih === tarih) || null;
}
// (yoklamaBtnHTML kaldırıldı — sınıf detayındaki eski hızlı yoklama butonu artık kullanılmıyor, yerini Yoklama sekmesi aldı)
/** @type {any} */
export let YOK_SEC_TARIH = null;
/** @param {number} yon */
export function yokTarihDegistir(yon) {
  // Bir sonraki/önceki DERS GÜNÜNE atla (boş günleri atla), doğru yerel tarih hesabıyla
  let d = new Date((YOK_SEC_TARIH || bugunTarih()) + 'T00:00:00');
  const _aktif = S.siniflar.filter(si => (si.durum || 'aktif') !== 'pasif'),
    aktifGunNolari = new Set(_aktif.map(si => sinifGunNo(si)).filter(g => g >= 0));
  const telGun = new Set(_aktif.flatMap(si => (si.telafiler || []).map(x => x && x.tarih))); // telafi, ders günü olmayan bir güne de konabilir
  if (!aktifGunNolari.size) {
    d.setDate(d.getDate() + yon);
    YOK_SEC_TARIH = otTarihStr(d);
    renderYoklama();
    return;
  }
  let guvenlik = 0;
  do {
    d.setDate(d.getDate() + yon);
    guvenlik++;
  } while (!aktifGunNolari.has(d.getDay()) && !telGun.has(otTarihStr(d)) && guvenlik < 14);
  YOK_SEC_TARIH = otTarihStr(d);
  renderYoklama();
}
export function yokBugune() {
  YOK_SEC_TARIH = bugunTarih();
  renderYoklama();
}
export function renderYoklama() {
  const el = document.getElementById('yoklama-content');
  if (!el) return;
  if (!YOK_SEC_TARIH) YOK_SEC_TARIH = bugunTarih();
  const tarih = YOK_SEC_TARIH;
  const dObj = new Date(tarih + 'T00:00:00');
  const gunFmt = dObj.toLocaleDateString(LC(), { weekday: 'long', day: 'numeric', month: 'long' });
  const bugunMu = tarih === bugunTarih();

  if (!S.siniflar.length) {
    el.innerHTML =
      '<div class="empty"><div class="empty-icon">✓</div><div class="empty-text">' +
      t('yoklama_once_sinif') +
      '</div></div>';
    return;
  }

  let html = `<div class="grad-card gc-cyan" style="margin-bottom:14px;">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
      <button class="btn btn-ghost btn-sm" style="width:38px;padding:0;flex-shrink:0;" onclick="yokTarihDegistir(-1)">‹</button>
      <div style="text-align:center;flex:1;min-width:0;">
        <div style="font-size:11px;color:var(--text2);text-transform:uppercase;letter-spacing:.08em;">${bugunMu ? t('bugun') : ''}</div>
        <div style="font-family:Inter,sans-serif;font-size:16px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${gunFmt}</div>
      </div>
      <button class="btn btn-ghost btn-sm" style="width:38px;padding:0;flex-shrink:0;" onclick="yokTarihDegistir(1)">›</button>
    </div>
    <div style="display:flex;gap:8px;margin-top:10px;">
      ${!bugunMu ? `<button class="btn btn-ghost btn-sm" style="flex:1;" onclick="yokBugune()">${t('bugune_don')}</button>` : ''}
      <button class="btn btn-cyan btn-sm" style="flex:1;" onclick="acQrOkuyu()">📷 ${t('qr_tara')}</button>
    </div>
  </div>`;

  const tatilVarMi = S.tatiller.find(tt => tt.tarih === tarih);
  if (tatilVarMi) {
    html += `<div class="empty" style="padding:24px 0;"><div class="empty-icon">🎌</div><div class="empty-text">${t('bu_gun_tatil')}: ${tatilVarMi.ad}</div></div>`;
    if (!S.siniflar.some(si => (si.durum || 'aktif') !== 'pasif' && gunTelafi(si, tarih))) {
      el.innerHTML = html;
      return;
    } // tatile konan telafi yine listelenir
  }

  const gunNo = dObj.getDay();
  const gununSiniflari = S.siniflar.filter(
    si =>
      (si.durum || 'aktif') !== 'pasif' &&
      (gunTelafi(si, tarih) ||
        (!tatilVarMi &&
          sinifGunTarihte(si, tarih) === gunNo &&
          sinifAcikMi(si, tarih) &&
          !(si.iptalTarihleri || []).includes(tarih)))
  );
  const iptalSiniflar = S.siniflar.filter(
    si =>
      !tatilVarMi &&
      !gunTelafi(si, tarih) &&
      (si.durum || 'aktif') !== 'pasif' &&
      sinifGunTarihte(si, tarih) === gunNo &&
      sinifAcikMi(si, tarih) &&
      (si.iptalTarihleri || []).includes(tarih)
  );

  if (!gununSiniflari.length) {
    html += `<div class="empty" style="padding:24px 0;"><div class="empty-icon">✓</div><div class="empty-text">${t('bu_gun_ders_yok')}</div></div>`;
    el.innerHTML = html;
    return;
  }

  gununSiniflari
    .flatMap((si, idx) => gunOturumlari(si, tarih).map(o => ({ si, idx, o })))
    .forEach(({ si, idx, o }) => {
      const aktifOgList = yoklamaOgrenciListesi(si, tarih, o.id);
      const gelenSayisi = S.yoklamalar.filter(y => y.sinifId === o.id && y.tarih === tarih).length;
      const alindiMi = gelenSayisi > 0;
      const renk = RENK_BAR[idx % RENK_BAR.length];

      html += `<div class="yk-kart" style="--kc:${renk};" onclick="yoklamaAlBaslat('${o.id}','${tarih}')">
      <div class="yk-ust"><div class="yk-ad tek-satir-sigdir">${si.ad}</div><span class="chev-btn" style="--kart-renk:var(--k)">›</span></div>
      <div class="yk-orta"><span class="yk-saat">${o.saat}</span><span class="yk-say">${ogrenciAdet(aktifOgList.length)}</span>
        <span class="badge ${alindiMi ? (gelenSayisi === aktifOgList.length && aktifOgList.length > 0 ? 'badge-green' : 'badge-amber') : 'badge-gray'}">${alindiMi ? gelenSayisi + '/' + aktifOgList.length : t('yoklama_henuz_alinmadi')}</span></div>${telafiSatir(o)}
      <div class="yk-alt">${alindiMi ? `<button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();yoklamaAlBaslat('${o.id}','${tarih}',true)">✎ ${t('duzenle')}</button>` : ''}<button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();yoklamaGecmis('${si.id}')">${t('gecmis')}</button></div>
    </div>`;
    });

  iptalSiniflar.forEach(si => {
    html += `<div class="yk-kart yk-iptal" style="--kc:var(--sade-g,#8d8d99);cursor:default;"><div class="yk-ust"><div class="yk-ad tek-satir-sigdir">🚫 ${si.ad}</div></div><div class="yk-orta"><span class="yk-saat">${si.saat}</span><span class="yk-say">${L3('Ders iptal edildi', 'Class cancelled', 'Занятие отменено')}</span></div></div>`;
  });

  el.innerHTML = html;
}
