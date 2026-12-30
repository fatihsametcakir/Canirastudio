import { ORTAM } from '../cekirdek/ortam.js';
import { S, S_RAW } from '../cekirdek/durum.js';
import { L3 } from '../dil/ceviri.js';
import { __sigdirHepsi } from '../ekran/kutuya-sigdirma.js';
import { renderTemaGrid } from '../ekran/tema-anahtari.js';
import { renderKayitAdmin } from '../kayit-formu/yonetim.js';
import { ogSayilanAktifMi } from '../ogrenci/ogrenci-bilgi.js';
import { onayAyarYetkili } from '../onay/onay-ayarlari.js';
import { goTo, setTopbar } from '../ortak/gezinme.js';
import { waSablonYukle } from '../ortak/whatsapp.js';
import { openRaporSayfa } from '../rapor/rapor-gezinme.js';
import { SUBE, subeAktifMi, subeVarsayilanId } from '../sube/sube.js';
import { yedekDurumYukle } from '../yonetim/github-yedek.js';
import { benimAdimiDoldur, kullaniciListele } from '../yonetim/kullanicilar.js';

// ── DRAWER ────────────────────────────────────────────
// Yarışma uygulamasına aktif öğrenci listesini "köprü" olarak aktarır (aynı adreste çalıştıkları için localStorage paylaşılabiliyor)
export function yarismayaAc() {
  try {
    // Öğrenciler hangi şube(ler)de? (sınıf kaydı olduğu şubeler + öğrenciye atanmış şubeler). Tüm şubelerin öğrencileri alınır; süzme yarışma ekranında yapılır.
    const cok = typeof subeAktifMi === 'function' && subeAktifMi();
    const varsayilan = cok ? subeVarsayilanId() : null;
    const hamSiniflar = typeof S_RAW !== 'undefined' && S_RAW.siniflar ? S_RAW.siniflar : S.siniflar;
    const hamOgr = typeof S_RAW !== 'undefined' && S_RAW.ogrenciler ? S_RAW.ogrenciler : S.ogrenciler;
    const subeMap = {};
    if (cok) {
      hamSiniflar
        .filter(si => (si.durum || 'aktif') !== 'pasif')
        .forEach(si => {
          const sid = si.subeId || varsayilan;
          (si.kayitlar || []).forEach(k => {
            (subeMap[k.ogrenciId] = subeMap[k.ogrenciId] || new Set()).add(sid);
          });
        });
    }
    const gor = new Set();
    const liste = hamOgr
      .filter(ogSayilanAktifMi)
      .filter(o => {
        if (gor.has(o.id)) return false;
        gor.add(o.id);
        return true;
      })
      .map(o => {
        const set = new Set(subeMap[o.id] || []);
        if (cok) {
          (Array.isArray(o.subeIds) ? o.subeIds : []).forEach(x => set.add(x));
          if (!set.size) set.add(varsayilan);
        }
        return {
          isim: (o.ad + ' ' + (o.soyad || '')).trim(),
          cinsiyet: o.cinsiyet === 'e' ? 'E' : 'K',
          subeler: [...set]
        };
      })
      .sort((a, b) => a.isim.localeCompare(b.isim, 'tr'));
    localStorage.setItem('canira_ogrenci_listesi', JSON.stringify(liste));
    localStorage.setItem('canira_subeler', JSON.stringify(cok ? SUBE.liste : []));
    localStorage.setItem('canira_sube_aktif', cok ? SUBE.aktif : '');
  } catch (e) {
    /* köprü veri yazılamazsa sessizce geç, yarışma uygulaması yine de manuel girişle çalışır */
  }
  // Menü açık kalır: Jack & Jill yeni sekmede açılır, geri dönünce hamburger menü yerinde durur (Fatih 21 Aralık 00:08)
  window.open(ORTAM.yarisma, '_blank');
}
export function drawerAc() {
  try {
    const b = document.getElementById('drawerBtnOnayAyar');
    if (b) b.style.display = onayAyarYetkili() ? 'block' : 'none';
  } catch (e) {}
  document.getElementById('drawer').classList.add('open');
  try {
    if (__sigdirHepsi) __sigdirHepsi();
  } catch (e) {}
  document.getElementById('drawerOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
  waSablonYukle();
  renderTemaGrid();
}
// Menüden bir ekran/pencere açılınca, o kapanınca hamburger menüye geri dönülür
export let _DRAWER_FLAG = 0,
  _SAYFA_DRAWER = false;
export const _MODAL_DRAWER = new Set();
export function drawerSayfaAc(p, btn) {
  goTo(p, null);
  if (p === 'kayit-taslak') renderKayitAdmin();
  let b = ((btn && btn.textContent) || p).trim();
  setTopbar(true, b);
  _SAYFA_DRAWER = true;
  _DRAWER_FLAG = 0;
  {
    const f = document.getElementById('mainFab');
    if (f) f.style.display = 'none';
  }
}
/** @param {boolean} [manuel] */
export function drawerKapat(manuel) {
  if (manuel !== true && document.getElementById('drawer').classList.contains('open')) _DRAWER_FLAG = Date.now();
  document.getElementById('drawer').classList.remove('open');
  document.getElementById('drawerOverlay').classList.remove('open');
  document.body.style.overflow = '';
}
export function accToggle(id) {
  const body = document.getElementById(id);
  const arr = document.getElementById('arr-' + id);
  if (!body) return;
  const acik = body.classList.toggle('open');
  if (arr) arr.classList.toggle('open', acik);
  if (acik && id === 'acc-yedek' && typeof yedekDurumYukle === 'function') yedekDurumYukle();
  if (acik && id === 'acc-guvenlik') {
    if (typeof benimAdimiDoldur === 'function') benimAdimiDoldur();
    if (typeof kullaniciListele === 'function') kullaniciListele();
  }
}
/* Hamburger bölümleri tam ekran sayfa (Yedekleme / Veri Yönetimi / Tehlikeli İşlemler) */
let ACC_SAYFA = {
  yedek: ['acc-yedek', 'acc_yedek', null],
  veri: ['acc-veri', 'acc_veri', null],
  tehlike: ['acc-tehlike', null, ['Tehlikeli İşlemler', 'Danger Zone', 'Опасные действия']]
};
/** @param {string} k */
function accSayfaYerlestir(k) {
  var c = ACC_SAYFA[k],
    b = document.getElementById(c[0]),
    pg = document.getElementById('pg-' + k);
  if (!b || !pg) return;
  if (b.parentElement !== pg) {
    b.__yer = b.parentElement;
    b.__sonra = b.nextSibling;
    pg.appendChild(b);
  }
  b.classList.add('open');
  if (k === 'yedek' && typeof yedekDurumYukle === 'function') yedekDurumYukle();
}
/** @param {string} k */
function accSayfaAc(k) {
  var c = ACC_SAYFA[k];
  openRaporSayfa(k, c[1] || 'acc_veri', function () {
    accSayfaYerlestir(k);
  });
  if (c[2]) setTopbar(true, L3(c[2][0], c[2][1], c[2][2]));
}
export function yedekSayfaAc() {
  accSayfaAc('yedek');
}
export function veriSayfaAc() {
  accSayfaAc('veri');
}
export function tehlikeSayfaAc() {
  accSayfaAc('tehlike');
}
export function guvenlikSayfaAc() {
  openRaporSayfa('guvenlik', 'acc_guvenlik', function () {
    try {
      benimAdimiDoldur();
    } catch (e) {}
    try {
      kullaniciListele();
    } catch (e) {}
  });
}

// Başka modüllerden değiştirilebilen değerler
/** @param {number} v */
export function ata__DRAWER_FLAG(v) {
  return (_DRAWER_FLAG = v);
}
/** @param {boolean} v */
export function ata__SAYFA_DRAWER(v) {
  return (_SAYFA_DRAWER = v);
}

export function baslat() {
  (function () {
    Object.keys(ACC_SAYFA).forEach(function (k) {
      var pg = document.getElementById('pg-' + k);
      if (!pg) return;
      new MutationObserver(function () {
        if (pg.classList.contains('active')) return;
        var b = document.getElementById(ACC_SAYFA[k][0]);
        if (b && b.parentElement === pg && b.__yer) {
          b.classList.remove('open');
          b.__yer.insertBefore(b, b.__sonra && b.__sonra.parentNode === b.__yer ? b.__sonra : null);
        }
      }).observe(pg, { attributes: true, attributeFilter: ['class'] });
    });
  })();
}
