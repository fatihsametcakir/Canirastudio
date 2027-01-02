import { sarmala } from '../cekirdek/ekler.js';
import { EDIT_EGITMEN, EDIT_ODEME, EDIT_OG, S, S_RAW } from '../cekirdek/durum.js';
import { FS_API, FS_KEY } from '../cekirdek/ortam.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { LC, t } from '../dil/ceviri.js';
import { ogDonemNo } from '../hesap/ogrenci-donemleri.js';
import { ogBaskaSubeNot } from '../kayit-formu/yonetim.js';
import { ONAY_ISLEM } from '../onay/onay-islemleri.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { telFormuBirlestir, telNormalizeEt } from '../ortak/telefon.js';
import { DP_TARIH, EDIT_DERS_PLAN, dpKisiId } from '../ozel-ders/ders-planlama.js';
import { OO_EDIT, OO_PAKET } from '../ozel-ders/paket-odemesi.js';
import { EDIT_SINIF } from '../sinif/sinif-formu.js';
import { docToObj, fsFetch, objToFields, toFS } from '../cekirdek/firestore.js';
import { SUBE, subeEtiketle, subeVarsayilanId } from '../sube/sube-verisi.js';
import { yazmaReddi } from '../cekirdek/yetki.js';
import { odemeFormVeri } from '../odeme/form-verisi.js';
import { OD_TIP } from '../odeme/form-durumu.js';
import { dpStudyoDeger, studyoAd } from '../sube/studyo-verisi.js';
import { GIDER_AYARLARI, giderDocId } from '../parametre/gider-verisi.js';

export let fsSorgu, kayitKilidiSar, _islemNoDurum;

