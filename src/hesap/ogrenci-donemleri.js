import { hesaplaKayit } from './ders-hakki.js';
import { donmaAktif } from './dondurma-kurallari.js';
import { _hodAsil } from './odeme-ders-tarihleri.js';
import { DONEM_GUN, ogSiOd, sinifDonemIndex } from './sinif-donemleri.js';
import { sinifSonrakiDers } from './sinif-gunleri.js';
import { S } from '../cekirdek/durum.js';
import { listeDene } from '../cekirdek/havuz.js';
import { ayLabel, bugunTarih, otTarihStr } from '../cekirdek/tarih.js';
import { L3, t } from '../dil/ceviri.js';

// Öğrencinin KENDİ dönemleri ÖDEME SIRASINA göre zincirlenir: 1. ödeme 1. Dönem, 2. ödeme 2. Dönem...
// Her ödemenin dönemi, ödeme gününden (önceki dönem bitmemişse onun bittiği günden) başlar.
// Ara/boşluk dönem numarasını kaydırmaz. Yalnızca GÖSTERİM — saklanan anahtarlar (d0, d1...) sınıf dönemine bağlıdır.
/** @param {string} ogId @param {string} siId @param {OdemeOnizleme} [ovr] @returns {DonemZinciri} */
export function ogDonemZinciri(ogId, siId, ovr) {
  // ovr={id,tarih}: düzenlenen ödemenin formdaki (henüz kaydedilmemiş) tarihi — zincir önizlemesi için
  /** @type {Record<string, DonemKarti>} */
  const harita = {};
  let sayac = 0,
    sonBitis = /** @type {Date | null} */ (null),
    ilkIdx = /** @type {number | null} */ (null),
    sonIdx = /** @type {number | null} */ (null);
  const ods = ogSiOd(ogId, siId)
    .map(o => {
      if (!(ovr && ovr.id && o.id === ovr.id)) return o;
      const x = { ...o };
      if (/^\d{4}-\d{2}-\d{2}$/.test(ovr.tarih || '')) x.tarih = /** @type {Tarih} */ (ovr.tarih);
      if (ovr.aylar) x.aylar = ovr.aylar;
      return x;
    })
    .filter(o => o.tarih)
    .slice()
    .sort((x, y) => (x.tarih < y.tarih ? -1 : x.tarih > y.tarih ? 1 : 0));
  ods.forEach(o => {
    const keys = [...new Set((o.aylar || []).filter(a => /^d\d+$/.test(a) && !harita[a]))].sort(
      (x, y) => parseInt(x.slice(1), 10) - parseInt(y.slice(1), 10)
    );
    if (!keys.length) {
      // Hediye tek ders (1–3 ders): dönem numarası almaz, ama sonraki dönemlerin tarihlerini ders sayısı kadar hafta öteler
      if (o.odTip === 'tekders' && o.hediye && sonBitis) {
        const n = Math.max(1, parseInt(/** @type {any} */ (o.dersSayisiOzel), 10) || 1);
        let b = new Date(o.tarih + 'T00:00:00');
        const g = new Date(sonBitis);
        g.setDate(g.getDate() + 1);
        if (g > b) b = g;
        const e = new Date(b);
        e.setDate(e.getDate() + n * 7 - 1);
        sonBitis = e;
      }
      return;
    }
    let bas = new Date(o.tarih + 'T00:00:00');
    if (sonBitis) {
      const g = new Date(sonBitis);
      g.setDate(g.getDate() + 1);
      if (g > bas) bas = g;
    }
    sayac++;
    // Taşıma/bölme ile tam dönemden az ders taşıyan ödeme (dersSayisiOzel < dönem×4): kaç ders ise o kadar haftalık TEK dönem gösterilir
    // (takvimde boş dönem yemez). Yalnızca gösterim; ders/hak hesabı bu fonksiyonu kullanmaz.
    const nOz = o.dersSayisiOzel != null ? parseInt(/** @type {any} */ (o.dersSayisiOzel), 10) : 0;
    const tekDonem = nOz > 0 && nOz < keys.length * 4;
    keys.forEach((k, j) => {
      let b, e;
      if (tekDonem) {
        b = new Date(bas);
        e = new Date(bas);
        e.setDate(e.getDate() + nOz * 7 - 1);
        harita[k] = { no: sayac, bas: b, bitis: e, ek: j > 0, ana: keys[0] };
      } else {
        b = new Date(bas);
        b.setDate(b.getDate() + j * DONEM_GUN);
        e = new Date(b);
        e.setDate(e.getDate() + DONEM_GUN - 1);
        harita[k] = { no: sayac + j, bas: b, bitis: e };
      }
      sonBitis = e;
      const ix = parseInt(k.slice(1), 10);
      if (ilkIdx == null || ix < ilkIdx) ilkIdx = ix;
      if (sonIdx == null || ix > sonIdx) sonIdx = ix;
    });
    if (!tekDonem) sayac += keys.length - 1;
  });
  return { harita, adet: sayac, sonBitis, ilkIdx, sonIdx };
}
// Dönem kartlarının tarihleri GERÇEK ders zincirinden (ilk ders–son ders): 'Bitiş' ile aynı hesap (geç ödeme, tatil, dondurma, taşınan ders dahil).
// Sıradaki dönemler, ödeme bugün/formdaki tarihle girilseydi ne olacaksa odur. Yalnızca gösterim; bulunamazsa null (eski takvim tarihleri kalır).
/**
 * @param {string} ogId
 * @param {string} siId
 * @param {DonemZinciri} z
 * @param {OdemeOnizleme} [ovr]
 * @param {Tarih} [formTarih]
 */
