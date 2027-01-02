/* Dondurma ve çözmenin kaydedilmesi, süresi dolunca kendiliğinden çözülme */
import { S, S_IMZA, S_RAW } from '../cekirdek/durum.js';
import { alanYaz, kayitCikar, kayitEkle, kayitYenile } from '../cekirdek/havuz.js';
import { hesaplaOdemeDersTarihleri } from '../hesap/odeme-ders-tarihleri.js';
import { donemAnahtarlariniHesapla } from '../hesap/ogrenci-donemleri.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { donmaAktif, donmaErkenCoz, donmaSonu } from '../hesap/dondurma-kurallari.js';
import { L3 } from '../dil/ceviri.js';
import { bugunTarih, donmaGun } from '../cekirdek/tarih.js';
import { notifBadgeGuncelle } from '../bildirim/bildirimler.js';
import { ogrenciOlayKaydi } from './olay-kaydi.js';
import { SAAT_ESIT } from '../uygulama/saat-esitleme.js';
import { onayKendiEposta } from '../cekirdek/oturum.js';
import { yazabilir } from '../cekirdek/yetki.js';
import { renderAllSonra } from '../cekirdek/cizim.js';

// Dondurma çözülünce (dondurulmuş haftalar artık gerçek ders tarihlerini
// ileri ittiği için) bu öğrencinin o sınıftaki ödemelerinin "Kapsanan Aylar"
// etiketini (od.aylar) GÜNCEL (dondurma sonrası kaymış) ders tarihlerine göre
// yeniden hesaplar. Aksi halde ödeme kaydı hâlâ dondurmadan ÖNCEKİ takvim
// dönemlerini ("5,6,7. Dönem" gibi) gösterirdi — halbuki dersler artık o
// dönemlerde değil, çözülme tarihinden itibaren farklı bir takvim aralığında
// veriliyor. Not: bu sadece görünüm/etiket düzeltmesi — hakediş ve "kaç ders
// kaldı" zaten hesaplaKayit/hesaplaOdemeDersTarihleri üzerinden dondurmaya
// duyarlı hesaplanıyor, burada sadece ödeme kaydındaki etiket eşitleniyor.
/** @param {string} ogId @param {string} siId */
export async function paketOdemeleriniYenidenEtiketle(ogId, siId) {
  const si = S.siniflar.find(s => s.id === siId);
  const k = (si?.kayitlar || []).find(x => x.ogrenciId === ogId);
  if (!si || !k || k.tip !== 'paket') return;
  const dagilim = hesaplaOdemeDersTarihleri(ogId, siId, false);
  for (const { od, tarihler, pasifKes } of dagilim) {
    if (!tarihler.length || od.iade || pasifKes) continue;
    const yeniAylar = donemAnahtarlariniHesapla(si, tarihler);
    const eskiAylarStr = (od.aylar || []).slice().sort().join(',');
    const yeniAylarStr = yeniAylar.slice().sort().join(',');
    if (eskiAylarStr === yeniAylarStr && od.dersSayisiOzel === tarihler.length) continue; // değişiklik yok, gereksiz yazma
    try {
      await db.collection('odemeler').doc(od.id).update({ aylar: yeniAylar, dersSayisiOzel: tarihler.length });
      kayitYenile('odemeler', od.id, { aylar: yeniAylar, dersSayisiOzel: tarihler.length });
    } catch (e) {
      /* etiket güncellenemezse ana işlemi engellemez */
    }
  }
}
// Kayıt + geçmiş olayı tek seferde yazılır (99zg'deki atomik yazım); yazılamazsa ekrandaki veri de değişmez
/** @param {string} siId @param {string | null} kayitId @param {any} [ogAlan] @param {Function} degis */
export async function donmaKaydet(siId, kayitId, degis, olay, ogAlan) {
  const taze = await db.collection('siniflar').doc(siId).get(),
    ham = taze && taze.exists && taze.data().kayitlar,
    si = /** @type {Sinif} */ (S.siniflar.find(s => s.id === siId));
  const eski = ham || si.kayitlar,
    k = eski.find((/** @type {Kayit} */ x) => x.id === kayitId);
  if (!k)
    throw new Error(
      L3('Öğrenci bu sınıfta kayıtlı değil.', 'The student is not in this class.', 'Ученика нет в этой группе.')
    );
  const kayitlar = eski.map((/** @type {Kayit} */ x) => (x.id !== kayitId ? x : degis({ ...x })));
  /** @type {any[]} */
  const ops = [{ col: 'siniflar', id: siId, update: { kayitlar } }];
  if (ogAlan) ops.push({ col: 'ogrenciler', id: k.ogrenciId, update: ogAlan });
  const { _id, ...veri } = olay;
  ops.push({ col: 'ogrenciGecmisi', add: veri, id: _id });
  const ids = await db.atomik(ops);
  alanYaz(si, { kayitlar });
  const rs = ((typeof S_RAW !== 'undefined' && S_RAW.siniflar) || []).find(x => x.id === siId);
  if (rs) alanYaz(rs, { kayitlar });
  if (ogAlan) {
    const o = S.ogrenciler.find(x => x.id === k.ogrenciId);
    if (o) alanYaz(o, ogAlan);
  }
  const yid = ids[ids.length - 1];
  if (!S.ogrenciGecmisi.some(g => g.id === yid)) kayitEkle('ogrenciGecmisi', { ...veri, id: yid });
  return k;
}
/** @param {string} siId @param {string} kayitId */
export async function donmaYaz(siId, kayitId, p) {
  // p:{bas,son,ders,acik,ogr,not,onceki}
  const si = /** @type {Sinif} */ (S.siniflar.find(s => s.id === siId)),
    k = /** @type {Kayit} */ (si.kayitlar.find(x => x.id === kayitId)),
    donuk = p.bas <= bugunTarih();
  await donmaKaydet(
    siId,
    kayitId,
    x => {
      if (x.donduruldu || (x.donmaSon && x.donmaSon >= bugunTarih()))
        throw new Error(
          L3('Bu öğrenci zaten dondurulmuş.', 'This student is already frozen.', 'Этот ученик уже заморожен.')
        );
      return { ...x, donduruldu: donuk, donmaBas: p.bas, donmaSon: p.son };
    },
    ogrenciOlayKaydi(k.ogrenciId, siId, si.ad, 'dondur', null, null, {
      tarih: p.bas,
      donma: { son: p.son, ders: p.ders, acik: !!p.acik, ogr: !!p.ogr },
      ...(p.not ? { ozet: p.not } : {})
    }),
    p.ogr == null ? null : { okulOgrencisi: !!p.ogr }
  );
}
// Süresi başlayan/dolan dondurmalar: ekran hemen doğru görünür, veritabanına da işlenir (çözüldü bildirimi buradan doğar)
export const _DONMA_ISTE = new Set(),
  _DONMA_HATA = {};
