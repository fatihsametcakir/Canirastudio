import { S } from './durum.js';
import { FS_API, FS_KEY } from './ortam.js';
import { bugunTarih } from './tarih.js';
import { fsFetch } from './veritabani.js';
import { dersSiniri } from '../hesap/ders-saati.js';
import { renderAllSonra } from '../uygulama/veri-akisi.js';

// Saat: sunucu saati (telefonun/bilgisayarın saati değil), hep Türkiye saatiyle. SAAT_FARK = sunucu − cihaz (ms), saatEsitle doldurur
export let SAAT_FARK = 0;
export function simdikiZaman() {
  const x = new Date(Date.now() + SAAT_FARK);
  return new Date(x.getTime() + (180 + x.getTimezoneOffset()) * 60000);
}
// Sunucu saatini alır (Firestore readTime). Ulaşılamazsa son bilinen fark kalır. SAAT_ESIT: null denenmedi, false sürüyor, true bitti
export let /** @type {any} */ SAAT_ESIT = null,
  _SAAT_SON = 0,
  /** @type {any} */ _SAAT_IS = null;
export function saatEsitle() {
  if (_SAAT_IS) return _SAAT_IS;
  if (!SAAT_ESIT) SAAT_ESIT = false;
  return (_SAAT_IS = (async () => {
    try {
      const a = Date.now(),
        r = await fsFetch(`${FS_API}:runQuery?key=${FS_KEY}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            structuredQuery: {
              from: [{ collectionId: 'ayarlar' }],
              select: { fields: [{ fieldPath: '__name__' }] },
              limit: 1
            }
          })
        });
      const b = Date.now(),
        d = await r.json(),
        z = Date.parse(((Array.isArray(d) ? d : []).find(x => x && x.readTime) || {}).readTime);
      if (z && b - a < 20000) {
        const f = z - (a + b) / 2;
        SAAT_FARK = Math.abs(f) < 5000 ? 0 : Math.round(f);
        _SAAT_SON = b;
      }
    } catch (e) {}
    SAAT_ESIT = true;
    _SAAT_IS = null;
    dersSaatiKontrol();
  })());
}
// Ders saati gelince (ya da saat düzelince) sayılar kendiliğinden yenilenir; durum aynıysa ekrana dokunulmaz
let _DERS_IMZA = null;
function dersSaatiKontrol() {
  const im =
    bugunTarih() +
    '|' +
    S.siniflar
      .filter(si => dersSiniri(si) > bugunTarih())
      .map(si => si.id)
      .join();
  if (_DERS_IMZA !== null && _DERS_IMZA !== im) renderAllSonra();
  _DERS_IMZA = im;
}

// Başka modüllerden değiştirilebilen değerler
export function ata_simdikiZaman(v) {
  return (simdikiZaman = v);
}

// Bir hesabı, sanki o andaymışız gibi çalıştırır (rapor ve denetimler için)
/** @param {string} an */
export function belirliAnda(an, is) {
  const asil = simdikiZaman;
  simdikiZaman = () => new Date(an);
  try {
    return is();
  } finally {
    simdikiZaman = asil;
  }
}

export function baslat() {
  setInterval(() => {
    if (document.hidden || SAAT_ESIT === null) return;
    const n = Date.now();
    if (n - _SAAT_SON > 600000 || n < _SAAT_SON) saatEsitle();
    dersSaatiKontrol();
  }, 20000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && SAAT_ESIT !== null) saatEsitle();
  });
}
