// Eğitmen panelinin sunucu istekleri
import { PORTAL_API, srvMsg } from '../ortak/sunucu.js';
import { EG_TOKEN, ata_EG, ata_EG_TOKEN } from './durum.js';
import { t } from '../dil/ceviri.js';
import { guvenliDeger } from '../cekirdek/guvenli-metin.js';

/** @param {string} islem @param {any} [ekstra] */
export async function egApi(islem, ekstra) {
  let r;
  try {
    r = await fetch(PORTAL_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ islem, token: EG_TOKEN, ...(ekstra || {}) })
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
      egOturumDustu();
    }
    const err = new Error(srvMsg(d.hata) || t('srv_islem_basarisiz') + ' (' + r.status + ')');
    err.durum = r.status;
    throw err;
  }
  return d;
}
export function egOturumDustu() {
  try {
    sessionStorage.removeItem('egitmen_token');
    localStorage.removeItem('egitmen_token');
  } catch (e) {}
  ata_EG_TOKEN(null);
  location.reload();
}
export function egVeriYerlestir(d) {
  ata_EG({
    gelir: d.gelir || null,
    egitmen: d.egitmen,
    siniflar: (d.siniflar || []).map(x => guvenliDeger(x)),
    ogrenciler: (d.ogrenciler || []).map(x => guvenliDeger(x)),
    paketler: d.paketler || [],
    seanslar: (d.seanslar || []).map(x => guvenliDeger(x)),
    ozelOgrenciler: (d.ozelOgrenciler || []).map(x => guvenliDeger(x)),
    ozelGelir: d.ozelGelir ? guvenliDeger(d.ozelGelir) : null,
    tatiller: (d.tatiller || []).map(x => guvenliDeger(x)),
    studyolar: (d.studyolar || []).map(x => guvenliDeger(x)),
    doluSeanslar: (d.doluSeanslar || []).map(x => guvenliDeger(x))
  });
}
export async function egVeriTazele() {
  const d = await egApi('e_veri');
  if (d.ilkGiris) return d;
  egVeriYerlestir(d);
  return d;
}
/** @param {Function} v */
export function ata_egApi(v) {
  return (egApi = v);
}
