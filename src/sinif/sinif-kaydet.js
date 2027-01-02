// Sınıf formunun kaydedilmesi, değişikliklerin geçmişe yazılması
import { sinifGunNo } from '../hesap/sinif-gunleri.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { sinifDonemBaslangic } from '../hesap/sinif-donemleri.js';
import { EDIT_SINIF } from './sinif-formu.js';
import { SEVIYE_TR, seviyeAd } from './sinif-seviyesi.js';
import { S } from '../cekirdek/durum.js';
import { alanYaz } from '../cekirdek/havuz.js';
import { eksikGoster, eksikTemizle } from '../ortak/form-denetimi.js';
import { setSyncing } from '../cekirdek/cizim.js';
import { bugunTarih, formatDate } from '../cekirdek/tarih.js';
import { egOdemeBekleyenler } from '../hesap/egitmen-odemesi.js';
import { dansAd, dansAdCevir, dansTuruId } from './dans-turleri.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { closeModal, confirm_ } from '../ortak/pencere.js';
import { onayAciklama, onayBaslik } from '../onay/onay-durumu.js';
import { onayIste } from '../onay/onay-talebi.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { sinifOlayEkle } from './sinif-gecmisi.js';
import { ONAY_ISLEM, OnayGecersiz } from '../onay/onay-islemleri.js';

