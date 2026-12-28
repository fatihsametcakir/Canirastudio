import { CUR_SINIF, PAGE, S, S_RAW } from '../cekirdek/durum.js';
import { AUTH, authGiris } from '../cekirdek/oturum.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { girisHataKaydet, girisHataSifirla, girisKilitMesaj, girisKilitSaniye } from '../giris/yonetici-girisi.js';
import { onayKendiEposta } from '../onay/onay-talebi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { goBack } from '../ortak/gezinme.js';
import { closeModal, confirm_, openModal } from '../ortak/pencere.js';
import { SUBE, subeAktifMi, subeVarsayilanId } from '../sube/sube.js';
import { drawerAc, drawerKapat } from '../uygulama/menu.js';
import { renderAll, setSyncing } from '../uygulama/veri-akisi.js';
import { veriSilListele } from './kayit-silme.js';

// ── VERİ YÖNETİMİ: ÖĞRENCİ / SINIF SİL (şifre onaylı) ───────────────────
// Silme butonları sadece hamburger menü > Veri Yönetimi içinde. Silmeden önce
// giriş şifresi istenir. Ödemesi olan öğrenci veya sınıf SİLİNEMEZ (gelir-gider
// ve hakediş raporları bozulmasın); bunlar pasife alınır.
export let _VERI_SIL = { tur: null, id: null };
export function veriSilAc(tur) {
  confirm_(
    '🔒 Şifre gerekecek',
    (tur === 'ogrenci' ? 'Öğrenci' : 'Sınıf') +
      ' silme işlemi için giriş şifrenizi girmeniz istenecek. Devam etmek istiyor musunuz?',
    () => veriSilAcGercek(tur)
  );
}
export function veriSilAcGercek(tur) {
  if (typeof drawerKapat === 'function') drawerKapat();
  _VERI_SIL = {
    tur,
    id: null,
    sube: typeof subeAktifMi === 'function' && subeAktifMi() ? SUBE.aktif : 'hepsi',
    sinif: 'hepsi'
  };
  document.getElementById('veri-sil-baslik').textContent = tur === 'ogrenci' ? '👤 Öğrenci Sil' : '🏫 Sınıf Sil';
  document.getElementById('veri-sil-ara').value = '';
  {
    const c = document.getElementById('veri-sil-ara-clear');
    if (c) c.classList.remove('visible');
  }
  veriSilFiltreCiz();
  veriSilGeri();
  openModal('m-veri-sil');
}
export function veriSilVazgec() {
  closeModal('m-veri-sil');
  drawerAc();
}
export function veriSilGeri() {
  _VERI_SIL.id = null;
  document.getElementById('veri-sil-liste-alani').style.display = 'block';
  document.getElementById('veri-sil-onay-alani').style.display = 'none';
  document.getElementById('veri-sil-sifre').value = '';
  document.getElementById('veri-sil-hata').style.display = 'none';
  veriSilListele();
}
export function veriSilSiniflar() {
  const hepsi = typeof S_RAW !== 'undefined' && S_RAW.siniflar ? S_RAW.siniflar : S.siniflar;
  const sb = _VERI_SIL.sube;
  if (typeof subeAktifMi === 'function' && subeAktifMi() && sb && sb !== 'hepsi')
    return hepsi.filter(si => (si.subeId || subeVarsayilanId()) === sb);
  return hepsi;
}
function veriSilFiltreCiz() {
  const kutu = document.getElementById('veri-sil-filtre');
  if (!kutu) return;
  if (_VERI_SIL.tur !== 'sinif') {
    kutu.style.display = 'none';
    return;
  }
  kutu.style.display = 'flex';
  const sube = document.getElementById('veri-sil-sube'),
    sinif = document.getElementById('veri-sil-sinif');
  const cokSube = typeof subeAktifMi === 'function' && subeAktifMi();
  sube.style.display = cokSube ? '' : 'none';
  if (cokSube) {
    sube.innerHTML = SUBE.liste
      .map(b => '<option value="' + b.id + '">' + String(b.ad).replace(/</g, '&lt;') + '</option>')
      .join('');
    sube.value = _VERI_SIL.sube;
  }
  const l = veriSilSiniflar()
    .slice()
    .sort((a, b) => (a.ad || '').localeCompare(b.ad || '', 'tr'));
  if (_VERI_SIL.sinif !== 'hepsi' && !l.some(x => x.id === _VERI_SIL.sinif)) _VERI_SIL.sinif = 'hepsi';
  sinif.innerHTML =
    '<option value="hepsi">Tüm sınıflar</option>' +
    l.map(x => '<option value="' + x.id + '">' + String(x.ad || '').replace(/</g, '&lt;') + '</option>').join('');
  sinif.value = _VERI_SIL.sinif;
}
export function veriSilSubeSec(v) {
  _VERI_SIL.sube = v;
  _VERI_SIL.sinif = 'hepsi';
  veriSilFiltreCiz();
  veriSilListele();
}
export function veriSilSinifSec(v) {
  _VERI_SIL.sinif = v;
  veriSilListele();
}
function veriSilOdemeleri(tur, id) {
  const od = typeof S_RAW !== 'undefined' && S_RAW.odemeler ? S_RAW.odemeler : S.odemeler;
  return od.filter(o => (tur === 'ogrenci' ? o.ogrenciId === id : o.sinifId === id));
}
export async function veriSilOnayla() {
  const { tur, id } = _VERI_SIL;
  if (!id) return;
  const hata = document.getElementById('veri-sil-hata');
  // Savunma: ödemesi olan kayıt hiçbir şekilde silinmez
  if (veriSilOdemeleri(tur, id).length) {
    hata.textContent = 'Ödemesi olan kayıt silinemez.';
    hata.style.display = 'block';
    return;
  }
  const girilen = (document.getElementById('veri-sil-sifre').value || '').trim();
  if (!girilen) {
    hata.textContent = 'Şifreyi gir.';
    hata.style.display = 'block';
    return;
  }
  const btn = document.getElementById('veri-sil-btn');
  if (btn.disabled) return;
  btn.disabled = true;
  // Giriş şifresi, Firebase hesabıyla yeniden doğrulanır
  let sifreDogru = false;
  {
    let em = AUTH.email;
    try {
      if (!em) em = localStorage.getItem('giris_email');
    } catch (e) {}
    if (girisKilitSaniye('giris_kilit_admin') > 0) {
      hata.textContent = girisKilitMesaj(girisKilitSaniye('giris_kilit_admin'));
      hata.style.display = 'block';
      btn.disabled = false;
      return;
    }
    if (em) {
      try {
        await authGiris(em, girilen);
        sifreDogru = true;
        girisHataSifirla('giris_kilit_admin');
      } catch (e) {
        girisHataKaydet('giris_kilit_admin');
      }
    }
  }
  if (!sifreDogru) {
    hata.textContent = 'Şifre hatalı.';
    hata.style.display = 'block';
    document.getElementById('veri-sil-sifre').value = '';
    document.getElementById('veri-sil-sifre').focus();
    btn.disabled = false;
    return;
  }
  setSyncing(true);
  try {
    if (tur === 'ogrenci') {
      const _og = S.ogrenciler.find(o => o.id === id);
      await ogrenciSilCekirdek(id);
      await db
        .collection('onay_talepleri')
        .add({
          tip: 'genel',
          islem: 'kayit_silindi',
          anahtar: 'sil:' + id,
          hedefAd: 'Öğrenci silindi: ' + (_og ? ((_og.ad || '') + ' ' + (_og.soyad || '')).trim() : id),
          satirlar: [],
          farklar: [],
          args: {},
          talepEden: onayKendiEposta(),
          talepZaman: Date.now(),
          durum: 'onaylandi',
          karar: { kisi: onayKendiEposta(), zaman: Date.now() }
        })
        .catch(() => {});
    } else {
      const _si = S.siniflar.find(x => x.id === id);
      await sinifSilCekirdek(id);
      await db
        .collection('onay_talepleri')
        .add({
          tip: 'genel',
          islem: 'kayit_silindi',
          anahtar: 'sil:' + id,
          hedefAd: 'Sınıf silindi: ' + (_si ? _si.ad : id),
          satirlar: [],
          farklar: [],
          args: {},
          talepEden: onayKendiEposta(),
          talepZaman: Date.now(),
          durum: 'onaylandi',
          karar: { kisi: onayKendiEposta(), zaman: Date.now() }
        })
        .catch(() => {});
    }
    closeModal('m-veri-sil');
    showToast((tur === 'ogrenci' ? 'Öğrenci' : 'Sınıf') + ' silindi', 'success');
  } catch (e) {
    hata.textContent = 'Silinemedi: ' + e.message;
    hata.style.display = 'block';
  }
  btn.disabled = false;
  setSyncing(false);
}
async function ogrenciSilCekirdek(id) {
  // Sınıf kayıtlarından çıkar (ödemesi olan öğrenci buraya hiç gelmez)
  for (const si of S.siniflar) {
    const yeniKayitlar = (si.kayitlar || []).filter(k => k.ogrenciId !== id);
    if (yeniKayitlar.length !== (si.kayitlar || []).length) {
      await db.collection('siniflar').doc(si.id).update({ kayitlar: yeniKayitlar });
    }
  }
  await db.collection('ogrenciler').doc(id).delete();
  _poll('ogrenciler');
  _poll('siniflar');
  if (typeof renderAll === 'function') renderAll();
}
async function sinifSilCekirdek(id) {
  await db.collection('siniflar').doc(id).delete();
  _poll('siniflar');
  if (PAGE === 'sinif-detay' && CUR_SINIF === id) goBack();
  else if (typeof renderAll === 'function') renderAll();
}
