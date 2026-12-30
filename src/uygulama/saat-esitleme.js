// Cihaz saatini sunucu saatine eşitler; ders saati gelince sayıları yeniler
import { fsFetch } from '../cekirdek/firestore.js';
import { FS_API, FS_KEY } from '../cekirdek/ortam.js';
import { ata_SAAT_FARK } from '../cekirdek/saat.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { S } from '../cekirdek/durum.js';
import { dersSiniri } from '../hesap/ders-saati.js';
import { renderAllSonra } from '../cekirdek/cizim.js';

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
        ata_SAAT_FARK(Math.abs(f) < 5000 ? 0 : Math.round(f));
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
