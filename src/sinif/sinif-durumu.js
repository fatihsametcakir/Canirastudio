import { S } from '../cekirdek/durum.js';
import { bugunTarih, formatDate } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3 } from '../dil/ceviri.js';
import { ogrenciSinifDegistirOdemeleriBol } from '../hesap/sinif-degisikligi.js';
import { ogrenciOlayEkle } from '../ogrenci/ogrenci-gecmisi.js';
import { ONAY_ISLEM, OnayGecersiz } from '../onay/onay-islemleri.js';
import { onayIste, onayMesaji } from '../onay/onay-talebi.js';
import { confirm_ } from '../ortak/pencere.js';
import { sinifOlayEkle } from './sinif-gecmisi.js';

export function sinifDigerToggle() {
  const d = document.getElementById('sd-diger'),
    b = document.getElementById('sd-diger-btn');
  if (!d || !b) return;
  const ac = d.style.display === 'none';
  d.style.display = ac ? 'block' : 'none';
  b.setAttribute('aria-expanded', ac ? 'true' : 'false');
  b.textContent = b.textContent.replace(/[▾▴]/, ac ? '▴' : '▾');
}
export async function sinifDurumToggle(id) {
  const si = S.siniflar.find(s => s.id === id);
  if (!si) return;
  const yeniDurum = si.durum === 'pasif' ? 'aktif' : 'pasif';
  const mesaj =
    yeniDurum === 'pasif'
      ? si.ad +
        L3(
          ' kapatılacak. Sınıf listesinde "Kapalı Sınıflar" bölümüne taşınır; ödemeler ve geçmiş kayıtlar korunur.',
          ' will be closed. It moves to the "Closed Classes" section of the class list; payments and past records are kept.',
          ' будет закрыт. Он переместится в раздел «Закрытые классы» списка классов; платежи и прошлые записи сохраняются.'
        )
      : si.ad + L3(' yeniden açılacak.', ' will be reopened.', ' будет открыт заново.');
  confirm_(
    yeniDurum === 'pasif' ? 'Sınıfı Kapat' : 'Sınıfı Yeniden Aç',
    onayMesaji(mesaj, 'sinif_kapat'),
    (_n, kapanis) =>
      onayIste(
        yeniDurum === 'pasif' ? 'sinif_kapat' : 'sinif_ac',
        id,
        si.ad,
        [(si.gun || '') + ' ' + (si.saat || '')].concat(
          yeniDurum === 'pasif' && kapanis ? ['Kapanış tarihi: ' + formatDate(kapanis)] : []
        ),
        [],
        { id, durum: yeniDurum, kapanisTarihi: yeniDurum === 'pasif' ? kapanis : null }
      ),
    false,
    undefined,
    yeniDurum === 'pasif'
      ? L3(
          'Sınıfın son açık olduğu gün (kapanış tarihi)',
          'Last day the class is open (closing date)',
          'Последний день работы класса (дата закрытия)'
        )
      : undefined
  );
}
let BIRLESTIR_KAYNAK = null;

export function baslat() {
  ONAY_ISLEM.sinif_durum = async (a, ek) => {
    const d = await db.collection('siniflar').doc(a.id).get();
    if (!d.exists) throw new OnayGecersiz();
    await db
      .collection('siniflar')
      .doc(a.id)
      .update({ durum: a.durum, kapanisTarihi: a.durum === 'pasif' ? a.kapanisTarihi || bugunTarih() : null });
    await sinifOlayEkle(a.id, a.durum === 'pasif' ? 'sinif_pasif' : 'sinif_aktif', null, null, ek);
    _poll('siniflar');
  };
  ONAY_ISLEM.sinif_kapat = ONAY_ISLEM.sinif_durum;
  ONAY_ISLEM.sinif_ac = ONAY_ISLEM.sinif_durum;
  ONAY_ISLEM.sinif_birlestir = async (a, ek) => {
    const BIRLESTIR_KAYNAK = a.kaynakId,
      hedefId = a.hedefId;
    const kaynak = S.siniflar.find(s => s.id === BIRLESTIR_KAYNAK);
    const hedef = S.siniflar.find(s => s.id === hedefId);
    if (!kaynak || !hedef) throw new OnayGecersiz();
    // Hedefin güncel kayıtlarını çek
    const freshHedef = await db.collection('siniflar').doc(hedefId).get();
    const hedefKayitlar = freshHedef.exists ? freshHedef.data().kayitlar || [] : hedef.kayitlar || [];
    const hedefIds = new Set(hedefKayitlar.map(k => k.ogrenciId));
    const kaynakKayitlar = (kaynak.kayitlar || []).filter(k => {
      const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
      return og && (og.durum || 'aktif') === 'aktif' && !hedefIds.has(k.ogrenciId);
    });
    const yeniKayitlar = [...hedefKayitlar, ...kaynakKayitlar];
    await db.collection('siniflar').doc(hedefId).update({ kayitlar: yeniKayitlar });
    // Ödemeleri böl/taşı — verilmiş dersler eski sınıfta kalır, kalanlar yeni sınıfa geçer
    const bugunStr = bugunTarih();
    for (const k of kaynakKayitlar)
      await ogrenciSinifDegistirOdemeleriBol(k.ogrenciId, BIRLESTIR_KAYNAK, hedefId, bugunStr);
    const tasinanIds = new Set(kaynakKayitlar.map(k => k.ogrenciId));
    const kalanKayitlar = (kaynak.kayitlar || []).filter(k => !tasinanIds.has(k.ogrenciId));
    await db
      .collection('siniflar')
      .doc(BIRLESTIR_KAYNAK)
      .update({ durum: 'pasif', kapanisTarihi: bugunTarih(), kayitlar: kalanKayitlar });
    const kIdx = S.siniflar.findIndex(s => s.id === BIRLESTIR_KAYNAK);
    if (kIdx >= 0)
      S.siniflar[kIdx] = { ...S.siniflar[kIdx], kayitlar: kalanKayitlar, durum: 'pasif', kapanisTarihi: bugunTarih() };
    const hIdx = S.siniflar.findIndex(s => s.id === hedefId);
    if (hIdx >= 0) S.siniflar[hIdx] = { ...S.siniflar[hIdx], kayitlar: yeniKayitlar };
    for (const k of kaynakKayitlar) {
      await ogrenciOlayEkle(k.ogrenciId, BIRLESTIR_KAYNAK, kaynak.ad, 'cikis', null, null, ek);
      await ogrenciOlayEkle(k.ogrenciId, hedefId, hedef.ad, 'giris', null, null, ek);
    }
    const ozet = kaynak.ad + ' → ' + hedef.ad + ' (' + kaynakKayitlar.length + ' öğrenci)';
    await sinifOlayEkle(BIRLESTIR_KAYNAK, 'sinif_birlesti', null, null, { ...ek, ozet });
    await sinifOlayEkle(hedefId, 'sinif_birlesti', null, null, { ...ek, ozet });
    _poll('siniflar');
    _poll('odemeler');
  };
}
