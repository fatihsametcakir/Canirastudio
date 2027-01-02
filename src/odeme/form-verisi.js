// Ödeme formundan kaydedilecek verinin çıkarılması
import { OD_AYLAR, OD_ESKI_AYLAR, OD_TIP } from './form-durumu.js';
import { EDIT_ODEME, S } from '../cekirdek/durum.js';
import { listeDene } from '../cekirdek/havuz.js';
import { hesaplaOdemeDersTarihleri } from '../hesap/odeme-ders-tarihleri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';

/** @param {string} siId @param {string} ogId @param {number} tutar */
export function odemeFormVeri(siId, ogId, tutar) {
  const kaydedilecekAylar = OD_AYLAR.length ? OD_AYLAR : OD_ESKI_AYLAR;
  const _hed = !!(document.getElementById('od-hediye') || {}).checked;
  return {
    ...(_hed && OD_TIP === 'tekders'
      ? { dersSayisiOzel: parseInt((document.getElementById('od-th-adet') || {}).value, 10) || 1 }
      : {}),
    ...(_hed && OD_TIP === 'tekders' && document.getElementById('od-hasta').checked
      ? { hastalik: true, dersSayisiOzel: 1 }
      : EDIT_ODEME && (S.odemeler.find(o => o.id === EDIT_ODEME) || /** @type {Partial<Odeme>} */ ({})).hastalik
        ? { hastalik: false }
        : {}),
    ogrenciId: ogId,
    sinifId: siId,
    tutar: _hed ? 0 : tutar,
    hediye: _hed,
    tarih: document.getElementById('od-tarih').value,
    yontem: document.getElementById('od-yontem').value,
    odTip: OD_TIP,
    aylar: OD_TIP === 'aylik' ? kaydedilecekAylar : [],
    not: document.getElementById('od-not').value,
    olusturma: EDIT_ODEME ? S.odemeler.find(o => o.id === EDIT_ODEME)?.olusturma || Date.now() : Date.now(),
    tip: 'grup',
    zincirDevam: true,
    sinir4: true
  }; // yeni girilen VE kullanıcının elle düzenleyip kaydettiği ödemeler yeni zincir kuralına geçer (düzenlenmeyen eski ödemeler değişmez)
}
// Çakışmalı (ilk dersi önceki paketin son dersiyle aynı güne düşen) ESKİ bir ödeme elle düzenlenirken: yeni zincir kuralı kayıp dersi
// geri verirdi (hak +1). Kullanıcı "kalan hak değişmesin" dediği için o ödemenin ders sayısı 1 düşürülür (dersSayisiOzel);
// böylece paket aynı günde biter ve kalan hak aynı kalır. Çakışması olmayan ödemelere dokunulmaz.
/** @param {Odeme} orijinal */
export function cakismaTelafiUygula(orijinal, data) {
  try {
    if (!orijinal || orijinal.zincirDevam || data.ogrenciId !== orijinal.ogrenciId || data.sinifId !== orijinal.sinifId)
      return false;
    const og = orijinal.ogrenciId,
      si = orijinal.sinifId;
    const dg = hesaplaOdemeDersTarihleri(og, si, false);
    const i = dg.findIndex(x => x.od && x.od.id === orijinal.id);
    if (i < 1) return false;
    const a = dg[i - 1].tarihler,
      b = dg[i].tarihler;
    if (!(a && a.length && b && b.length && a[a.length - 1] === b[0])) return false;
    const h0 = hesaplaKayit(og, si);
    if (!h0) return false;
    /** @param {number | null} ozel */
    const dene = ozel =>
      listeDene(
        'odemeler',
        S.odemeler.map(o =>
          o.id === orijinal.id ? { ...o, ...data, ...(ozel != null ? { dersSayisiOzel: ozel } : {}) } : o
        ),
        () => hesaplaKayit(og, si)
      );
    const h1 = dene(null);
    if (!h1 || h1.hak === h0.hak) return false;
    const h2 = dene(b.length - 1);
    if (h2 && h2.hak === h0.hak && h2.bitisTarih === h0.bitisTarih) {
      data.dersSayisiOzel = b.length - 1;
      return true;
    }
    return false;
  } catch (e) {
    return false;
  }
}
