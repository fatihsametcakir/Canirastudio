import { ekraniCiz } from '../cekirdek/cizim.js';
import { S } from '../cekirdek/durum.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { db } from '../cekirdek/veritabani.js';
import { L3, LANG, LC, t } from '../dil/ceviri.js';
import {
  EG_BEKLEYEN,
  ata_EG_BEKLEYEN,
  egDonemKisiTutar,
  egKapaliBorcMu,
  egOdemeAnahtar,
  egOdemeBekleyenler,
  egOdemeYapildiMi,
  egTutarFarklari
} from '../hesap/egitmen-odemesi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { openModal } from '../ortak/pencere.js';
import {
  GIDER_AYARLARI,
  GIDER_AYARLARI_YUKLENDI,
  giderAyarlariTazele,
  giderDocId,
  giderAlanYaz
} from '../parametre/gider-verisi.js';
import { waHtmlEsc } from '../ortak/metin.js';
import { GIDER_AY } from './gider-ayi.js';

export function egFarkMetin(f) {
  /** @param {number} n */
  const tl = n => Math.abs(n).toLocaleString(LC()) + ' ₺';
  return (
    t('eg_fark_baslik') +
    ': ' +
    t('eg_odenen') +
    ' ' +
    tl(f.odenen) +
    ' → ' +
    t('eg_simdi') +
    ' ' +
    tl(f.simdi) +
    '. ' +
    t(f.fark < 0 ? 'eg_fark_fazla' : 'eg_fark_eksik').replace('{n}', tl(f.fark))
  );
}
/** @param {string} k */
export async function egTutarOnayla(k) {
  const f = egTutarFarklari().find(x => x.k === k);
  if (!f) return;
  const eski = GIDER_AYARLARI.egOdemeTutarlari || {},
    yeni = Object.assign({}, eski);
  yeni[k] = f.simdi;
  giderAlanYaz({ egOdemeTutarlari: yeni });
  try {
    ekraniCiz('gider-raporu');
  } catch (e) {}
  try {
    await db.collection('ayarlar').doc(giderDocId()).update({ egOdemeTutarlari: yeni });
  } catch (e) {
    giderAlanYaz({ egOdemeTutarlari: eski });
    try {
      ekraniCiz('gider-raporu');
    } catch (e2) {}
    showToast('Kaydedilemedi, tekrar deneyin');
  }
}
// Sınıf Detayları kartındaki uyarıya basınca: ödenmemiş eğitmen ücretleri, sınıf gruplu
/** @param {Event} [ev] */
export function egBekleyenPopupAc(ev) {
  if (ev) {
    ev.stopPropagation();
    ev.preventDefault();
  }
  try {
    ata_EG_BEKLEYEN(egOdemeBekleyenler());
  } catch (e) {}
  const L =
    LANG === 'en'
      ? {
          b: 'Unpaid instructor fees',
          d: 'Period',
          gun: 'days overdue',
          bugun: 'Payment day is today',
          top: 'Total',
          yok: 'No unpaid instructor fees'
        }
      : LANG === 'ru'
        ? {
            b: 'Неоплаченные выплаты преподавателям',
            d: 'Период',
            gun: 'дн. просрочки',
            bugun: 'День оплаты сегодня',
            top: 'Итого',
            yok: 'Нет неоплаченных выплат'
          }
        : {
            b: 'Ödenmemiş eğitmen ücretleri',
            d: 'Dönem',
            gun: 'gün gecikmiş',
            bugun: 'Ödeme günü bugün',
            top: 'Toplam',
            yok: 'Ödenmemiş eğitmen ücreti yok'
          };
  document.getElementById('eg-pp-baslik').textContent = L.b;
  /** @param {Date} d */
  const fm = d => new Date(d).toLocaleDateString(LC(), { day: 'numeric', month: 'long' });
  const bg = new Date(bugunTarih() + 'T00:00:00');
  const gruplar = {};
  let toplam = 0;
  EG_BEKLEYEN.forEach(x => {
    const k = x.kisiler.filter(q => !q.odendi);
    if (!k.length) return;
    (gruplar[x.siId] = gruplar[x.siId] || { ad: x.siAd, satirlar: [] }).satirlar.push({ x, k });
  });
  const ids = Object.keys(gruplar).sort((a, b) => gruplar[a].ad.localeCompare(gruplar[b].ad, 'tr'));
  let h = '';
  ids.forEach(id => {
    const g = gruplar[id];
    g.satirlar.sort((a, b) => a.x.idx - b.x.idx);
    let gt = 0;
    g.satirlar.forEach(
      (/** @type {{ k: { ad: string, egId: string, odendi: boolean, tutar: number }[], x: EgitmenBekleyen }} */ r) =>
        r.k.forEach((/** @type {{ ad: string, egId: string, odendi: boolean, tutar: number }} */ q) => {
          gt += Number(q.tutar) || 0;
        })
    );
    toplam += gt;
    h +=
      '<div class="eg-pp-grup"><div class="eg-pp-bas"><span class="eg-pp-ad">' +
      waHtmlEsc(g.ad) +
      '</span><span class="eg-pp-top">' +
      Math.round(gt).toLocaleString(LC()) +
      ' ₺</span></div>';
    g.satirlar.forEach(
      (/** @type {{ k: { ad: string, egId: string, odendi: boolean, tutar: number }[], x: EgitmenBekleyen }} */ r) => {
        const od = new Date(r.x.bitis);
        od.setHours(0, 0, 0, 0);
        od.setDate(od.getDate() + 1);
        const gec = Math.round((bg - od) / 86400000);
        h +=
          '<div class="eg-pp-donem"><div class="eg-pp-dbas"><span>' +
          L.d +
          ' ' +
          (r.x.idx + 1) +
          ' · ' +
          fm(r.x.bas) +
          ' – ' +
          fm(r.x.bitis) +
          '</span><span class="eg-pp-gec">' +
          (gec > 0 ? gec + ' ' + L.gun : L.bugun) +
          '</span></div>';
        r.k.forEach((/** @type {{ ad: string, egId: string, odendi: boolean, tutar: number }} */ q) => {
          h +=
            '<div class="eg-pp-kisi"><span>' +
            waHtmlEsc(q.ad) +
            '</span><b>' +
            Math.round(Number(q.tutar) || 0).toLocaleString(LC()) +
            ' ₺</b>' +
            (egKapaliBorcMu(S.siniflar.find(z => z.id === r.x.siId) || /** @type {Sinif} */ ({}))
              ? '<button class="btn btn-green btn-sm" style="flex:none;margin-left:8px;" onclick="egOdemeIsaretle(\'' +
                r.x.siId +
                "'," +
                r.x.idx +
                ",'" +
                q.egId +
                '\',true).then(()=>egBekleyenPopupAc())">✓ ' +
                L3('Ödendi', 'Paid', 'Оплачено') +
                '</button>'
              : '') +
            '</div>';
        });
        h += '</div>';
      }
    );
    h += '</div>';
  });
  document.getElementById('eg-pp-icerik').innerHTML = ids.length
    ? '<div class="eg-pp-genel"><span>' +
      L.top +
      '</span><b>' +
      Math.round(toplam).toLocaleString(LC()) +
      ' ₺</b></div>' +
      h
    : '<div class="empty"><div class="empty-text">' + L.yok + '</div></div>';
  openModal('m-eg-bekleyen');
}
export function egBildirimGuncelle() {
  try {
    if (!GIDER_AYARLARI_YUKLENDI) {
      if (!(/** @type {any} */ (egBildirimGuncelle)._bekliyor)) {
        /** @type {any} */ (egBildirimGuncelle)._bekliyor = true;
        giderAyarlariTazele()
          .then(() => {
            /** @type {any} */ (egBildirimGuncelle)._bekliyor = false;
            if (GIDER_AYARLARI_YUKLENDI) egBildirimGuncelle();
          })
          .catch(() => {
            /** @type {any} */ (egBildirimGuncelle)._bekliyor = false;
          });
      }
      return;
    }
    ata_EG_BEKLEYEN(egOdemeBekleyenler());
  } catch (e) {
    ata_EG_BEKLEYEN([]);
  }
  const n = EG_BEKLEYEN.length;
  document.querySelectorAll('.nav-item.c-gg').forEach(b => b.classList.toggle('eg-uyari', n > 0));
  document.querySelectorAll('.gg-card.gg-sinif').forEach(b => {
    b.classList.toggle('eg-uyari', n > 0);
    const r = b.querySelector('.eg-rozet');
    if (r) r.textContent = n > 0 ? '!' : '';
    let g = b.querySelector('.eg-gecikme');
    if (!g) {
      const alt = b.querySelector('.eg-alt');
      if (!alt) return;
      g = document.createElement('div');
      g.className = 'eg-gecikme';
      g.style.cssText = 'margin-top:2px;font-size:11.5px;font-weight:600;line-height:1.3;color:#e11d2e;';
      alt.insertAdjacentElement('afterend', g);
    }
    if (!(n > 0)) {
      g.style.display = 'none';
      g.textContent = '';
      return;
    }
    const bg = new Date(bugunTarih() + 'T00:00:00');
    let enEski = 0;
    EG_BEKLEYEN.forEach(x => {
      const od = new Date(x.bitis);
      od.setHours(0, 0, 0, 0);
      od.setDate(od.getDate() + 1);
      enEski = Math.max(enEski, Math.round((bg - od) / 86400000));
    });
    g.style.display = 'block';
    g.textContent = enEski > 0 ? t('eg_en_eski').replace('{n}', enEski) : t('eg_odeme_bugun');
  });
}
/** @param {string} siId @param {string} egId @param {number} idx @param {unknown} yapildi */
export async function egOdemeIsaretle(siId, idx, egId, yapildi) {
  const eski = GIDER_AYARLARI.egOdemeler || {};
  const yeni = Object.assign({}, eski);
  const k = egOdemeAnahtar(siId, idx, egId);
  const eskiT = GIDER_AYARLARI.egOdemeTutarlari || {},
    yeniT = Object.assign({}, eskiT);
  if (yapildi) {
    yeni[k] = Date.now();
    const _tt = egDonemKisiTutar(siId, idx, egId);
    if (_tt !== null) yeniT[k] = Math.round(_tt);
  } else {
    delete yeni[k];
    delete yeniT[k];
  }
  giderAlanYaz({ egOdemeler: yeni, egOdemeTutarlari: yeniT });
  egBildirimGuncelle();
  try {
    ekraniCiz('gider-raporu');
  } catch (e) {}
  try {
    await db.collection('ayarlar').doc(giderDocId()).update({ egOdemeler: yeni, egOdemeTutarlari: yeniT });
  } catch (e) {
    giderAlanYaz({ egOdemeler: eski, egOdemeTutarlari: eskiT });
    egBildirimGuncelle();
    try {
      ekraniCiz('gider-raporu');
    } catch (e2) {}
    showToast('Kaydedilemedi, tekrar deneyin');
  }
}
// Dönem satırındaki (eğitmen payı) yanıp sönme + tik: yalnızca ödemesi bekleyen dönem için
/** @param {EgitmenBekleyen} b */
export function egBekleyenAyKey(b) {
  const d = new Date(b.bitis);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 1);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}
