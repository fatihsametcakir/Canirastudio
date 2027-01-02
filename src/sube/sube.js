import { PAGE } from '../cekirdek/durum.js';
import { db } from '../cekirdek/veritabani.js';
import { ONAY_ISLEM, OnayGecersiz } from '../onay/onay-islemleri.js';
import { ata_DEVAMSIZ_SECIM } from '../rapor/pasif-ogrenciler.js';
import { renderAll } from '../cekirdek/cizim.js';
import { DEVAMSIZ_TAB, ata_DEVAMSIZ_ACIK, devamsizTabSec } from '../yoklama/devamsizlar.js';
import { yoklamaLogAc } from '../yoklama/yoklama-gunlugu.js';
import { SUBE, subeEtiketle, subeYenidenUygula } from './sube-verisi.js';
import { giderDocId, giderSubeYenile } from '../parametre/gider-verisi.js';
import { ata_OZEL_STUDYO, ozelStudyoYukle } from './studyo-verisi.js';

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
/** @param {string} id */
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
    db.collection = function (/** @type {string} */ col) {
      const o = c0(col),
        a = o.add,
        d = o.doc;
      o.add = x => a(subeEtiketle(col, x, true));
      o.doc = (/** @type {string} */ id) => {
        const r = d(id),
          st = r.set;
        r.set = (/** @type {{ doldu: string, genel: string, hatirla: string, kampanya: string, yakin: string }} */ x) =>
          st(subeEtiketle(col, x, false));
        return r;
      };
      return o;
    };
  })();
  ONAY_ISLEM.sube_ayar = async (a, /** @type {unknown} */ ek) => {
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
  ONAY_ISLEM.studyo_ayar = async (a, /** @type {unknown} */ ek) => {
    const d = await db.collection('ayarlar').doc('subeler').get();
    const liste = d.exists && Array.isArray(d.data().liste) ? d.data().liste : [{ id: 'ana', ad: 'Kadıköy' }];
    const b = liste.find(x => x.id === a.subeId) || liste[0];
    if (!b) throw new OnayGecersiz();
    b.studyolar = a.studyolar;
    await db.collection('ayarlar').doc('subeler').set({ liste });
    SUBE.liste = liste;
    subeSecimCiz();
  };
  ONAY_ISLEM.ozel_studyo_ayar = async (a, /** @type {unknown} */ ek) => {
    await db.collection('ayarlar').doc('ozelStudyolar').set({ liste: a.liste });
    ata_OZEL_STUDYO(a.liste);
  };
}
