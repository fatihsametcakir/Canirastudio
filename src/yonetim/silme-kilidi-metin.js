import { S, S_RAW } from '../cekirdek/durum.js';
import { db } from '../cekirdek/veritabani.js';
import { L3, LC } from '../dil/ceviri.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { waHtmlEsc } from '../ortak/metin.js';
import { YETKI_SAHIP_MI } from '../cekirdek/yetki.js';
import { onayKendiEposta } from '../cekirdek/oturum.js';

export const esc = (/** @type {string} */ x) => waHtmlEsc(x),
  tl = (/** @type {SayiYaziOlabilir | undefined} */ n) => Math.round(Number(n) || 0).toLocaleString(LC()) + ' ₺';
/** @param {string} k */
export const ham = k => {
  const r = (typeof S_RAW !== 'undefined' && S_RAW && S_RAW[k]) || null;
  return r && r.length >= (S[k] || []).length ? r : S[k] || [];
};
/** @param {unknown} o */
export const saf = o => {
  const r = JSON.parse(JSON.stringify(o));
  delete r._ct;
  return r;
};
export const kisiAd = o => (o ? ((o.ad || '') + ' ' + (o.soyad || '')).trim() : '?');
export const sahipMi = () => typeof YETKI_SAHIP_MI !== 'undefined' && !!YETKI_SAHIP_MI;
export const sahipUyari = () => {
  if (sahipMi()) return true;
  showToast(
    L3('Bunu yalnızca işletme sahibi yapabilir.', 'Only the owner can do this.', 'Это может сделать только владелец.'),
    'error'
  );
  return false;
};
export const IPT = () => L3('İptal Et', 'Cancel It', 'Отменить'),
  VAZ = () => L3('Vazgeç', 'Back', 'Назад'),
  NEDEN = () => L3('Neden', 'Reason', 'Причина');
/** @param {number} n @param {string} a */
export const adet = (n, a) => n + ' ' + a;
/* ── Yapılan silme/iptalin izi: Onay Geçmişi ── */
/** @param {string} baslik @param {any} [satirlar] */
export function gunluk(baslik, satirlar) {
  const ben = onayKendiEposta(),
    z = Date.now();
  return db
    .collection('onay_talepleri')
    .add({
      tip: 'genel',
      islem: 'kayit_silindi',
      anahtar: 'sil:' + z,
      hedefAd: baslik,
      satirlar: satirlar || [],
      farklar: [],
      args: {},
      talepEden: ben,
      talepZaman: z,
      durum: 'onaylandi',
      karar: { kisi: ben, zaman: z }
    })
    .catch(() => {});
}
