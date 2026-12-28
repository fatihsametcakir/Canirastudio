import { hediyePayiEkle } from './hediye-etiketi.js';
import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { bugunTarihDe, dersSiniri, odBasGun, saatGeldiMi } from './ders-saati.js';
import { ogrenciDonukAraliklariniHesapla, tarihDondurulmusMu } from './dondurma-kurallari.js';
import { odemeAyiKapsiyorMu } from './odeme-ders-tarihleri.js';
import {
  PASIF_ARTI_KURAL_TARIHI,
  PASIF_SIFIR_TARIHI,
  ogrenciPasifAraliklari,
  pasifArtiKesTarihi,
  pasifArtiManuel,
  pasifArtiSonDers,
  pasifKesGun,
  pasifUzunMu
} from './pasif-kurallari.js';
import { odemelerOgSinif } from './sinif-donemleri.js';
import { sinifGunNo, sinifIlkDers, sinifSonrakiDers } from './sinif-gunleri.js';

// ── KAYIT İŞLEM ────────────────────────────────────────
// Zincirde bir ödemenin paketinin NEREDEN başlayacağı. ESKİ ödemeler (zincirDevam bayrağı yok) birebir eski kuralla hesaplanır
// (mevcut ders haklarına dokunulmaz). YENİ girilen ödemelerde (zincirDevam:true) paket, ödeme gecikse de önceki paketin
// bittiği yerden devam eder; yalnızca öğrenci arada pasife alınmış/sınıftan çıkmışsa ya da 28 günden fazla gecikmişse ödeme gününden başlar.
// Manuel haklar önceki paketin hemen ardında durur ve ders günü geçtikçe tükenir. Yeni ödeme (manuelKural) onların yerini
// değiştirmez, arkalarına eklenir: ödeme eklenince/silinince manuel sayısı değişmez, geçmiş manuel geri gelmez.
export function manuelTuket(D, k, od, zincirBitis, si, gecersizFn, dsFn, pasifAr) {
  if (!od || !od.manuelKural) return zincirBitis;
  D.kural = true;
  if (!zincirBitis) return zincirBitis;
  const ot = od.tarih || '';
  let kes = '',
    dur = '';
  (pasifAr || []).forEach(a => {
    if (!pasifUzunMu(a) || a[1] < PASIF_ARTI_KURAL_TARIHI) return;
    if (a[1] <= ot) {
      if (a[1] > kes) kes = a[1];
    } else if (!dur || pasifKesGun(a) < dur) dur = pasifKesGun(a);
  }); // sonraki uzun pasif: oradan itibaren manuel sıfırlanır
  let havuz = od.manuelHavuz || 0,
    azalt = 0,
    azGun = '';
  if (k) {
    // ödemeden SONRA verilen manuel ödemenin arkasında durur; sonra düşülen, geçmiş günlere dokunmaz (önce ileride duran manuelden, yoksa paketin sonundan)
    const sn = (k.manuelGecmis || []).filter(e => (e.zaman || 0) > od.manuelKural && e.adet);
    const net = sn.reduce((t, e) => t + e.adet, 0);
    havuz = (kes ? pasifArtiManuel(k, kes) : k.manuelHak || 0) - net - D.kul.filter(x => x >= kes).length;
    if (net < 0) {
      azalt = -net;
      azGun = sn
        .filter(e => e.adet < 0)
        .map(e => e.tarih || bugunTarihDe(new Date(e.zaman)))
        .sort()
        .pop();
    }
  }
  const gun = [];
  let t = sinifSonrakiDers(si, zincirBitis),
    g = 0;
  while (gun.length < havuz && g++ < 900) {
    const d = dsFn(t);
    if (dur && d >= dur) break;
    if (!gecersizFn(d)) gun.push([d, new Date(t.getFullYear(), t.getMonth(), t.getDate())]);
    t = sinifSonrakiDers(si, t);
  }
  while (azalt > 0 && gun.length && gun[gun.length - 1][0] >= azGun) {
    gun.pop();
    azalt--;
  }
  gun.forEach(x => D.kul.push(x[0]));
  return gun.length ? gun[gun.length - 1][1] : zincirBitis;
}
export function zincirDonemBasi(od, zincirBitis, odemeIlkDers, ogId, siId, gecersizFn, dateStrFn, pasifAr) {
  const _si = S.siniflar.find(x => x.id === siId);
  const sonraki = () => {
    let d = sinifSonrakiDers(_si, zincirBitis);
    while (gecersizFn(dateStrFn(d))) d = sinifSonrakiDers(_si, d);
    return d;
  };
  // Normal TEK DERS ödemeleri (hediye olmayanlar) geldikçe ödenir: ödeme gününe sabit kalır, zincire geriye doğru yedirilmez
  if (!(od && od.zincirDevam) || (od.odTip === 'tekders' && !od.hediye)) {
    if (odemeIlkDers.getTime() === zincirBitis.getTime())
      return od && od.manuelKural ? sonraki() : new Date(zincirBitis);
    if (odemeIlkDers < zincirBitis) return sonraki();
    return odemeIlkDers;
  }
  if (pasifAr && pasifAr.length) {
    const _zb = dateStrFn(zincirBitis),
      _od = (od && od.tarih) || '';
    if (
      pasifAr.some(
        a =>
          pasifUzunMu(a) &&
          (a[0] > _zb || a[2] || a[1] >= PASIF_ARTI_KURAL_TARIHI) &&
          _od >= a[1] &&
          (_zb < a[1] || !(od.sinir4 || _od >= PASIF_SIFIR_TARIHI))
      )
    )
      return odemeIlkDers;
  } // üst üste binme düzeltmesi yalnız yeni girilen ödemede (mevcut haklar değişmez) // paket pasife alınmadan ÖNCE bitmişti, 4 haftadan uzun pasif kaldı: yeni ödeme sıfırdan başlar
  const sn = sonraki();
  if (odemeIlkDers <= sn) return sn;
  if ((od.tarih || '') >= '2026-12-16') {
    const _on = (S.odemeler || [])
      .filter(
        x => x.id !== od.id && x.ogrenciId === ogId && x.sinifId === siId && x.tarih && x.tarih < (od.tarih || '')
      )
      .sort((a, b) => a.tarih.localeCompare(b.tarih))
      .pop();
    if (_on && _on.odTip === 'tekders' && !_on.hediye) return odemeIlkDers;
  } // tek dersten pakete geçiş: ödeme gününden başlar
  let _pg = 0;
  if (pasifAr && pasifAr.length) {
    for (
      let d = new Date(sn.getFullYear(), sn.getMonth(), sn.getDate());
      d < odemeIlkDers;
      d.setDate(d.getDate() + 1)
    ) {
      if (tarihDondurulmusMu(pasifAr, dateStrFn(d))) _pg++;
    }
  } // pasifken geçen günler boşluğa sayılmaz
  if (od.sinir4) {
    let _k = 0,
      _t = new Date(sn);
    while (_t < odemeIlkDers && _k < 4) {
      if (!gecersizFn(dateStrFn(_t))) _k++;
      _t = sinifSonrakiDers(_si, _t);
    }
    if (_k >= 4) return odemeIlkDers;
  } else if (Math.round((odemeIlkDers - sn) / 86400000) - _pg > 28) return odemeIlkDers;
  const bas = dateStrFn(zincirBitis),
    son = od.tarih || '';
  const ara = (S.ogrenciGecmisi || []).some(
    e =>
      e.ogrenciId === ogId &&
      e.tarih &&
      e.tarih > bas &&
      e.tarih <= son &&
      ((e.olay === 'pasif' && !(pasifAr && pasifAr.some(a => a[0] === e.tarih))) ||
        ((e.olay === 'cikis' || e.olay === 'giris') && e.sinifId === siId))
  );
  return ara ? odemeIlkDers : sn;
}
// Bir öğrencinin bir sınıftaki ödemelerinden, GÜNCEL TARİHİ GERÇEKTEN KAPSAYAN
// (süresi henüz dolmamış) ödemeyi bulur. Süresi geçmiş ödemeler döndürülmez.
function guncelDonemOdemesiBul(ogId, siId) {
  const si = S.siniflar.find(s => s.id === siId);
  if (!si) return null;
  const k = (si.kayitlar || []).find(x => x.ogrenciId === ogId);
  if (!k) return null;
  const ods = odemelerOgSinif(ogId, siId);
  const bugunStr = (() => {
    const d = simdikiZaman();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  })();
  // Önce aylık tip ödemelerde, güncel ayı doğrudan kapsayan var mı bak
  const aylikEslesen = ods.find(o => o.odTip === 'aylik' && odemeAyiKapsiyorMu(o, bugunStr));
  if (aylikEslesen) return aylikEslesen;
  if (k.tip !== 'paket') return null;
  // Paket tipi kayıt: hesaplaKayit ile aynı zincir mantığını, hangi ödemenin
  // dönem aralığının bugünü kapsadığını bulmak için ödeme bazında tekrar kuruyoruz.
  const gunNoTespit = sinifGunNo(si);
  const dersGunu = gunNoTespit >= 0 ? gunNoTespit : 1;
  const bugun = simdikiZaman();
  bugun.setHours(0, 0, 0, 0);
  const tatilSet = new Set([...(S.tatiller || []).map(t => t.tarih), ...((si && si.iptalTarihleri) || [])]);
  function dateStr(t) {
    const y = t.getFullYear(),
      m = String(t.getMonth() + 1).padStart(2, '0'),
      d = String(t.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }
  function ilkDersGunu(tarihStr) {
    return sinifIlkDers(si, tarihStr, dersGunu);
  }
  function nDersSonra(bas, n) {
    let t = new Date(bas.getFullYear(), bas.getMonth(), bas.getDate());
    let sayac = 1;
    while (tatilSet.has(dateStr(t))) {
      t = sinifSonrakiDers(si, t);
    }
    while (sayac < n) {
      t = sinifSonrakiDers(si, t);
      if (!tatilSet.has(dateStr(t))) sayac++;
    }
    return t;
  }
  const siraliOd = ods.filter(o => o.tarih).sort(odSirala);
  if (!siraliOd.length) return null;
  let zincirBitis = null;
  const gorulenDonem1 = new Set(),
    _mD = { kul: [] };
  for (const od of siraliOd) {
    const dersSayisi = odemeDersSayisiTekil(od, gorulenDonem1);
    let donemBas;
    if (!zincirBitis) {
      donemBas = ilkDersGunu(od.zincirBas && od.zincirBas > odBasGun(od) ? od.zincirBas : odBasGun(od));
    } else {
      zincirBitis = manuelTuket(_mD, k, od, zincirBitis, si, x => tatilSet.has(x), dateStr);
      donemBas = zincirDonemBasi(od, zincirBitis, ilkDersGunu(odBasGun(od)), ogId, siId, x => tatilSet.has(x), dateStr);
    }
    const donemBitis = nDersSonra(donemBas, dersSayisi);
    if (donemBas <= bugun && bugun <= donemBitis) return od;
    zincirBitis = donemBitis;
  }
  return null;
}
// Bir ödemenin kaç ders hakkı verdiği: Tek Ders ödemesi = 1 ders,
// aylık paket = kapsadığı ay sayısı × 4 (ay seçilmemişse 1 ay).
function odemeDersSayisi(od) {
  if (od && od.odTip === 'tekders') return 1;
  const aySayisi = ((od && od.aylar) || []).length > 0 ? od.aylar.length : 1;
  return aySayisi * 4;
}
// Bir ödemenin kapsadığı ders sayısı — AYNI dönem anahtarı (örn. d5) önceki bir ödemede zaten
// sayıldıysa tekrar sayılmaz. (Hatalı/tekrarlı "aylar" kaydı örn. '6. Dönem, 11. Dönem' ikinci
// ödemeye 4 ders fazla yazdırıp öğrenciye olmayan ders hakkı veriyordu.)
export function odemeDersSayisiTekil(od, gorulen) {
  if (od && od.odTip === 'tekders') return 1;
  const ay = (od && od.aylar) || [];
  if (!ay.length) return 4;
  let yeni = 0;
  ay.forEach((a, i) => {
    if (ay.indexOf(a) === i && !gorulen.has(a)) {
      gorulen.add(a);
      yeni++;
    }
  });
  return yeni * 4;
}
// Tarih sırası; aynı günde önce ücretli, sonra hediye paket, sonra hediye ders (eski günlerde sıra aynen: mevcut haklar değişmez)
export function odSirala(a, b) {
  const h = o => (!o.hediye ? 0 : o.odTip === 'tekders' ? 2 : 1);
  return a.tarih.localeCompare(b.tarih) || (a.tarih >= PASIF_SIFIR_TARIHI ? h(a) - h(b) : 0);
}
export function dusBosBitis(bas, gecersizFn, dsFn) {
  // 0 derslik ödemenin bitişi: başlangıcından önceki son geçerli ders günü
  let g = 0;
  const d = new Date(bas.getFullYear(), bas.getMonth(), bas.getDate() - 7);
  while (g++ < 200 && gecersizFn(dsFn(d))) d.setDate(d.getDate() - 7);
  return d;
}
function hakHesapla(ogId, siId, manuelYok) {
  const si = S.siniflar.find(s => s.id === siId);
  if (!si) return null;
  const k = (si.kayitlar || []).find(x => x.ogrenciId === ogId);
  if (!k) return null;
  const ods = odemelerOgSinif(ogId, siId);

  if (k.tip !== 'paket') return { hak: k.hak, bitisTarih: k.bitisTarih };
  if (!ods.length) return { hak: 0, bitisTarih: k.bitisTarih };

  const gunNoTespit = sinifGunNo(si);
  const dersGunu = gunNoTespit >= 0 ? gunNoTespit : 1;
  const bugun = new Date(dersSiniri(si) + 'T00:00:00'); // bugünkü dersin saati geldiyse yarın: o ders yapılmış sayılır
  const tatilSet = new Set([...(S.tatiller || []).map(t => t.tarih), ...((si && si.iptalTarihleri) || [])]);
  const donukAraliklari = ogrenciDonukAraliklariniHesapla(ogId, siId);
  const pasifAr = ogrenciPasifAraliklari(ogId, siId);

  function dateStr(t) {
    const y = t.getFullYear(),
      m = String(t.getMonth() + 1).padStart(2, '0'),
      d = String(t.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }
  function gecersiz(tarihStr) {
    return (
      tatilSet.has(tarihStr) || tarihDondurulmusMu(donukAraliklari, tarihStr) || tarihDondurulmusMu(pasifAr, tarihStr)
    );
  }
  function ilkDersGunu(tarihStr) {
    return sinifIlkDers(si, tarihStr, dersGunu);
  }

  function nDersSonra(bas, n) {
    let t = new Date(bas.getFullYear(), bas.getMonth(), bas.getDate());
    let sayac = 1;
    while (gecersiz(dateStr(t))) {
      t = sinifSonrakiDers(si, t);
    }
    while (sayac < n) {
      t = sinifSonrakiDers(si, t);
      if (!gecersiz(dateStr(t))) sayac++;
    }
    return t;
  }

  const siraliOd = ods.filter(o => o.tarih).sort(odSirala);
  if (!siraliOd.length) return { hak: 0, bitisTarih: k.bitisTarih };

  let zincirBitis = null,
    toplamBitis = null,
    ilkDonemBas = null,
    _kesA1 = '';
  let gorulenDonem2 = new Set();
  let _kesDiz = null,
    _ix = -1,
    _mD = { kul: [] };
  const _zincirKur = function () {
    zincirBitis = null;
    toplamBitis = null;
    ilkDonemBas = null;
    _kesA1 = '';
    _mD = { kul: [] };
    for (const od of siraliOd) {
      _ix++;
      const aySayisi = (od.aylar || []).length > 0 ? od.aylar.length : 1;
      // Normalde bir ödeme her zaman TAM dönem(ler) (4'er ders) kapsar, o yüzden
      // "kaç ders" = dönem sayısı × 4. AMA sınıf değiştirme/birleştirmede bölünen
      // ödemeler (bkz. ogrenciSinifDegistirOdemeleriBol) tam dönem kapsamayabilir
      // (örn. kalan 2 ders yeni sınıfın dönem sınırını ortadan kesebilir, bu da
      // "aylar" alanına 2 farklı dönem anahtarı düşürüp 4×2=8 gibi yanlış bir
      // sayı üretebilir). Böyle durumlarda ödeme kaydı üzerindeki dersSayisiOzel
      // gerçek ders sayısını override eder.
      const dersSayisiTekil = odemeDersSayisiTekil(od, gorulenDonem2);
      const dersSayisiHam = od.dersSayisiOzel != null ? od.dersSayisiOzel : dersSayisiTekil;
      const dersSayisi = dersSayisiHam - ((od.iade && od.iade.ders) || 0) - (_kesDiz ? _kesDiz[_ix] || 0 : 0); // iade edilen dersler düşülür; telafi dersleri sondaki dönemlerden düşülür
      const _bosDus = dersSayisi === 0 && !!od.dersDusum; // dersleri elle tamamen düşülmüş
      if (dersSayisi <= 0 && !_bosDus) continue; // tamamen iade edilmiş ödeme
      let donemBas;
      if (!zincirBitis) {
        donemBas = ilkDersGunu(od.zincirBas && od.zincirBas > odBasGun(od) ? od.zincirBas : odBasGun(od));
        ilkDonemBas = new Date(donemBas);
      } else {
        zincirBitis = manuelTuket(_mD, k, od, zincirBitis, si, gecersiz, dateStr, pasifAr);
        donemBas = zincirDonemBasi(od, zincirBitis, ilkDersGunu(odBasGun(od)), ogId, siId, gecersiz, dateStr, pasifAr);
      }
      if (_bosDus) {
        zincirBitis = toplamBitis = dusBosBitis(donemBas, gecersiz, dateStr);
        continue;
      }
      let donemBitis = nDersSonra(donemBas, dersSayisi);
      {
        const _kt = pasifArtiKesTarihi(pasifAr, dateStr, donemBas, donemBitis, od.tarih);
        if (_kt) {
          donemBitis = pasifArtiSonDers(si, donemBas, _kt, gecersiz, dateStr);
          _kesA1 = (pasifAr.find(a => pasifKesGun(a) === _kt) || [])[1] || '';
        }
      } // 4 hafta+ pasif: kalan artı dersler sıfırlanır
      zincirBitis = donemBitis;
      toplamBitis = donemBitis;
    }
  };
  _zincirKur();
  // TELAFİ: sınıfa kayıtlı telafi dersleri paketli öğrencinin hakkından 1'er ders düşer; paket bitişi o kadar ders geri gelir
  let _telUygun = [];
  if (toplamBitis && Array.isArray(si.telafiler) && si.telafiler.length) {
    const _ib = dateStr(ilkDonemBas),
      _tb = dateStr(toplamBitis);
    _telUygun = si.telafiler.filter(
      x =>
        x &&
        x.tarih &&
        x.tarih >= _ib &&
        x.tarih <= _tb &&
        !tarihDondurulmusMu(donukAraliklari, x.tarih) &&
        !tarihDondurulmusMu(pasifAr, x.tarih)
    );
    if (_telUygun.length) {
      const _g = new Set();
      const _say = siraliOd.map(od => {
        const t = odemeDersSayisiTekil(od, _g);
        const h = od.dersSayisiOzel != null ? od.dersSayisiOzel : t;
        return Math.max(0, h - ((od.iade && od.iade.ders) || 0));
      });
      let _kk = _telUygun.length;
      const _kd = new Array(_say.length).fill(0);
      for (let i = _say.length - 1; i >= 0 && _kk > 0; i--) {
        const al = Math.min(_kk, _say[i]);
        _kd[i] = al;
        _kk -= al;
      }
      _kesDiz = _kd;
      _ix = -1;
      gorulenDonem2 = new Set();
      _zincirKur();
    }
  }

  if (!toplamBitis) return { hak: 0, bitisTarih: k.bitisTarih }; // tüm ödemeler iade edilmiş
  const bitisTarih = dateStr(toplamBitis);
  // Manuel (+) haklar ödenen paketin SONUNA eklenen ekstra ders günleridir (tatil/iptal/donukluk günleri atlanır).
  // Ders günü geçtikçe bu haklar da diğer haklar gibi tükenir; sabit bir sayı olarak kalmaz.
  if (!_kesA1 || (pasifAr || []).some(a => a[0] >= PASIF_SIFIR_TARIHI)) {
    // kesilen paket yoksa da (paket pasiften önce bitmiş / ödemesiz kayıt) uzun pasif sonrası eski manuel haklar sıfırlanır
    (pasifAr || []).forEach(a => {
      if (pasifUzunMu(a) && a[1] >= PASIF_ARTI_KURAL_TARIHI && a[1] > _kesA1) _kesA1 = a[1];
    });
  }
  const _mKul = _mD.kul.filter(x => x >= _kesA1).length; // yeni ödemelerin ÖNÜNDE duran manueller (geçmiş + kalan)
  const _mTaban = _kesA1 ? pasifArtiManuel(k, _kesA1) : k.manuelHak || 0;
  const manuelHak = manuelYok ? 0 : _mTaban - _mKul;
  let genisBitis = new Date(toplamBitis.getFullYear(), toplamBitis.getMonth(), toplamBitis.getDate());
  if (manuelHak > 0) {
    for (let i = 0; i < manuelHak; i++) {
      genisBitis = sinifSonrakiDers(si, genisBitis);
      while (gecersiz(dateStr(genisBitis))) genisBitis = sinifSonrakiDers(si, genisBitis);
    }
  }
  if (manuelHak < 0 && _mD.kural) {
    let _t = new Date(ilkDonemBas.getFullYear(), ilkDonemBas.getMonth(), ilkDonemBas.getDate()),
      _l = [new Date(_t.getTime() - 86400000)];
    while (_t <= toplamBitis) {
      if (!gecersiz(dateStr(_t))) _l.push(new Date(_t));
      _t = sinifSonrakiDers(si, _t);
    }
    genisBitis = _l[Math.max(0, _l.length - 1 + manuelHak)];
  }
  let kalan = 0,
    kalanManuel = 0;
  let tLoop = new Date(ilkDonemBas.getFullYear(), ilkDonemBas.getMonth(), ilkDonemBas.getDate());
  while (tLoop <= genisBitis) {
    if (!gecersiz(dateStr(tLoop)) && tLoop >= bugun) {
      kalan++;
      if (tLoop > toplamBitis) kalanManuel++;
    }
    tLoop = sinifSonrakiDers(si, tLoop);
  }
  if (_telUygun.length) {
    const _bs = bugunTarih();
    kalan += _telUygun.filter(x => x.tarih > _bs || (x.tarih === _bs && !saatGeldiMi(x.saat || si.saat))).length;
  } // henüz yapılmamış telafi dersleri de kalan hak sayılır
  // Negatif manuel hak (nadir) eski davranışla düşülür
  const hakSonuc = Math.max(0, manuelHak < 0 && !_mD.kural ? kalan + manuelHak : kalan);
  const bitisTarihSonuc = manuelHak > 0 || (manuelHak < 0 && _mD.kural) ? dateStr(genisBitis) : bitisTarih;
  // Gecikme (borç): paket bitmiş, yeni ödeme girilmemiş ve ders günleri geçmişse kaç ders geçti (hak 0 kalır; ekranlarda −N gösterilir)
  let borc = 0;
  if (
    kalan === 0 &&
    !manuelYok &&
    (siraliOd[siraliOd.length - 1].odTip !== 'tekders' || siraliOd[siraliOd.length - 1].hediye || k.paketeGecis)
  ) {
    // son ödemesi tek ders olanlar (geldikçe ödeyenler) gecikmiş sayılmaz
    const og0 = S.ogrenciler.find(x => x.id === ogId);
    if (og0 && (og0.durum || 'aktif') === 'aktif' && !k.donduruldu && (si.durum || 'aktif') !== 'pasif') {
      let tb = new Date(genisBitis.getFullYear(), genisBitis.getMonth(), genisBitis.getDate());
      tb = sinifSonrakiDers(si, tb);
      if (k.paketeGecis && siraliOd[siraliOd.length - 1].odTip === 'tekders' && !siraliOd[siraliOd.length - 1].hediye) {
        while (tb < bugun && dateStr(tb) < k.paketeGecis) tb = sinifSonrakiDers(si, tb);
      } // pakete çevrilmeden önceki dersler gecikme sayılmaz
      const _R =
        pasifAr
          .filter(pasifUzunMu)
          .map(a => a[1])
          .sort()
          .pop() || '';
      while (tb < bugun && borc < 60) {
        if (!gecersiz(dateStr(tb)) && dateStr(tb) >= _R) borc++;
        tb = sinifSonrakiDers(si, tb);
      }
    }
  }
  return {
    hak: hakSonuc,
    bitisTarih: bitisTarihSonuc,
    manuel:
      (manuelHak > 0 ? kalanManuel : _mD.kural ? 0 : manuelHak) +
      (manuelYok ? 0 : _mD.kul.filter(x => x >= _kesA1 && x >= dateStr(bugun)).length),
    borc,
    ...(_mKul ? { manuelKul: _mKul } : {})
  };
}

// Bir öğrencinin sınıftaki kalan dersi, bitişi, gecikmesi ve (varsa) hediye payı
export function hesaplaKayit(ogId, siId, manuelYok) {
  return hediyePayiEkle(hakHesapla(ogId, siId, manuelYok), ogId, siId);
}
