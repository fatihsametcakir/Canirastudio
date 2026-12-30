import { ogOzelPaketAktifeAl, ogSadeceOzelIsaretle } from '../ogrenci/ozel-ders-kapsami.js';
import { CUR_OZEL_OG, S, ata_CUR_OZEL_OG } from '../cekirdek/durum.js';
import { bugunTarih, formatDate } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3, t } from '../dil/ceviri.js';
import { ozelPaketAktifMi, ozelPaketTazele } from '../hesap/ozel-ders.js';
import { ogrenciOlayEkle } from '../ogrenci/ogrenci-gecmisi.js';
import { ONAY_ISLEM, OnayGecersiz } from '../onay/onay-islemleri.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { closeModal, openModal } from '../ortak/pencere.js';
import { ozelPaketDuzenIzi, ozelPaketFarklar } from './paket-duzenleme-izi.js';
import { ooYeniId } from './paket-odemesi.js';
import { ozelSaatIz } from './saat-hareketleri.js';
import { ozelIadeUygula } from './saat-islemleri.js';
import { setSyncing } from '../uygulama/veri-akisi.js';
import { egSecilir } from '../yonetim/egitmenler.js';

/** @type {string | null} */
export let EDIT_OZEL_PAKET = null;
// Biten pakette saat düşme/ekleme ve düzenleme yok (ödemeler ve hareketler açık kalır)
/** @param {OzelPaket | undefined} p */
export function ozelPaketBittiEngel(p) {
  if (!p || ozelPaketAktifMi(p)) return false;
  showToast(
    L3(
      'Biten pakette saat ve bilgiler değiştirilemez.',
      'A finished package cannot be changed.',
      'Завершённый пакет изменить нельзя.'
    ),
    'error'
  );
  return true;
}
/** @param {string} ogId @param {string} [paketId] */
export function openOzelPaketModal(ogId, paketId) {
  if (paketId && ozelPaketBittiEngel(S.ozelPaketler.find(x => x.id === paketId))) return;
  ata_CUR_OZEL_OG(ogId);
  EDIT_OZEL_PAKET = paketId || null;
  let secili = [];
  if (paketId) {
    const p = S.ozelPaketler.find(x => x.id === paketId);
    if (!p) return;
    document.getElementById('op-toplam').value = p.toplamSaat;
    document.getElementById('op-yapilan-wrap').style.display = 'block';
    document.getElementById('op-yapilan').value = p.yapilanSaat || 0;
    document.getElementById('op-yapilan').dataset.orig = String(p.yapilanSaat || 0);
    document.getElementById('op-tutar').value = p.tutar;
    document.getElementById('op-tarih').value = p.tarih || bugunTarih();
    document.getElementById('op-yontem').value = p.yontem || 'nakit';
    // Parçalı ödeme kaydı olan pakette tarih/tutar "Ödemeler" ekranından yönetilir
    const parcali = Array.isArray(p.odemeler);
    document.getElementById('op-odenen-wrap').style.display = 'none';
    document.getElementById('op-tarih-wrap').style.display = parcali ? 'none' : '';
    document.getElementById('op-yontem-wrap').style.display = parcali ? 'none' : '';
    document.getElementById('op-odeme-notu').style.display = parcali ? 'block' : 'none';
    document.getElementById('op-not').value = p.not || '';
    secili = p.egitmenIds || [];
    document.getElementById('m-ozel-paket-title').textContent = t('paketi_duzenle');
  } else {
    ['op-toplam', 'op-tutar', 'op-not', 'op-odenen'].forEach(i => (document.getElementById(i).value = ''));
    document.getElementById('op-toplam').value = '10'; // varsayılan 10 ders; istenirse değiştirilir
    document.getElementById('op-odenen-wrap').style.display = '';
    document.getElementById('op-tarih-wrap').style.display = '';
    document.getElementById('op-yontem-wrap').style.display = '';
    document.getElementById('op-odeme-notu').style.display = 'none';
    document.getElementById('op-yapilan-wrap').style.display = 'none';
    document.getElementById('op-tarih').value = bugunTarih();
    document.getElementById('op-yontem').value = 'nakit';
    document.getElementById('m-ozel-paket-title').textContent = t('yeni_paket');
  }
  const egListEl = document.getElementById('op-egitmen-list');
  egListEl.innerHTML = S.egitmenler.length
    ? egSecilir(secili)
        .map(
          e =>
            `<label class="eg-check-row"><input type="checkbox" class="op-egitmen-cb" value="${e.id}" ${secili.includes(e.id) ? 'checked' : ''}/> ${e.ad}${e.basEgitmen ? ' ⭐' : ''}</label>`
        )
        .join('')
    : '<div style="font-size:12px;color:var(--text3);">Henüz eğitmen eklenmedi.</div>';
  egListEl.querySelectorAll('.op-egitmen-cb').forEach(c => c.addEventListener('change', opKaydetKontrol));
  openModal('m-ozel-paket');
  opKaydetKontrol();
}
// Yeni paket: saat, tutar, ilk alınan ödeme, ödeme tarihi ve en az bir eğitmen girilmeden kaydedilemez.
function opEksikAlan() {
  const yeni = !EDIT_OZEL_PAKET;
  const toplam = parseFloat(document.getElementById('op-toplam').value),
    tutar = parseFloat(document.getElementById('op-tutar').value);
  if (!(toplam > 0) || !(tutar > 0)) return 'Saat ve tutar giriniz.';
  if (!yeni) return '';
  const od = parseFloat(document.getElementById('op-odenen').value);
  if (!(od > 0)) return 'Alınan ilk ödeme tutarını giriniz.';
  if (od > tutar) return 'Alınan ödeme paket tutarından büyük olamaz.';
  if (!document.getElementById('op-tarih').value) return 'Ödeme tarihini seçiniz.';
  if (!document.querySelector('.op-egitmen-cb:checked')) return 'En az bir eğitmen seçiniz.';
  return '';
}
export function opKaydetKontrol() {
  const b = document.getElementById('btn-save-op');
  if (!b) return;
  const e = opEksikAlan();
  b.disabled = !!e;
  b.style.opacity = e ? '.45' : '';
}
export async function saveOzelPaket() {
  const toplam = parseFloat(document.getElementById('op-toplam').value); // 10.5 gibi yarım saatler korunur
  const tutar = parseFloat(document.getElementById('op-tutar').value);
  {
    const eksik = opEksikAlan();
    if (eksik) {
      alert(eksik);
      return;
    }
  }
  const egitmenIds = [...document.querySelectorAll('.op-egitmen-cb:checked')].map(cb => cb.value);
  if (EDIT_OZEL_PAKET && ozelPaketBittiEngel(S.ozelPaketler.find(x => x.id === EDIT_OZEL_PAKET))) return;
  const btn = document.getElementById('btn-save-op');
  btn.disabled = true;
  setSyncing(true);
  let _yeniOg = '';
  try {
    if (EDIT_OZEL_PAKET) {
      const mevcut = S.ozelPaketler.find(x => x.id === EDIT_OZEL_PAKET);
      let yapilan = mevcut ? mevcut.yapilanSaat || 0 : 0;
      const yEl = document.getElementById('op-yapilan');
      if (yEl && yEl.value !== '' && String(yEl.value) !== String(yEl.dataset.orig)) {
        const v = parseFloat(yEl.value);
        if (!isNaN(v)) yapilan = Math.round(Math.max(0, Math.min(toplam, v)) * 10) / 10;
      } else if (mevcut) {
        await ozelPaketTazele(mevcut);
        yapilan = mevcut.yapilanSaat || 0;
      } // alan elle değiştirilmediyse güncel değeri koru
      const alanlar = {
        yapilanSaat: yapilan,
        toplamSaat: toplam,
        tutar,
        not: document.getElementById('op-not').value,
        egitmenIds,
        aktif: /** @type {any} */ (yapilan) < toplam
      };
      {
        const dsum = S.ozelSeanslar
          .filter(x => x.dusuldu && Array.isArray(x.dusumler))
          .reduce(
            (t, x) =>
              t +
              /** @type {OzelDusum[]} */ (x.dusumler)
                .filter(d => d.paketId === EDIT_OZEL_PAKET)
                .reduce((a, d) => a + (Number(d.saat) || 0), 0),
            0
          );
        alanlar.bazSaat = Math.round((yapilan - dsum) * 10) / 10;
      } // elle düzeltme: otomatik onarım bunu ezmesin
      if (mevcut) {
        const iz = ozelSaatIz(
          { saatGecmis: ozelSaatIz(mevcut, 'toplam', toplam - (Number(mevcut.toplamSaat) || 0)) },
          'yapilan',
          (Number(mevcut.yapilanSaat) || 0) - yapilan
        );
        if (iz.length > (mevcut.saatGecmis || []).length) alanlar.saatGecmis = iz;
      } // kim, ne zaman, kaç saat
      if (!(mevcut && Array.isArray(mevcut.odemeler))) {
        // Eski (tek ödemeli) paket: tarih/yöntem burada düzenlenir
        alanlar.tarih = document.getElementById('op-tarih').value;
        alanlar.yontem = document.getElementById('op-yontem').value;
        // Paket tutarı değişirse eskiden alınmış tutar "ödendi" olarak sabitlenir; fark eksik ödeme olur
        if (mevcut && Number(tutar) !== Number(mevcut.tutar || 0)) {
          alanlar.odemeler = [
            { id: ooYeniId(), tarih: alanlar.tarih, tutar: Number(mevcut.tutar) || 0, yontem: alanlar.yontem }
          ];
        }
      }
      const _pf = mevcut ? ozelPaketFarklar(mevcut, alanlar) : [];
      await db.collection('ozelPaketler').doc(EDIT_OZEL_PAKET).update(alanlar);
      await ozelPaketDuzenIzi(mevcut, _pf);
    } else {
      const odenenHam = document.getElementById('op-odenen').value.trim();
      const odenen = parseFloat(odenenHam);
      if (!(odenen > 0)) {
        alert("Alınan ödeme 0'dan büyük olmalı. Ödeme alınmadıysa paket oluşturma.");
        btn.disabled = false;
        setSyncing(false);
        return;
      }
      if (odenen > tutar) {
        alert('Alınan ödeme paket tutarından büyük olamaz.');
        btn.disabled = false;
        setSyncing(false);
        return;
      }
      const ilkTarih = document.getElementById('op-tarih').value,
        ilkYontem = document.getElementById('op-yontem').value;
      const _oid = ooYeniId(),
        _pr = await db.collection('ozelPaketler').add({
          ogrenciId: CUR_OZEL_OG,
          toplamSaat: toplam,
          yapilanSaat: 0,
          tutar,
          odemeler: [{ id: _oid, tarih: ilkTarih, tutar: odenen, yontem: ilkYontem }],
          tarih: ilkTarih,
          yontem: ilkYontem,
          not: document.getElementById('op-not').value,
          egitmenIds,
          olusturma: Date.now(),
          aktif: true
        });
      try {
        await ogSadeceOzelIsaretle(CUR_OZEL_OG);
      } catch (e) {} // paket kaydedildi; işaret yazılamazsa düzenleme penceresi yine işaretli açılır
      _yeniOg = /** @type {any} */ (CUR_OZEL_OG);
      // Yeni pakette alınan ilk ödeme de bildirim/geçmişte görünsün
      if ((Number(odenen) || 0) > 0)
        ogrenciOlayEkle(CUR_OZEL_OG, null, null, 'ozel_odeme_eklendi', null, null, {
          ozet: (Number(odenen) || 0).toLocaleString('tr-TR') + ' ₺ · ' + formatDate(ilkTarih) + ' · ' + ilkYontem,
          odemeTarih: ilkTarih,
          odemeId: _oid,
          ...(_pr && _pr.id ? { paketId: _pr.id } : {})
        });
    }
    closeModal('m-ozel-paket');
    _poll('ozelPaketler');
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  btn.disabled = false;
  setSyncing(false);
  opKaydetKontrol();
  if (_yeniOg) await ogOzelPaketAktifeAl(_yeniOg);
}
export function fmtSaat(s) {
  return s % 1 === 0 ? s.toString() : Math.floor(s) + '.5';
}
// Paket yalnızca hiç başlamamışsa silinebilir: saat düşülmemiş ve düşülmüş ders yok.
/** @param {OzelPaket} p */
export function ozelPaketSilinebilir(p) {
  if ((Number(p.yapilanSaat) || 0) > 0.0001) return false;
  return !S.ozelSeanslar.some(
    s =>
      s.dusuldu &&
      (s.paketId === p.id ||
        (Array.isArray(s.dusumler) && s.dusumler.some(d => d.paketId === p.id && (Number(d.saat) || 0) > 0)))
  );
}

export function baslat() {
  ONAY_ISLEM.ozel_paket_sil = async (a, ek) => {
    const id = a.id;
    const pd = await db.collection('ozelPaketler').doc(id).get();
    if (!pd.exists) throw new OnayGecersiz();
    const p = { ...pd.data(), id };
    const ilgiliSeanslar = S.ozelSeanslar.filter(s => s.paketId === id);
    if (!ozelPaketSilinebilir(p)) throw new OnayGecersiz();
    // Silinen derslerin başka pakete taşan kısmı varsa o paketlere geri verilir
    for (const s of ilgiliSeanslar) {
      if (s.dusuldu && Array.isArray(s.dusumler)) {
        const digerleri = s.dusumler.filter(d => d.paketId !== id);
        if (digerleri.length) await ozelIadeUygula({ ...s, dusumler: digerleri });
      }
    }
    if (ilgiliSeanslar.length) {
      const batch = db.batch();
      ilgiliSeanslar.forEach(s => batch.delete(db.collection('ozelSeanslar').doc(s.id)));
      await batch.commit();
    }
    await db.collection('ozelPaketler').doc(id).delete();
    if (p.ogrenciId)
      await ogrenciOlayEkle(p.ogrenciId, null, null, 'ozel_paket_silindi', null, null, {
        ...ek,
        ozet: (Number(p.tutar) || 0).toLocaleString('tr-TR') + ' ₺ · ' + ilgiliSeanslar.length + ' ders kaydı'
      });
    _poll('ozelPaketler');
    _poll('ozelSeanslar');
  };
}
