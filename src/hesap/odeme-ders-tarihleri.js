import { S } from '../cekirdek/durum.js';
import { odBasGun } from './ders-saati.js';
import { ogrenciDonukAraliklariniHesapla, tarihDondurulmusMu } from './dondurma-kurallari.js';
import {
  PASIF_SIFIR_TARIHI,
  ogrenciPasifAraliklari,
  pasifArtiKesTarihi,
  pasifArtiSonDers,
  pasifKesGun
} from './pasif-kurallari.js';
import { odemelerOgSinif, sinifDonemAraligi } from './sinif-donemleri.js';
import { sinifGunNo, sinifIlkDers, sinifSonrakiDers } from './sinif-gunleri.js';
import { dusBosBitis, manuelTuket, odSirala, odemeDersSayisiTekil, zincirDonemBasi } from './ders-zinciri.js';

// iadeUygula=false: iade kayıtları yok sayılır (ödeme kaydına yazan işlemler için ham dağılım)
/** @param {string} ogId @param {string} siId @param {boolean} [iadeUygula] @returns {OdemeDersleri[]} */
export function hesaplaOdemeDersTarihleri(ogId, siId, iadeUygula = true) {
  if (typeof _hodCache !== 'undefined' && _hodCache) {
    const _k = ogId + '|' + siId + '|' + iadeUygula;
    return _hodCache[_k] || (_hodCache[_k] = _hodAsil(ogId, siId, iadeUygula));
  }
  return _hodAsil(ogId, siId, iadeUygula);
}
/** @param {string} ogId @param {string} siId @param {boolean} [iadeUygula] @returns {OdemeDersleri[]} */
export function _hodAsil(ogId, siId, iadeUygula = true) {
  const si = /** @type {Sinif} */ (S.siniflar.find(s => s.id === siId));
  if (!si) return [];
  const ods = odemelerOgSinif(ogId, siId);
  const k = (si.kayitlar || []).find(x => x.ogrenciId === ogId);
  // Öğrenci bu sınıftan ayrılmış olabilir (sınıf değiştirme/birleştirme sonrası
  // kayıt kaldırılır), ama GEÇMİŞ ödemeleri hâlâ bu sınıfa ait ve hakediş
  // hesaplarında (sinifGelirDonemProrated/sinifGelirAyProrated) doğru şekilde
  // sayılmaya devam etmeli. Böyle durumlarda ogrenciSinifDegistirOdemeleriBol'un
  // ödeme kaydına işlediği paketTipi bayrağına bakılır.
  const paketMi = k ? k.tip === 'paket' : ods.some(o => o.paketTipi === true);
  if (!paketMi) return []; // paket dışı kayıtlarda ders bazlı tarih takibi yok

  const siraliOd = ods.filter(o => o.tarih).sort(odSirala);
  if (!siraliOd.length) return [];

  const gunNoTespit = sinifGunNo(si);
  const dersGunu = gunNoTespit >= 0 ? gunNoTespit : 1;
  const tatilSet = new Set([...(S.tatiller || []).map(t => t.tarih), ...((si && si.iptalTarihleri) || [])]);
  const donukAraliklari = ogrenciDonukAraliklariniHesapla(ogId, siId);
  const pasifAr = ogrenciPasifAraliklari(ogId, siId);

  /** @param {Date} t */
  function dateStr(t) {
    const y = t.getFullYear(),
      m = String(t.getMonth() + 1).padStart(2, '0'),
      d = String(t.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }
  /** @param {Tarih} tarihStr */
  function gecersiz(tarihStr) {
    return (
      tatilSet.has(tarihStr) || tarihDondurulmusMu(donukAraliklari, tarihStr) || tarihDondurulmusMu(pasifAr, tarihStr)
    );
  }
  /** @param {Tarih} tarihStr */
  function ilkDersGunu(tarihStr) {
    return sinifIlkDers(si, tarihStr, dersGunu);
  }
  // nDersSonra ile birebir aynı ilerleme mantığı, ama sadece son tarihi değil
  // yol boyunca geçtiği TÜM geçerli (tatil olmayan VE dondurulmamış) ders
  // tarihlerini toplar.
  /** @param {Date} bas @param {number} n */
  function nDersTarihleri(bas, n) {
    const liste = [];
    let t = new Date(bas.getFullYear(), bas.getMonth(), bas.getDate());
    while (gecersiz(dateStr(t))) {
      t = sinifSonrakiDers(si, t);
    }
    liste.push(dateStr(t));
    let sayac = 1;
    while (sayac < n) {
      t = sinifSonrakiDers(si, t);
      if (!gecersiz(dateStr(t))) {
        sayac++;
        liste.push(dateStr(t));
      }
    }
    return { liste, sonTarih: new Date(t.getFullYear(), t.getMonth(), t.getDate()) };
  }

  /** @type {OdemeDersleri[]} */
  const sonuc = [];
  let /** @type {Date} */ zincirBitis = /** @type {any} */ (null);
  const gorulenDonem3 = new Set(),
    _mD = /** @type {ManuelDefter} */ ({ kul: [] });
  for (const od of siraliOd) {
    const aySayisi = (od.aylar || []).length > 0 ? /** @type {string[]} */ (od.aylar).length : 1;
    // bkz. hesaplaKayit'teki aynı isimli yorum — bölünmüş ödemelerde dönem
    // sayısı × 4 gerçek ders sayısını yansıtmayabilir, dersSayisiOzel varsa
    // onu kullan.
    const dersSayisiTekil3 = odemeDersSayisiTekil(od, gorulenDonem3);
    const dersSayisiHam = od.dersSayisiOzel != null ? od.dersSayisiOzel : dersSayisiTekil3;
    // İade edilmiş kalan dersler (bkz. ogrenciIadeHesapla): ödemenin kapsadığı
    // ders sayısından düşülür, tutardan da iade tutarı düşülür — böylece ders
    // başı ücret aynı kalır, ama iade edilen dersler hakedişe hiç yansımaz.
    const iadeDers = (iadeUygula && od.iade && od.iade.ders) || 0;
    const dersSayisi = dersSayisiHam - iadeDers;
    const _bosDus = dersSayisi === 0 && !!od.dersDusum;
    if (dersSayisi <= 0 && !_bosDus) continue; // tamamen iade edilmiş ödeme: ders de gelir de yok
    let donemBas;
    if (!zincirBitis) {
      donemBas = ilkDersGunu(od.zincirBas && od.zincirBas > odBasGun(od) ? od.zincirBas : odBasGun(od));
    } else {
      zincirBitis = manuelTuket(_mD, /** @type {Kayit} */ (k), od, zincirBitis, si, gecersiz, dateStr, pasifAr);
      donemBas = zincirDonemBasi(od, zincirBitis, ilkDersGunu(odBasGun(od)), ogId, siId, gecersiz, dateStr, pasifAr);
    }
    let _pasifKes = false,
      _dus = od.dersDusum ? od.dersDusum.flatMap(x => Array(x.adet || 0).fill(x.tarih)) : null; // elle düşülen dersler: ücreti düşüldüğü günün dönemine yazılır
    if (_bosDus) {
      sonuc.push({
        od: iadeUygula && od.iade ? { ...od, tutar: (od.tutar || 0) - (od.iade.tutar || 0) } : od,
        tarihler: [],
        dusum: _dus
      });
      zincirBitis = dusBosBitis(donemBas, gecersiz, dateStr);
      continue;
    }
    let { liste, sonTarih } = nDersTarihleri(donemBas, dersSayisi);
    {
      const _kt = pasifArtiKesTarihi(pasifAr, dateStr, donemBas, sonTarih, od.tarih);
      if (_kt) {
        const _tum = liste.length;
        liste = liste.filter(d => d < _kt);
        sonTarih = pasifArtiSonDers(si, donemBas, _kt, gecersiz, dateStr);
        if (_kt >= PASIF_SIFIR_TARIHI && _tum > liste.length) {
          _pasifKes = true;
          const _kg = (pasifAr.find(a => pasifKesGun(a) === _kt) || [_kt])[0];
          _dus = (_dus || []).concat(Array(_tum - liste.length).fill(od.tarih > _kg ? od.tarih : _kg));
        }
      }
    } // sıfırlanan derslerin ücreti pasife alındığı günün dönemine yazılır (25 Aralık öncesi pasifler eskisi gibi)
    sonuc.push({
      od: iadeUygula && od.iade ? { ...od, tutar: (od.tutar || 0) - (od.iade.tutar || 0) } : od,
      tarihler: liste,
      ...(_dus ? { dusum: _dus } : {}),
      ...(_pasifKes ? { pasifKes: true } : {})
    });
    zincirBitis = sonTarih;
  }
  return sonuc;
}
// Bir ödemenin "aylar" listesini GERÇEK takvim ay(lar)ına çevirir. Eski (takvim-ayı,
// "YYYY-AA") ve yeni (dönem, "dN") anahtar formatlarının ikisini de anlar — bir dönem
// iki takvim ayına yayılıyorsa ikisi de sete eklenir. "Bu ay ödendi mi" rozetleri ve
// çakışan-ödeme tespiti gibi hâlâ takvim ayına göre çalışan yerler bunu kullanır.
/** @param {Odeme} od */
export function odemeGercekAylar(od) {
  const set = new Set();
  (od?.aylar || []).forEach(a => {
    const donemEs = /^d(\d+)$/.exec(a);
    if (!donemEs) {
      set.add(a);
      return;
    }
    const si = S.siniflar.find(s => s.id === od.sinifId);
    if (!si) return;
    const { bas, bitis } = sinifDonemAraligi(si, parseInt(donemEs[1], 10));
    let t = new Date(bas.getFullYear(), bas.getMonth(), 1);
    const son = new Date(bitis.getFullYear(), bitis.getMonth(), 1);
    while (t <= son) {
      set.add(t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0'));
      t.setMonth(t.getMonth() + 1);
    }
  });
  return set;
}
/** @param {Odeme} od @param {Ay} ayKeyHedef */
export function odemeAyiKapsiyorMu(od, ayKeyHedef) {
  return odemeGercekAylar(od).has(ayKeyHedef);
}

// ══ AYLIK GELİR/GİDER HESABI (takvim ayı) ══════════════════════════
// GELİR = o ay KASAYA GİREN para (ödeme tarihine göre; iade, iade edildiği ayın gelirinden düşer).
// Bilgi olarak "hak ediş" (o ay verilen derslere düşen kısım) ayrıca gösterilir.
// Kira takvim ayı başınadır. Asistan payı, 4 haftalık dönemi bittiği (ödeme günü geldiği) ay gider yazılır.
// Kâr eksiye düşebilir (zarar gizlenmez).
/** @type {Record<string, OdemeDersleri[]> | null} */
export let _hodCache = null;

/** @param {Record<string, any> | null} v */
export function ata__hodCache(v) {
  return (_hodCache = v);
}
