import { ekraniCiz } from '../cekirdek/cizim.js';
import { ogAcikKayitlar } from './ogrenci-bilgi.js';
import { S } from '../cekirdek/durum.js';
import { alanYaz } from '../cekirdek/havuz.js';
import { formatDate } from '../cekirdek/tarih.js';
import { db } from '../cekirdek/veritabani.js';
import { L3, LC } from '../dil/ceviri.js';
import { ozelPaketAktifMi, ozelPaketKalan, ozelPaketOdemeleri } from '../hesap/ozel-ders.js';
import { fmtSaat } from '../ortak/metin.js';

// Öğrenci detayının kapsamı: 'ozel' (özel ders kartından), 'grup' (sınıf kartından), '' (arama vb.: hepsi)
export let OG_KAPSAM = '';
/** @param {string} v */
export function ata_OG_KAPSAM(v) {
  OG_KAPSAM = v;
}
/** @param {Ogrenci} og @param {string} [istenen] */
export function ogKapsamBul(og, istenen) {
  if (istenen != null) return istenen;
  if (ogAcikKayitlar(og.id).length || S.odemeler.some(o => o.ogrenciId === og.id)) return '';
  return og.sadeceOzelDers || S.ozelPaketler.some(p => p.ogrenciId === og.id) ? 'ozel' : '';
}
export function ogDetayHepsi() {
  OG_KAPSAM = '';
  ekraniCiz('ogrenci-detayi');
}
// 'Sadece özel ders öğrencisi' işareti: açık sınıfı varsa kalkar, yoksa ve özel paketi varsa kendiliğinden işaretlenir
/** @param {Ogrenci} og */
export function ogSadeceOzelMi(og) {
  if (og.asistan || ogAcikKayitlar(og.id).length) return false;
  return !!og.sadeceOzelDers || S.ozelPaketler.some(p => p.ogrenciId === og.id);
}
/** @param {string | null} ogId */
export async function ogSadeceOzelIsaretle(ogId) {
  const og = S.ogrenciler.find(o => o.id === ogId);
  if (!og || og.asistan || og.sadeceOzelDers || ogAcikKayitlar(/** @type {string} */ (ogId)).length) return;
  await db.collection('ogrenciler').doc(ogId).update({ sadeceOzelDers: true });
  alanYaz(og, { sadeceOzelDers: true });
}
// Aktif özel ders öğrencisi sayısı: Öğrenciler'deki 'Özel Ders Öğrencileri' kartıyla aynı kural (pasif öğrenci ve asistan sayılmaz)
export function ozelAktifOgrenciSayisi(egitmenId = 'hepsi') {
  return S.ogrenciler.filter(o => {
    if (o.asistan || (o.durum || 'aktif') !== 'aktif') return false;
    const pk = S.ozelPaketler.filter(p => p.ogrenciId === o.id);
    if (!pk.length)
      return (
        !!o.sadeceOzelDers &&
        egitmenId === 'hepsi' &&
        !S.siniflar.some(si => (si.kayitlar || []).some(k => k.ogrenciId === o.id))
      ); // işaretli, paketi henüz girilmemiş
    return pk.some(p => ozelPaketAktifMi(p) && (egitmenId === 'hepsi' || (p.egitmenIds || []).includes(egitmenId)));
  }).length;
}
// Süren (bitmemiş) özel ders paketlerinde kalan toplam saat
/** @param {string} ogId */
export function ogOzelKalanSaat(ogId) {
  return (
    Math.round(
      S.ozelPaketler
        .filter(p => p.ogrenciId === ogId && ozelPaketAktifMi(p))
        .reduce((n, p) => n + ozelPaketKalan(p), 0) * 10
    ) / 10
  );
}
// Pasife alma penceresindeki not (paketi sürmüyorsa boş)
/** @param {string} ogId */
export function ogOzelPasifNotu(ogId) {
  const n = ogOzelKalanSaat(ogId),
    x = fmtSaat(n);
  return n > 0
    ? L3(
        x + " saat özel dersi kaldı. Paketi silinmez ama Özel Ders Öğrencileri'nde pasif görünür.",
        x + ' h of private lessons left. The package is kept, but the student is listed as inactive.',
        'Осталось частных уроков: ' + x + ' ч. Пакет сохранится, но ученик будет в списке неактивных.'
      )
    : '';
}
// Öğrenci detayı → Ödemeler: özel ders ödemeleri (taksitler ayrı satır)
/** @param {string} ogId */
export function ogOzelOdemeSatirlari(ogId) {
  const yontem = { nakit: 'Nakit', kart: 'Kart', havale: 'Havale/EFT' };
  return S.ozelPaketler
    .filter(p => p.ogrenciId === ogId)
    .flatMap(p =>
      ozelPaketOdemeleri(p).map(o => ({
        z: o.tarih || '',
        s: p.olusturma || 0,
        html: `<div class="odeme-gecmis-item" data-ozel="1" style="cursor:pointer;" onclick="closeModal('m-og-detay');openOzelOdemeModal('${p.id}');ooDuzenle('${o.id}')">
          <div class="bil-ode-ust">
            <span class="bil-tutar">${(Number(o.tutar) || 0).toLocaleString(LC())} ₺</span>
            <div class="bil-sag">
              <span class="badge badge-cyan bil-sinif tek-satir-sigdir" style="font-size:10px;">${L3(fmtSaat(p.toplamSaat) + ' Saat Özel Ders', fmtSaat(p.toplamSaat) + ' h Private', fmtSaat(p.toplamSaat) + ' ч частных')}</span>
              <span class="badge badge-amber">${yontem[o.yontem] || o.yontem || '—'}</span>
              <span class="chev-btn chev-kucuk chev-duzenle">✎</span>
            </div>
          </div>
          <div class="bil-donemler" style="font-size:12px;"><span class="bil-hap bil-tarih">${formatDate(o.tarih)}</span>${(
            p.egitmenIds || []
          )
            .map(id => S.egitmenler.find(e => e.id === id))
            .filter(Boolean)
            .map(e => `<span class="bil-hap">${e.ad}</span>`)
            .join('')}</div>
        </div>`
      }))
    );
}
