import { S } from '../cekirdek/durum.js';
import { onayKendiEposta } from '../cekirdek/oturum.js';
import { ayLabel, formatDate } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { LC, t } from '../dil/ceviri.js';
import { ogDonemZinciri } from '../hesap/ogrenci-donemleri.js';
import { ONAY_ISLEM, OnayGecersiz } from './onay-islemleri.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { renderAll } from '../cekirdek/cizim.js';
import { _ONAYSIZ, ata__ONAYSIZ, onayGerekliMi, onayKapaliMi } from './onay-durumu.js';
import { fsTumBelgeler } from '../cekirdek/firestore.js';
import { SUBE } from '../sube/sube-verisi.js';

// ── Admin — Öğrenci Notları Bildirimleri ───────────────

// ── ÖDEME ONAY SİSTEMİ ──────────────────────────────────
// Ödeme düzenleme/silme doğrudan uygulanmaz: onay_talepleri/{id} olarak kaydedilir; talebi açan dışındaki
// bir yönetici (ödeme yetkisi olan) Bildirimler > Onay Bildirimleri'nden onaylar ya da reddeder.
// NOT: Bu uygulama düzeyinde bir kontroldür; veritabanı kuralları yalnızca "kendi talebini onaylayamaz" kuralını da uygular.
export let ONAY_LISTE = [],
  ONAY_TUM = false;
