import { sarmala } from '../cekirdek/ekler.js';
import { S } from '../cekirdek/durum.js';
import { listeYaz } from '../cekirdek/havuz.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { ayKey } from '../cekirdek/tarih.js';
import { db } from '../cekirdek/veritabani.js';
import { L3, LC } from '../dil/ceviri.js';
import { ayHesapla } from '../hesap/ay-hesabi.js';
import { ata__ODX, ata__ODX_ARR, ata__SDB_MAP } from '../hesap/sinif-donemleri.js';
import { topbarBaslikSigdir } from '../ortak/gezinme.js';
import {
  SUBE,
  SUBE_KOLEKSIYON,
  subeAktifMi,
  subeVarsayilanId,
  subeYenidenUygula,
  subeAktifYaz
} from '../sube/sube-verisi.js';
import { YETKI_SAHIP_MI } from '../cekirdek/yetki.js';
import { openRaporSayfa } from '../ortak/tam-sayfa.js';
import { GIDER_AYARLARI, ata_GIDER_AYARLARI } from '../parametre/gider-verisi.js';

/* Tüm Şubeler raporu (99xd) */
let TS_AY = null;
/** @param {number} n */
function tsPara(n) {
  const v = Math.round(n || 0);
  return (v < 0 ? '−' : '') + Math.abs(v).toLocaleString(LC()) + ' ₺';
}
function tsSubeSayisi() {
  try {
    return SUBE && SUBE.liste ? SUBE.liste.length : 0;
  } catch (e) {
    return 0;
  }
}
function tsKartGoster() {
  const k = document.getElementById('gg-tum-subeler');
  if (!k) return;
  k.classList.toggle('ts-gizli', !(YETKI_SAHIP_MI && tsSubeSayisi() > 1));
  const b = document.getElementById('gg-tum-subeler-b');
  const _m = L3('Tüm Şubeler', 'All Branches', 'Все филиалы');
  if (b && b.textContent !== _m) b.textContent = _m;
}
export function openTumSubeler() {
  if (!YETKI_SAHIP_MI || tsSubeSayisi() < 2) return;
  if (!TS_AY) {
    const d = simdikiZaman();
    TS_AY = ayKey(d.getFullYear(), d.getMonth() + 1);
  }
  openRaporSayfa('tum-subeler', 'aylik_gelir_trendi', renderTumSubeler);
  const e = document.getElementById('topbarPageTitle');
  if (e) {
    e.textContent = L3('Tüm Şubeler', 'All Branches', 'Все филиалы');
    try {
      topbarBaslikSigdir();
    } catch (x) {}
  }
}
export function tsAyGit(d) {
  const [y, m] = TS_AY.split('-').map(Number);
  const n = new Date(y, m - 1 + d, 1);
  TS_AY = ayKey(n.getFullYear(), n.getMonth() + 1);
  renderTumSubeler();
}
function tsGiderAyari(subeId) {
  const ilk = subeVarsayilanId();
  const id = !subeId || subeId === ilk ? 'giderAyarlari' : 'giderAyarlari_' + subeId;
  if (subeAktifMi() && subeId === SUBE.aktif) return Promise.resolve(GIDER_AYARLARI); // aktif şubenin ayarları zaten yüklü
  return db
    .collection('ayarlar')
    .doc(id)
    .get()
    .then(s =>
      s.exists
        ? s.data()
        : {
            kira: 0,
            basEgitmenPayPct: 30,
            grupKiraGecmisi: [],
            pratikKiraGecmisi: [],
            pratikIptalTarihleri: [],
            ozelKiraGecmisi: []
          }
    );
}
// Bir şubenin ayını hesaplar: S'yi geçici olarak o şubeye süzer, o şubenin gider ayarlarını kullanır, sonra eski durumu geri yükler
/** @param {string} ay */
function tsSubeAyi(subeId, ga, ay) {
  if (!subeAktifMi()) return ayHesapla(ay);
  const KOL = [...SUBE_KOLEKSIYON, 'ogrenciler'],
    S0 = {},
    a0 = SUBE.aktif,
    g0 = GIDER_AYARLARI;
  KOL.forEach(k => (S0[k] = S[k]));
  const temizle = () => {
    try {
      ata__SDB_MAP(/** @type {any} */ (null));
    } catch (e) {}
    try {
      ata__ODX(/** @type {any} */ (null));
      ata__ODX_ARR(/** @type {any} */ (null));
    } catch (e) {}
  };
  try {
    subeAktifYaz(subeId);
    subeYenidenUygula();
    ata_GIDER_AYARLARI(ga);
    temizle();
    return ayHesapla(ay);
  } finally {
    subeAktifYaz(a0);
    ata_GIDER_AYARLARI(g0);
    KOL.forEach(k => {
      listeYaz(k, S0[k]);
    });
    temizle();
  }
}
async function renderTumSubeler() {
  const el = document.getElementById('tum-subeler-content');
  if (!el) return;
  const ay = TS_AY,
    [y, m] = ay.split('-').map(Number);
  const etiket = new Date(y, m - 1, 1).toLocaleDateString(LC(), { month: 'long', year: 'numeric' });
  const nav = `<div class="ts-nav"><button onclick="tsAyGit(-1)" aria-label="‹">‹</button><div class="ts-ay">${etiket}</div><button onclick="tsAyGit(1)" aria-label="›">›</button></div>`;
  el.innerHTML = nav + '<div class="ts-pay" style="text-align:center;padding:14px;">…</div>';
  const liste = subeAktifMi()
    ? SUBE.liste.map(b => ({ id: b.id, ad: b.ad }))
    : [{ id: null, ad: (SUBE.liste[0] && SUBE.liste[0].ad) || L3('Stüdyo', 'Studio', 'Студия') }];
  let satirlar;
  try {
    const ga = await Promise.all(liste.map(b => tsGiderAyari(b.id)));
    satirlar = liste.map((b, i) => {
      const h = tsSubeAyi(b.id, ga[i], ay);
      return { ad: b.ad, gelir: h.toplamGelir || 0, gider: h.toplamGider || 0, net: h.net || 0 };
    });
  } catch (e) {
    el.innerHTML =
      nav +
      '<div class="ts-pay" style="text-align:center;padding:14px;">' +
      L3('Hesaplanamadı.', 'Could not be calculated.', 'Не удалось рассчитать.') +
      '</div>';
    return;
  }
  if (TS_AY !== ay) return; // bu arada ay değişti
  satirlar.sort((a, b) => b.gelir - a.gelir);
  const T = { gelir: 0, gider: 0, net: 0 };
  satirlar.forEach(s => {
    T.gelir += s.gelir;
    T.gider += s.gider;
    T.net += s.net;
  });
  const sn = n => (n < 0 ? 'ts-negatif' : 'ts-pozitif');
  const toplam = `<div class="ts-toplam"><div class="ts-baslik">${L3('Toplam', 'Total', 'Итого')}${satirlar.length > 1 ? ' · ' + satirlar.length + ' ' + L3('şube', 'branches', 'филиала') : ''}</div>
    <div class="ts-satir"><span>${L3('Gelir', 'Income', 'Доход')}</span><b>${tsPara(T.gelir)}</b></div>
    <div class="ts-satir"><span>${L3('Gider', 'Expenses', 'Расходы')}</span><b>${tsPara(T.gider)}</b></div>
    <div class="ts-satir"><span>${L3('Net', 'Net', 'Чистая')}</span><b class="${sn(T.net)}">${tsPara(T.net)}</b></div></div>`;
  const sube = s => {
    const pay = T.gelir > 0 ? Math.max(0, Math.round((s.gelir / T.gelir) * 100)) : 0;
    return `<div class="ts-sube"><div class="ts-sube-ad">${String(s.ad).replace(/</g, '&lt;')}</div>
    <div class="ts-satir"><span>${L3('Gelir', 'Income', 'Доход')}</span><b>${tsPara(s.gelir)}</b></div>
    <div class="ts-satir"><span>${L3('Gider', 'Expenses', 'Расходы')}</span><b>${tsPara(s.gider)}</b></div>
    <div class="ts-satir"><span>${L3('Net', 'Net', 'Чистая')}</span><b class="${sn(s.net)}">${tsPara(s.net)}</b></div>
    ${satirlar.length > 1 ? `<div class="ts-cubuk"><i style="width:${pay}%"></i></div><div class="ts-pay">${L3('Toplam gelirin', 'Share of total income', 'Доля общего дохода')}: %${pay}</div>` : ''}</div>`;
  };
  el.innerHTML = nav + toplam + satirlar.map(sube).join('');
}

export function baslat() {
  sarmala(
    'showPage',
    (/** @type {Function} */ sp) =>
      function (/** @type {string} */ p) {
        const r = sp.apply(this, arguments);
        if (p === 'gelirgider')
          try {
            tsKartGoster();
          } catch (e) {}
        return r;
      }
  );
  /* Kart durumu şube listesi/yetki geç yüklenince de güncellenir (önceden yalnızca sayfa açılırken hesaplanıyordu: bazen görünür bazen gizli kalıyordu) */

  ['subeSecimCiz', 'yetkiUygula', 'subeYukle', 'yetkiYukle'].forEach(function (n) {
    const f = window[n];
    if (typeof f !== 'function' || f.__ts) return;
    const w = function () {
      const r = f.apply(this, arguments);
      try {
        tsKartGoster();
      } catch (e) {}
      if (r && typeof r.then === 'function')
        r.then(
          function () {
            try {
              tsKartGoster();
            } catch (e) {}
          },
          function () {}
        );
      return r;
    };
    w.__ts = 1;
    window[n] = w;
  });
  try {
    tsKartGoster();
  } catch (e) {}
  setInterval(function () {
    try {
      tsKartGoster();
    } catch (e) {}
  }, 3000);
}