// Ok hep BİR ay gider; '!' işareti, o yönde ödenmemiş eğitmen tutarı olan aya varana kadar kalır (Fatih 28 Aralık)
/** @param {string} yon @param {string} adimAy */
export function egYolDugme(yon, adimAy) {
  const anahtarlar = [...new Set(EG_BEKLEYEN.filter(b => b.kisiler.some(k => !k.odendi)).map(egBekleyenAyKey))].sort();
  const hedef = yon === 'geri' ? anahtarlar.filter(k => k < GIDER_AY).pop() : anahtarlar.find(k => k > GIDER_AY);
  const sembol = yon === 'geri' ? '‹' : '›';
  if (!hedef) return `<button class="btn btn-ghost btn-sm" onclick="giderAyDegis('${adimAy}')">${sembol}</button>`;
  const [y, m] = hedef.split('-').map(Number);
  const ad = new Date(y, m - 1, 1).toLocaleDateString(LC(), { month: 'long', year: 'numeric' });
  return `<button class="btn btn-ghost btn-sm eg-yol" title="${ad}: ödenmemiş eğitmen tutarı var" aria-label="${ad}: ödenmemiş eğitmen tutarı var" onclick="giderAyDegis('${adimAy}')">${sembol}</button>`;
}
/** @param {string} siId */
export function egOdenmemisToplam(siId) {
  return EG_BEKLEYEN.filter(b => b.siId === siId && egBekleyenAyKey(b) === GIDER_AY).reduce(
    (t, b) => t + b.kisiler.filter(k => !k.odendi).reduce((x, k) => x + k.tutar, 0),
    0
  );
}
/** @param {string} siId */
export function egOdenmemisEtiket(siId) {
  const n = egOdenmemisToplam(siId);
  if (!(n > 0)) return '';
  return `<div class="eg-odenmemis"><span class="eg-donem-unlem2">!</span><span class="tek-satir-sigdir" style="flex:1;min-width:0;">(Ödenmemiş eğitmen tutarı: ${n.toLocaleString(LC())} ₺)</span></div>`;
}
/** @param {string} siId @param {number} idx @param {string} egId @param {Date} bitis */
function egSatirDurum(siId, idx, egId, bitis) {
  if (egOdemeYapildiMi(siId, idx, egId)) return 'odendi';
  const bugun = new Date(bugunTarih() + 'T00:00:00');
  if (!bitis || bitis >= bugun) return ''; // dönem henüz bitmedi
  const bek = EG_BEKLEYEN.some(x => x.siId === siId && x.idx === idx && x.kisiler.some(k => k.egId === egId));
  return bek ? 'bekliyor' : 'gecmis';
}
/** @param {string} siId @param {number} idx @param {string} egId @param {Date} bitis @param {number} tutar */
export function egSatirSinif(siId, idx, egId, bitis, tutar) {
  if (!(tutar > 0)) return '';
  const d = egSatirDurum(siId, idx, egId, bitis);
  return d === 'bekliyor' ? ' eg-satir-yan' : d === 'odendi' ? ' eg-satir-ok' : '';
}
/** @param {string} siId @param {number} idx @param {string} egId @param {Date} bitis @param {number} tutar */
export function egSatirTik(siId, idx, egId, bitis, tutar) {
  if (!(tutar > 0)) return '';
  const d = egSatirDurum(siId, idx, egId, bitis);
  if (!d) return '';
  return `<button class="eg-tik eg-tik-kucuk${d === 'odendi' ? ' on' : ''}" onclick="event.stopPropagation();egOdemeIsaretle('${siId}',${idx},'${egId}',${d !== 'odendi'})" aria-label="Ödendi">✓</button>`;
}

export function baslat() {
  document.addEventListener('keydown', function (e) {
    if (
      (e.key === 'Enter' || e.key === ' ') &&
      e.target &&
      e.target.classList &&
      e.target.classList.contains('eg-uyari-alan')
    )
      egBekleyenPopupAc(e);
  });
}