/** @param {number} v */
export const onayTL = v => (Number(v) || 0).toLocaleString(LC()) + ' ₺';
export const ONAY_ALANLAR = [
  {
    k: 'ogrenciId',
    a: 'onay_a_ogrenci',
    f: (/** @type {unknown} */ v) => {
      const o = S.ogrenciler.find(x => x.id === v);
      return o ? o.ad + ' ' + (o.soyad || '') : '?';
    }
  },
  {
    k: 'sinifId',
    a: 'onay_a_sinif',
    f: (/** @type {unknown} */ v) => {
      const x = S.siniflar.find(y => y.id === v);
      return x ? x.ad : '?';
    }
  },
  { k: 'tutar', a: 'onay_a_tutar', f: onayTL },
  { k: 'tarih', a: 'onay_a_tarih', f: v => (v ? formatDate(v) : '—') },
  { k: 'yontem', a: 'onay_a_yontem', f: (/** @type {unknown} */ v) => v || '—' },
  {
    k: 'aylar',
    a: 'onay_a_aylar',
    f: (/** @type {string[]} */ v) =>
      Array.isArray(v) && v.length
        ? v
            .map(m => {
              const x = /^d(\d+)$/.exec(m);
              return x ? 'Sınıf dönemi ' + (parseInt(x[1], 10) + 1) : ayLabel(m);
            })
            .join(', ')
        : '—',
    eq: (/** @type {unknown} */ x, /** @type {unknown} */ y) => JSON.stringify(x || []) === JSON.stringify(y || [])
  },
  {
    k: 'not',
    a: 'onay_a_not',
    f: v => v || '—',
    eq: (/** @type {unknown} */ x, /** @type {unknown} */ y) => String(x || '') === String(y || '')
  },
  {
    k: 'odTip',
    a: 'onay_a_odtip',
    f: (/** @type {unknown} */ v) => (v === 'tekders' ? 'Tek ders' : v === 'aylik' ? 'Aylık paket' : '—'),
    eq: (/** @type {unknown} */ x, /** @type {unknown} */ y) => String(x || 'aylik') === String(y || 'aylik')
  },
  {
    k: 'dersSayisiOzel',
    a: 'onay_a_adet',
    f: (/** @type {unknown} */ v) => (v ? String(v) : '—'),
    eq: (/** @type {unknown} */ x, /** @type {unknown} */ y) => (x || 0) === (y || 0)
  },
  {
    k: 'hediye',
    a: 'onay_a_hediye',
    f: (/** @type {unknown} */ v) => (v ? 'Evet' : 'Hayır'),
    eq: (/** @type {unknown} */ x, /** @type {unknown} */ y) => !!x === !!y
  },
  {
    k: 'hastalik',
    a: 'onay_a_hasta',
    f: (/** @type {unknown} */ v) => (v ? 'Evet' : 'Hayır'),
    eq: (/** @type {unknown} */ x, /** @type {unknown} */ y) => !!x === !!y
  }
];
/** @param {Odeme} eski */
export function onayFarklar(eski, yeni) {
  const r = [];
  for (const al of ONAY_ALANLAR) {
    const eq = al.eq || ((x, y) => String(x ?? '') === String(y ?? ''));
    if (!eq(eski[al.k], yeni[al.k])) r.push({ ad: t(al.a), eski: al.f(eski[al.k]), yeni: al.f(yeni[al.k]) });
  }
  return r;
}
export function onayOdemeOzet(od) {
  return [
    onayTL(od.tutar),
    od.hastalik ? 'Hastalık (Raporlu)' : null,
    od.tarih ? formatDate(od.tarih) : null,
    od.yontem || null,
    od.aylar && od.aylar.length
      ? od.aylar
          .map((/** @type {string} */ m) => {
            const x = /^d(\d+)$/.exec(m);
            if (!x) return ayLabel(m);
            const z = ogDonemZinciri(od.ogrenciId, od.sinifId).harita[m];
            return z ? 'Öğrenci dönemi ' + z.no : 'Sınıf dönemi ' + (parseInt(x[1], 10) + 1);
          })
          .join(', ')
      : null,
    od.not || null
  ]
    .filter(Boolean)
    .join(' · ');
}
// Genel onay talebi: kritik bir işlem doğrudan yapılmaz; ONAY_ISLEM[islem] başka bir yönetici onaylayınca çalıştırılır.
/** @param {string} islem @param {string} hedefAd @param {string} hedefId @param {string[]} satirlar @param {{ ad: string, eski: string, yeni: string }[]} farklar @param {unknown} args */
export async function onayIste(islem, hedefId, hedefAd, satirlar, farklar, args) {
  try {
    if (!(await onayGerekliMi(islem))) {
      // bu işlem türü için onay kapalı: hemen uygulanır
      const h = ONAY_ISLEM[islem];
      if (!h) throw new Error('Bilinmeyen işlem: ' + islem);
      const ben = onayKendiEposta();
      try {
        await h(JSON.parse(JSON.stringify(args || {})), { talepEden: ben, onaylayan: ben, onaysiz: true });
      } catch (e) {
        if (e instanceof OnayGecersiz) {
          showToast(t('onay_gecersiz'), 'error');
          return false;
        }
        throw e;
      }
      _poll('ogrenciler');
      _poll('siniflar');
      _poll('odemeler');
      try {
        renderAll();
      } catch (_) {}
      ata__ONAYSIZ(Date.now());
      onayGonderildiPopup();
      return true;
    }
    const anahtar = islem + ':' + hedefId;
    const mevcut = (await fsTumBelgeler('onay_talepleri')).find(x => x.durum === 'bekliyor' && x.anahtar === anahtar);
    if (mevcut) {
      showToast(t('onay_zaten'), 'error');
      return false;
    }
    await db.collection('onay_talepleri').add({
      tip: 'genel',
      islem,
      anahtar,
      hedefAd: hedefAd || '',
      satirlar: satirlar || [],
      farklar: farklar || [],
      args: JSON.parse(JSON.stringify(args || {})),
      sube: SUBE.aktif || null,
      talepEden: onayKendiEposta(),
      talepZaman: Date.now(),
      durum: 'bekliyor'
    });
    onayGonderildiPopup();
    return true;
  } catch (e) {
    showToast('Talep gönderilemedi: ' + e.message, 'error');
    return false;
  }
}
// Onaya gönderildi pop-up'ı (tüm onay akışları): temaya uygun, ortada kart
export function onayGonderildiPopup() {
  if (_ONAYSIZ && Date.now() - _ONAYSIZ < 5000) {
    ata__ONAYSIZ(0);
    return;
  } // onay kapalıyken işlem direkt yapıldı: onaya gönderildi penceresi/yazısı yok
  try {
    document.querySelectorAll('.onay-pop-ov').forEach(e => e.remove());
    const ov = document.createElement('div');
    ov.className = 'onay-pop-ov';
    ov.innerHTML =
      '<div class="onay-pop"><div class="onay-pop-ikon">✓</div><div class="onay-pop-baslik">' +
      t('onay_pop_baslik') +
      '</div><div class="onay-pop-desc">' +
      t('onay_pop_desc') +
      '</div><button class="btn btn-accent onay-pop-btn" type="button">' +
      t('onay_pop_tamam') +
      '</button></div>';
    const kapat = () => {
      ov.classList.remove('show');
      setTimeout(() => ov.remove(), 250);
    };
    ov.addEventListener('click', e => {
      if (e.target === ov) kapat();
    });
    ov.querySelector('.onay-pop-btn').onclick = kapat;
    document.body.appendChild(ov);
    requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add('show')));
  } catch (e) {
    showToast(t('onay_gonderildi'), 'success');
  }
}
/** @param {string} m @param {string} tur */
export const onayMesaji = (m, tur) => (tur && onayKapaliMi(tur) ? m : m + '\n\n' + t('onay_gonderilecek'));

// Başka modüllerden değiştirilebilen değerler
/** @param {typeof ONAY_LISTE} v */
export function ata_ONAY_LISTE(v) {
  return (ONAY_LISTE = v);
}