// Formdaki tarihe göre yeni liste; hatalıysa {hata}
/** @param {Sinif} si @param {string} gun */
export function kaymaFormOku(si, gun) {
  const v = document.getElementById('si-kayma').value,
    L = (si.donemGunKayma || []).slice(),
    son = L[L.length - 1] || '';
  if (gun !== si.gun) {
    if (!v || v === son) return { liste: L };
  } else {
    if (v === son) return { liste: L };
    L.pop();
    if (!v) return { liste: L };
  }
  if (new Date(v + 'T00:00:00').getDay() !== sinifGunNo({ gun }))
    return {
      hata: L3(
        'Bu tarih sınıfın ders gününe denk gelmiyor',
        'This date is not the class day',
        'Эта дата не совпадает с днём занятий'
      )
    };
  if (v <= sinifDonemBaslangic(si) || (L.length && v <= L[L.length - 1]))
    return {
      hata: L3(
        'Tarih dönem başlangıcından sonra olmalı',
        'The date must be after the period start',
        'Дата должна быть позже начала периода'
      )
    };
  L.push(v);
  return { liste: L };
}
export async function saveSinif() {
  const ad = document.getElementById('si-ad').value.trim();
  {
    const eksik = [];
    if (!document.getElementById('si-dans').value) eksik.push('si-dans');
    if (
      !document.getElementById('si-seviye').value &&
      (!EDIT_SINIF ||
        seviyeAd((S.siniflar.find(s => s.id === EDIT_SINIF) || /** @type {Partial<Sinif>} */ ({})).seviye))
    )
      eksik.push('si-seviye');
    if (!ad) eksik.push('si-ad');
    if (!document.getElementById('si-saat').value) eksik.push('si-saat');
    if (!document.getElementById('si-egitmen').value) eksik.push('si-egitmen');
    if (!document.getElementById('si-gun').value) eksik.push('si-gun');
    let _msj;
    if (!EDIT_SINIF) {
      // yeni sınıf: açılış tarihi ve dönem başlangıcı zorunlu (asistan ödemeleri bu tarihlerden hesaplanır)
      if (!document.getElementById('si-acilis').value) eksik.push('si-acilis');
      if (!document.getElementById('si-donem-baslangic').value) eksik.push('si-donem-baslangic');
    }
    if (eksik.length) {
      eksikGoster('m-sinif', eksik, _msj);
      return;
    }
    eksikTemizle('m-sinif');
  }
  const btn = document.getElementById('btn-save-si');
  btn.disabled = true;
  setSyncing(true);
  // Not: "kira" alanı artık bu formda yok — sınıf bazlı kira, "Eğitmenler & Giderler"
  // panelindeki ortak "Grup Dersleri Kirası" geçmişinden geliyor. Burada göndermediğimiz
  // için .update() eski (varsa) legacy si.kira değerine dokunmaz, sadece bu formdan
  // kaldırılmış olur — sinifKiraTarihte() hâlâ varsa onu geçersiz kılma olarak kullanır.
  const data = {
    ad,
    dansTuru: document.getElementById('si-dans').value,
    seviye: document.getElementById('si-seviye').value,
    gun: document.getElementById('si-gun').value,
    saat: document.getElementById('si-saat').value,
    paket: parseFloat(document.getElementById('si-paket').value) || 0,
    tekders: parseFloat(document.getElementById('si-tekders').value) || 0,
    asistanPct: parseFloat(document.getElementById('si-asistan-pct').value) || 0,
    egitmenId: document.getElementById('si-egitmen').value || null,
    egitmen2Id: document.getElementById('si-egitmen2').value || null,
    asistan2Pct: parseFloat(document.getElementById('si-asistan2-pct').value) || 0,
    donemBaslangic: document.getElementById('si-donem-baslangic').value || bugunTarih(),
    acilisTarihi: document.getElementById('si-acilis').value || null
  };
  try {
    if (EDIT_SINIF) {
      // Sınıf düzenleme doğrudan uygulanmaz: başka bir yöneticinin onayına gider
      const sid = EDIT_SINIF,
        eski = /** @type {Sinif} */ (S.siniflar.find(s => s.id === sid));
      if (eski && eski.gun && data.gun && eski.gun !== data.gun)
        data.gunGecmisi = [...(eski.gunGecmisi || []), { gun: eski.gun, bitis: bugunTarih() }]; // ders günü geçmişi: bu tarihe kadar eski günde
      if (eski) {
        const _k = kaymaFormOku(eski, data.gun);
        if (_k.hata) {
          btn.disabled = false;
          setSyncing(false);
          eksikGoster('m-sinif', ['si-kayma'], _k.hata);
          return;
        }
        if (String(_k.liste) !== String(eski.donemGunKayma || [])) data.donemGunKayma = _k.liste;
      }
      if (eski) {
        // hak edişi ödenmemiş eğitmen sınıftan ayrılırsa borcu kaybolur: önce ödenir
        let _b = [];
        try {
          egOdemeBekleyenler()
            .filter(x => x.siId === sid)
            .forEach(x =>
              x.kisiler.forEach(k => {
                if (!k.odendi && ![data.egitmenId, data.egitmen2Id].includes(k.egId)) _b.push(k);
              })
            );
        } catch (e) {}
        if (_b.length) {
          btn.disabled = false;
          setSyncing(false);
          alert(
            _b[0].ad +
              ': ' +
              Math.round(_b.reduce((a, k) => a + k.tutar, 0)).toLocaleString(LC()) +
              ' ₺ ' +
              L3(
                "ödenmemiş hak edişi var. Önce Sınıf Detayları'nda ödendi işaretleyin, sonra eğitmeni değiştirin.",
                'unpaid. Mark it as paid in Class Details first, then change the instructor.',
                'не выплачено. Сначала отметьте выплату, затем меняйте преподавателя.'
              )
          );
          return;
        }
      }
      const farklar = eski ? sinifFarklar({ ...eski, dansTuru: dansTuruId(eski) }, data) : [];
      btn.disabled = false;
      setSyncing(false);
      if (!farklar.length) {
        showToast(t('onay_degisiklik_yok'), 'error');
        return;
      }
      confirm_(onayBaslik('sinif_duzenle'), onayAciklama('sinif_duzenle'), async () => {
        if (await onayIste('sinif_duzenle', sid, eski.ad, [], farklar, { id: sid, data })) closeModal('m-sinif');
      });
      return;
    } else {
      await db.collection('siniflar').add({ ...data, kayitlar: [] });
    }
    closeModal('m-sinif');
    _poll('siniflar');
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  btn.disabled = false;
  setSyncing(false);
}
/** @type {[string, string, (v: any) => string][]} */
const SINIF_ALAN = [
  ['seviye', 'Sınıf Seviyesi', v => seviyeAd(v) || '—'],
  ['dansTuru', 'Dans türü', v => (v ? dansAdCevir(dansAd(v)) : '—')],
  ['ad', 'Ad', v => v || '—'],
  ['gun', 'Gün', v => v || '—'],
  ['saat', 'Saat', v => v || '—'],
  ['paket', 'Paket ücreti', v => (Number(v) || 0).toLocaleString(LC()) + ' ₺'],
  ['tekders', 'Tek ders ücreti', v => (Number(v) || 0).toLocaleString(LC()) + ' ₺'],
  ['asistanPct', 'Asistan %', v => '%' + (Number(v) || 0)],
  [
    'egitmenId',
    'Eğitmen',
    v => (v ? (S.egitmenler.find(e => e.id === v) || /** @type {Partial<Egitmen>} */ ({})).ad || '?' : '—')
  ],
  [
    'egitmen2Id',
    '2. eğitmen',
    v => (v ? (S.egitmenler.find(e => e.id === v) || /** @type {Partial<Egitmen>} */ ({})).ad || '?' : '—')
  ],
  ['asistan2Pct', '2. asistan %', v => '%' + (Number(v) || 0)],
  ['donemBaslangic', 'Dönem başlangıcı', v => (v ? formatDate(v) : '—')],
  ['acilisTarihi', 'Açılış tarihi', v => (v ? formatDate(v) : '—')],
  ['donemGunKayma', 'Yeni gündeki ilk ders', v => (v && v.length ? formatDate(v[v.length - 1]) : '—')]
];
function sinifFarklar(eski, yeni) {
  const r = [];
  for (const [k, ad, f] of SINIF_ALAN) {
    if (k === 'donemGunKayma' && !(k in yeni)) continue;
    const a = eski[k] ?? (typeof yeni[k] === 'number' ? 0 : null),
      b = yeni[k] ?? (typeof yeni[k] === 'number' ? 0 : null);
    if (String(a ?? '') !== String(b ?? '')) r.push({ ad, eski: f(eski[k]), yeni: f(yeni[k]) });
  }
  return r;
}
export async function sinifLegacyKiraTemizle() {
  if (!EDIT_SINIF) return;
  setSyncing(true);
  try {
    await db.collection('siniflar').doc(EDIT_SINIF).update({ kira: null });
    const si = S.siniflar.find(s => s.id === EDIT_SINIF);
    if (si) alanYaz(si, { kira: null });
    const legacyBox = document.getElementById('si-legacy-kira-box');
    if (legacyBox) legacyBox.style.display = 'none';
    _poll('siniflar');
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  setSyncing(false);
}
// 'Yeni Gündeki İlk Ders' kaydının yanına yazılacak eski/yeni ders günü (yalnızca geçmiş bilgisi; hesap okumaz)
/** @param {Sinif} eski */
export function kaymaGunleri(eski, yeni) {
  const L = yeni.donemGunKayma || [];
  if (!L.length) return null;
  const G = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'],
    gunu = (/** @type {Tarih | undefined} */ x) => (x ? G[new Date(x + 'T00:00:00').getDay()] : '');
  const y = gunu(L[L.length - 1]),
    gg = (eski.gunGecmisi || []).slice(-1)[0];
  const e = [
    eski.gun,
    L.length < 2 && gg && gg.gun,
    gunu(L[L.length - 2] || eski.donemBaslangic || eski.acilisTarihi)
  ].find(x => x && x !== y);
  return e ? { eski: e, yeni: y } : null;
}
// Sınıf düzenlemesinde hangi alanların değiştiğini tespit edip sinifGecmisi'ne kaydeder
/** @param {string} sinifId @param {Sinif} eski @param {OnayEki | null} ek */
export async function sinifDegisiklikleriGunlukle(sinifId, eski, yeni, ek) {
  /** @param {string} id */
  const egAd = id => (id ? S.egitmenler.find(e => e.id === id)?.ad || '—' : '—');
  const alanlar = [
    { key: 'ad', olay: 'ad_degisti', fmt: v => v },
    { key: 'seviye', olay: 'seviye_degisti', fmt: v => SEVIYE_TR[v] || '—' },
    { key: 'gun', olay: 'gun_degisti', fmt: v => v },
    { key: 'donemGunKayma', olay: 'donem_kayma', fmt: v => (v && v.length ? formatDate(v[v.length - 1]) : '—') },
    { key: 'saat', olay: 'saat_degisti', fmt: v => v },
    { key: 'egitmenId', olay: 'egitmen_degisti', fmt: v => egAd(v) },
    {
      key: 'paket',
      olay: 'paket_ucreti_degisti',
      fmt: (/** @type {number} */ v) => (v || 0).toLocaleString(LC()) + ' ₺'
    },
    { key: 'tekders', olay: 'tekders_ucreti_degisti', fmt: v => (v || 0).toLocaleString(LC()) + ' ₺' }
  ];
  for (const a of alanlar) {
    const eskiDeger = eski[a.key] ?? (a.key === 'ad' ? '' : 0);
    const yeniDeger = yeni[a.key] ?? (a.key === 'ad' ? '' : 0);
    if (String(eskiDeger) === String(yeniDeger) || (a.key === 'donemGunKayma' && !('donemGunKayma' in yeni))) continue;
    const _kg = a.key === 'donemGunKayma' ? kaymaGunleri(eski, yeni) : null;
    await sinifOlayEkle(sinifId, a.olay, a.fmt(eskiDeger), a.fmt(yeniDeger), _kg ? { ...(ek || {}), gunler: _kg } : ek);
  }
}

export function baslat() {
  ONAY_ISLEM.sinif_duzenle = async (/** @type {{ data: any, id: string }} */ a, /** @type {OnayEki} */ ek) => {
    const d = await db.collection('siniflar').doc(a.id).get();
    if (!d.exists) throw new OnayGecersiz();
    const eski = d.data();
    await db.collection('siniflar').doc(a.id).update(a.data);
    await sinifDegisiklikleriGunlukle(a.id, eski, a.data, ek);
    _poll('siniflar');
  };
}
