import { PAGE, S, S_RAW } from '../cekirdek/durum.js';
import { db } from '../cekirdek/veritabani.js';
import { L3 } from '../dil/ceviri.js';
import { ONAY_ISLEM, OnayGecersiz } from '../onay/onay-islemleri.js';
import { giderDocId, giderSubeYenile } from '../parametre/gider-ayarlari.js';
import { ata_DEVAMSIZ_SECIM } from '../rapor/pasif-ogrenciler.js';
import { ata_OZEL_STUDYO, ozelStudyoYukle } from './studyo.js';
import { renderAll } from '../uygulama/veri-akisi.js';
import { DEVAMSIZ_TAB, ata_DEVAMSIZ_ACIK, devamsizTabSec } from '../yoklama/devamsizlar.js';
import { yoklamaLogAc } from '../yoklama/yoklama-gunlugu.js';

/* ── ŞUBE KATMANI ── ayarlar/subeler belgesinde 2+ şube varsa devreye girer; yoksa uygulama eskisi gibi çalışır.
   subeId'si olmayan eski kayıtlar listedeki İLK şubeye (Kadıköy) aittir. Öğrenci ve eğitmen kartları ortak havuzdadır. */
export const SUBE_KOLEKSIYON = ['siniflar', 'odemeler', 'ozelPaketler', 'ozelSeanslar', 'yoklamalar', 'videoSiniflar']; // onaylanınca çalışacak işlemler (ayrıntı: ÖDEME ONAY SİSTEMİ bölümü)
export let SUBE = {
  liste: /** @type {any[]} */ ([]),
  aktif: /** @type {any} */ (null)
}; /* son gelen verinin imzası: bellekteki nesneler yerinde değişse de aynı veri ekranı yeniden çizmez (pırpır) */
export function subeAktifMi() {
  return SUBE.liste.length >= 2 && !!SUBE.aktif;
}
export function subeVarsayilanId() {
  return SUBE.liste[0] ? SUBE.liste[0].id : null;
}
function subeKayitUygun(r) {
  return (r.subeId || subeVarsayilanId()) === SUBE.aktif;
}
/** @param {string} key */
export function subeSuz(key, arr) {
  if (!subeAktifMi() || !Array.isArray(arr)) return arr;
  if (SUBE_KOLEKSIYON.includes(key)) return arr.filter(subeKayitUygun);
  if (key === 'ogrenciler') {
    const kayitli = new Set();
    (S_RAW.siniflar || [])
      .filter(subeKayitUygun)
      .forEach(si => (si.kayitlar || []).forEach(k => kayitli.add(k.ogrenciId)));
    const ilk = SUBE.aktif === subeVarsayilanId();
    return arr.filter(o =>
      Array.isArray(o.subeIds) ? o.subeIds.includes(SUBE.aktif) || kayitli.has(o.id) : kayitli.has(o.id) || ilk
    );
  }
  return arr;
}
export function subeYenidenUygula() {
  [...SUBE_KOLEKSIYON, 'ogrenciler'].forEach(k => {
    if (S_RAW[k]) S[k] = subeSuz(k, S_RAW[k]);
  });
}
/** @param {boolean} yeni */
export function subeEtiketle(col, data, yeni) {
  if (!subeAktifMi() || !data || typeof data !== 'object') return data;
  if (SUBE_KOLEKSIYON.includes(col) && data.subeId === undefined) return { ...data, subeId: SUBE.aktif };
  if (yeni && col === 'ogrenciler' && data.subeIds === undefined) return { ...data, subeIds: [SUBE.aktif] };
  return data;
}
export function subeSecimCiz() {
  const sel = document.getElementById('sube-sel');
  if (!sel) return;
  const goster = SUBE.liste.length >= 2;
  const _bl = document.getElementById('drawer-sube-blok');
  if (_bl) _bl.style.display = goster ? '' : 'none';
  if (!goster) return;
  const akt = SUBE.liste.filter(b => !b.pasif);
  if (akt.length && !akt.some(b => b.id === SUBE.aktif)) {
    SUBE.aktif = akt[0].id;
    try {
      localStorage.setItem('subeAktif', SUBE.aktif);
    } catch (e) {}
    if (!SUBE.__pasifGecis) {
      SUBE.__pasifGecis = 1;
      try {
        subeYenidenUygula();
      } catch (e) {}
      SUBE.__pasifGecis = 0;
    }
  }
  sel.innerHTML = akt
    .map(b => '<option value="' + b.id + '">' + String(b.ad).replace(/</g, '&lt;') + '</option>')
    .join('');
  sel.value = SUBE.aktif;
}
export function subeDegistir(id) {
  if (!SUBE.liste.some(b => b.id === id && !b.pasif)) return;
  SUBE.aktif = id;
  try {
    localStorage.setItem('subeAktif', id);
  } catch (e) {}
  const se = document.getElementById('sube-sel');
  if (se) se.value = id;
  subeYenidenUygula();
  try {
    renderAll();
  } catch (e) {}
  giderSubeYenile();
  try {
    if (PAGE === 'yoklama') {
      if (document.getElementById('yk-devamsiz').style.display !== 'none') {
        ata_DEVAMSIZ_SECIM(new Set());
        ata_DEVAMSIZ_ACIK(new Set());
        devamsizTabSec(DEVAMSIZ_TAB);
      } else if (document.getElementById('yk-gunluk').style.display !== 'none') yoklamaLogAc();
    }
  } catch (e) {}
}
export const durumAdi = x => (x.pasif ? L3('Pasif', 'Inactive', 'Неактивно') : L3('Aktif', 'Active', 'Активно'));
// Şube/stüdyo listelerinde ekleme-silme-yeniden adlandırma farkı (id'ye göre)
/** @param {string} etiket */
export function listeFarklari(eski, yeni, etiket) {
  const r = [],
    e = new Map((eski || []).map(x => [String(x.id), x.ad])),
    y = new Map((yeni || []).map(x => [String(x.id), x.ad]));
  for (const [id, ad] of y) {
    if (!e.has(id)) r.push({ ad: etiket, eski: '—', yeni: ad + ' (yeni)' });
    else if (e.get(id) !== ad) r.push({ ad: etiket, eski: e.get(id), yeni: ad });
  }
  for (const [id, ad] of e) {
    if (!y.has(id)) r.push({ ad: etiket, eski: ad, yeni: '— (silindi)' });
  }
  return r;
}
export async function subeYukle() {
  try {
    const d = await db.collection('ayarlar').doc('subeler').get();
    const l = d.exists && Array.isArray(d.data().liste) ? d.data().liste.filter(b => b && b.id && b.ad) : [];
    SUBE.liste = l;
    let a = null;
    try {
      a = localStorage.getItem('subeAktif');
    } catch (e) {}
    SUBE.aktif = l.some(b => b.id === a) ? a : l[0] ? l[0].id : null;
    subeSecimCiz();
    subeYenidenUygula();
    try {
      renderAll();
    } catch (e) {}
    if (giderDocId() !== 'giderAyarlari') giderSubeYenile();
    ozelStudyoYukle();
  } catch (e) {
    console.warn('Şubeler yüklenemedi', e);
  }
}

