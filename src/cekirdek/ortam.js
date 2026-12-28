// Çalışma ortamı: derlerken src/ortam/canli.js ya da src/ortam/test.js seçilir (tools/derle.js)
import { ORTAM } from 'ortam-ayari';

// ── Firestore REST API — harici CDN yok, iOS dahil her yerde çalışır ──
export const FS_PROJECT = ORTAM.proje;
export const FS_API = `https://firestore.googleapis.com/v1/projects/${FS_PROJECT}/databases/(default)/documents`;
export const FS_KEY = ORTAM.anahtar;

export { ORTAM };
