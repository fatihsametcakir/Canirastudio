import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { ayKey, bugunTarih } from '../cekirdek/tarih.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { ayHesapla } from '../hesap/ay-hesabi.js';
import { ozelPaketAktifMi } from '../hesap/ozel-ders.js';
import { ayBilgiHazirla } from '../hesap/sinif-geliri.js';
import { ogSayilanAktifMi } from '../ogrenci/ogrenci-bilgi.js';

// Üstteki kartlar: aktif öğrenci, aktif sınıf, bu ayın geliri
export function ozetKartlariniCiz(yaklasanlar) {
  const aktifOgSayisi = S.ogrenciler.filter(ogSayilanAktifMi).length;
  const toplamEl = document.getElementById('st-ogrenci-toplam');
  if (toplamEl) toplamEl.textContent = aktifOgSayisi; // kırılım penceresinde gösterilen genel toplam
  // Aktif öğrencilerin kırılımı: yalnız sınıf / yalnız özel ders / ikisi de / diğer.
  // Sınıfta = kapalı olmayan bir sınıfa kayıtlı; özel derste = aktif (saati kalan) özel ders paketi var.
  const kirilimSinifta = new Set();
  S.siniflar.forEach(si => {
    if ((si.durum || 'aktif') === 'pasif') return;
    (si.kayitlar || []).forEach(k => kirilimSinifta.add(k.ogrenciId));
  });
  const kirilimOzelde = new Set(S.ozelPaketler.filter(ozelPaketAktifMi).map(p => p.ogrenciId));
  let kSinif = 0,
    kOzel = 0,
    kIkisi = 0,
    kDiger = 0;
  S.ogrenciler.filter(ogSayilanAktifMi).forEach(o => {
    const g = kirilimSinifta.has(o.id),
      oz = kirilimOzelde.has(o.id);
    if (g && oz) kIkisi++;
    else if (g) kSinif++;
    else if (oz) kOzel++;
    else kDiger++;
  });
  const kirilimEl = document.getElementById('st-ogrenci-kirilim');
  if (kirilimEl)
    kirilimEl.textContent = [
      kSinif + ' ' + t('kirilim_sinif'),
      kOzel + ' ' + t('kirilim_ozel'),
      kIkisi + ' ' + t('kirilim_ikisi')
    ]
      .concat(kDiger ? [kDiger + ' ' + t('kirilim_diger')] : [])
      .join(' · ');
  // Kayıt = kapalı olmayan sınıflardaki aktif öğrenci kayıtları; birden fazla sınıfa giren öğrenciler ayrıca belirtilir
  const kayitSayac = {};
  S.siniflar.forEach(si => {
    if ((si.durum || 'aktif') === 'pasif') return;
    (si.kayitlar || []).forEach(k => {
      const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
      if (og && ogSayilanAktifMi(og)) kayitSayac[k.ogrenciId] = (kayitSayac[k.ogrenciId] || 0) + 1;
    });
  });
  const aktifKayitSayisi = Object.values(kayitSayac).reduce((a, b) => a + b, 0);
  const coklu = Object.values(kayitSayac).filter(n => n > 1).length;
  const kayitEl = document.getElementById('st-kayit');
  if (kayitEl) kayitEl.textContent = Object.keys(kayitSayac).length; // tekil öğrenci sayısı
  document.getElementById('st-ogrenci').textContent = Object.keys(kayitSayac).length; // kart: sınıfa kayıtlı tekil kişi sayısı
  const kayitColuEl = document.getElementById('st-kayit-coklu');
  if (kayitColuEl)
    kayitColuEl.textContent = coklu
      ? ' (' + t('kayit_coklu').replace('{n}', coklu).replace('{k}', aktifKayitSayisi) + ')'
      : '';
  document.getElementById('st-sinif').textContent = S.siniflar.filter(s => s.durum !== 'pasif').length;
  {
    const sAktif = S.siniflar.filter(s => s.durum !== 'pasif'),
      sKapali = S.siniflar.length - sAktif.length;
    const gunAd = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'][simdikiZaman().getDay()];
    // Bugün yapılacak grup dersleri: tatil olan sınıf düşer, bugüne konan her telafi 1 ders ekler (Fatih 31 Aralık)
    const gun = bugunTarih(),
      genelTatil = (S.tatiller || []).some(x => x.tarih === gun);
    const telafi = sAktif.reduce((n, s) => n + (s.telafiler || []).filter(x => x.tarih === gun).length, 0);
    const bugunDers =
      telafi + (genelTatil ? 0 : sAktif.filter(s => s.gun === gunAd && !(s.iptalTarihleri || []).includes(gun)).length);
    const sd = document.getElementById('st-sinif-detay');
    const bugunOzel = (S.ozelSeanslar || []).filter(x => x.tarih === bugunTarih() && x.saat != null).length;
    /** @param {string} cls @param {string} metin */
    const _bh = (cls, metin) =>
      '<div style="display:flex;justify-content:flex-end;margin-bottom:4px;"><span class="bil-hap ' +
      cls +
      '" style="white-space:nowrap;max-width:100%;">' +
      metin +
      '</span></div>';
    if (sd)
      sd.innerHTML =
        '<div style="text-align:right;margin-bottom:4px;font-size:10.5px;font-weight:600;color:var(--text2);">📅 ' +
        t('bugun') +
        '</div>' +
        _bh('bil-manuel', '<b style="font-weight:600;">' + bugunDers + ' ' + t('sinif_kucuk_ders') + '</b>') +
        _bh(
          'bil-donem',
          '🎓 <b style="font-weight:600;">' + bugunOzel + ' ' + L3('özel ders', 'private', 'частных') + '</b>'
        );
  }
  document.getElementById('st-yaklasan').textContent = yaklasanlar.length;
  const bk = ayKey(simdikiZaman().getFullYear(), simdikiZaman().getMonth() + 1);
  const _ah = ayHesapla(bk, ayBilgiHazirla());
  const total = _ah.toplamGelir;
  const netTotal = _ah.net;
  /** @param {number} v */
  const fmt = v => (v >= 1000 ? Math.round(v / 1000) + 'K' : Math.round(v) || '0');
  document.getElementById('st-odeme').textContent = fmt(total);
  document.getElementById('st-net').textContent = fmt(netTotal);
  const ggGelirEl = document.getElementById('gg-st-gelir');
  if (ggGelirEl) ggGelirEl.textContent = Math.round(total).toLocaleString(LC()) + ' ₺';
  const ggNetEl = document.getElementById('gg-st-net');
  if (ggNetEl) {
    ggNetEl.textContent = Math.round(netTotal).toLocaleString(LC()) + ' ₺';
    ggNetEl.dataset.isaret = Math.abs(netTotal) < 0.5 ? '0' : netTotal < 0 ? '-' : '+';
  }
}