export function baslat() {
  /* Tekrarlı veri girişini önleme (çift basma kilidi + kaydetmeden önce taze kontrol) */
  // Tek alana göre taze sorgu (Firestore runQuery)
  fsSorgu = async (/** @type {string} */ col, /** @type {string} */ alan, /** @type {string} */ deger) => {
    const r = await fsFetch(`${FS_API}:runQuery?key=${FS_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: col }],
          where: { fieldFilter: { field: { fieldPath: alan }, op: 'EQUAL', value: toFS(deger) } }
        }
      })
    });
    if (!r.ok) throw new Error('sorgu ' + r.status);
    const d = await r.json();
    return (Array.isArray(d) ? d : [])
      .filter(x => x.document)
      .map(x => ({ ...docToObj(x.document), id: x.document.name.split('/').pop() }));
  };
  kayitKilidiSar = (ad, k) => sar(ad, k);
  /** @param {unknown} n */
  const tl = n => (Number(n) || 0).toLocaleString(LC()) + ' ₺';
  /** @param {unknown} s */
  const tarihY = s => {
    try {
      return new Date(s + 'T00:00:00').toLocaleDateString(LC(), { day: 'numeric', month: 'long', year: 'numeric' });
    } catch (e) {
      return s;
    }
  };
  const KILIT = {};
  /** @param {string} mesaj */
  function engel(mesaj) {
    showToast(mesaj, 'error');
    return false;
  }
  // ── İşlem numarası (idempotensi): form açılınca bir numara üretilir, yeni kayıt bu numarayla yazılır.
  //    Aynı işlem (ör. bağlantı koptu, cevap gelmedi, tekrar basıldı) ikinci kez gönderilirse veritabanı reddeder.
  //    Yalnızca YENİ kayıt eklemeyi etkiler; mevcut kayıtlar, düzenleme ve silme aynen kalır.
  const yeniIslemNo = () => {
    const h = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
      r = new Uint8Array(20);
    crypto.getRandomValues(r);
    return Array.from(r, b => h[b % 62]).join('');
  };
  const ISLEM_NO = {},
    AKTIF_ISLEM = {};
  // kayıt işlevi → [koleksiyon, form anahtarı, (isteğe bağlı) sabit numara üreten işlev]
  const ISLEM_SAR = {
    saveOdemeDevam: ['odemeler', 'm-odeme'],
    saveOgrenci: ['ogrenciler', 'm-ogrenci'],
    saveSinif: ['siniflar', 'm-sinif'],
    saveOzelPaket: ['ozelPaketler', 'm-ozel-paket'],
    saveDersPlan: ['ozelSeanslar', 'm-ders-planla'],
    tatilEkle: ['tatiller', 'm-tatil'],
    egitmenKaydet: ['egitmenler', 'egitmen'],
    kayitBasvuruEkle: [
      'ogrenciler',
      'basvuru',
      (/** @type {string} */ id) => (id ? 'basvuru-' + String(id).replace(/[^A-Za-z0-9_-]/g, '') : null)
    ] // bir başvurudan tek öğrenci
  };
  /** @param {string} form */
  const formAcildi = form => {
    ISLEM_NO[form] = yeniIslemNo();
  };
  {
    sarmala(
      'openModal',
      (/** @type {Function} */ om) =>
        function (/** @type {string} */ id) {
          const el = document.getElementById(id),
            acikti = el && el.classList.contains('open');
          const r = om.apply(this, arguments);
          if (!acikti && Object.values(ISLEM_SAR).some(x => x[1] === id)) formAcildi(id);
          return r;
        }
    );
  }
  {
    sarmala(
      'egitmenEkleModal',
      (/** @type {Function} */ em) =>
        function () {
          formAcildi('egitmen');
          return em.apply(this, arguments);
        }
    );
  }
  {
    const c1 = db.collection;
    db.collection = function (/** @type {string} */ col) {
      const o = c1(col),
        a = o.add;
      o.add = function (x) {
        const ak = AKTIF_ISLEM[col];
        if (!ak) return a(x);
        delete AKTIF_ISLEM[col]; // bir kayıt işlemi = bir yeni belge
        const veri = subeEtiketle(col, x, true);
        return (
          yazmaReddi(col, 'add', veri) ||
          fsFetch(`${FS_API}/${col}?documentId=${encodeURIComponent(ak.k)}&key=${FS_KEY}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fields: objToFields(veri) })
          })
            .then(r => r.json())
            .then(d => {
              if (d.error) {
                if (d.error.status === 'ALREADY_EXISTS' || d.error.code === 409) {
                  try {
                    _poll(col);
                  } catch (e) {}
                  throw new Error('Bu kayıt zaten kaydedilmiş (aynı işlem ikinci kez gönderildi). Liste yenilendi.');
                }
                throw new Error(d.error.message || 'Firestore hatası');
              }
              if (ISLEM_NO[ak.form] === ak.k) ISLEM_NO[ak.form] = yeniIslemNo(); // başarılı: aynı formdan sonraki ayrı kayıt yeni numara alır
              return { id: ak.k };
            })
        );
      };
      return o;
    };
  }
  _islemNoDurum = () => ({ ISLEM_NO: { ...ISLEM_NO }, AKTIF_ISLEM: { ...AKTIF_ISLEM } }); // test için
  /** @param {string} ad @param {Function} [kontrol] */
  function sar(ad, kontrol) {
    const f = window[ad];
    if (typeof f !== 'function') return;
    sarmala(
      ad,
      (/** @type {Function} */ f) =>
        async function () {
          const ev = window.event,
            kullanici = !!(ev && ev.isTrusted && (ev.type === 'click' || ev.type === 'touchend'));
          if (kullanici && KILIT[ad]) return; // çift basma
          const btn = kullanici && ev.target && ev.target.closest ? ev.target.closest('button') : null;
          if (kullanici) {
            KILIT[ad] = true;
            if (btn) btn.classList.add('kaydediliyor');
          }
          const args = arguments;
          try {
            if (kontrol) {
              let sonuc = true;
              try {
                sonuc = await kontrol.apply(this, args);
              } catch (e) {
                console.warn('taze kontrol yapılamadı', ad, e);
                sonuc = true;
              }
              if (sonuc === false) return;
            }
            const ib = ISLEM_SAR[ad];
            let col = null;
            if (ib) {
              col = ib[0];
              const k = ib[2] ? ib[2].apply(this, args) : ISLEM_NO[ib[1]];
              if (k) AKTIF_ISLEM[col] = { k, form: ib[1] };
            }
            try {
              return await f.apply(this, args);
            } finally {
              if (col) delete AKTIF_ISLEM[col];
            }
          } finally {
            if (kullanici)
              setTimeout(() => {
                KILIT[ad] = false;
                if (btn) btn.classList.remove('kaydediliyor');
              }, 700);
          }
        }
    );
  }
  // ── Ödeme (yeni) ──
  sar(
    'saveOdemeDevam',
    async function (/** @type {string} */ siId, /** @type {string} */ ogId, /** @type {number} */ tutar) {
      if (EDIT_ODEME) return true;
      const data = odemeFormVeri(siId, ogId, tutar);
      const taze = (await fsSorgu('odemeler', 'ogrenciId', ogId)).filter(o => o.sinifId === siId);
      if (OD_TIP === 'aylik') {
        const var_ = new Set();
        taze.forEach(o => (o.aylar || []).filter(a => /^d\d+$/.test(a)).forEach(a => var_.add(a)));
        const cak = (data.aylar || []).filter(a => var_.has(a));
        if (cak.length) {
          try {
            _poll('odemeler');
          } catch (e) {}
          return engel(
            cak.map(a => ogDonemNo(a, ogId, siId)).join(', ') +
              ' başka bir ödemede zaten yazılı (az önce başka bir cihazdan girilmiş olabilir). Liste yenilendi, kontrol edin.'
          );
        }
      }
      const hedTur = x =>
        x.hediye || Number(x.tutar) === 0
          ? 'h:' +
            (x.hastalik ? 'r' : '') +
            (x.dersSayisiOzel != null ? x.dersSayisiOzel : '') +
            ':' +
            (x.aylar || []).join(',')
          : '';
      const ayni = taze.find(
        o => o.tarih === data.tarih && Number(o.tutar) === Number(data.tutar) && hedTur(o) === hedTur(data)
      );
      if (ayni) {
        try {
          _poll('odemeler');
        } catch (e) {}
        return engel(
          `Bu öğrencinin bu sınıf için ${tarihY(data.tarih)} tarihinde ${tl(data.tutar)} ödemesi zaten var${S.odemeler.some(o => o.id === ayni.id) ? '' : ' (az önce başka bir cihazdan girilmiş)'}. Aynı ödeme ikinci kez girilemez; farklı tutar alındıysa mevcut ödemeyi düzenleyin.`
        );
      }
      return true;
    }
  );
  /** @param {string | undefined} x */
  const adNorm = x =>
    String(x || '')
      .trim()
      .replace(/\s+/g, ' ')
      .toLocaleLowerCase('tr');
  // ── Öğrenci (yeni ve düzenleme): aynı telefon / aynı ad soyad başka öğrencide olamaz (tüm şubeler) ──
  sar('saveOgrenci', async function () {
    const ad = document.getElementById('og-ad').value.trim(),
      so = document.getElementById('og-soyad').value.trim(),
      tel = telFormuBirlestir();
    if (!ad) return true;
    /** @param {Ogrenci} o */
    const baska = o => o && o.id !== EDIT_OG;
    if (tel) {
      const nt = telNormalizeEt(tel),
        adaylar = [
          ...new Set([tel, nt, '0' + nt.slice(-10), '90' + nt.slice(-10), nt.slice(-10), '+90' + nt.slice(-10)])
        ];
      let t = null;
      for (const v of adaylar) {
        t = (await fsSorgu('ogrenciler', 'tel', v)).find(baska);
        if (t) break;
      }
      if (!t) t = (S_RAW.ogrenciler || []).find(o => baska(o) && o.tel && telNormalizeEt(o.tel) === nt);
      if (t)
        return engel(
          'Bu numara "' +
            t.ad +
            ' ' +
            (t.soyad || '') +
            '" adına kayıtlı' +
            ogBaskaSubeNot(t) +
            '. Aynı numarayla ikinci öğrenci olamaz.'
        );
    }
    /** @param {Ogrenci} o */
    const ayni = o => baska(o) && adNorm(o.ad) === adNorm(ad) && adNorm(o.soyad) === adNorm(so);
    /** @param {string} x */
    const bas = x =>
      x
        .split(' ')
        .map(k => (k ? k[0].toLocaleUpperCase('tr') + k.slice(1).toLocaleLowerCase('tr') : k))
        .join(' ');
    let a = (S_RAW.ogrenciler || []).find(ayni);
    for (const v of [...new Set([ad, bas(ad), ad.toLocaleLowerCase('tr'), ad.toLocaleUpperCase('tr')])]) {
      if (a) break;
      a = (await fsSorgu('ogrenciler', 'ad', v)).find(ayni);
    }
    if (a)
      return engel(
        '"' +
          ad +
          ' ' +
          so +
          '" adında öğrenci zaten var' +
          ogBaskaSubeNot(a) +
          '. Aynı ad soyadla ikinci öğrenci olamaz.'
      );
    return true;
  });
  // ── Sınıf (yeni ve düzenleme): aynı şubede aynı adda ikinci aktif sınıf olamaz ──
  async function sinifAdCakisan(ad, haric, sube) {
    const n = adNorm(ad);
    return (await db.collection('siniflar').get()).docs
      .map(d => ({ ...d.data(), id: d.id }))
      .find(
        x =>
          x.id !== haric &&
          x.durum !== 'pasif' &&
          (x.subeId || subeVarsayilanId()) === (sube || SUBE.aktif || subeVarsayilanId()) &&
          adNorm(x.ad) === n
      );
  }
  const sinifMesaj = ad => '"' + ad + '" adında aktif bir sınıf zaten var. Aynı adda ikinci aktif sınıf olamaz.';
  sar('saveSinif', async function () {
    const ad = document.getElementById('si-ad').value.trim();
    if (!ad) return true;
    if (EDIT_SINIF) {
      const eski = S.siniflar.find(x => x.id === EDIT_SINIF);
      if (eski && adNorm(eski.ad) === adNorm(ad)) return true;
    } // ad değişmediyse kontrol yok
    if (await sinifAdCakisan(ad, EDIT_SINIF)) return engel(sinifMesaj(ad));
    return true;
  });
  // Onay anında da (talepten sonra aynı adda sınıf açılmış olabilir): sınıf düzenleme ve kapalı sınıfı yeniden açma
  if (ONAY_ISLEM.sinif_duzenle) {
    const h = ONAY_ISLEM.sinif_duzenle;
    ONAY_ISLEM.sinif_duzenle = async (/** @type {{ data: any, id: string }} */ a, /** @type {OnayEki} */ ek) => {
      const d = await db.collection('siniflar').doc(a.id).get();
      if (
        d.exists &&
        a.data &&
        a.data.ad &&
        adNorm(d.data().ad) !== adNorm(a.data.ad) &&
        d.data().durum !== 'pasif' &&
        (await sinifAdCakisan(a.data.ad, a.id, d.data().subeId))
      )
        throw new Error(sinifMesaj(a.data.ad));
      return h(a, ek);
    };
  }
  if (ONAY_ISLEM.sinif_ac) {
    const h = ONAY_ISLEM.sinif_ac;
    ONAY_ISLEM.sinif_ac = async (a, /** @type {unknown} */ ek) => {
      const d = await db.collection('siniflar').doc(a.id).get();
      if (d.exists && (await sinifAdCakisan(d.data().ad, a.id, d.data().subeId)))
        throw new Error(sinifMesaj(d.data().ad) + ' Önce diğerini kapatın ya da bu sınıfın adını değiştirin.');
      return h(a, ek);
    };
  }
  // ── Özel ders taksiti (yeni) ──
  sar('ooKaydet', async function () {
    if (OO_EDIT || !OO_PAKET) return true;
    const tutar = parseFloat(document.getElementById('oo-tutar').value),
      tarih = document.getElementById('oo-tarih').value;
    const d = await db.collection('ozelPaketler').doc(OO_PAKET).get();
    if (!d.exists) return true;
    const p = d.data(),
      liste = Array.isArray(p.odemeler) ? p.odemeler : [];
    if (liste.some(o => o.tarih === tarih && Number(o.tutar) === tutar)) {
      try {
        _poll('ozelPaketler');
      } catch (e) {}
      return engel(
        'Bu pakete ' +
          tarihY(tarih) +
          ' tarihinde ' +
          tl(tutar) +
          ' ödeme zaten girilmiş. Aynı ödeme ikinci kez girilemez; farklı tutar alındıysa mevcut ödemeyi düzenleyin.'
      );
    }
    return true;
  });
  // ── Özel ders planı: aynı gün aynı stüdyoda saat çakışması (taze) ──
  sar('saveDersPlan', async function () {
    const saat = document.getElementById('dp-saat').value,
      sure = parseFloat(document.getElementById('dp-sure').value),
      studyo = dpStudyoDeger();
    if (!saat || !studyo || !DP_TARIH || !dpKisiId()) return true;
    /** @param {string} x */
    const dk = x => {
      const m = /^(\d{1,2}):(\d{2})/.exec(x || '');
      return m ? +m[1] * 60 + +m[2] : null;
    };
    const bas = /** @type {number} */ (dk(saat)),
      bit = bas + Math.round((sure || 1) * 60);
    const v = (await fsSorgu('ozelSeanslar', 'tarih', DP_TARIH)).find(
      x =>
        x.id !== EDIT_DERS_PLAN &&
        x.saat != null &&
        String(x.studyo || 1) === String(studyo) &&
        (() => {
          const b0 = dk(x.saat);
          if (b0 == null) return false;
          return bas < b0 + Math.round((x.sure || 1) * 60) && b0 < bit;
        })()
    );
    if (v) {
      try {
        _poll('ozelSeanslar');
      } catch (e) {}
      return engel(
        'Bu saatte ' +
          studyoAd(studyo) +
          ' için az önce başka bir özel ders planlanmış (' +
          v.saat +
          '). Takvim yenilendi, kontrol edin.'
      );
    }
    return true;
  });
  // ── Eğitmen (yeni) ──
  sar('egitmenKaydet', async function () {
    if (EDIT_EGITMEN) return true;
    const t10 = (document.getElementById('eg-tel')?.value || '').replace(/\D/g, '').slice(-10);
    if (!t10) return true;
    const v = (await db.collection('egitmenler').get()).docs
      .map(d => d.data())
      .find(
        e =>
          String(e.tel || '')
            .replace(/\D/g, '')
            .slice(-10) === t10
      );
    if (v) return engel(t('egf_tel_cakisma'));
    return true;
  });
  // ── Tatil ──
  sar('tatilEkle', async function () {
    const tarih = document.getElementById('tatil-tarih').value;
    if (!tarih) return true;
    if ((await fsSorgu('tatiller', 'tarih', tarih)).length)
      return engel('Bu tarih zaten ekli (az önce eklenmiş olabilir).');
    return true;
  });
  // ── Kira / gider ayarları: başka cihazda değiştiyse üzerine yazma ──
  /** @param {string} alan */
  function ayarKontrol(alan) {
    return async function () {
      const d = await db.collection('ayarlar').doc(giderDocId()).get();
      if (!d.exists) return true;
      const taze = d.data()[alan] || [],
        yerel = (GIDER_AYARLARI && GIDER_AYARLARI[alan]) || [];
      if (JSON.stringify(taze) === JSON.stringify(yerel)) return true;
      Object.assign(GIDER_AYARLARI, d.data());
      [
        'renderGaGrupKiraListe',
        'renderGaOzelKiraListe',
        'renderGaPratikKiraListe',
        'renderGaPratikIptalListe',
        'renderEkGiderListe',
        'renderEkGelirListe',
        'renderAll'
      ].forEach(f => {
        try {
          if (typeof window[f] === 'function') window[f]();
        } catch (e) {}
      });
      return engel('Bu ayar başka bir cihazda az önce değiştirildi. Ekran güncellendi; kontrol edip tekrar kaydedin.');
    };
  }
  sar('gaGrupKiraKaydetListe', ayarKontrol('grupKiraGecmisi'));
  sar('gaOzelKiraKaydetListe', ayarKontrol('ozelKiraGecmisi'));
  sar('gaPratikKiraKaydetListe', ayarKontrol('pratikKiraGecmisi'));
  sar('ekGiderKaydetListe', ayarKontrol('ekGiderler'));
  sar('ekGelirKaydetListe', ayarKontrol('ekGelirler'));
  sar('gaPratikIptalKaydet', ayarKontrol('pratikIptalTarihleri'));
  // ── Yalnızca çift basma kilidi ──
  [
    'saveOdeme',
    'silOdeme',
    'saveSinifOgrenci',
    'saveVideoSinif',
    'dersIptalKaydet',
    'ozStdKaydet',
    'studyoKaydet',
    'subeKaydet',
    'waSablonKaydet',
    'kayitMetinKaydet',
    'kayitBasvuruEkle',
    'yetkiKaydet',
    'benimAdimiKaydet',
    'kullaniciAdKaydet',
    'kullaniciEkle',
    'yoklamaAlKaydet',
    'ogDetaySinifEkleYap',
    'gaGrupKiraKaydet',
    'gaOzelKiraKaydet',
    'gaPratikKiraKaydet',
    'ekGiderKaydet',
    'ekGelirKaydet',
    'gaPratikIptalKaydetForm',
    'egitmenAyarKaydet',
    'egSifreKaydet',
    'egYoklamaKaydet',
    'egDersKaydet',
    'portalSifreKaydet',
    'portalNotGonder'
  ].forEach(ad => sar(ad));
}