/** @param {Error} e */
function agHatasiMi(e) {
  return /failed to fetch|networkerror|load failed|network request failed/i.test(String((e && e.message) || e));
}
export function donmaEsitle() {
  const bugun = bugunTarih(),
    is = [];
  S.siniflar.forEach(si => {
    if ((si.durum || 'aktif') === 'pasif') return;
    (si.kayitlar || []).forEach(k => {
      const g = donmaAktif(k.ogrenciId, si.id);
      if (!g) return;
      let uzat = null;
      if (/** @type {Donma} */ (g.donma).acik && /** @type {Donma} */ (g.donma).ders) {
        const s = donmaSonu(si, g.tarih, /** @type {Donma} */ (g.donma).ders);
        if (s !== /** @type {Donma} */ (g.donma).son) {
          alanYaz(g, { donma: { ...g.donma, son: s } });
          uzat = s;
        }
      } // sonradan girilen/silinen tatil: bitiş seçilmemişse hak ders sayısıyla sürer
      const doldu = bugun > /** @type {Donma} */ (g.donma).son,
        donuk = !doldu && bugun >= g.tarih;
      if (!!k.donduruldu !== donuk || uzat || doldu) {
        alanYaz(k, { donduruldu: donuk });
        is.push({ si, k, g, donuk, doldu, uzat });
      }
    });
  });
  if (
    !is.length ||
    SAAT_ESIT === false ||
    !onayKendiEposta() ||
    !yazabilir('ogrenci') ||
    !S_IMZA.siniflar ||
    !S_IMZA.ogrenciGecmisi ||
    !S_IMZA.tatiller
  )
    return;
  is.forEach(x => {
    const an = x.g.id + (x.doldu ? 'c' : x.donuk ? 'd' : 'p') + (x.uzat || '');
    if (!x.g.id || _DONMA_ISTE.has(an)) return;
    [..._DONMA_ISTE].forEach(y => {
      if (y.startsWith(x.g.id)) _DONMA_ISTE.delete(y);
    });
    _DONMA_ISTE.add(an);
    donmaIsle(x)
      .then(() => {
        delete _DONMA_HATA[an];
      })
      .catch(e => {
        const n = (_DONMA_HATA[an] = (_DONMA_HATA[an] || 0) + 1);
        if (n === 5 || (n === 1 && !agHatasiMi(e))) console.error('Dondurma işlenemedi', e);
        setTimeout(() => {
          _DONMA_ISTE.delete(an);
          donmaEsitle();
        }, 60000);
      });
  });
}
export async function donmaIsle(x) {
  if (x.uzat) await db.collection('ogrenciGecmisi').doc(x.g.id).update({ donma: x.g.donma });
  if (!x.doldu) {
    const t = await db.collection('siniflar').doc(x.si.id).get();
    if (!t.exists) return;
    await db
      .collection('siniflar')
      .doc(x.si.id)
      .update({
        kayitlar: (t.data().kayitlar || []).map((/** @type {Kayit} */ k) =>
          k.id === x.k.id ? { ...k, donduruldu: x.donuk, donmaBas: x.g.tarih, donmaSon: x.g.donma.son } : k
        )
      });
    const er = donmaErkenCoz(x.g);
    if (er) {
      await db.collection('ogrenciGecmisi').doc(er.id).delete();
      kayitCikar('ogrenciGecmisi', y => y.id === er.id);
      await paketOdemeleriniYenidenEtiketle(x.k.ogrenciId, x.si.id);
      _poll('siniflar');
      _poll('ogrenciGecmisi');
      renderAllSonra();
    }
    return;
  }
  const ol = ogrenciOlayKaydi(x.k.ogrenciId, x.si.id, x.si.ad, 'coz', null, null, {
    tarih: donmaGun(x.g.donma.son, 1),
    otomatik: true,
    kullanici: null
  });
  await donmaKaydet(
    x.si.id,
    x.k.id,
    (/** @type {Kayit} */ k) => {
      const { donmaBas, donmaSon, ...kal } = k;
      return { ...kal, donduruldu: false };
    },
    { ...ol, _id: 'coz_' + x.g.id }
  ); // sabit numara: iki yönetici aynı anda açsa da tek kayıt
  await paketOdemeleriniYenidenEtiketle(x.k.ogrenciId, x.si.id);
  _poll('siniflar');
  _poll('ogrenciGecmisi');
  _poll('odemeler');
  renderAllSonra();
  try {
    notifBadgeGuncelle();
  } catch (e) {}
}
