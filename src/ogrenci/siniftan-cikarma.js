import { CUR_KAYIT, CUR_SINIF, S } from '../cekirdek/durum.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { ogrenciIadeHesapla } from '../hesap/iade.js';
import { paketOdemeleriniIsaretle } from '../odeme/manuel-ders.js';
import { toggleOgrenciDurum } from './ogrenci-durumu.js';
import { ogrenciOlayEkle } from './ogrenci-gecmisi.js';
import { ONAY_ISLEM, OnayGecersiz } from '../onay/onay-islemleri.js';
import { onayIste, onayMesaji } from '../onay/onay-talebi.js';
import { closeModal, confirm_ } from '../ortak/pencere.js';

// ── SINIFTAN ÇIKAR (sınıf içi ve öğrenci detayı ortak) ─────────────────
// Eğitmen hakedişi etkilenmesin diye paket kayıtlı öğrencinin ödemeleri paketTipi ile
// işaretlenir: kayıt silindikten sonra da ödemeler ders tarihlerine göre aynen sayılır.
// Çıkarma iade YAPMAZ; kalan ders için iade gerekiyorsa önce "Öğrenciyi Pasife Al" kullanılır.
/** @param {string} ogId @param {string} siId */
export function sinifCikarUyariMetni(ogId, siId) {
  const og = S.ogrenciler.find(o => o.id === ogId),
    si = S.siniflar.find(s => s.id === siId);
  let m = `${og ? ((og.ad || '') + ' ' + (og.soyad || '')).trim() : 'Öğrenci'}, ${si ? si.ad : 'sınıf'} sınıfından çıkarılacak. Ödemeleri ve eğitmen hakedişi aynen kalır (ödemeler ders tarihlerine göre sayılmaya devam eder).`;
  const c = ogrenciIadeHesapla(ogId).siniflar.find(x => x.si.id === siId);
  if (c && c.tutar > 0)
    m += ` Bu sınıfta ödemesi alınmış ${c.kalanDers} ders kaldı (${Math.round(c.tutar).toLocaleString('tr-TR')} ₺); çıkarınca iade yapılmaz. İade gerekiyorsa önce "Öğrenciyi Pasife Al" ile iadeyi kaydet.`;
  return m;
}
/** @param {string} siId @param {string} kayitId */
export async function ogrenciSinifCikarCekirdek(siId, kayitId, ek) {
  const si = S.siniflar.find(s => s.id === siId);
  const k = si && (si.kayitlar || []).find(x => x.id === kayitId);
  if (!k) return false;
  if (k.tip === 'paket') await paketOdemeleriniIsaretle(k.ogrenciId, siId);
  const kayitlar = si.kayitlar.filter(x => x.id !== kayitId);
  await db.collection('siniflar').doc(siId).update({ kayitlar });
  const i = S.siniflar.findIndex(x => x.id === siId);
  if (i >= 0) S.siniflar[i] = { ...S.siniflar[i], kayitlar };
  await ogrenciOlayEkle(k.ogrenciId, siId, si.ad, 'cikis', null, null, ek);
  if (/** @type {number} */ (k.manuelHak) > 0)
    await ogrenciOlayEkle(k.ogrenciId, siId, si.ad, 'hak_degisti', null, null, {
      ...(ek || {}),
      ozet: k.manuelHak + ' manuel ders kaydıyla sınıftan çıkarıldı',
      manuel: { tur: 'sil', adet: k.manuelHak }
    });
  _poll('siniflar');
  _poll('odemeler');
  return true;
}
export async function silKayit() {
  const si = S.siniflar.find(s => s.id === CUR_SINIF);
  const k = si && (si.kayitlar || []).find(x => x.id === CUR_KAYIT);
  if (!k) return;
  const sid = CUR_SINIF;
  confirm_('Sınıftan Çıkar', onayMesaji(sinifCikarUyariMetni(k.ogrenciId, sid), 'sinif_cikar'), async () => {
    if (await sinifCikarOnayaGonder(sid, k)) closeModal('m-kayit-islem');
  });
}
/** @param {string} siId @param {Kayit} k */
export async function sinifCikarOnayaGonder(siId, k) {
  const si = S.siniflar.find(s => s.id === siId),
    og = S.ogrenciler.find(o => o.id === k.ogrenciId);
  return onayIste(
    'sinif_cikar',
    siId + ':' + k.id,
    og ? (og.ad + ' ' + (og.soyad || '')).trim() : '?',
    [(si ? si.ad : '?') + ' sınıfından çıkarılacak'],
    [],
    { siId, kayitId: k.id }
  );
}
// "İşlemler" panelindeki "Öğrenciyi Pasife Al/Aktife Al" butonu — öğrencinin
// GENEL (tüm sınıflardaki) durumunu değiştirir. Kayıt hiçbir sınıftan
// kaldırılmadığından hakediş hesapları zaten etkilenmez.
export function kayitOgrenciPasife() {
  const si = S.siniflar.find(s => s.id === CUR_SINIF);
  const k = si?.kayitlar.find(x => x.id === CUR_KAYIT);
  if (!k) return;
  // toggleOgrenciDurum kendi onay penceresini açar ve öğrenci kaydedilir
  // kaydedilmez ekranı tazeler (_poll) — burada ekstra bir yenileme
  // tetiklemiyoruz ki henüz onaylanmamış bir durumu erken göstermeyelim.
  toggleOgrenciDurum(k.ogrenciId);
}

export function baslat() {
  ONAY_ISLEM.sinif_cikar = async (a, ek) => {
    const si = S.siniflar.find(s => s.id === a.siId);
    if (!si || !(si.kayitlar || []).some(x => x.id === a.kayitId)) throw new OnayGecersiz();
    await ogrenciSinifCikarCekirdek(a.siId, a.kayitId, ek);
  };
}
