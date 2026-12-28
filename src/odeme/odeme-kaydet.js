import { EDIT_ODEME, S } from '../cekirdek/durum.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3, t } from '../dil/ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { hesaplaOdemeDersTarihleri } from '../hesap/odeme-ders-tarihleri.js';
import { ogDonemNo } from '../hesap/ogrenci-donemleri.js';
import { ogSiOd } from '../hesap/sinif-donemleri.js';
import { odEtkiMetin, odemeEtki } from './odeme-etkisi.js';
import { OD_AYLAR, OD_ESKI_AYLAR, OD_TIP, hastaEngel, odHediyeNotEksik } from './odeme-formu.js';
import { ogrenciOlayEkle } from '../ogrenci/ogrenci-gecmisi.js';
import { onayAciklama, onayBaslik } from '../onay/onay-ayarlari.js';
import { onayFarklar, onayGonderildiPopup, onayOdemeOzet, onayTalepGonder } from '../onay/onay-talebi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { eksikGoster, eksikTemizle } from '../ortak/form-denetimi.js';
import { closeModal, confirm_ } from '../ortak/pencere.js';
import { renderAll, setSyncing } from '../uygulama/veri-akisi.js';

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
export function odemeFormVeri(siId, ogId, tutar) {
  const kaydedilecekAylar = OD_AYLAR.length ? OD_AYLAR : OD_ESKI_AYLAR;
  const _hed = !!(document.getElementById('od-hediye') || {}).checked;
  return {
    ...(_hed && OD_TIP === 'tekders'
      ? { dersSayisiOzel: parseInt((document.getElementById('od-th-adet') || {}).value, 10) || 1 }
      : {}),
    ...(_hed && OD_TIP === 'tekders' && document.getElementById('od-hasta').checked
      ? { hastalik: true, dersSayisiOzel: 1 }
      : EDIT_ODEME && (S.odemeler.find(o => o.id === EDIT_ODEME) || {}).hastalik
        ? { hastalik: false }
        : {}),
    ogrenciId: ogId,
    sinifId: siId,
    tutar: _hed ? 0 : tutar,
    hediye: _hed,
    tarih: document.getElementById('od-tarih').value,
    yontem: document.getElementById('od-yontem').value,
    odTip: OD_TIP,
    aylar: OD_TIP === 'aylik' ? kaydedilecekAylar : [],
    not: document.getElementById('od-not').value,
    olusturma: EDIT_ODEME ? S.odemeler.find(o => o.id === EDIT_ODEME)?.olusturma || Date.now() : Date.now(),
    tip: 'grup',
    zincirDevam: true,
    sinir4: true
  }; // yeni girilen VE kullanıcının elle düzenleyip kaydettiği ödemeler yeni zincir kuralına geçer (düzenlenmeyen eski ödemeler değişmez)
}
// Çakışmalı (ilk dersi önceki paketin son dersiyle aynı güne düşen) ESKİ bir ödeme elle düzenlenirken: yeni zincir kuralı kayıp dersi
// geri verirdi (hak +1). Kullanıcı "kalan hak değişmesin" dediği için o ödemenin ders sayısı 1 düşürülür (dersSayisiOzel);
// böylece paket aynı günde biter ve kalan hak aynı kalır. Çakışması olmayan ödemelere dokunulmaz.
export function cakismaTelafiUygula(orijinal, data) {
  try {
    if (!orijinal || orijinal.zincirDevam || data.ogrenciId !== orijinal.ogrenciId || data.sinifId !== orijinal.sinifId)
      return false;
    const og = orijinal.ogrenciId,
      si = orijinal.sinifId;
    const dg = hesaplaOdemeDersTarihleri(og, si, false);
    const i = dg.findIndex(x => x.od && x.od.id === orijinal.id);
    if (i < 1) return false;
    const a = dg[i - 1].tarihler,
      b = dg[i].tarihler;
    if (!(a && a.length && b && b.length && a[a.length - 1] === b[0])) return false;
    const h0 = hesaplaKayit(og, si);
    if (!h0) return false;
    const yedek = S.odemeler;
    const dene = ozel => {
      S.odemeler = yedek.map(o =>
        o.id === orijinal.id ? { ...o, ...data, ...(ozel != null ? { dersSayisiOzel: ozel } : {}) } : o
      );
      try {
        return hesaplaKayit(og, si);
      } finally {
        S.odemeler = yedek;
      }
    };
    const h1 = dene(null);
    if (!h1 || h1.hak === h0.hak) return false;
    const h2 = dene(b.length - 1);
    if (h2 && h2.hak === h0.hak && h2.bitisTarih === h0.bitisTarih) {
      data.dersSayisiOzel = b.length - 1;
      return true;
    }
    return false;
  } catch (e) {
    return false;
  }
}
export function manuelKuralEkle(data) {
  const si = S.siniflar.find(x => x.id === data.sinifId),
    k = si && (si.kayitlar || []).find(x => x.ogrenciId === data.ogrenciId);
  const h = k ? hesaplaKayit(data.ogrenciId, data.sinifId) : null;
  data.manuelKural = Date.now();
  data.manuelHavuz = Math.max(0, ((k && k.manuelHak) || 0) - ((h && h.manuelKul) || 0));
  return data;
}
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
      manuelKuralEkle(data);
      result = await db.collection('odemeler').add(data);
      S.odemeler.push({ ...data, id: result.id });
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
