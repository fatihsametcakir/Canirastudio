import { ogAcikKayitlar } from './ogrenci-bilgi.js';
import { renderOgDetay } from './ogrenci-detayi.js';
import { S } from '../cekirdek/durum.js';
import { formatDate } from '../cekirdek/tarih.js';
import { db } from '../cekirdek/veritabani.js';
import { L3, LC } from '../dil/ceviri.js';
import { ozelPaketAktifMi, ozelPaketKalan, ozelPaketOdemeleri } from '../hesap/ozel-ders.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { confirm_ } from '../ortak/pencere.js';
import { ogrenciAktifeAlYap } from './ogrenci-durumu.js';
import { fmtSaat } from '../ozel-ders/paket-formu.js';

// Öğrenci detayının kapsamı: 'ozel' (özel ders kartından), 'grup' (sınıf kartından), '' (arama vb.: hepsi)
export let OG_KAPSAM = '';
export function ata_OG_KAPSAM(v) {
  OG_KAPSAM = v;
}
/** @param {Ogrenci} og */
export function ogKapsamBul(og, istenen) {
  if (istenen != null) return istenen;
  if (ogAcikKayitlar(og.id).length || S.odemeler.some(o => o.ogrenciId === og.id)) return '';
  return og.sadeceOzelDers || S.ozelPaketler.some(p => p.ogrenciId === og.id) ? 'ozel' : '';
}
export function ogDetayHepsi() {
  OG_KAPSAM = '';
  renderOgDetay();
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
  og.sadeceOzelDers = true;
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
// Pasif öğrenciye yeni özel ders paketi girildi: açık sınıfı yoksa aktife alınır; varsa grup dersleri de saymaya başlayacağı için sorulur
/** @param {string} ogId */
export async function ogOzelPaketAktifeAl(ogId) {
  const og = S.ogrenciler.find(o => o.id === ogId);
  if (!og || og.yildizli || (og.durum || 'aktif') !== 'pasif') return;
  const ad = ((og.ad || '') + ' ' + (og.soyad || '')).trim(),
    acik = ogAcikKayitlar(ogId);
  if (acik.length) {
    const s = acik.map(x => x.si.ad).join(', ');
    confirm_(
      L3('Aktife Alınsın mı?', 'Activate the Student?', 'Активировать ученика?'),
      L3(
        ad +
          ' pasif durumda ama yeni özel ders paketi aldı. Kayıtlı sınıfı da var (' +
          s +
          '): aktife alınınca grup dersleri de yeniden sayılmaya başlar.',
        ad +
          ' is inactive but has a new private lesson package. The student is also enrolled in a class (' +
          s +
          '): once activated, group lessons start counting again.',
        ad +
          ' неактивен, но куплен новый пакет частных уроков. Есть и запись в группу (' +
          s +
          '): после активации групповые уроки снова начнут учитываться.'
      ),
      () => ogrenciAktifeAlYap(ogId, 'Yeni özel ders paketi')
    );
    return;
  }
  if (await ogrenciAktifeAlYap(ogId, 'Yeni özel ders paketi, otomatik'))
    showToast(L3(ad + ' aktife alındı ✓', ad + ' is now active ✓', ad + ': снова активен ✓'), 'success');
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
