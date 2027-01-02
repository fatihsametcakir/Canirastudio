// Öğrenci portalının sunucu istekleri
import { PORTAL_API, srvMsg } from '../ortak/sunucu.js';
import { PORTAL_TOKEN, ata_PORTAL_OG_ID, ata_PORTAL_TOKEN } from './durum.js';
import { t } from '../dil/ceviri.js';
import { guvenliDeger } from '../cekirdek/guvenli-metin.js';
import { S } from '../cekirdek/durum.js';
import { listeYaz } from '../cekirdek/havuz.js';

/** @param {string} islem @param {any} [ekstra] */
export async function portalApi(islem, ekstra) {
  let r;
  try {
    r = await fetch(PORTAL_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ islem, token: PORTAL_TOKEN, ...(ekstra || {}) })
    });
  } catch (e) {
    throw new Error(t('srv_ag_hata'));
  }
  let d = {};
  try {
    d = await r.json();
  } catch (e) {}
  if (!r.ok) {
    if (r.status === 401 && d.oturum === false) {
      portalOturumDustu();
    }
    const err = new Error(srvMsg(d.hata) || t('srv_islem_basarisiz') + ' (' + r.status + ')');
    err.durum = r.status;
    throw err;
  }
  return d;
}
export function portalOturumDustu() {
  try {
    sessionStorage.removeItem('portal_token');
    localStorage.removeItem('portal_token');
  } catch (e) {}
  ata_PORTAL_TOKEN(null);
  ata_PORTAL_OG_ID(null);
  location.reload();
}
// Sunucudan yalnızca bu öğrencinin verisi gelir; S'ye yerleştirilir
export async function portalVeriYukle() {
  const d = await portalApi('veri');
  if (d.ilkGiris) return { ilkGiris: true };
  const g = guvenliDeger;
  for (const k of [
    'ogrenciler',
    'siniflar',
    'odemeler',
    'yoklamalar',
    'ozelPaketler',
    'ozelSeanslar',
    'ogrenciGecmisi',
    'tatiller',
    'egitmenler'
  ])
    listeYaz(
      k,
      (d[k] || []).map(
        (
          /** @type {{ ad: string, durum?: Durum, id: string, soyad?: string, tel?: string, basEgitmen?: boolean }} */ x
        ) => g(x)
      )
    );
  listeYaz(
    '_portalNotlar',
    (d.notlarim || []).map((/** @type {unknown} */ x) => g(x))
  );
  listeYaz('_portalHareket', d.hareketler ? g(d.hareketler) : null);
  listeYaz('_portalOzel', d.ozel ? g(d.ozel) : null);
  return { ilkGiris: false };
}
/** @param {Function} v */
export function ata_portalApi(v) {
  return (portalApi = v);
}
