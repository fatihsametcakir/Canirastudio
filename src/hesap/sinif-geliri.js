import { S } from '../cekirdek/durum.js';
import { ayKey } from '../cekirdek/tarih.js';
import { sinifDonemPayHesapla } from './hak-edis.js';
import { hesaplaOdemeDersTarihleri } from './odeme-ders-tarihleri.js';
import { egDonemAraligi, egDonemIndex, odemelerOgSinif } from './sinif-donemleri.js';

// Bir sınıfın belirli bir takvim ayındaki gelirini, o ay içinde GERÇEKTEN
// verilen derslere göre böler (ham ödeme tutarını değil). Bir öğrencinin
// ödemesi iki aya yayılıyorsa (örn. ayın 3. haftasında kaydolan öğrencinin
// 4 derslik paketinin 2 dersi bu ay, 2 dersi gelecek ay düşüyorsa), tutar
// da aynı oranda bölünür. Eğitmen ödemesi bu bölünmüş tutar üzerinden
// hesaplanır — böylece bir öğrencinin henüz verilmemiş derslerinin parası
// bu ay eğitmene ödenmez, dersler verildiği ay ödenir.
// Bir sınıfın gelir hesabına dahil edilecek TÜM öğrenci id'lerini döndürür:
// hâlâ o sınıfa kayıtlı olanlar + sınıftan ayrılmış olsa bile o sınıfa ait
// (sinifId ile eşleşen) geçmiş ödemesi bulunanlar. Sınıf birleştirme/taşıma
// sonrası öğrenci kayıttan çıksa da geçmişte kazanılmış geliri o sınıfın
// (ve eski eğitmenin) raporlarından kaybolmasın diye.
export function sinifIlgiliOgrenciIdleri(si) {
  const set = new Set((si.kayitlar || []).map(k => k.ogrenciId));
  S.odemeler.forEach(o => {
    if (o.sinifId === si.id) set.add(o.ogrenciId);
  });
  return set;
}
function sinifGelirAyProrated(si, ayKeyHedef) {
  let toplam = 0;
  sinifIlgiliOgrenciIdleri(si).forEach(ogId => {
    const k = (si.kayitlar || []).find(x => x.ogrenciId === ogId);
    const ods = odemelerOgSinif(ogId, si.id);
    const paketMi = k ? k.tip === 'paket' : ods.some(o => o.paketTipi === true);
    if (!paketMi) {
      // Paket dışı (ders bazlı takibi olmayan) kayıtlarda eski davranış:
      // ödeme hangi takvim ayında girildiyse tamamı o aya sayılır.
      ods.forEach(o => {
        if (!o.tarih) return;
        const d = new Date(o.tarih + 'T00:00:00');
        if (ayKey(d.getFullYear(), d.getMonth() + 1) === ayKeyHedef) toplam += o.tutar || 0;
      });
      return;
    }
    const dagilim = hesaplaOdemeDersTarihleri(ogId, si.id);
    dagilim.forEach(({ od, tarihler, dusum }) => {
      if (dusum) tarihler = tarihler.concat(dusum);
      if (!tarihler.length) return;
      const buAySayisi = tarihler.filter(d => d.slice(0, 7) === ayKeyHedef).length;
      if (buAySayisi > 0) toplam += (od.tutar || 0) * (buAySayisi / tarihler.length);
    });
  });
  return Math.round(toplam);
}
// Bir sınıfın bir dönemindeki geliri, iade edilen derslerin payı kadar azalmıştır.
// Bu fonksiyon o azalmayı (öğrenci bazında) gösterir; kâr hesabına tekrar katılmaz.
export function sinifIadeEtkisiDonem(si, donemIdx) {
  const kalemler = [];
  sinifIlgiliOgrenciIdleri(si).forEach(ogId => {
    const ods = odemelerOgSinif(ogId, si.id);
    if (!ods.some(o => o.iade)) return;
    const k = (si.kayitlar || []).find(x => x.ogrenciId === ogId);
    const paketMi = k ? k.tip === 'paket' : ods.some(o => o.paketTipi === true);
    if (!paketMi) return;
    const pay = iadeUygula => {
      let t = 0;
      hesaplaOdemeDersTarihleri(ogId, si.id, iadeUygula).forEach(({ od, tarihler, dusum }) => {
        if (dusum) tarihler = tarihler.concat(dusum);
        if (!tarihler.length) return;
        const n = tarihler.filter(d => egDonemIndex(si, d) === donemIdx).length;
        if (n > 0) t += (od.tutar || 0) * (n / tarihler.length);
      });
      return t;
    };
    const fark = Math.round(pay(false) - pay(true));
    if (fark > 0) {
      const og = S.ogrenciler.find(o => o.id === ogId);
      kalemler.push({ ad: og ? ((og.ad || '') + ' ' + ((og.soyad || '')[0] || '') + '.').trim() : '?', tutar: fark });
    }
  });
  return { toplam: kalemler.reduce((a, x) => a + x.tutar, 0), kalemler };
}
export function sinifGelirDonemProrated(si, donemIdx) {
  let toplam = 0;
  sinifIlgiliOgrenciIdleri(si).forEach(ogId => {
    const k = (si.kayitlar || []).find(x => x.ogrenciId === ogId);
    const ods = odemelerOgSinif(ogId, si.id);
    const paketMi = k ? k.tip === 'paket' : ods.some(o => o.paketTipi === true);
    if (!paketMi) {
      ods.forEach(o => {
        if (!o.tarih) return;
        if (egDonemIndex(si, o.tarih) === donemIdx) toplam += o.tutar || 0;
      });
      return;
    }
    const dagilim = hesaplaOdemeDersTarihleri(ogId, si.id);
    dagilim.forEach(({ od, tarihler, dusum }) => {
      if (dusum) tarihler = tarihler.concat(dusum);
      if (!tarihler.length) return;
      const buDonemSayisi = tarihler.filter(d => egDonemIndex(si, d) === donemIdx).length;
      if (buDonemSayisi > 0) toplam += (od.tutar || 0) * (buDonemSayisi / tarihler.length);
    });
  });
  return Math.round(toplam);
}
// ══ AYLIK GELİR/GİDER HESABI (takvim ayı) ══════════════════════════
// GELİR = o ay KASAYA GİREN para (ödeme tarihine göre; iade, iade edildiği ayın gelirinden düşer).
// Bilgi olarak "hak ediş" (o ay verilen derslere düşen kısım) ayrıca gösterilir.
// Kira takvim ayı başınadır. Asistan payı, 4 haftalık dönemi bittiği (ödeme günü geldiği) ay gider yazılır.
// Kâr eksiye düşebilir (zarar gizlenmez).
export let _hodCache = null;
export function sinifGelirAyHaritasi(si) {
  const harita = {};
  const ekle = (ay, ogId, od, tutar) => {
    const h = harita[ay] || (harita[ay] = { toplam: 0, kalemler: [] });
    h.toplam += tutar;
    let kl = h.kalemler.find(x => x.odemeId === (od && od.id) && x.ogrenciId === ogId);
    if (!kl) {
      kl = { ogrenciId: ogId, odemeId: od && od.id, tutar: 0 };
      h.kalemler.push(kl);
    }
    kl.tutar += tutar;
  };
  sinifIlgiliOgrenciIdleri(si).forEach(ogId => {
    const k = (si.kayitlar || []).find(x => x.ogrenciId === ogId);
    const ods = odemelerOgSinif(ogId, si.id);
    const paketMi = k ? k.tip === 'paket' : ods.some(o => o.paketTipi === true);
    if (!paketMi) {
      ods.forEach(o => {
        if (!o.tarih) return;
        ekle(o.tarih.slice(0, 7), ogId, o, (o.tutar || 0) - ((o.iade && o.iade.tutar) || 0));
      });
      return;
    }
    hesaplaOdemeDersTarihleri(ogId, si.id).forEach(({ od, tarihler, dusum }) => {
      if (dusum) tarihler = tarihler.concat(dusum);
      if (!tarihler.length) return;
      const pay = (od.tutar || 0) / tarihler.length;
      tarihler.forEach(d => ekle(d.slice(0, 7), ogId, od, pay));
    });
  });
  return harita;
}
function sinifNakitAyHaritasi(si) {
  const harita = {};
  const ekle = (ay, ogId, od, tutar, iade) => {
    const h = harita[ay] || (harita[ay] = { toplam: 0, kalemler: [] });
    h.toplam += tutar;
    const kl = h.kalemler.find(x => x.odemeId === od.id && !!x.iade === !!iade);
    if (kl) kl.tutar += tutar;
    else h.kalemler.push({ ogrenciId: ogId, odemeId: od.id, tutar, iade: !!iade });
  };
  S.odemeler.forEach(o => {
    if (o.sinifId !== si.id) return;
    if (o.tarih) ekle(o.tarih.slice(0, 7), o.ogrenciId, o, o.tutar || 0, false);
    if (o.iade && o.iade.tarih && o.iade.tutar) ekle(o.iade.tarih.slice(0, 7), o.ogrenciId, o, -o.iade.tutar, true);
  });
  return harita;
}
export function ayBilgiHazirla() {
  _hodCache = {};
  setTimeout(() => {
    _hodCache = null;
  }, 0); // aynı çizim içinde ders-tarihi hesapları tekrar yapılmasın
  return S.siniflar.map(si => {
    const h = sinifGelirAyHaritasi(si),
      n = sinifNakitAyHaritasi(si);
    const aylar = [
      ...Object.keys(h).filter(k => h[k].toplam > 0.5),
      ...Object.keys(n).filter(k => Math.abs(n[k].toplam) > 0.5)
    ].sort();
    return { si, h, n, ilk: aylar[0] || null };
  });
}
// O ay ÖDEME GÜNÜ gelen (dönem bitişinin ertesi günü o ayda olan) asistan dönem ödemeleri toplamı
export function sinifAsistanOdemeleriAyda(si, ay, aktifSay) {
  const eg1 = S.egitmenler.find(e => e.id === si.egitmenId),
    eg2 = S.egitmenler.find(e => e.id === si.egitmen2Id);
  if (!((eg1 && !eg1.basEgitmen) || (eg2 && !eg2.basEgitmen && (si.asistan2Pct || 0) > 0))) return { a1: 0, a2: 0 };
  const [y, m] = ay.split('-').map(Number);
  const ds = x =>
    x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  const i0 = Math.max(0, egDonemIndex(si, ds(new Date(y, m - 1, 1))) - 1),
    i1 = egDonemIndex(si, ds(new Date(y, m, 0))) + 1;
  let a1 = 0,
    a2 = 0;
  for (let idx = i0; idx <= i1; idx++) {
    const ar = egDonemAraligi(si, idx);
    const og = new Date(ar.bitis);
    og.setDate(og.getDate() + 1);
    if (ds(og).slice(0, 7) !== ay) continue;
    let d;
    try {
      d = sinifDonemPayHesapla(si, idx, aktifSay);
    } catch (e) {
      continue;
    }
    if (!d) continue;
    a1 += d.asistanOdeme;
    a2 += d.asistan2Odeme;
  }
  return { a1, a2 };
}

// Dönem gelirini başka bir işlevle hesaplatarak çalıştırır (kapanan sınıfta: yalnız kapanış gününe kadarki dersler)
export function donemGeliriyle(gecici, is) {
  const asil = sinifGelirDonemProrated;
  sinifGelirDonemProrated = gecici;
  try {
    return is();
  } finally {
    sinifGelirDonemProrated = asil;
  }
}
