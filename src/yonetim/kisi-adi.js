import { db } from '../cekirdek/veritabani.js';
import { IK } from './islem-kaydi-yazma.js';
import { ikListe } from './islem-kayitlari.js';
import { fsTumBelgeler } from './yedekleme.js';

// Yöneticinin açık adı (e-posta → ad): Kullanıcılar listesindeki ad; sahipte tüm liste, diğerlerinde kendisi ve sahip okunabilir
let KISI_AD = {};
/** @param {string} eposta */
export function kisiAdi(eposta) {
  const k = String(eposta || '').trim();
  return KISI_AD[k.toLowerCase()] || k.split('@')[0];
}
/** @param {string} eposta */
export function kisiAdYaz(eposta, ad) {
  if (!eposta || !ad) return;
  KISI_AD[String(eposta).toLowerCase()] = ad;
  try {
    localStorage.setItem('kisi_adlari', JSON.stringify(KISI_AD));
  } catch (e) {}
}
/** @param {boolean} sahip @param {string} sahipEposta */
export async function kisiAdlariYukle(sahip, sahipEposta) {
  try {
    KISI_AD = JSON.parse(localStorage.getItem('kisi_adlari') || '{}') || {};
  } catch (e) {}
  try {
    const sp = await db.collection('ayarlar').doc('sahipProfil').get();
    kisiAdYaz(sahipEposta, (sp.exists && sp.data().ad) || 'Fatih Samet Çakır');
  } catch (e) {}
  if (sahip)
    try {
      (await fsTumBelgeler('yoneticiler')).forEach(k => kisiAdYaz(k.email, k.ad));
    } catch (e) {}
  if (IK.konu) ikListe(); // İşlem Kayıtları açıksa adlar yerine gelir
}
