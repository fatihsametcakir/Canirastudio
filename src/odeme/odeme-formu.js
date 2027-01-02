import { EDIT_ODEME, S, ata_EDIT_ODEME } from '../cekirdek/durum.js';
import { eksikTemizle } from '../ortak/form-denetimi.js';
import { ata_OD_HEDIYE_ONCEKI_TUTAR, odHastaCiz, odHediyeDegisti, odNotCiz } from './hediye-odeme.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { buildAyGrid } from './donem-secimi.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { openModal } from '../ortak/pencere.js';
import { ogSiOd } from '../hesap/sinif-donemleri.js';
import { OD_AYLAR, OD_TIP, ata_OD_AYLAR, ata_OD_TIP } from './form-durumu.js';

export let OG_CINSIYET = 'hepsi',
  OG_FILTER = 'aktif',
  OG_GRUPLU = true,
  OG_SIRALAMA = 'ad',
  OG_AD_TERS = false,
  ODEME_TAB = 'odemeler';
export let OD_BOS = false;
/** @param {string} [preOg] @param {string} [preSi] @param {string} [editId] */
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
    ata_OD_HEDIYE_ONCEKI_TUTAR('');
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
/** @param {Odeme} od */
export function odTutarMetni(od) {
  return od && od.hastalik
    ? '🎁 ' + L3('Hastalık (Raporlu)', 'Sick (With Report)', 'Болезнь (со справкой)')
    : od && od.hediye
      ? '🎁 Hediye'
      : ((od && od.tutar) || 0).toLocaleString(LC()) + ' ₺';
}
/** @param {boolean} [skipOgChange] */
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
/** @param {string} tip */
export function setOdTip(tip) {
  ata_OD_TIP(tip);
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
  if (tip === 'tekders') ata_OD_AYLAR([]);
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
/** @param {boolean} v */
export function ata_OG_AD_TERS(v) {
  return (OG_AD_TERS = v);
}
/** @param {string} v */
export function ata_OG_CINSIYET(v) {
  return (OG_CINSIYET = v);
}
/** @param {string} v */
export function ata_OG_FILTER(v) {
  return (OG_FILTER = v);
}
/** @param {boolean} v */
export function ata_OG_GRUPLU(v) {
  return (OG_GRUPLU = v);
}
/** @param {string} v */
export function ata_OG_SIRALAMA(v) {
  return (OG_SIRALAMA = v);
}

/** @param {boolean} on */
export function odSaltOkunur(on) {
  const m = document.getElementById('m-odeme');
  if (!m) return;
  m.classList.toggle('od-salt-okunur', !!on);
  const kayit = document.getElementById('btn-save-od'),
    sil = document.getElementById('od-edit-sil-row'),
    iptal = m.querySelector('.form-actions .btn-ghost');
  if (on) {
    m.querySelectorAll('input,select,textarea').forEach(e => {
      e.disabled = true;
    });
    if (kayit) kayit.style.display = 'none';
    if (sil) sil.style.display = 'none';
    if (iptal) iptal.textContent = 'Kapat';
    const bs = document.getElementById('m-odeme-title');
    if (bs) bs.textContent = 'Ödeme Detayı';
  } else {
    if (kayit) kayit.style.display = '';
    if (iptal) iptal.textContent = t('btn_iptal');
  }
}
