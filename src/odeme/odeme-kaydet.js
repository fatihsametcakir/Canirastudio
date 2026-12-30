import { odEtkiMetin, odemeEtki } from './odeme-etkisi.js';
import { hastaEngel, odHediyeNotEksik } from './hediye-odeme.js';
import { EDIT_ODEME, S } from '../cekirdek/durum.js';
import { kayitEkle } from '../cekirdek/havuz.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3, t } from '../dil/ceviri.js';
import { manuelKuralEkle, ogDonemNo } from '../hesap/ogrenci-donemleri.js';
import { ogSiOd } from '../hesap/sinif-donemleri.js';
import { onayFarklar, onayGonderildiPopup, onayOdemeOzet } from '../onay/onay-talebi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { eksikGoster, eksikTemizle } from '../ortak/form-denetimi.js';
import { closeModal, confirm_ } from '../ortak/pencere.js';
import { renderAll, setSyncing } from '../cekirdek/cizim.js';
import { OD_AYLAR, OD_ESKI_AYLAR, OD_TIP } from './form-durumu.js';
import { cakismaTelafiUygula, odemeFormVeri } from './form-verisi.js';
import { onayAciklama, onayBaslik } from '../onay/onay-durumu.js';
import { onayTalepGonder } from './odeme-onayi.js';
import { ogrenciOlayEkle } from '../ogrenci/olay-kaydi.js';

export async function saveOdeme() {
  const siId = document.getElementById('od-sinif').value,
    ogId = document.getElementById('od-ogrenci').value,
    tutar = parseFloat(document.getElementById('od-tutar').value);
  {
    const eksik = [];
    if (!siId) eksik.push('od-sinif');
    if (!ogId) eksik.push('od-ogrenci');
    if (!tutar && !(document.getElementById('od-hediye') || {}).checked) eksik.push('od-tutar');
    if (OD_TIP === 'aylik' && !OD_AYLAR.length && !OD_ESKI_AYLAR.length && siId && ogId) eksik.push('od-ay-grid');
    if (odHediyeNotEksik()) eksik.push('od-not');
    if (eksik.length) {
      eksikGoster(
        'm-odeme',
        eksik,
        eksik.join() === 'od-not'
          ? L3('Hediye için açıklama yazın', 'Write a reason for the gift', 'Напишите причину подарка')
          : undefined
      );
      return;
    }
    eksikTemizle('m-odeme');
    if (document.getElementById('od-hasta').checked && OD_TIP === 'tekders') {
      const _he = hastaEngel(ogId, siId, document.getElementById('od-tarih').value || bugunTarih(), EDIT_ODEME);
      if (_he) {
        showToast(_he, 'error');
        return;
      }
    }
    // Aynı dönem, aynı öğrencinin başka bir ödemesinde zaten varsa kaydetmeyi engelle (çift ödeme)
    if (OD_TIP === 'aylik' && siId && ogId) {
      const baska = new Set();
      ogSiOd(ogId, siId).forEach(o => {
        if (o.id === EDIT_ODEME) return;
        (o.aylar || []).filter(a => /^d\d+$/.test(a)).forEach(a => baska.add(a));
      });
      const cakis = OD_AYLAR.filter(a => baska.has(a));
      if (cakis.length) {
        showToast(
          cakis.map(a => ogDonemNo(a, ogId, siId)).join(', ') +
            ' başka bir ödemede zaten yazılı. Önce o ödemeyi düzelt ya da sil.',
          'error'
        );
        return;
      }
    }
  }
  // Güvenlik: bir ödeme düzenlenirken öğrenci beklenmedik şekilde değişmişse
  // (örn. sınıf değiştirilirken listenin sessizce başka birine kayması gibi
  // eski bir hata bir daha yaşanırsa) kaydetmeden önce açıkça sorulur.
  if (EDIT_ODEME) {
    const orijinal = S.odemeler.find(o => o.id === EDIT_ODEME);
    if (!orijinal) {
      showToast('Ödeme bulunamadı.', 'error');
      return;
    }
    if (!onayFarklar(orijinal, odemeFormVeri(siId, ogId, tutar)).length) {
      showToast(t('onay_degisiklik_yok'), 'error');
      return;
    }
    let uyari = '';
    if (orijinal.ogrenciId !== ogId) {
      const eskiOg = S.ogrenciler.find(o => o.id === orijinal.ogrenciId);
      const yeniOg = S.ogrenciler.find(o => o.id === ogId);
      uyari = `Bu ödeme "${eskiOg ? eskiOg.ad + ' ' + (eskiOg.soyad || '') : '?'}" için kayıtlıydı, şimdi "${yeniOg ? yeniOg.ad + ' ' + (yeniOg.soyad || '') : '?'}" için kaydedilecek.\n\n`;
    }
    // Düzenleme doğrudan uygulanmaz: başka bir yöneticinin onayına gider
    const _etki = odEtkiMetin(odemeEtki(orijinal, odemeFormVeri(siId, ogId, tutar)));
    if (_etki)
      uyari +=
        L3('Kalan ders: ', 'Lessons left: ', 'Осталось уроков: ') + (_etki.includes('\n') ? '\n' : '') + _etki + '\n\n';
    confirm_(
      _etki
        ? L3('Ders Sayısı Değişecek', 'Lesson Count Will Change', 'Число уроков изменится')
        : onayBaslik('odeme_duzenle'),
      uyari + onayAciklama('odeme_duzenle', 'onay_duzenle_desc'),
      () => saveOdemeDevam(siId, ogId, tutar)
    );
    return;
  }
  saveOdemeDevam(siId, ogId, tutar);
}
/** @param {string} siId @param {string} ogId @param {number} tutar */
export async function saveOdemeDevam(siId, ogId, tutar) {
  const btn = document.getElementById('btn-save-od');
  btn.disabled = true;
  setSyncing(true);
  // Yeni dönem seçildiyse eski (takvim-ayı formatındaki) kayıt tamamen bırakılır —
  // ikisi üst üste eklenip ders sayısını yanlışlıkla ikiye katlamasın diye.
  // Kullanıcı ızgaraya hiç dokunmadıysa eski kayıt aynen korunur.
  const data = odemeFormVeri(siId, ogId, tutar);
  try {
    let result;
    if (EDIT_ODEME) {
      const orijinal = S.odemeler.find(o => o.id === EDIT_ODEME);
      if (orijinal && cakismaTelafiUygula(orijinal, data))
        showToast('Çakışma düzeltildi, kalan ders hakkı aynı tutuldu', 'success');
      const gonderildi = orijinal && (await onayTalepGonder('odeme_duzenle', orijinal, data));
      if (gonderildi) {
        closeModal('m-odeme');
        onayGonderildiPopup();
      }
      btn.disabled = false;
      setSyncing(false);
      return;
    } else {
      manuelKuralEkle(/** @type {Odeme} */ (data));
      result = await db.collection('odemeler').add(data);
      kayitEkle('odemeler', { .../** @type {Odeme} */ (data), id: result.id });
      const _si = S.siniflar.find(x => x.id === siId);
      ogrenciOlayEkle(ogId, siId, _si ? _si.ad : null, 'odeme_eklendi', null, null, {
        ozet: onayOdemeOzet(data),
        odemeTarih: data.tarih || null,
        odemeId: result.id
      });
    }
    closeModal('m-odeme');
    renderAll();
    showToast('Ödeme kaydedildi ✓', 'success');
    _poll('odemeler');
  } catch (e) {
    showToast('Kayıt başarısız: ' + e.message, 'error');
  }
  btn.disabled = false;
  setSyncing(false);
}
