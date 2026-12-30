import { S } from '../cekirdek/durum.js';
import { AUTH } from '../cekirdek/oturum.js';
import { ayLabel, formatDate } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { ogDonemZinciri } from '../hesap/ogrenci-donemleri.js';
import { odEtkiSayi, odemeEtki } from '../odeme/odeme-etkisi.js';
import { ogrenciOlayEkle } from '../ogrenci/ogrenci-gecmisi.js';
import { _ONAYSIZ, ata__ONAYSIZ, onayGerekliMi, onayKapaliMi } from './onay-ayarlari.js';
import { ONAY_ISLEM, OnayGecersiz } from './onay-islemleri.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { SUBE } from '../sube/sube.js';
import { renderAll } from '../uygulama/veri-akisi.js';
import { odemeIptalEt } from '../odeme/odeme-iptali.js';
import { fsTumBelgeler } from '../yonetim/yedekleme.js';
import { yetkiJwtEposta } from '../yonetim/yetkiler.js';

// ── Admin — Öğrenci Notları Bildirimleri ───────────────

// ── ÖDEME ONAY SİSTEMİ ──────────────────────────────────
// Ödeme düzenleme/silme doğrudan uygulanmaz: onay_talepleri/{id} olarak kaydedilir; talebi açan dışındaki
// bir yönetici (ödeme yetkisi olan) Bildirimler > Onay Bildirimleri'nden onaylar ya da reddeder.
// NOT: Bu uygulama düzeyinde bir kontroldür; veritabanı kuralları yalnızca "kendi talebini onaylayamaz" kuralını da uygular.
export let ONAY_LISTE = [],
  ONAY_TUM = false;
