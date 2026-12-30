// WhatsApp düğmesi ve telefon numarası denetimi
import { waHtmlEsc } from './metin.js';

// WhatsApp
/** @param {string | undefined} tel */
export function telGecerliMi(tel) {
  if (!tel) return false;
  const c = String(tel).replace(/\D/g, '');
  return c.length >= 5;
}
/** @param {string | undefined} tel @param {string} ad @param {string} [sinif] @param {any} [gun] @param {string} [startKey] */
export function waBtnPopup(tel, ad, sinif, gun, startKey) {
  const gecerli = telGecerliMi(tel);
  return `<button class="wa-btn${gecerli ? '' : ' wa-btn-devre-disi'}" data-tel="${waHtmlEsc(tel || '')}" data-ad="${waHtmlEsc(ad || '')}" data-sinif="${waHtmlEsc(sinif || '')}" data-gun="${waHtmlEsc(gun != null ? gun : '')}" data-start="${waHtmlEsc(startKey || 'genel')}" onclick="waPopupAcBtn(this)"><svg width="13" height="13" viewBox="0 0 24 24" fill="${gecerli ? '#25D366' : '#5c5a78'}"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.125.554 4.12 1.524 5.847L.057 23.57l5.938-1.56C7.68 22.949 9.765 23.5 12 23.5 18.627 23.5 24 18.127 24 11.5S18.627 0 12 0zm0 21.5c-1.944 0-3.752-.545-5.28-1.484l-.379-.225-3.523.927.94-3.433-.246-.392A9.469 9.469 0 012.5 11.5C2.5 6.253 6.753 2 12 2s9.5 4.253 9.5 9.5S17.247 21.5 12 21.5z"/></svg>WA</button>`;
}
