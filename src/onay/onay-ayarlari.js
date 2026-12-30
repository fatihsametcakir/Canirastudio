import { db } from '../cekirdek/veritabani.js';
import { L3, t } from '../dil/ceviri.js';
import { onayKendiEposta } from './onay-talebi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { confirm_ } from '../ortak/pencere.js';

export const ONAY_BASLIK_RENK = {
  sinif_birlestir: 'var(--purple)',
  ogrenci_tasi: 'var(--cyan)',
  ogrenci_pasif: 'var(--accent)',
  sinif_kapat: 'var(--accent)',
  ozel_paket_sil: 'var(--accent)',
  ozel_odeme_sil: 'var(--accent)',
  gider_ayar: 'var(--amber)'
};
// ── ONAY AYARLARI (yalnızca yetkili kişi): işlem türü bazında onay gerekli mi? ──
const ONAY_AYAR_EPOSTA = 'fatihsametcakir@gmail.com';
export const ONAY_TURLER = [
  { k: 'odeme_duzenle', ad: 'Ödeme düzenleme (grup)' },
  { k: 'odeme_sil', ad: 'Ödeme iptali (grup)' },
  { k: 'ozel_odeme_duzenle', ad: 'Özel ders ödemesi düzenleme' },
  { k: 'ozel_odeme_sil', ad: 'Özel ders ödemesi iptali' },
  { k: 'ozel_paket_sil', ad: 'Özel ders paketi iptali' },
  { k: 'ogrenci_pasif', ad: 'Öğrenciyi pasife alma' },
  { k: 'sinif_cikar', ad: 'Öğrenciyi sınıftan çıkarma' },
  { k: 'ogrenci_tasi', ad: 'Öğrenci taşıma' },
  { k: 'sinif_duzenle', ad: 'Sınıf düzenleme' },
  { k: 'sinif_kapat', ad: 'Sınıf kapatma / yeniden açma' },
  { k: 'gider_ayar', ad: 'Kira / gider ayarları' },
  { k: 'egitmen_duzenle', ad: 'Eğitmen düzenleme' },
  { k: 'sube_ayar', ad: 'Şube ayarları' },
  { k: 'studyo_ayar', ad: 'Stüdyo ayarları' },
  { k: 'ozel_studyo_ayar', ad: 'Özel stüdyo ayarları' },
  { k: 'dans_ayar', ad: 'Dans türü ayarları' }
];
export function onayAyarYetkili() {
  try {
    return onayKendiEposta() === ONAY_AYAR_EPOSTA;
  } catch (e) {
    return false;
  }
}
export let _ONAYSIZ = 0;
// Onay kapalı mı? (senkron okuma için önbellek; asıl karar işlem anında Firestore'dan verilir)
const ONAY_DOGRUDAN_METIN = ''; // onay kapalıyken onayla ilgili hiçbir metin gösterilmez
export let ONAY_KAPALI_ONBELLEK = {};
/** @param {string} tur */
export function onayKapaliMi(tur) {
  if (tur === 'sinif_ac') tur = 'sinif_kapat';
  return ONAY_KAPALI_ONBELLEK[tur] === true;
}
/** @param {string} tur */
export function onayBaslik(tur) {
  return onayKapaliMi(tur) ? 'Emin misiniz?' : t('onay_baslik');
}
/** @param {string} tur @param {string} [anahtar] */
export function onayAciklama(tur, anahtar) {
  return onayKapaliMi(tur) ? ONAY_DOGRUDAN_METIN : t(anahtar || 'onay_gonderilecek');
}
async function onayKapaliYukle() {
  try {
    const d = await db.collection('ayarlar').doc('onayAyarlari').get();
    ONAY_KAPALI_ONBELLEK = (d.exists && d.data() && d.data().kapali) || {};
  } catch (e) {}
}
// Tüm cihazlarda ortak (Firestore ayarlar/onayAyarlari). Okunamazsa güvenli taraf: onay GEREKLİ.
/** @param {string} tur */
export async function onayGerekliMi(tur) {
  try {
    if (tur === 'sinif_ac') tur = 'sinif_kapat';
    if (tur === 'ozel_ders_iptal') return true; // yapılmayan geçmiş özel dersin iptali her zaman onaya gider (Fatih 26 Aralık)
    const d = await db.collection('ayarlar').doc('onayAyarlari').get();
    ONAY_KAPALI_ONBELLEK = (d.exists && d.data() && d.data().kapali) || {};
    return !(d.exists && d.data() && d.data().kapali && d.data().kapali[tur] === true);
  } catch (e) {
    return true;
  }
}
export function onayAyarAc() {
  if (!onayAyarYetkili()) {
    showToast('Bu ayar yalnızca yetkili kişiye açık.', 'error');
    return;
  }
  const mevcut = document.getElementById('veri-kontrol');
  if (mevcut) mevcut.remove();
  const ov = document.createElement('div');
  ov.id = 'veri-kontrol';
  ov.style.cssText =
    'position:fixed;inset:0;z-index:9000;background:rgba(8,8,14,.72);display:flex;align-items:flex-start;justify-content:center;padding:max(16px,calc(env(safe-area-inset-top,0px) + 8px)) 14px max(16px,env(safe-area-inset-bottom,0px));';
  ov.onclick = e => {
    if (e.target === ov) ov.remove();
  };
  ov.innerHTML =
    '<div style="background-color:var(--surface);border:2px solid #d9ac52b0;border-radius:var(--radius);width:100%;max-width:420px;height:min(640px,100%);display:flex;flex-direction:column;box-shadow:0 18px 50px rgba(0,0,0,.6);">' +
    '<div style="padding:14px 16px 8px;border-bottom:1px solid #d9ac52a6;"><div style="font-family:Inter,sans-serif;font-size:19px;font-weight:600;color:#d9ac52;">Onay Ayarları</div>' +
    '<div style="font-size:12px;color:var(--text2);margin-top:2px;">Açık: başka yöneticinin onayına gider. Kapalı: hemen uygulanır. Tüm cihazlarda geçerli.</div></div>' +
    '<div style="display:flex;gap:8px;padding:10px 14px 0;"><button class="btn btn-sm" style="flex:1;background:var(--greenbg);color:var(--green);border:1px solid #34d39950;" onclick="onayAyarTumu(true)">Tümünü AÇ</button><button class="btn btn-sm" style="flex:1;background:#ef444422;color:var(--red);border:1px solid #ef444450;" onclick="onayAyarTumu(false)">Tümünü KAPAT</button></div>' +
    '<div id="onay-ayar-liste" style="overflow-y:auto;padding:6px 14px;flex:1;min-height:0;display:flex;flex-direction:column;"><div style="color:var(--text3);font-size:13px;">Yükleniyor…</div></div>' +
    '<div style="padding:14px 14px 12px;border-top:1px solid var(--border2);"><button class="btn" style="width:100%;" onclick="document.getElementById(\'veri-kontrol\').remove()">Kapat</button></div></div>';
  document.body.appendChild(ov);
  ov.__acilis = Date.now();
  (async () => {
    let kapali = {};
    try {
      const d = await db.collection('ayarlar').doc('onayAyarlari').get();
      if (d.exists && d.data() && d.data().kapali) kapali = d.data().kapali;
    } catch (e) {}
    const el = document.getElementById('onay-ayar-liste');
    if (!el) return;
    el.addEventListener(
      'scroll',
      function () {
        el.__kay = Date.now();
      },
      { passive: true }
    );
    el.innerHTML = ONAY_TURLER.map(x => {
      const acik = kapali[x.k] !== true;
      return (
        '<div style="display:flex;align-items:center;gap:8px;flex:none;min-height:48px;border-top:1px solid var(--border2);"><div style="flex:1;font-size:12.5px;color:var(--text);line-height:1.2;">' +
        x.ad +
        '</div>' +
        '<button class="btn btn-sm onay-ayar-btn" data-k="' +
        x.k +
        '" data-acik="' +
        (acik ? 1 : 0) +
        '" onclick="onayAyarDegistir(this)" style="width:80px;min-width:0;padding:3px 4px;font-size:11.5px;' +
        (acik
          ? 'background:var(--greenbg);color:var(--green);border:1px solid #34d39950;'
          : 'background:#ef444422;color:var(--red);border:1px solid #ef444450;') +
        '">' +
        (acik ? 'Onay AÇIK' : 'Onay KAPALI') +
        '</button></div>'
      );
    }).join('');
  })();
}
// cssText'i baştan yazmak dokunma alanı betiğinin eklediği 'position:relative' ve --dkx/--dky'yi siliyordu: görünmez dokunma alanı (.dk::after) tüm pencereye yayılıp sonraki dokunuşları bu düğmeye çeviriyordu (Fatih 20 Aralık 15:13)
/** @param {boolean} acik */
function onayBtnStilYaz(btn, acik) {
  var p = btn.style.position,
    x = btn.style.getPropertyValue('--dkx'),
    y = btn.style.getPropertyValue('--dky');
  btn.style.cssText = onayAyarStil(acik);
  if (p) btn.style.position = p;
  if (x) btn.style.setProperty('--dkx', x);
  if (y) btn.style.setProperty('--dky', y);
}
/** @param {boolean} acik */
function onayAyarStil(acik) {
  return (
    'width:80px;min-width:0;padding:3px 4px;font-size:11.5px;' +
    (acik
      ? 'background:var(--greenbg);color:var(--green);border:1px solid #34d39950;'
      : 'background:#ef444422;color:var(--red);border:1px solid #ef444450;')
  );
}
export async function onayAyarTumu(acik) {
  if (!onayAyarYetkili()) return;
  const mesaj = acik
    ? 'Tüm işlemlerde onay AÇILSIN mı? (hepsi yeniden başka yöneticinin onayına gider)'
    : 'Tüm işlemlerde onay KAPATILSIN mı? (ödeme silme, taşıma, sınıf kapatma dahil hepsi onaysız, hemen uygulanır)';
  confirm_(acik ? 'Tümünü Aç' : 'Tümünü Kapat', mesaj, async () => {
    try {
      const kapali = {};
      if (!acik)
        ONAY_TURLER.forEach(x => {
          kapali[x.k] = true;
        });
      await db
        .collection('ayarlar')
        .doc('onayAyarlari')
        .set({ kapali, guncelleyen: onayKendiEposta(), zaman: Date.now() });
      ONAY_KAPALI_ONBELLEK = kapali;
      document.querySelectorAll('.onay-ayar-btn').forEach(btn => {
        btn.dataset.acik = acik ? '1' : '0';
        btn.textContent = acik ? 'Onay AÇIK' : 'Onay KAPALI';
        onayBtnStilYaz(btn, acik);
      });
      showToast(acik ? 'Tüm onaylar açıldı' : 'Tüm onaylar kapatıldı', 'success');
    } catch (e) {
      showToast('Kaydedilemedi: ' + e.message, 'error');
    }
  });
}
export async function onayAyarDegistir(btn) {
  if (!onayAyarYetkili()) return;
  // Yanlışlıkla dokunma koruması (Fatih 20 Aralık 15:00: 'Kapat'a basınca alttaki onay açık/kapalı değişiyor'): pencere yeni açıldıysa, liste az önce kaydırıldıysa
  // ya da tıklama düğmenin üstünde değilse (kayan/yönlenen tıklama) yok sayılır
  try {
    const ov = document.getElementById('veri-kontrol'),
      li = document.getElementById('onay-ayar-liste'),
      ev = window.event;
    if (ov && ov.__acilis && Date.now() - ov.__acilis < 900) return;
    if (li && li.__kay && Date.now() - li.__kay < 400) return;
    if (ev && ev.isTrusted && typeof ev.clientX === 'number' && (ev.clientX || ev.clientY)) {
      const r = btn.getBoundingClientRect();
      if (ev.clientX < r.left - 1 || ev.clientX > r.right + 1 || ev.clientY < r.top - 1 || ev.clientY > r.bottom + 1)
        return;
    }
  } catch (_) {}
  const k = btn.dataset.k,
    yeniAcik = btn.dataset.acik !== '1';
  const satirAd = ((btn.parentElement.firstElementChild || {}).textContent || '').trim();
  confirm_(
    yeniAcik
      ? L3('Onay Açılsın mı?', 'Turn Approval On?', 'Включить подтверждение?')
      : L3('Onay Kapatılsın mı?', 'Turn Approval Off?', 'Отключить подтверждение?'),
    satirAd +
      ': ' +
      (yeniAcik
        ? L3(
            'bu işlem başka yöneticinin onayına gidecek.',
            "this action will need another manager's approval.",
            'это действие потребует подтверждения другого администратора.'
          )
        : L3(
            'bu işlem artık onaysız, hemen uygulanacak.',
            'this action will now apply immediately, without approval.',
            'это действие будет применяться сразу, без подтверждения.'
          )),
    function () {
      return onayAyarUygula(btn, k, yeniAcik);
    }
  );
}
/** @param {boolean} yeniAcik */
async function onayAyarUygula(btn, k, yeniAcik) {
  btn.disabled = true;
  try {
    const d = await db.collection('ayarlar').doc('onayAyarlari').get();
    const kapali = { ...((d.exists && d.data() && d.data().kapali) || {}) };
    if (yeniAcik) delete kapali[k];
    else kapali[k] = true;
    await db
      .collection('ayarlar')
      .doc('onayAyarlari')
      .set({ kapali, guncelleyen: onayKendiEposta(), zaman: Date.now() });
    ONAY_KAPALI_ONBELLEK = kapali;
    btn.dataset.acik = yeniAcik ? '1' : '0';
    btn.textContent = yeniAcik ? 'Onay AÇIK' : 'Onay KAPALI';
    onayBtnStilYaz(btn, yeniAcik);
    showToast(yeniAcik ? 'Onay açıldı' : 'Onay kapatıldı — bu işlem artık hemen uygulanır', 'success');
  } catch (e) {
    showToast('Kaydedilemedi: ' + e.message, 'error');
  }
  btn.disabled = false;
}

// Başka modüllerden değiştirilebilen değerler
/** @param {number} v */
export function ata__ONAYSIZ(v) {
  return (_ONAYSIZ = v);
}

export function baslat() {
  setTimeout(() => {
    try {
      onayKapaliYukle();
    } catch (e) {}
  }, 5000);
  setInterval(() => {
    try {
      if (!document.hidden) onayKapaliYukle();
    } catch (e) {}
  }, 60000);
}
