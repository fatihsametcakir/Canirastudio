/* Ödeme formu: dönem kartları ve seçimi */
import { L3, LC } from '../dil/ceviri.js';
import { EDIT_ODEME, S } from '../cekirdek/durum.js';
import {
  DONEM_GUN,
  ogSiOd,
  sinifDonemAraligi,
  sinifDonemIndex,
  sinifGuncelDonemIndex
} from '../hesap/sinif-donemleri.js';
import { ogDonemGercek, ogDonemZinciri } from '../hesap/ogrenci-donemleri.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import {
  OD_AYLAR,
  OD_BASKA,
  OD_ESKI_AYLAR,
  OD_ONCEKI,
  OD_SIRA,
  OD_TIP,
  ata_OD_AYLAR,
  ata_OD_BASKA,
  ata_OD_ESKI_AYLAR,
  ata_OD_ONCEKI,
  ata_OD_SIRA
} from './form-durumu.js';

/** @param {string} x */
const donemKartAd = x => {
  const m = /^(\d+)\. Dönem$/.exec(x);
  return m ? L3(x, 'Period ' + m[1], 'Период ' + m[1]) : x;
};
let olcCizim = null;
/* en uzun tarihin eni, punto başına (em); seçili kutu kalın yazdığından kalın ölçülür */
/** @param {string[]} liste @param {HTMLElement} el */
function donemTarihEni(el, liste) {
  try {
    olcCizim = olcCizim || document.createElement('canvas').getContext('2d');
    olcCizim.font = '600 100px ' + getComputedStyle(el).fontFamily;
    return ((Math.max(1, ...liste.map(x => olcCizim.measureText(x).width)) / 100) * 1.02).toFixed(2);
  } catch (e) {
    return '13';
  }
}
/** @param {string} ogId @param {string} siId @param {boolean} [koru] @param {string | null} editId */
export function buildAyGrid(ogId, siId, editId, koru) {
  // koru: tarih değişince kartları yenile, seçili dönemleri koru
  if (!koru) {
    ata_OD_AYLAR([]);
    ata_OD_ONCEKI(new Set());
    ata_OD_ESKI_AYLAR([]);
  }
  const si = S.siniflar.find(s => s.id === siId);
  const grid = document.getElementById('od-ay-grid');
  if (!si) {
    grid.innerHTML = '';
    return;
  }
  const donemKeyRegex = /^d\d+$/;
  const odenenDonemler = new Set();
  ogSiOd(ogId, siId).forEach(o => {
    if (o.id === editId) return;
    (o.aylar || []).filter(a => donemKeyRegex.test(a)).forEach(a => odenenDonemler.add(a));
  });
  ata_OD_BASKA(odenenDonemler); // başka ödemede zaten yazılı dönemler: tekrar seçilemez
  let eskiFormatliUyari = false;
  if (editId && koru) eskiFormatliUyari = OD_ESKI_AYLAR.length > 0;
  if (editId && !koru) {
    const ed = S.odemeler.find(o => o.id === editId);
    // Yeni (dönem, "dN") formatındaki değerler ızgarada seçili gösterilir ve
    // OD_AYLAR'a girer. Eski (dönem sistemi öncesi) takvim-ayı formatındakiler
    // ise AYRI bir listede (OD_ESKI_AYLAR) tutulur — ızgaraya hiç karışmaz.
    // Kaydederken: kullanıcı yeni bir dönem SEÇTİYSE eski liste tamamen
    // bırakılır (yoksa ders sayısı iki katına çıkardı — bu bug'ı düzeltiyoruz);
    // hiç dokunmadıysa eski liste aynen korunur.
    (ed?.aylar || []).forEach(a => {
      if (donemKeyRegex.test(a)) {
        OD_AYLAR.push(a);
        OD_ONCEKI.add(a);
      } else {
        OD_ESKI_AYLAR.push(a);
        eskiFormatliUyari = true;
      }
    });
  }
  // Takvim ayı yerine sınıfın KENDİ dönemleri (Dönem Başlangıç Tarihi'nden itibaren
  // 4'er haftalık bloklar) gösterilir — bkz. sinifDonemAraligi/sinifGuncelDonemIndex.
  const guncelIdx = sinifGuncelDonemIndex(si);
  /** @param {Date} dt */
  const donemFmt = dt => dt.toLocaleDateString(LC(), { day: 'numeric', month: 'long' });
  // Sınıfın 1. döneminden başlayıp güncel dönemin birkaç ötesine kadar TÜM
  // dönemler listelenir — geçmiş bir dönemi düzenlerken (örn. sınıfın açıldığı
  // ilk dönem) o dönem her zaman görünür kalsın diye "güncele göre son 2 dönem"
  // gibi bir pencereleme yapılmıyor.
  const donemler = [];
  // Dönemler ÖĞRENCİNİN ödeme sırasına göre numaralanır (bkz. ogDonemZinciri); saklanan anahtar sınıf dönemine bağlı kalır.
  // Düzenlenen ödeme eski "ay" formatındaysa (hiç dönem anahtarı yok): onun tarihine denk gelen, başka ödemede KULLANILMAMIŞ sınıf dönemi
  // geçici anahtar sayılır; böylece bu ödeme zincire doğru yerden (örn. 1. dönem) girer, sonraki ödemeler 2., 3. diye kayar ve kart seçilebilir olur.
  let ovrAylar = null;
  if (editId) {
    if (OD_AYLAR.length) ovrAylar = OD_AYLAR.slice();
    else if (OD_ESKI_AYLAR.length) {
      const ft = (document.getElementById('od-tarih') || {}).value || '';
      if (/^\d{4}-\d{2}-\d{2}$/.test(ft)) {
        let ix = Math.max(0, sinifDonemIndex(si, ft));
        while (ix > 0 && odenenDonemler.has('d' + ix)) ix--;
        if (odenenDonemler.has('d' + ix)) {
          ix = Math.max(0, sinifDonemIndex(si, ft));
          while (odenenDonemler.has('d' + ix)) ix++;
        } // sınıf açılışından önceki tarih (indeks 0'a sıkışır) ya da aşağıda boş dönem yok: ilk boş anahtar
        ovrAylar = ['d' + ix];
      }
    }
  }
  /** @type {any} */
  const _ovr = editId
    ? { id: editId, tarih: (document.getElementById('od-tarih') || {}).value, aylar: ovrAylar }
    : null;
  const z = ogDonemZinciri(ogId, siId, _ovr),
    gd = ogDonemGercek(ogId, siId, z, _ovr, (document.getElementById('od-tarih') || {}).value);
  if (gd)
    Object.keys(gd.harita).forEach(a => {
      const g = gd.harita[a];
      if (g.bas) Object.assign(z.harita[a], g, { gercek: true });
    });
  // Öğrencinin hiç ödemesi yoksa (ilk ödeme): dönemler formdaki ÖDEME TARİHİNDEN başlar, tarih değişince yenilenir
  const formTarih = (document.getElementById('od-tarih') || {}).value || '';
  const ilkOdemeTarihli = z.ilkIdx == null && /^\d{4}-\d{2}-\d{2}$/.test(formTarih);
  const bas0 = ilkOdemeTarihli
    ? Math.max(0, sinifDonemIndex(si, formTarih))
    : z.ilkIdx != null
      ? z.ilkIdx
      : Math.max(
          0,
          (() => {
            const kk = (si.kayitlar || []).find(k => k.ogrenciId === ogId);
            return kk && kk.basTarih ? sinifDonemIndex(si, kk.basTarih) : guncelIdx;
          })()
        );
  let yeniSay = 0;
  for (
    let idx = bas0;
    idx <= Math.max(Math.max(guncelIdx, bas0) + 7, !editId && z.sonIdx != null ? z.sonIdx + 4 : 0);
    idx++
  ) {
    const k = 'd' + idx,
      zz = z.harita[k];
    let label, b, e, sira;
    if (zz) {
      label = zz.no + '. Dönem';
      b = zz.bas;
      e = zz.bitis;
      sira = zz.no;
    } else if (z.sonIdx != null && idx < z.sonIdx) {
      if (!editId) continue;
      const ar = sinifDonemAraligi(si, idx);
      label = '—';
      b = ar.bas;
      e = ar.bitis;
      sira = 1000 + idx;
      // Düzenlenen ödemenin son dönemini hemen izleyen boş dönemler: o ödemenin devamı olarak (zincir tarihleriyle) arkasına sıralanır; seçilince ödeme çok dönemli olur
      if (editId && ovrAylar && ovrAylar.length) {
        const eMax = Math.max(...ovrAylar.map(a => parseInt(a.slice(1), 10))),
          zE = z.harita['d' + eMax];
        if (zE && idx > eMax) {
          b = new Date(zE.bitis);
          b.setDate(b.getDate() + 1 + (idx - eMax - 1) * DONEM_GUN);
          if (zE.gercek) b.setDate(b.getDate() + 6);
          e = new Date(b);
          e.setDate(e.getDate() + (zE.gercek ? 21 : DONEM_GUN - 1));
          sira = zE.no + 0.01 * (idx - eMax);
        }
      }
    } // ödenmemiş boşluk: listenin sonunda
    else {
      yeniSay++;
      label = z.adet + yeniSay + '. Dönem';
      sira = z.adet + yeniSay;
      if (z.sonBitis) {
        b = new Date(z.sonBitis);
        b.setDate(b.getDate() + 1);
        {
          const _fx = formTarih || (!editId ? bugunTarih() : '');
          if (!editId && /^\d{4}-\d{2}-\d{2}$/.test(_fx)) {
            const ft = new Date(_fx + 'T00:00:00');
            if (ft > b) b = ft;
          }
        } // yeni ödeme, önceki dönem bittikten sonra giriliyorsa dönem ödeme gününden başlar (kayıttan sonraki görünümle aynı)
        b.setDate(b.getDate() + (yeniSay - 1) * DONEM_GUN);
        e = new Date(b);
        e.setDate(e.getDate() + DONEM_GUN - 1);
      } else if (ilkOdemeTarihli) {
        b = new Date(formTarih + 'T00:00:00');
        b.setDate(b.getDate() + (yeniSay - 1) * DONEM_GUN);
        e = new Date(b);
        e.setDate(e.getDate() + DONEM_GUN - 1);
      } else {
        const ar = sinifDonemAraligi(si, idx);
        b = ar.bas;
        e = ar.bitis;
      }
    }
    if (zz && zz.ek) {
      const an = donemler.find(d => d.key === zz.ana);
      if (an) {
        an.ekler.push(k);
        continue;
      }
    } // tam dönemden az ders taşıyan ödeme tek dönem gösterilir: diğer anahtarları aynı kutuda (seçim birlikte değişir)
    if (!zz && label !== '—' && gd && gd.sonraki[yeniSay - 1]) {
      b = /** @type {any} */ (gd.sonraki[yeniSay - 1]).bas;
      e = /** @type {any} */ (gd.sonraki[yeniSay - 1]).bitis;
    } // sıradaki dönem: gerçekten başlayacağı ders günü
    donemler.push({
      key: k,
      ekler: /** @type {any[]} */ ([]),
      label,
      sira,
      yeni: !zz,
      altLabel: donemFmt(b) + '–' + donemFmt(e)
    });
  }
  donemler.sort((x, y) => x.sira - y.sira); // kartlar öğrencinin dönem sırasıyla (1., 2., 3. …); ödenmemiş boşluklar sona
  if (!editId) {
    // yeni ödeme: sıradaki dönem hazır seçili; tarih değişince (koru) seçili ADET korunur
    ata_OD_SIRA(donemler.filter(d => d.yeni).map(d => ({ key: d.key, no: d.sira })));
    ata_OD_AYLAR(OD_TIP === 'aylik' ? OD_SIRA.slice(0, koru ? OD_AYLAR.length : 1).map(d => d.key) : []);
  }
  const siraKapali = new Set(editId ? [] : OD_SIRA.slice(OD_AYLAR.length + 1).map(d => d.key));
  grid.style.setProperty(
    '--en',
    donemTarihEni(
      grid,
      donemler.map(d => d.altLabel)
    )
  );
  grid.innerHTML = donemler
    .map(d => {
      const odendi = odenenDonemler.has(d.key);
      const sec = OD_AYLAR.includes(d.key);
      // Odendi olan dönemler seçilebilir ama farklı stil — çift ödeme uyarısı tooltip ile
      let cls = 'ay-btn';
      if (sec) cls += ' active';
      else if (odendi) cls += ' odendi';
      else if (siraKapali.has(d.key)) cls += ' sira-degil';
      return `<div class="${cls}" data-d="${d.key}" onclick="toggleAy(this,'${d.key}'${d.ekler.length ? `,'${d.ekler.join()}'` : ''})" title="${odendi && !sec ? 'Bu dönem zaten ödendi — yine de seçebilirsiniz' : ''}">${donemKartAd(d.label)}${odendi && !sec ? ' ✓' : ''}<div class="ay-tarih">${d.altLabel}</div></div>`;
    })
    .join('');
  const uyariEl = document.getElementById('od-ay-eski-uyari');
  if (uyariEl) uyariEl.style.display = eskiFormatliUyari ? 'block' : 'none';
}
/** @param {Oge} el @param {string} k @param {string} [ekler] */
export function toggleAy(el, k, ekler) {
  if (OD_BASKA.has(k) && !OD_AYLAR.includes(k)) {
    showToast(
      L3(
        'Bu dönem başka bir ödemede zaten ödenmiş — tekrar seçilemez.',
        'This period is already paid in another payment — it cannot be selected again.',
        'Этот период уже оплачен другим платежом — выбрать его снова нельзя.'
      ),
      'error'
    );
    return;
  }
  if (!EDIT_ODEME) {
    const i = OD_SIRA.findIndex(d => d.key === k),
      n = OD_AYLAR.length;
    if (i < 0) return;
    if (i > n) {
      const no = OD_SIRA[n].no;
      showToast(
        L3('Önce ' + no + '. dönemi seçin', 'Select period ' + no + ' first', 'Сначала выберите период ' + no),
        'error'
      );
      return;
    }
    ata_OD_AYLAR(OD_SIRA.slice(0, i < n ? i : n + 1).map(d => d.key)); // seçiliye basınca o ve sonrakiler kalkar
    document.querySelectorAll('#od-ay-grid .ay-btn').forEach(b => {
      const j = OD_SIRA.findIndex(d => d.key === b.dataset.d);
      if (j < 0) return;
      b.classList.toggle('active', j < OD_AYLAR.length);
      b.classList.toggle('sira-degil', j > OD_AYLAR.length);
    });
    return;
  }
  el.classList.toggle('active');
  if (OD_AYLAR.includes(k)) {
    const _k = [k, ...(ekler ? ekler.split(',') : [])];
    ata_OD_AYLAR(OD_AYLAR.filter(x => !_k.includes(x)));
  } else OD_AYLAR.push(k, ...(ekler ? ekler.split(',') : []));
  // Düzenlemede seçime göre sonraki dönemlerin tarihleri/numaraları hemen yenilensin
  try {
    if (EDIT_ODEME) {
      const ogId = document.getElementById('od-ogrenci').value,
        siId = document.getElementById('od-sinif').value;
      if (ogId && siId) buildAyGrid(ogId, siId, EDIT_ODEME, true);
    }
  } catch (_) {}
}
