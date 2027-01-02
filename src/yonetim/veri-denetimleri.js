import { S } from '../cekirdek/durum.js';
import { seansKisi } from '../ozel-ders/seans-kisi.js';
import { ogAcikKayitlar, ogAsistanMi } from '../ogrenci/ogrenci-bilgi.js';
import { bugunTarih, formatDate } from '../cekirdek/tarih.js';
import { dpAktifPaket } from '../ozel-ders/ders-planlama.js';
import { L3, t } from '../dil/ceviri.js';
import { eskiKuralDenetimi, hakSifirDenetimi, manuelHakDenetimi, ogAd, pasifHakDenetimi } from './hak-denetimleri.js';
import { hesaplaOdemeDersTarihleri } from '../hesap/odeme-ders-tarihleri.js';
import { ogOzelKalanSaat } from '../ogrenci/ozel-ders-kapsami.js';
import {
  egitmenTutarDenetimi,
  ilkOdemeGunuDenetimi,
  tasinmisDonukDenetimi,
  tekrarDonemDenetimi
} from './odeme-denetimleri.js';
import { ozelSaatDuzelt } from '../ozel-ders/ders-durumu.js';
import { fmtSaat } from '../ortak/metin.js';

// Özel dersler: düşmeyen ve eksik düşen saatler
function ozelDersDenetimi(r) {
  const simdiMs = Date.now();
  S.ozelSeanslar.forEach(x => {
    const kisi = seansKisi(x.ogrenciId);
    const ad = kisi ? ((kisi.ad || '') + ' ' + (kisi.soyad || '')).trim() : '(silinmiş öğrenci)';
    if (kisi && ogAsistanMi(kisi)) return;
    const tarihTxt = x.tarih ? formatDate(x.tarih) + (x.saat ? ' ' + x.saat : '') : 'tarihsiz';
    if (!x.dusuldu) {
      if (!x.tarih) {
        r.ozelDusmeyen.push({ ad, sinif: tarihTxt, not: 'tarihi yok, hiç düşülemez' });
        return;
      }
      if (!x.saat) {
        if (x.tarih < bugunTarih())
          r.ozelDusmeyen.push({ ad, sinif: tarihTxt, not: 'saati girilmemiş, geçmiş ders otomatik düşmez' });
        return;
      }
      const dt = new Date(x.tarih + 'T' + ozelSaatDuzelt(x.saat) + ':00');
      if (isNaN(dt.getTime())) {
        r.ozelDusmeyen.push({ ad, sinif: tarihTxt, not: 'tarih/saat okunamıyor (' + x.saat + ')' });
        return;
      }
      if (dt.getTime() > simdiMs) return;
      let neden = 'saati geçmiş, otomatik düşme çalışmamış';
      if (x.paketId && !S.ozelPaketler.some(pk => pk.id === x.paketId))
        neden = 'bağlı paket bulunamıyor (silinmiş olabilir)';
      else if (!x.paketId && !dpAktifPaket(x.ogrenciId)) neden = 'öğrencinin kalan saati olan özel paketi yok';
      else if (x.paketId && !dpAktifPaket(x.ogrenciId)) neden = 'öğrencinin hiçbir paketinde kalan saat yok';
      r.ozelDusmeyen.push({ ad, sinif: tarihTxt, not: neden + ' · ' + (x.sure || 1) + ' saat' });
    } else {
      const dus = Array.isArray(x.dusumler) ? x.dusumler.reduce((t, d) => t + (Number(d.saat) || 0), 0) : null;
      if (/** @type {number} */ (x.fazla) > 0)
        r.ozelDusumEksik.push({
          ad,
          sinif: tarihTxt,
          not: 'düşüldü işaretli ama ' + x.fazla + ' saat hiçbir paketten düşülmemiş'
        });
      else if (dus !== null && dus < (Number(x.sure) || 1) - 0.01)
        r.ozelDusumEksik.push({
          ad,
          sinif: tarihTxt,
          not: 'ders ' + (x.sure || 1) + ' saat, pakete yalnızca ' + dus + ' saat işlenmiş'
        });
    }
  });
}
// Tekrarlı ve ödemesiz sınıf kayıtları
function sinifKaydiDenetimi(r) {
  // Başka sınıftan taşınmış mı? (geçmişte başka sınıftan 'çıkış' var ve bu sınıfa 'giriş' aynı günde / giriş kaydı yok)
  /** @param {string} ogId @param {string} siId */
  const _tasinmisMi = (ogId, siId) => {
    const g = (S.ogrenciGecmisi || []).filter(e => e.ogrenciId === ogId);
    const cik = g.filter(e => e.olay === 'cikis' && e.sinifId && e.sinifId !== siId);
    if (!cik.length) return false;
    const gir = g.filter(e => e.olay === 'giris' && e.sinifId === siId);
    return !gir.length || gir.some(e => cik.some(c => c.tarih === e.tarih));
  };
  S.siniflar.forEach(si => {
    const kay = si.kayitlar || [];
    const sayim = {};
    kay.forEach(k => {
      sayim[k.ogrenciId] = (sayim[k.ogrenciId] || 0) + 1;
    });
    Object.keys(sayim)
      .filter(id => sayim[id] > 1)
      .forEach(id => {
        const kl = kay.filter(k => k.ogrenciId === id);
        r.tekrarKayit.push({
          ad: ogAd(id),
          sinif: si.ad,
          not:
            sayim[id] +
            ' kez kayıtlı · ' +
            kl
              .map(
                k =>
                  (k.tip === 'paket' ? 'paket' : 'tek') +
                  (k.manuelHak ? ' manuel ' + k.manuelHak : '') +
                  (k.donduruldu ? ' dondurulmuş' : '')
              )
              .join(' | '),
          islem: "tekrarKayitBirlestir('" + si.id + "','" + id + "')"
        });
      });

    if ((si.durum || 'aktif') === 'pasif') return;
    kay
      .filter((k, i, a) => a.findIndex(x => x.ogrenciId === k.ogrenciId) === i)
      .forEach(k => {
        const o = S.ogrenciler.find(x => x.id === k.ogrenciId);
        if (!o || (o.durum || 'aktif') !== 'aktif' || ogAsistanMi(o)) return;
        if (
          k.tip === 'paket' &&
          !S.odemeler.some(x => x.ogrenciId === k.ogrenciId && x.sinifId === si.id) &&
          !_tasinmisMi(k.ogrenciId, si.id)
        )
          r.odemesizKayit.push({ ad: ogAd(k.ogrenciId), sinif: si.ad, not: 'paket kaydı var, hiç ödeme yok' });
      });
  });
}
// Aynı ders gününü paylaşan ödemeler
function cakisanGunDenetimi(r) {
  // Bir ödemenin ilk dersi, önceki ödemenin son dersiyle AYNI güne düşüyorsa o gün iki kez sayılır (1 ders eksik). Yalnızca gösterir.
  S.siniflar.forEach(si => {
    (si.kayitlar || [])
      .filter((k, i, a) => a.findIndex(x => x.ogrenciId === k.ogrenciId) === i)
      .forEach(k => {
        if (k.tip !== 'paket') return;
        const o = S.ogrenciler.find(x => x.id === k.ogrenciId);
        if (!o) return;
        let dg;
        try {
          dg = hesaplaOdemeDersTarihleri(k.ogrenciId, si.id, false);
        } catch (_) {
          return;
        }
        if (!dg || dg.length < 2) return;
        const cak = [];
        for (let i = 1; i < dg.length; i++) {
          const a = dg[i - 1].tarihler,
            b = dg[i].tarihler;
          if (a && a.length && b && b.length && a[a.length - 1] === b[0])
            cak.push(
              formatDate(b[0]) + (dg[i].od && dg[i].od.tarih ? ' (ödeme ' + formatDate(dg[i].od.tarih) + ')' : '')
            );
        }
        if (cak.length)
          r.cakisma.push({
            ad: ogAd(k.ogrenciId),
            sinif: si.ad + ((si.durum || 'aktif') === 'pasif' ? ' (kapalı sınıf)' : ''),
            not: 'çakışan gün: ' + cak.join(', ') + ((o.durum || 'aktif') !== 'aktif' ? ' · pasif öğrenci' : '')
          });
      });
  });
}
// Aynı ad soyadlı öğrenciler
function ayniAdDenetimi(r) {
  // aynı ad-soyadlı birden fazla öğrenci kaydı
  const adlar = {};
  S.ogrenciler.forEach(o => {
    const a = ((o.ad || '') + ' ' + (o.soyad || '')).trim().toLocaleLowerCase('tr');
    if (a) (adlar[a] = adlar[a] || []).push(o);
  });
  Object.keys(adlar)
    .filter(a => adlar[a].length > 1)
    .forEach(a =>
      r.ayniAd.push({
        ad: ((adlar[a][0].ad || '') + ' ' + (adlar[a][0].soyad || '')).trim(),
        sinif: '',
        not:
          adlar[a].length +
          ' ayrı kayıt' +
          adlar[a].map(o => (o.durum === 'pasif' ? ' · pasif' : '') + (ogAsistanMi(o) ? ' · asistan' : '')).join('')
      })
    );
}
// Bütün denetimleri çalıştırır; yalnızca gösterir, hiçbir kaydı değiştirmez
export function veriKontrolHesapla() {
  const r = {
    hareketFark: [],
    donenEksik: [],
    manuelListe: [],
    manuelGeri: [],
    manuelHak: [],
    ozelDusmeyen: [],
    ozelDusumEksik: [],
    tekrarKayit: [],
    tekrarDonem: [],
    hakSifir: [],
    cakisma: [],
    zincirFark: [],
    kayitsizOdeme: [],
    odemesizKayit: [],
    pasifHak: [],
    pasifArti: [],
    ilkOdemeGun: [],
    tasinmisDonuk: [],
    ayniAd: [],
    yetim: [],
    egTutar: []
  };
  manuelHakDenetimi(r);
  ozelDersDenetimi(r);
  sinifKaydiDenetimi(r);
  pasifHakDenetimi(r);
  r.ozelPasif = S.ogrenciler
    .filter(o => (o.durum || 'aktif') === 'pasif' && !ogAsistanMi(o) && ogOzelKalanSaat(o.id) > 0)
    .map(o => {
      const x = fmtSaat(ogOzelKalanSaat(o.id)),
        s = ogAcikKayitlar(o.id)
          .map(z => z.si.ad)
          .join(', ');
      return { ad: ogAd(o.id), sinif: s, not: L3(x + ' saat kaldı', x + ' h left', 'осталось ' + x + ' ч') };
    });
  const zincir = eskiKuralDenetimi(r);
  ilkOdemeGunuDenetimi(r, zincir);
  tasinmisDonukDenetimi(r);
  tekrarDonemDenetimi(r);
  hakSifirDenetimi(r);
  cakisanGunDenetimi(r);
  ayniAdDenetimi(r);
  egitmenTutarDenetimi(r);
  return r;
}