export function ogDonemGercek(ogId, siId, z, ovr, formTarih) {
  if (!ovr) return donemGercekHesapla(ogId, siId, z, ovr, formTarih);
  const tarih = tarihMi(ovr.tarih) ? { tarih: /** @type {Tarih} */ (ovr.tarih) } : {},
    aylar = ovr.aylar ? { aylar: ovr.aylar } : {};
  return listeDene(
    'odemeler',
    S.odemeler.map(o => (o.id === ovr.id ? { ...o, ...tarih, ...aylar } : o)),
    () => donemGercekHesapla(ogId, siId, z, ovr, formTarih)
  );
}
const tarihMi = /** @param {string | undefined} x */ x => /^\d{4}-\d{2}-\d{2}$/.test(x || '');
/**
 * @param {string} ogId
 * @param {string} siId
 * @param {DonemZinciri} z
 * @param {OdemeOnizleme} [ovr]
 * @param {Tarih} [formTarih]
 */
function donemGercekHesapla(ogId, siId, z, ovr, formTarih) {
  try {
    const si = S.siniflar.find(x => x.id === siId),
      k = si && (si.kayitlar || []).find(x => x.ogrenciId === ogId);
    if (!si || (k && k.donduruldu && !donmaAktif(ogId, siId))) return null; // süresiz (eski) dondurmada dönüş belli değil; süreli dondurmada dönüş günü bilinir
    const tg = /** @param {Tarih} x */ x => new Date(x + 'T00:00:00'),
      ar = /** @param {Tarih[]} l */ l => (l.length ? { bas: tg(l[0]), bitis: tg(l[l.length - 1]) } : null);
    const od = _hodAsil(ogId, siId),
      harita = /** @type {Record<string, Partial<DonemAralik>>} */ ({}),
      hep = ogSiOd(ogId, siId).filter(o => o.tarih);
    let /** @type {Tarih[]} */ sonL = /** @type {any} */ (null),
      sonK = /** @type {string[]} */ ([]);
    od.forEach(r => {
      const keys = [...new Set((r.od.aylar || []).filter(a => z.harita[a] && !harita[a]))].sort(
        (x, y) => parseInt(x.slice(1), 10) - parseInt(y.slice(1), 10)
      );
      const tek = keys.length > 1 && keys.some(a => z.harita[a].ek);
      keys.forEach((a, j) => {
        const l = tek ? r.tarihler : r.tarihler.slice(j * 4, j === keys.length - 1 ? undefined : (j + 1) * 4),
          g = ar(l);
        harita[a] = g || {};
        if (g) {
          sonL = l;
          sonK = tek ? keys : [a];
        }
      });
    });
    const t =
      [...hep.map(o => o.tarih), ovr ? '' : tarihMi(formTarih) ? /** @type {Tarih} */ (formTarih) : bugunTarih()]
        .sort()
        .pop() || bugunTarih();
    /** @type {Odeme} */
    const sim = {
      id: '__sim',
      ogrenciId: ogId,
      sinifId: siId,
      tutar: 1,
      tarih: t,
      odTip: 'aylik',
      aylar: Array.from({ length: 14 }, (_, i) => 'd' + (9000 + i)),
      paketTipi: true,
      zincirDevam: true,
      sinir4: true
    };
    try {
      manuelKuralEkle(sim);
    } catch (e) {}
    let l = listeDene(
      'odemeler',
      [...S.odemeler, sim],
      () => (_hodAsil(ogId, siId).find(r => r.od.id === '__sim') || { tarihler: [] }).tarihler
    );
    if (sonL && (si.telafiler || []).length) {
      // telafi dersi paketin sonunu geri çeker: kesilen günler sonraki döneme kayar
      const h = hesaplaKayit(ogId, siId, true),
        kes = h && h.bitisTarih ? sonL.filter(d => d > /** @type {Tarih} */ (h.bitisTarih)) : [];
      if (kes.length && kes.length < sonL.length) {
        const g = ar(sonL.slice(0, -kes.length));
        sonK.forEach(a => {
          harita[a] = /** @type {any} */ (g);
        });
        if (l[0] && otTarihStr(sinifSonrakiDers(si, tg(kes[kes.length - 1]))) === l[0]) l = [...kes, ...l];
      }
    }
    const sonraki = [];
    for (let i = 0; i + 4 <= l.length; i += 4) sonraki.push(ar(l.slice(i, i + 4)));
    return { harita, sonraki };
  } catch (e) {
    return null;
  }
}
// Gösterim için: '3. Dönem' → EN 'Period 3', RU 'Период 3' (kayıtlı/onay metinleri Türkçe kalır)
/** @param {string} a @param {string} ogId @param {string} siId */
export function ogDonemNoG(a, ogId, siId) {
  const x = ogDonemNo(a, ogId, siId),
    m = /^(\d+)\. Dönem$/.exec(x);
  return m ? L3(x, 'Period ' + m[1], 'Период ' + m[1]) : x;
}
/** @param {string} a @param {string} ogId @param {string} siId */
export function ogDonemNo(a, ogId, siId) {
  const m = /^d(\d+)$/.exec(a);
  if (!m) return ayLabel(a);
  const z = ogDonemZinciri(ogId, siId).harita[a];
  return z ? z.no + '. Dönem' : ayLabel(a);
}
// ── Sınıf değişikliğinde (Sınıf Birleştir / Bu Sınıfa Taşı) ödemeleri
// GERÇEKTEN VERİLEN DERSE göre eski/yeni sınıf arasında böler. Hakediş usulü
// eğitmen ödemesi ders tarihine göre hesaplandığı için (bkz. sinifGelirDonemProrated),
// bir öğrencinin devam eden dönemi ortasında sınıf/eğitmen değiştirirse: değişim
// tarihinden ÖNCEKİ dersler eski sınıfta (eski eğitmene) kalmalı, o tarihten
// İTİBAREN kalan dersler yeni sınıfa (yeni eğitmene) geçmeli — aksi halde henüz
// verilmemiş derslerin parası yanlış eğitmene, verilmiş derslerin parası da hiç
// kimseye gitmeyecek şekilde eski sınıfta unutulmuş olurdu.
//
// Sadece "paket" (4 haftalık dönem) tipi kayıtlarda ders-tarihi bazlı takip
// mümkün; tek ders kayıtlarında (veya dönem formatı öncesi eski "ay" formatlı
// ödemelerde) her ödeme zaten tek bir geçmiş derse ait olduğu için dokunulmuyor,
// olduğu gibi eski sınıfta kalıyor.
//
// Bir tarih listesini, VERİLEN sınıfın KENDİ dönem numaralandırmasına göre
// (bkz. sinifDonemIndex/sinifDonemBaslangic — her sınıfın dönem başlangıcı
// kendine özeldir) benzersiz "dN" anahtarlarına çevirir. Bir sınıftan diğerine
// geçen bir ödemenin "aylar" alanını asla OLDUĞU GİBİ taşımayız — eski
// sınıftaki "d3" anahtarı yeni sınıfta apayrı bir takvim aralığına denk
// gelebilir, bu da "ödendi mi" / "kaç ders kaldı" göstergelerinin yeni
// sınıfta yanlış (çoğu zaman sıfır) çıkmasına yol açar.
/** @param {Sinif} si @param {Tarih[]} tarihler */
export function donemAnahtarlariniHesapla(si, tarihler) {
  const set = new Set(tarihler.map(t => 'd' + sinifDonemIndex(si, t)));
  return [...set].sort((a, b) => parseInt(a.slice(1), 10) - parseInt(b.slice(1), 10));
}
/** @param {Odeme} data */
export function manuelKuralEkle(data) {
  const si = S.siniflar.find(x => x.id === data.sinifId),
    k = si && (si.kayitlar || []).find(x => x.ogrenciId === data.ogrenciId);
  const h = k ? hesaplaKayit(data.ogrenciId, data.sinifId) : null;
  data.manuelKural = Date.now();
  data.manuelHavuz = Math.max(0, ((k && k.manuelHak) || 0) - ((h && h.manuelKul) || 0));
  return data;
}
