/* Dondurma ve çözmenin kaydedilmesi, süresi dolunca kendiliğinden çözülme */
import { CUR_KAYIT, CUR_SINIF, S, S_IMZA, S_RAW, ata_CUR_KAYIT, ata_CUR_SINIF } from '../cekirdek/durum.js';
import { hesaplaOdemeDersTarihleri } from '../hesap/odeme-ders-tarihleri.js';
import { donemAnahtarlariniHesapla } from '../hesap/ogrenci-donemleri.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import {
  donmaAktif,
  donmaBitisi,
  donmaDersSay,
  donmaErkenCoz,
  donmaGun,
  donmaKullanim,
  donmaSonu
} from '../hesap/dondurma-kurallari.js';
import { dersSiniri } from '../hesap/ders-saati.js';
import { L3 } from '../dil/ceviri.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { ogrenciOlayKaydi } from './ogrenci-gecmisi.js';
import { SAAT_ESIT } from '../cekirdek/saat.js';
import { onayKendiEposta } from '../onay/onay-talebi.js';
import { yazabilir } from '../yonetim/yetkiler.js';
import { renderAllSonra, setSyncing } from '../uygulama/veri-akisi.js';
import { notifBadgeGuncelle } from '../bildirim/bildirimler.js';
import { dondurmaAc } from './dondurma.js';
import { closeModal, confirm_ } from '../ortak/pencere.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { openKayitIslem } from './kayit-islemleri.js';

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
      const idx = S.odemeler.findIndex(o => o.id === od.id);
      if (idx >= 0) S.odemeler[idx] = { ...S.odemeler[idx], aylar: yeniAylar, dersSayisiOzel: tarihler.length };
    } catch (e) {
      /* etiket güncellenemezse ana işlemi engellemez */
    }
  }
}
export let _DONMA_COZ_ONAY = false;
/** @param {string} ogId @param {string} siId */
export function donmaCozMetni(ogId, siId) {
  // süreli dondurmada çözme onayına eklenir
  const g = donmaAktif(ogId, siId);
  if (!g) return '';
  const si = /** @type {Sinif} */ (S.siniflar.find(s => s.id === siId)),
    n = donmaDersSay(si, g.tarih, dersSiniri(si)),
    u = donmaKullanim(ogId, siId, g.tarih),
    top = u.ders - donmaDersSay(si, g.tarih, donmaBitisi(g)) + n;
  const kal = n && !u.ogr ? 0 : Math.max(0, u.hak - top);
  return (
    '\n' +
    L3(
      'Donan ders: ' + n + '. Çözünce kalan dondurma hakkı: ' + kal + ' ders.',
      'Frozen lessons: ' + n + '. Freeze allowance left after unfreezing: ' + kal + '.',
      'Заморожено уроков: ' + n + '. Останется права на заморозку: ' + kal + ' ур.'
    )
  );
}
// Kayıt + geçmiş olayı tek seferde yazılır (99zg'deki atomik yazım); yazılamazsa ekrandaki veri de değişmez
/** @param {string} siId @param {string | null} kayitId @param {any} [ogAlan] */
export async function donmaKaydet(siId, kayitId, degis, olay, ogAlan) {
  const taze = await db.collection('siniflar').doc(siId).get(),
    ham = taze && taze.exists && taze.data().kayitlar,
    si = /** @type {Sinif} */ (S.siniflar.find(s => s.id === siId));
  const eski = ham || si.kayitlar,
    k = eski.find(x => x.id === kayitId);
  if (!k)
    throw new Error(
      L3('Öğrenci bu sınıfta kayıtlı değil.', 'The student is not in this class.', 'Ученика нет в этой группе.')
    );
  const kayitlar = eski.map(x => (x.id !== kayitId ? x : degis({ ...x })));
  /** @type {any[]} */
  const ops = [{ col: 'siniflar', id: siId, update: { kayitlar } }];
  if (ogAlan) ops.push({ col: 'ogrenciler', id: k.ogrenciId, update: ogAlan });
  const { _id, ...veri } = olay;
  ops.push({ col: 'ogrenciGecmisi', add: veri, id: _id });
  const ids = await db.atomik(ops);
  si.kayitlar = kayitlar;
  const rs = ((typeof S_RAW !== 'undefined' && S_RAW.siniflar) || []).find(x => x.id === siId);
  if (rs) rs.kayitlar = kayitlar;
  if (ogAlan) {
    const o = S.ogrenciler.find(x => x.id === k.ogrenciId);
    if (o) Object.assign(o, ogAlan);
  }
  const yid = ids[ids.length - 1];
  if (!S.ogrenciGecmisi.some(g => g.id === yid)) S.ogrenciGecmisi.push({ ...veri, id: yid });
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
          g.donma = { ...g.donma, son: s };
          uzat = s;
        }
      } // sonradan girilen/silinen tatil: bitiş seçilmemişse hak ders sayısıyla sürer
      const doldu = bugun > /** @type {Donma} */ (g.donma).son,
        donuk = !doldu && bugun >= g.tarih;
      if (!!k.donduruldu !== donuk || uzat || doldu) {
        k.donduruldu = donuk;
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
        kayitlar: (t.data().kayitlar || []).map(k =>
          k.id === x.k.id ? { ...k, donduruldu: x.donuk, donmaBas: x.g.tarih, donmaSon: x.g.donma.son } : k
        )
      });
    const er = donmaErkenCoz(x.g);
    if (er) {
      await db.collection('ogrenciGecmisi').doc(er.id).delete();
      S.ogrenciGecmisi = S.ogrenciGecmisi.filter(y => y.id !== er.id);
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
    k => {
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
export async function toggleDondur() {
  const si = /** @type {Sinif} */ (S.siniflar.find(s => s.id === CUR_SINIF));
  const k = /** @type {Kayit} */ (si.kayitlar.find(x => x.id === CUR_KAYIT));
  if (!k.donduruldu) {
    dondurmaAc(CUR_SINIF, CUR_KAYIT);
    return;
  }
  const onayli = _DONMA_COZ_ONAY;
  _DONMA_COZ_ONAY = false;
  if (!onayli && donmaAktif(k.ogrenciId, CUR_SINIF)) {
    const sId = CUR_SINIF,
      kId = CUR_KAYIT;
    confirm_(
      L3('Dondurma çözülsün mü?', 'Unfreeze?', 'Разморозить?'),
      si.ad + donmaCozMetni(k.ogrenciId, CUR_SINIF),
      () => {
        ata_CUR_SINIF(sId);
        ata_CUR_KAYIT(kId);
        _DONMA_COZ_ONAY = true;
        return toggleDondur();
      }
    );
    return;
  }
  setSyncing(true);
  try {
    await donmaKaydet(
      CUR_SINIF,
      CUR_KAYIT,
      x => {
        const { donmaBas, donmaSon, ...kal } = x;
        return { ...kal, donduruldu: false };
      },
      ogrenciOlayKaydi(
        k.ogrenciId,
        CUR_SINIF,
        si.ad,
        'coz',
        null,
        null,
        dersSiniri(si) > bugunTarih() ? { dersYapildi: true } : null
      )
    );
    await paketOdemeleriniYenidenEtiketle(k.ogrenciId, CUR_SINIF); // çözüldü — etiketleri güncel tarihlere göre yenile
    _poll('siniflar');
    _poll('odemeler');
  } catch (e) {
    showToast(L3('İşlem tamamlanamadı: ', 'Could not complete: ', 'Не удалось: ') + e.message, 'error');
  }
  setSyncing(false);
  openKayitIslem(CUR_SINIF, CUR_KAYIT);
}
/** @param {string} siId @param {string} kayitId */
export function anaKayitDondur(siId, kayitId) {
  const si = S.siniflar.find(x => x.id === siId);
  const k = si && si.kayitlar.find(x => x.id === kayitId);
  if (!k) return;
  const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
  if (!k.donduruldu) {
    dondurmaAc(siId, kayitId);
    return;
  }
  confirm_(
    'Devam Ettir',
    (og ? og.ad + ' ' + (og.soyad || '') : '') +
      ' · ' +
      si.ad +
      '\n' +
      L3('Kayıt yeniden başlatılacak.', 'The registration will be resumed.', 'Участие будет возобновлено.') +
      donmaCozMetni(k.ogrenciId, siId),
    async () => {
      ata_CUR_SINIF(siId);
      ata_CUR_KAYIT(kayitId);
      _DONMA_COZ_ONAY = true;
      await toggleDondur();
      closeModal('m-kayit-islem');
    }
  );
}

// Başka modüllerden değiştirilebilen değerler
/** @param {boolean} v */
export function ata__DONMA_COZ_ONAY(v) {
  return (_DONMA_COZ_ONAY = v);
}
