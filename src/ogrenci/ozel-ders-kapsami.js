import { ogAcikKayitlar } from './ogrenci-bilgi.js';
import { renderOgDetay } from './ogrenci-detayi.js';
import { S } from '../cekirdek/durum.js';
import { formatDate } from '../cekirdek/tarih.js';
import { db } from '../cekirdek/veritabani.js';
import { L3, LC } from '../dil/ceviri.js';
import { ozelPaketOdemeleri } from '../hesap/ozel-ders.js';
import { fmtSaat } from '../ozel-ders/paket-formu.js';

// Öğrenci detayının kapsamı: 'ozel' (özel ders kartından), 'grup' (sınıf kartından), '' (arama vb.: hepsi)
export let OG_KAPSAM = '';
export function ata_OG_KAPSAM(v) {
  OG_KAPSAM = v;
}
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
export function ogSadeceOzelMi(og) {
  if (og.asistan || ogAcikKayitlar(og.id).length) return false;
  return !!og.sadeceOzelDers || S.ozelPaketler.some(p => p.ogrenciId === og.id);
}
export async function ogSadeceOzelIsaretle(ogId) {
  const og = S.ogrenciler.find(o => o.id === ogId);
  if (!og || og.asistan || og.sadeceOzelDers || ogAcikKayitlar(ogId).length) return;
  await db.collection('ogrenciler').doc(ogId).update({ sadeceOzelDers: true });
  og.sadeceOzelDers = true;
}
// Öğrenci detayı → Ödemeler: özel ders ödemeleri (taksitler ayrı satır)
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
