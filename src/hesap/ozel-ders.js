import { S } from '../cekirdek/durum.js';
import { ayKey } from '../cekirdek/tarih.js';
import { db } from '../cekirdek/veritabani.js';

// ── ÖZEL DERS PAKET DÜŞME / İADE ───────────────────────────────────────
// Bir ders, seçili paketin kalan saatinden uzunsa kalan kısım öğrencinin diğer
// paketlerinden (eskiden yeniye) düşülür. Her ders kaydında hangi paketten kaç
// saat düşüldüğü "dusumler" olarak saklanır; ders silinirse tam olarak o kadar
// saat geri verilir (paket toplamını aşan fazladan saat eklenmez).
/** @param {string} ogId @param {string} [oncelikliPaketId] */
function ozelPaketSirasi(ogId, oncelikliPaketId) {
  const liste = S.ozelPaketler
    .filter(p => p.ogrenciId === ogId && ozelPaketAktifMi(p))
    .sort((a, b) => (a.tarih || '').localeCompare(b.tarih || '') || (a.olusturma || 0) - (b.olusturma || 0));
  if (oncelikliPaketId) {
    const i = liste.findIndex(p => p.id === oncelikliPaketId);
    if (i > 0) {
      const [x] = liste.splice(i, 1);
      liste.unshift(x);
    }
  }
  return liste;
}
/** @param {string} ogId @param {number} miktar @param {string} [oncelikliPaketId] @returns {DusumPlani} */
export function ozelDusumPlani(ogId, miktar, oncelikliPaketId) {
  let kalanIs = miktar;
  /** @type {OzelDusum[]} */
  const dusumler = [];
  for (const p of ozelPaketSirasi(ogId, oncelikliPaketId)) {
    if (kalanIs <= 0.0001) break;
    const bos = Math.round(ozelPaketKalan(p) * 10) / 10;
    const al = Math.min(bos, kalanIs);
    if (al > 0) {
      dusumler.push({ paketId: p.id, saat: Math.round(al * 10) / 10 });
      kalanIs = Math.round((kalanIs - al) * 10) / 10;
    }
  }
  return { dusumler, fazla: Math.max(0, Math.round(kalanIs * 10) / 10) };
}
// Yazmadan önce paketi sunucudan taze okur: ekrandaki kopya eskiyse (başka cihaz/ekran saat düştüyse)
// üzerine yazıp düşümü kaybetmeyi önler.
/** @param {OzelPaket} p */
export async function ozelPaketTazele(p) {
  try {
    const d = await db.collection('ozelPaketler').doc(p.id).get();
    if (d.exists) {
      const v = d.data();
      p.yapilanSaat = v.yapilanSaat;
      p.toplamSaat = v.toplamSaat;
      p.aktif = v.aktif;
    }
  } catch (e) {}
  return p;
}
/** @param {DusumPlani} plan @param {Tarih} [sonDersTarihi] */
export async function ozelDusumUygula(plan, sonDersTarihi) {
  for (const d of plan.dusumler) {
    const p = S.ozelPaketler.find(x => x.id === d.paketId);
    if (!p) continue;
    await ozelPaketTazele(p);
    const toplamS = Number(p.toplamSaat) || 0;
    const yeni = Math.round(Math.max(0, Math.min(toplamS, (Number(p.yapilanSaat) || 0) + d.saat)) * 10) / 10;
    /** @type {Partial<OzelPaket>} */
    const alanlar = { yapilanSaat: yeni, aktif: yeni < toplamS };
    if (sonDersTarihi) alanlar.sonDersTarihi = sonDersTarihi;
    await db.collection('ozelPaketler').doc(p.id).update(alanlar);
    p.yapilanSaat = yeni;
    p.aktif = yeni < toplamS; // ekran poll'u beklemeden güncellensin
  }
}
// Silinen dersin hangi paketlere kaç saat geri vereceği
/** @param {OzelSeans} seans @returns {OzelDusum[]} */
export function ozelIadePlani(seans) {
  if (Array.isArray(seans.dusumler)) return seans.dusumler.filter(d => d.saat > 0);
  // Eski kayıt (dusumler yok): tek paketten düşülmüş. Gerçekten düşülen miktar,
  // paketin yapılan saatinden diğer derslerin düştüğü saatler çıkarılarak bulunur;
  // eski sürümde ders paket sonunda kırpıldığı için ders süresinden az olabilir.
  if (!seans.paketId) return [];
  const p = S.ozelPaketler.find(x => x.id === seans.paketId);
  if (!p) return [];
  const digerleri = S.ozelSeanslar
    .filter(x => x.id !== seans.id && x.dusuldu)
    .reduce((t, x) => {
      if (Array.isArray(x.dusumler))
        return t + x.dusumler.filter(d => d.paketId === p.id).reduce((a, d) => a + d.saat, 0);
      return x.paketId === p.id ? t + (x.sure || 1) : t;
    }, 0);
  const katki = Math.max(0, Math.min(seans.sure || 1, /** @type {any} */ (p.yapilanSaat) - digerleri));
  return [{ paketId: p.id, saat: Math.round(katki * 10) / 10 }];
}
// Bir özel paketin AKTİF olup olmadığı kayıtlı "aktif" bayrağına değil saatlere bakılarak
// belirlenir (kalan saat > 0). Böylece bayrak bir şekilde bozulsa da (ör. 7/10 saati yapılmış
// paketin "aktif paket yok" görünmesi) ekran ve hesaplar doğru çalışır. Sayılar metin olarak
// kaydedilmişse de Number() ile sayıya çevrilir.
/** @param {OzelPaket} p @returns {number} */
export function ozelPaketKalan(p) {
  return (Number(p.toplamSaat) || 0) - (Number(p.yapilanSaat) || 0);
}
/** @param {OzelPaket} p */
export function ozelPaketAktifMi(p) {
  return ozelPaketKalan(p) > 0.0001;
}
// ── Özel paket: parçalı ödeme ──────────────────────────────
// p.tutar = paketin toplam ücreti; p.odemeler = alınan ödemeler [{id,tarih,tutar,yontem}].
// Eski paketlerde odemeler yoktur: tutarın tamamı p.tarih'te alınmış sayılır.
/** @param {OzelPaket} p @returns {OzelOdeme[]} */
export function ozelPaketOdemeleri(p) {
  if (Array.isArray(p.odemeler)) return p.odemeler;
  return (Number(p.tutar) || 0) > 0
    ? [{ id: 'legacy', tarih: p.tarih, tutar: Number(p.tutar) || 0, yontem: p.yontem || 'nakit' }]
    : [];
}
/** @param {OzelPaket} p @returns {number} */
export function ozelPaketOdenen(p) {
  return ozelPaketOdemeleri(p).reduce((s, o) => s + (Number(o.tutar) || 0), 0);
}
/** @param {OzelPaket} p @returns {number} */
export function ozelPaketEksikTutar(p) {
  return Math.max(0, (Number(p.tutar) || 0) - ozelPaketOdenen(p));
}
// Gelir/hakediş hesapları ödeme tarihine göre çalışır: her alınan ödeme kendi ayında bir kalem olur.
export function ozelGelirKalemleri() {
  /** @type {OzelGelirKalemi[]} */
  const r = [];
  S.ozelPaketler.forEach(p =>
    ozelPaketOdemeleri(p).forEach(o => {
      const tutar = Number(o.tutar) || 0;
      if (o.tarih && tutar) r.push({ ...p, tarih: o.tarih, tutar, _odemeId: o.id });
    })
  );
  return r;
}
// ── Özel ders paketinde eğitmen payı (komisyon) ──
// Eğitmen kaydındaki ozelPayPct: eğitmenin özel ders paket tutarından aldığı % (stüdyo kalanı alır).
// Baş eğitmen her zaman %100. Yüzde girilmemiş (boş) eğitmen için pay hesaplanmaz (eski davranış).
/** @param {Egitmen | undefined} e @returns {number | null} */
export function egOzelPayPct(e) {
  if (!e) return null;
  if (e.basEgitmen) return 100;
  if (e.ozelPayPct === undefined || e.ozelPayPct === null || e.ozelPayPct === '') return null;
  const v = Number(e.ozelPayPct);
  return isFinite(v) ? Math.max(0, Math.min(100, v)) : null;
}
// Bir özel ders gelir kaleminin (ödeme) dağılımı: baş eğitmen varsa ona (%100), yoksa yüzdesi tanımlı ilk eğitmene
/** @param {OzelPaket} p @returns {OzelKomisyon | null} */
export function ozelKalemKomisyon(p) {
  const tutar = Number(p.tutar) || 0;
  const egs = (p.egitmenIds || [])
    .map(id => /** @type {Egitmen} */ (S.egitmenler.find(e => e.id === id)))
    .filter(Boolean);
  if (egs.find(e => e.basEgitmen)) return null; // baş eğitmen: mevcut mantık (kâr ona yazılır)
  const eg = egs.find(e => egOzelPayPct(e) !== null);
  if (!eg) return null;
  const pct = /** @type {number} */ (egOzelPayPct(eg));
  const pay = Math.round((tutar * pct) / 100);
  return { egitmen: eg, pct, tutar, pay, studyo: tutar - pay };
}
// Bir ay için eğitmen bazlı komisyon toplamları: {egId:{egitmen,pct,tutar,pay,studyo}}
/** @param {Ay} key @returns {Record<string, OzelKomisyon>} */
export function ozelKomisyonAy(key) {
  /** @type {Record<string, OzelKomisyon>} */
  const m = {};
  ozelGelirKalemleri().forEach(p => {
    if (!p.tarih) return;
    const d = new Date(p.tarih + 'T00:00:00');
    if (ayKey(d.getFullYear(), d.getMonth() + 1) !== key) return;
    const k = ozelKalemKomisyon(p);
    if (!k) return;
    const g = m[k.egitmen.id] || (m[k.egitmen.id] = { egitmen: k.egitmen, pct: k.pct, tutar: 0, pay: 0, studyo: 0 });
    g.tutar += k.tutar;
    g.pay += k.pay;
    g.studyo += k.studyo;
  });
  return m;
}
/** @param {Ay} key @returns {number} */
export function ozelKomisyonPayToplam(key) {
  return Object.values(ozelKomisyonAy(key)).reduce((s, g) => s + g.pay, 0);
}
