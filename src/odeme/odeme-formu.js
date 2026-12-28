import { odSaltOkunur } from '../bildirim/bildirim-ayrintisi.js';
import { EDIT_ODEME, S, ata_EDIT_ODEME } from '../cekirdek/durum.js';
import { bugunTarih, formatDateUzun } from '../cekirdek/tarih.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { hesaplaOdemeDersTarihleri } from '../hesap/odeme-ders-tarihleri.js';
import { ogDonemGercek, ogDonemZinciri } from '../hesap/ogrenci-donemleri.js';
import {
  DONEM_GUN,
  ogSiOd,
  sinifDonemAraligi,
  sinifDonemIndex,
  sinifGuncelDonemIndex
} from '../hesap/sinif-donemleri.js';
import { OD_SIRA, ata_OD_SIRA } from './odemeler-ekrani.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { eksikTemizle } from '../ortak/form-denetimi.js';
import { openModal } from '../ortak/pencere.js';

export let OG_CINSIYET = 'hepsi',
  OG_FILTER = 'aktif',
  OG_GRUPLU = true,
  OG_SIRALAMA = 'ad',
  OG_AD_TERS = false,
  ODEME_TAB = 'odemeler';
export let OD_AYLAR = [],
  OD_ONCEKI = new Set(),
  OD_ESKI_AYLAR = [],
  OD_BASKA = new Set();
