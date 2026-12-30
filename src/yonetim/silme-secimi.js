// Öğrenci Sil / Sınıf Sil ekranındaki seçim
import { S, S_RAW } from '../cekirdek/durum.js';
import { subeAktifMi, subeVarsayilanId } from '../sube/sube-verisi.js';

// ── VERİ YÖNETİMİ: ÖĞRENCİ / SINIF SİL (şifre onaylı) ───────────────────
// Silme butonları sadece hamburger menü > Veri Yönetimi içinde. Silmeden önce
// giriş şifresi istenir. Ödemesi olan öğrenci veya sınıf SİLİNEMEZ (gelir-gider
// ve hakediş raporları bozulmasın); bunlar pasife alınır.
export let _VERI_SIL = { tur: null, id: null };
export function veriSilSiniflar() {
  const hepsi = typeof S_RAW !== 'undefined' && S_RAW.siniflar ? S_RAW.siniflar : S.siniflar;
  const sb = _VERI_SIL.sube;
  if (typeof subeAktifMi === 'function' && subeAktifMi() && sb && sb !== 'hepsi')
    return hepsi.filter(si => (si.subeId || subeVarsayilanId()) === sb);
  return hepsi;
}

export function ata__VERI_SIL(v) {
  return (_VERI_SIL = v);
}