export function baslat() {
  (function () {
    const c0 = db.collection;
    db.collection = function (col) {
      const o = c0(col),
        a = o.add,
        d = o.doc;
      o.add = x => a(subeEtiketle(col, x, true));
      o.doc = id => {
        const r = d(id),
          st = r.set;
        r.set = x => st(subeEtiketle(col, x, false));
        return r;
      };
      return o;
    };
  })();
  ONAY_ISLEM.sube_ayar = async (a, ek) => {
    await db.collection('ayarlar').doc('subeler').set({ liste: a.liste });
    SUBE.liste = a.liste;
    if (!a.liste.some(b => b.id === SUBE.aktif)) SUBE.aktif = a.liste[0].id;
    try {
      localStorage.setItem('subeAktif', SUBE.aktif);
    } catch (e) {}
    subeSecimCiz();
    subeYenidenUygula();
    giderSubeYenile();
  };
  ONAY_ISLEM.studyo_ayar = async (a, ek) => {
    const d = await db.collection('ayarlar').doc('subeler').get();
    const liste = d.exists && Array.isArray(d.data().liste) ? d.data().liste : [{ id: 'ana', ad: 'Kadıköy' }];
    const b = liste.find(x => x.id === a.subeId) || liste[0];
    if (!b) throw new OnayGecersiz();
    b.studyolar = a.studyolar;
    await db.collection('ayarlar').doc('subeler').set({ liste });
    SUBE.liste = liste;
    subeSecimCiz();
  };
  ONAY_ISLEM.ozel_studyo_ayar = async (a, ek) => {
    await db.collection('ayarlar').doc('ozelStudyolar').set({ liste: a.liste });
    ata_OZEL_STUDYO(a.liste);
  };
}