const donemKartAd = x => {
  const m = /^(\d+)\. Dönem$/.exec(x);
  return m ? L3(x, 'Period ' + m[1], 'Период ' + m[1]) : x;
};
let olcCizim = null;
/* en uzun tarihin eni, punto başına (em); seçili kutu kalın yazdığından kalın ölçülür */
function donemTarihEni(el, liste) {
  try {
    olcCizim = olcCizim || document.createElement('canvas').getContext('2d');
    olcCizim.font = '600 100px ' + getComputedStyle(el).fontFamily;
    return ((Math.max(1, ...liste.map(x => olcCizim.measureText(x).width)) / 100) * 1.05).toFixed(2);
  } catch (e) {
    return '13';
  }
}
export function buildAyGrid(ogId, siId, editId, koru) {
  // koru: tarih değişince kartları yenile, seçili dönemleri koru
  if (!koru) {
    OD_AYLAR = [];
    OD_ONCEKI = new Set();
    OD_ESKI_AYLAR = [];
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
  OD_BASKA = odenenDonemler; // başka ödemede zaten yazılı dönemler: tekrar seçilemez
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
      b = gd.sonraki[yeniSay - 1].bas;
      e = gd.sonraki[yeniSay - 1].bitis;
    } // sıradaki dönem: gerçekten başlayacağı ders günü
    donemler.push({ key: k, ekler: [], label, sira, yeni: !zz, altLabel: donemFmt(b) + '–' + donemFmt(e) });
  }
  donemler.sort((x, y) => x.sira - y.sira); // kartlar öğrencinin dönem sırasıyla (1., 2., 3. …); ödenmemiş boşluklar sona
  if (!editId) {
    // yeni ödeme: sıradaki dönem hazır seçili; tarih değişince (koru) seçili ADET korunur
    ata_OD_SIRA(donemler.filter(d => d.yeni).map(d => ({ key: d.key, no: d.sira })));
    OD_AYLAR = OD_TIP === 'aylik' ? OD_SIRA.slice(0, koru ? OD_AYLAR.length : 1).map(d => d.key) : [];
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
    OD_AYLAR = OD_SIRA.slice(0, i < n ? i : n + 1).map(d => d.key); // seçiliye basınca o ve sonrakiler kalkar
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
    OD_AYLAR = OD_AYLAR.filter(x => !_k.includes(x));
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
export let OD_BOS = false;
export function odThAdetSec(n) {
  const h = document.getElementById('od-th-adet');
  if (!h) return;
  if (n) h.value = String(n);
  const v = h.value || '1';
  document.querySelectorAll('.od-th-kutu').forEach(b => b.classList.toggle('sec', b.dataset.n === v));
}
export function openOdemeModal(preOg, preSi, editId) {
  odSaltOkunur(false);
  ata_EDIT_ODEME(editId || null);
  eksikTemizle('m-odeme');
  {
    const hc = document.getElementById('od-hediye'),
      tu = document.getElementById('od-tutar');
    if (hc) hc.checked = false;
    if (tu) {
      tu.disabled = false;
      tu.style.opacity = '';
    }
    OD_HEDIYE_ONCEKI_TUTAR = '';
    const _hs = document.getElementById('od-hasta');
    if (_hs) _hs.checked = false;
  }
  OD_BOS = !editId && !preOg;
  document.getElementById('m-odeme-title').textContent = editId ? t('odeme_duzenle') : t('odeme_ekle');
  document.getElementById('od-edit-sil-row').style.display = editId ? 'block' : 'none';
  const ss = document.getElementById('od-sinif');
  const _od0 = editId ? S.odemeler.find(o => o.id === editId) : null;
  const _korun = new Set([_od0 && _od0.sinifId, preSi].filter(Boolean));
  ss.innerHTML = S.siniflar
    .filter(s => (s.durum || 'aktif') !== 'pasif' || _korun.has(s.id))
    .map(s => `<option value="${s.id}">${s.ad}</option>`)
    .join('');
  if (editId) {
    const od = S.odemeler.find(o => o.id === editId);
    if (od) {
      ss.value = od.sinifId;
      odSinifChange();
      document.getElementById('od-ogrenci').value = od.ogrenciId;
      document.getElementById('od-tutar').value = od.tutar || '';
      document.getElementById('od-tarih').value = od.tarih || '';
      document.getElementById('od-yontem').value = od.yontem || 'nakit';
      document.getElementById('od-not').value = od.not || '';
      setOdTip(od.odTip === 'tekders' ? 'tekders' : 'aylik');
      buildAyGrid(od.ogrenciId, od.sinifId, editId);
      if (od.hediye) {
        document.getElementById('od-hediye').checked = true;
        {
          const ad = document.getElementById('od-th-adet');
          if (ad && od.dersSayisiOzel) ad.value = String(Math.min(3, Math.max(1, od.dersSayisiOzel)));
        }
        document.getElementById('od-hasta').checked = !!od.hastalik;
        odHediyeDegisti();
      }
    }
  } else {
    if (OD_BOS && !preSi) {
      ss.insertAdjacentHTML('afterbegin', '<option value="">' + t('secin') + '</option>');
      ss.value = '';
    } else if (preSi) ss.value = preSi;
    odSinifChange(true);
    if (OD_BOS && !preSi) document.getElementById('od-tutar').value = '';
    if (preOg) document.getElementById('od-ogrenci').value = preOg;
    odOgrenciChange();
    document.getElementById('od-tarih').value = bugunTarih();
    document.getElementById('od-not').value = '';
    const s = S.siniflar.find(x => x.id === ss.value);
    if (s) document.getElementById('od-tutar').value = s.paket || '';
    else document.getElementById('od-tutar').value = '';
  }
  {
    const _kilit = !editId && !!preOg;
    ['od-sinif', 'od-ogrenci'].forEach(i => {
      const e = document.getElementById(i);
      if (e) {
        e.disabled = _kilit;
        e.style.opacity = _kilit ? '.75' : '';
      }
    });
  } // öğrenci kartından/bekleyen ödemeden gelince öğrenci ve sınıf değiştirilemez
  odNotCiz();
  openModal('m-odeme');
}
// ── Hastalık (raporlu) hediye ders ── her 4 derslik pakette 1 kez; paket, ödeme tarihinden önceki (ya da o günkü) son derse göre bulunur
export function hastaPaketi(ogId, siId, tarih) {
  // [ilk ders, son ders] ya da null
  const p = [];
  hesaplaOdemeDersTarihleri(ogId, siId).forEach(x => {
    if (x.od.odTip === 'tekders') return;
    for (let i = 0; i < x.tarihler.length; i += 4) p.push(x.tarihler.slice(i, i + 4));
  });
  p.sort((a, b) => a[0].localeCompare(b[0]));
  const g = p.filter(x => x[0] <= tarih);
  const q = g.length ? g[g.length - 1] : null;
  return q ? [q[0], q[q.length - 1]] : null;
}
function hastaDurum(ogId, siId, tarih, haric) {
  // {paket, eski: aynı pakette daha önce verilen}
  const paket = hastaPaketi(ogId, siId, tarih);
  const eski =
    paket &&
    S.odemeler.find(
      o =>
        o.hastalik &&
        o.id !== haric &&
        o.ogrenciId === ogId &&
        o.sinifId === siId &&
        (hastaPaketi(ogId, siId, o.tarih) || [])[0] === paket[0]
    );
  return { paket, eski: eski || null };
}
export function hastaEngel(ogId, siId, tarih, haric) {
  const d = hastaDurum(ogId, siId, tarih, haric);
  if (!d.paket)
    return L3(
      'Bu tarihte başlamış bir paketi yok.',
      'No package has started by this date.',
      'К этой дате нет начатого пакета.'
    );
  if (d.eski)
    return (
      L3(
        'Bu pakette hastalık hakkı kullanıldı: ',
        'Sick allowance already used in this package: ',
        'В этом пакете право по болезни использовано: '
      ) + formatDateUzun(d.eski.tarih)
    );
  return '';
}
export function odHastaCiz() {
  const sat = document.getElementById('od-hasta-satir'),
    h = document.getElementById('od-hasta'),
    hed = document.getElementById('od-hediye');
  if (!sat || !h || !hed) return;
  const siId = document.getElementById('od-sinif').value,
    ogId = document.getElementById('od-ogrenci').value,
    si = S.siniflar.find(x => x.id === siId),
    k = si && (si.kayitlar || []).find(x => x.ogrenciId === ogId);
  const goster = hed.checked && OD_TIP === 'tekders' && (h.checked || (!!k && k.tip === 'paket'));
  sat.style.display = goster ? 'flex' : 'none';
  if (!goster) h.checked = false;
  const ad = document.getElementById('od-th-adet-satir');
  if (ad) ad.style.display = hed.checked && OD_TIP === 'tekders' && !h.checked ? 'flex' : 'none';
  if (h.checked) odThAdetSec(1);
  if (!goster) return;
  const e = hastaEngel(ogId, siId, document.getElementById('od-tarih').value || bugunTarih(), EDIT_ODEME);
  sat.querySelector('b').textContent = L3('Hastalık (Raporlu)', 'Sick (With Report)', 'Болезнь (со справкой)');
  const n = sat.querySelector('small');
  n.textContent =
    e ||
    L3(
      '1 ders. Her 4 derslik pakette bir kez.',
      '1 lesson. Once per 4-lesson package.',
      '1 урок. Один раз за пакет из 4 уроков.'
    );
  n.classList.toggle('od-hasta-yok', !!e);
}
export let OD_HEDIYE_ONCEKI_TUTAR = '';
// Hediyede açıklama zorunlu: etiket 'Açıklama *' olur (hediye ders, hediye dönem, hastalık)
function odNotCiz() {
  const l = document.getElementById('od-not-lbl'),
    n = document.getElementById('od-not');
  if (!l || !n) return;
  const h = !!(document.getElementById('od-hediye') || {}).checked,
    e = h ? L3('Açıklama', 'Reason', 'Причина') + ' <span style="color:var(--accent);">*</span>' : t('lbl_not');
  if (h) l.removeAttribute('data-i18n');
  else l.setAttribute('data-i18n', 'lbl_not');
  if (l.__e !== e) {
    l.__e = e;
    l.innerHTML = e;
  }
  const p = h
    ? L3('Hediye nedenini yazın', 'Write the reason for the gift', 'Напишите причину подарка')
    : L3('Ek not...', 'Extra note...', 'Доп. заметка...');
  if (n.placeholder !== p) n.placeholder = p;
  if (!h) n.classList.remove('eksik-alan');
}
export function odHediyeNotEksik() {
  if (!document.getElementById('od-hediye').checked || document.getElementById('od-not').value.trim()) return false;
  const o = EDIT_ODEME && S.odemeler.find(x => x.id === EDIT_ODEME);
  return !(o && o.hediye && !(o.not || '').trim()); // kuraldan önce açıklamasız girilmiş hediye düzenlenebilir
}
export function odHediyeDegisti() {
  odNotCiz();
  const hc = document.getElementById('od-hediye'),
    tu = document.getElementById('od-tutar');
  if (!hc || !tu) return;
  {
    const ad = document.getElementById('od-th-adet-satir');
    if (ad) ad.style.display = hc.checked && OD_TIP === 'tekders' ? 'flex' : 'none';
  }
  odThAdetSec();
  odHastaCiz();
  if (!hc.checked && tu.disabled === false && tu.style.opacity === '') {
    return;
  }
  if (hc.checked) {
    OD_HEDIYE_ONCEKI_TUTAR = tu.value;
    tu.value = '0';
    tu.disabled = true;
    tu.style.opacity = '.6';
  } else {
    tu.disabled = false;
    tu.style.opacity = '';
    const sn = S.siniflar.find(x => x.id === document.getElementById('od-sinif').value);
    tu.value =
      OD_HEDIYE_ONCEKI_TUTAR && OD_HEDIYE_ONCEKI_TUTAR !== '0' ? OD_HEDIYE_ONCEKI_TUTAR : sn ? sn.paket || '' : '';
  }
}
export function odTutarMetni(od) {
  return od && od.hastalik
    ? '🎁 ' + L3('Hastalık (Raporlu)', 'Sick (With Report)', 'Болезнь (со справкой)')
    : od && od.hediye
      ? '🎁 Hediye'
      : ((od && od.tutar) || 0).toLocaleString(LC()) + ' ₺';
}
export function odSinifChange(skipOgChange) {
  const siId = document.getElementById('od-sinif').value;
  const s = S.siniflar.find(x => x.id === siId);
  const ids = (s?.kayitlar || []).map(k => k.ogrenciId);
  let list = S.ogrenciler.filter(o => ids.includes(o.id) && (o.durum || 'aktif') === 'aktif');
  // Düzenlenen ödemenin öğrencisi bu sınıfta artık kayıtlı değilse (başka sınıfa taşınmış/çıkarılmış/pasif) yine de listede görünsün; yoksa ad boş görünür
  if (EDIT_ODEME && s) {
    const _od = S.odemeler.find(o => o.id === EDIT_ODEME);
    const _og = _od && S.ogrenciler.find(o => o.id === _od.ogrenciId);
    if (_og && _od.sinifId === siId && !list.some(o => o.id === _og.id))
      list = [...list, { ..._og, ad: _og.ad, soyad: (_og.soyad || '') + ' (sınıfta kayıtlı değil)' }];
  }
  const ogSel = document.getElementById('od-ogrenci');
  ogSel.innerHTML = list.length
    ? (OD_BOS && !EDIT_ODEME ? '<option value="">' + t('secin') + '</option>' : '') +
      list.map(o => `<option value="${o.id}">${o.ad} ${o.soyad}</option>`).join('')
    : OD_BOS && !EDIT_ODEME && !s
      ? '<option value="">' + t('secin') + '</option>'
      : '<option value="">Aktif öğrenci yok</option>';
  if (OD_BOS && !EDIT_ODEME) ogSel.value = '';
  if (EDIT_ODEME) {
    const od = S.odemeler.find(o => o.id === EDIT_ODEME);
    if (od && list.some(o => o.id === od.ogrenciId)) ogSel.value = od.ogrenciId;
  }
  if (!EDIT_ODEME && s) document.getElementById('od-tutar').value = s.paket || '';
  {
    const _t = document.getElementById('od-tutar');
    if (_t && _t.value) _t.classList.remove('eksik-alan');
  }
  if (!skipOgChange) odOgrenciChange();
}
function odIlkUyariGuncelle() {
  const e = document.getElementById('od-ilk-uyari');
  if (!e) return;
  const siId = (document.getElementById('od-sinif') || {}).value,
    ogId = (document.getElementById('od-ogrenci') || {}).value;
  let goster = false;
  try {
    if (OD_TIP === 'aylik' && siId && ogId) {
      if (!EDIT_ODEME) goster = !ogSiOd(ogId, siId).length;
      else {
        const o0 = S.odemeler.find(x => x.id === EDIT_ODEME);
        const t0 = (o0 && o0.tarih) || '';
        goster =
          !!o0 &&
          o0.odTip !== 'tekders' &&
          !ogSiOd(ogId, siId).some(x => x.id !== EDIT_ODEME && x.odTip !== 'tekders' && (x.tarih || '') <= t0);
      }
    }
  } catch (x) {}
  e.style.display = goster ? '' : 'none';
}
export function odOgrenciChange() {
  try {
    odHastaCiz();
  } catch (e) {}
  const siId = document.getElementById('od-sinif').value,
    ogId = document.getElementById('od-ogrenci').value;
  odIlkUyariGuncelle();
  if (ogId && siId) buildAyGrid(ogId, siId, EDIT_ODEME);
  else document.getElementById('od-ay-grid').innerHTML = '';
}
export let OD_TIP = 'aylik';
export function setOdTip(tip) {
  OD_TIP = tip;
  odIlkUyariGuncelle();
  // Seg butonları
  document.getElementById('od-tip-aylik').className = 'seg-btn' + (tip === 'aylik' ? ' active' : '');
  document.getElementById('od-tip-tekders').className = 'seg-btn' + (tip === 'tekders' ? ' active' : '');
  // Ay grid göster/gizle
  const ayAlan = document.getElementById('od-ay-alan');
  if (ayAlan) ayAlan.style.display = tip === 'aylik' ? '' : 'none';
  {
    const hs = document.getElementById('od-hediye-satir');
    if (hs) hs.style.display = 'flex';
    const hy = document.getElementById('od-hediye-yazi');
    if (hy)
      hy.textContent =
        tip === 'aylik' ? 'Hediye dönem (ücretsiz, tutar 0)' : 'Hediye ders (1–3 ders, ücretsiz, tutar 0)';
    const hc = document.getElementById('od-hediye');
    if (hc && hc.checked) {
      hc.checked = false;
    }
    odHediyeDegisti();
  }
  // Tek ders seçilince OD_AYLAR'ı temizle
  if (tip === 'tekders') OD_AYLAR = [];
  else if (!EDIT_ODEME && !OD_AYLAR.length) {
    const o = (document.getElementById('od-ogrenci') || {}).value,
      x = (document.getElementById('od-sinif') || {}).value;
    if (o && x) buildAyGrid(o, x, null);
  }
  // Label güncelle
  const label = document.querySelector('#od-ay-alan label');
  if (label && tip === 'aylik') label.innerHTML = 'Kapsanan Aylar <span style="color:var(--accent);">*</span>';
}

// Başka modüllerden değiştirilebilen değerler
export function ata_OG_AD_TERS(v) {
  return (OG_AD_TERS = v);
}
export function ata_OG_CINSIYET(v) {
  return (OG_CINSIYET = v);
}
export function ata_OG_FILTER(v) {
  return (OG_FILTER = v);
}
export function ata_OG_GRUPLU(v) {
  return (OG_GRUPLU = v);
}
export function ata_OG_SIRALAMA(v) {
  return (OG_SIRALAMA = v);
}