export function onayKendiEposta() {
  try {
    return (AUTH.idToken ? yetkiJwtEposta(AUTH.idToken) : '') || String(AUTH.email || '').toLowerCase();
  } catch (e) {
    return String(AUTH.email || '').toLowerCase();
  }
}
export const onayTL = v => (Number(v) || 0).toLocaleString(LC()) + ' ₺';
export const ONAY_ALANLAR = [
  {
    k: 'ogrenciId',
    a: 'onay_a_ogrenci',
    f: v => {
      const o = S.ogrenciler.find(x => x.id === v);
      return o ? o.ad + ' ' + (o.soyad || '') : '?';
    }
  },
  {
    k: 'sinifId',
    a: 'onay_a_sinif',
    f: v => {
      const x = S.siniflar.find(y => y.id === v);
      return x ? x.ad : '?';
    }
  },
  { k: 'tutar', a: 'onay_a_tutar', f: onayTL },
  { k: 'tarih', a: 'onay_a_tarih', f: v => (v ? formatDate(v) : '—') },
  { k: 'yontem', a: 'onay_a_yontem', f: v => v || '—' },
  {
    k: 'aylar',
    a: 'onay_a_aylar',
    f: v =>
      Array.isArray(v) && v.length
        ? v
            .map(m => {
              const x = /^d(\d+)$/.exec(m);
              return x ? 'Sınıf dönemi ' + (parseInt(x[1], 10) + 1) : ayLabel(m);
            })
            .join(', ')
        : '—',
    eq: (x, y) => JSON.stringify(x || []) === JSON.stringify(y || [])
  },
  { k: 'not', a: 'onay_a_not', f: v => v || '—', eq: (x, y) => String(x || '') === String(y || '') },
  {
    k: 'odTip',
    a: 'onay_a_odtip',
    f: v => (v === 'tekders' ? 'Tek ders' : v === 'aylik' ? 'Aylık paket' : '—'),
    eq: (x, y) => String(x || 'aylik') === String(y || 'aylik')
  },
  { k: 'dersSayisiOzel', a: 'onay_a_adet', f: v => (v ? String(v) : '—'), eq: (x, y) => (x || 0) === (y || 0) },
  { k: 'hediye', a: 'onay_a_hediye', f: v => (v ? 'Evet' : 'Hayır'), eq: (x, y) => !!x === !!y },
  { k: 'hastalik', a: 'onay_a_hasta', f: v => (v ? 'Evet' : 'Hayır'), eq: (x, y) => !!x === !!y }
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
          .map(m => {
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
/** @param {string} tip */
export async function onayTalepGonder(tip, od, yeni) {
  try {
    const _farklar =
      tip === 'odeme_duzenle'
        ? onayFarklar(od, yeni).concat(
            odemeEtki(od, yeni)
              .filter(x => x.degisti)
              .map(x => ({
                ad: L3('Ders sayısı', 'Lesson count', 'Число уроков') + (x.ad ? ' (' + x.ad + ')' : ''),
                eski: odEtkiSayi(x.once.v),
                yeni: odEtkiSayi(x.sonra.v)
              }))
          )
        : [];
    if (!(await onayGerekliMi(tip))) {
      // onay kapalı: ödeme silme/düzenleme hemen uygulanır
      const ben = onayKendiEposta(),
        ek = { talepEden: ben, onaylayan: ben, onaysiz: true };
      const og0 = S.ogrenciler.find(o => o.id === od.ogrenciId),
        si0 = S.siniflar.find(x => x.id === od.sinifId);
      if (tip === 'odeme_sil') {
        await odemeIptalEt(od, si0 ? si0.ad : '?', ek);
      } else {
        await db.collection('odemeler').doc(od.id).update(yeni);
        const i = S.odemeler.findIndex(o => o.id === od.id);
        if (i >= 0) S.odemeler[i] = { ...S.odemeler[i], ...yeni, id: od.id };
        await ogrenciOlayEkle(
          yeni.ogrenciId || od.ogrenciId,
          yeni.sinifId || od.sinifId,
          si0 ? si0.ad : '?',
          'odeme_duzenlendi',
          null,
          null,
          { ...ek, odemeId: od.id, detay: _farklar }
        );
      }
      _poll('odemeler');
      try {
        renderAll();
      } catch (_) {}
      ata__ONAYSIZ(Date.now());
      return true;
    }
    const mevcut = (await fsTumBelgeler('onay_talepleri')).find(x => x.durum === 'bekliyor' && x.odemeId === od.id);
    if (mevcut) {
      showToast(t('onay_zaten'), 'error');
      return false;
    }
    const og = S.ogrenciler.find(o => o.id === od.ogrenciId),
      si = S.siniflar.find(x => x.id === od.sinifId);
    const kayit = {
      tip,
      odemeId: od.id,
      ogrenciId: od.ogrenciId || null,
      sinifId: od.sinifId || null,
      ogrenciAd: og ? og.ad + ' ' + (og.soyad || '') : '?',
      sinifAd: si ? si.ad : '?',
      eski: JSON.parse(JSON.stringify(od)),
      yeni: yeni ? JSON.parse(JSON.stringify(yeni)) : null,
      farklar: _farklar,
      talepEden: onayKendiEposta(),
      talepZaman: Date.now(),
      durum: 'bekliyor'
    };
    const r = await db.collection('onay_talepleri').add(kayit);
    ONAY_LISTE.push({ ...kayit, id: r.id });
    return true;
  } catch (e) {
    showToast('Talep gönderilemedi: ' + e.message, 'error');
    return false;
  }
}
// Genel onay talebi: kritik bir işlem doğrudan yapılmaz; ONAY_ISLEM[islem] başka bir yönetici onaylayınca çalıştırılır.
/** @param {string} islem @param {string} hedefAd */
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
export const onayMesaji = (m, tur) => (tur && onayKapaliMi(tur) ? m : m + '\n\n' + t('onay_gonderilecek'));

// Başka modüllerden değiştirilebilen değerler
export function ata_ONAY_LISTE(v) {
  return (ONAY_LISTE = v);
}
