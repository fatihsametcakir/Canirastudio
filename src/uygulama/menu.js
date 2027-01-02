import { ORTAM } from '../cekirdek/ortam.js';
import { S, S_RAW } from '../cekirdek/durum.js';
import { L3 } from '../dil/ceviri.js';
import { renderKayitAdmin } from '../kayit-formu/yonetim.js';
import { ogSayilanAktifMi } from '../ogrenci/ogrenci-bilgi.js';
import { goTo, setTopbar } from '../ortak/gezinme.js';
import { yedekDurumYukle } from '../yonetim/github-yedek.js';
import { benimAdimiDoldur, kullaniciListele } from '../yonetim/kullanicilar.js';
import { SUBE, subeAktifMi, subeVarsayilanId } from '../sube/sube-verisi.js';
import { ata__DRAWER_FLAG, ata__SAYFA_DRAWER } from '../ortak/yan-menu.js';
import { openRaporSayfa } from '../ortak/tam-sayfa.js';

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
export function drawerSayfaAc(p, btn) {
  goTo(p, null);
  if (p === 'kayit-taslak') renderKayitAdmin();
  let b = ((btn && btn.textContent) || p).trim();
  setTopbar(true, b);
  ata__SAYFA_DRAWER(true);
  ata__DRAWER_FLAG(0);
  {
    const f = document.getElementById('mainFab');
    if (f) f.style.display = 'none';
  }
}
/** @param {string} id */
export function accToggle(id) {
  const body = document.getElementById(id);
  const arr = document.getElementById('arr-' + id);
  if (!body) return;
  const menude = !body.classList.contains('open') && body.closest('#drawer');
  if (menude)
    document.querySelectorAll('#drawer .acc-body.open').forEach(x => {
      // menüde aynı anda tek bölüm açık kalır
      x.classList.remove('open');
      const a = document.getElementById('arr-' + x.id);
      if (a) a.classList.remove('open');
    });
  const acik = body.classList.toggle('open');
  if (arr) arr.classList.toggle('open', acik);
  if (acik && id === 'acc-yedek' && typeof yedekDurumYukle === 'function') yedekDurumYukle();
  if (acik && id === 'acc-guvenlik') {
    if (typeof benimAdimiDoldur === 'function') benimAdimiDoldur();
    if (typeof kullaniciListele === 'function') kullaniciListele();
  }
  if (menude) setTimeout(() => body.parentElement.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 30);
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
