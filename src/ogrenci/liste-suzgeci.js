/* Öğrenciler listesinin süzgeçleri: durum, cinsiyet, eğitmen, sınıf, dans türü, sıralama */
import { ekraniCiz } from '../cekirdek/cizim.js';
import {
  OG_AD_TERS,
  OG_CINSIYET,
  OG_FILTER,
  OG_GRUPLU,
  OG_SIRALAMA,
  ata_OG_AD_TERS,
  ata_OG_CINSIYET,
  ata_OG_FILTER,
  ata_OG_GRUPLU,
  ata_OG_SIRALAMA
} from '../odeme/odeme-formu.js';
import { L3, LANG, t } from '../dil/ceviri.js';
import { S } from '../cekirdek/durum.js';
import { dansAd, dansAdCevir, dansTuruId } from '../sinif/dans-turleri.js';
import { OG_DANS, ata_OG_DANS, ogDansKutu } from './dans-suzgeci.js';
import { ozelPaketAktifMi } from '../hesap/ozel-ders.js';
import { ogDonukMu } from './ogrenci-bilgi.js';

export let OG_EGITMEN = 'hepsi',
  OG_SINIF = 'hepsi';
export function setOgEgitmen(v) {
  OG_EGITMEN = v;
  ekraniCiz('ogrenciler');
}
export function setOgSinif(v) {
  OG_SINIF = v;
  setOgGruplu(true);
}
/** @param {boolean} gruplu */
export function setOgGruplu(gruplu) {
  ata_OG_GRUPLU(gruplu);
  const gb = document.getElementById('og-sinif-sel');
  const tb = document.getElementById('btn-tumunu');
  const sr = document.getElementById('og-siralama-row');
  if (gb) {
    gb.style.setProperty('background-color', gruplu ? 'var(--greenbg)' : 'var(--surface2)', 'important');
    gb.style.setProperty('color', gruplu ? 'var(--green)' : 'var(--text)', 'important');
  }
  if (tb) {
    tb.style.background = gruplu ? 'var(--surface2)' : 'var(--greenbg)';
    tb.style.color = gruplu ? 'var(--text2)' : 'var(--green)';
    tb.style.border = gruplu ? '1px solid var(--border2)' : '1px solid #34d39966';
    tb.style.boxShadow = gruplu ? 'none' : '0 3px 10px -3px #34d39970';
  }
  if (sr) sr.style.display = gruplu ? 'none' : 'flex';
  ekraniCiz('ogrenciler');
}
export function setOgSiralama(tip) {
  if (tip === 'ad') ata_OG_AD_TERS(OG_SIRALAMA === 'ad' ? !OG_AD_TERS : false); // A-Z butonuna tekrar basınca Z-A
  ata_OG_SIRALAMA(tip);
  if (tip === 'pasif' && OG_FILTER === 'aktif') setOgrenciFilter('pasif'); // pasif sıralaması aktif listede anlamsız
  {
    const ab = document.getElementById('sir-ad');
    if (ab) ab.textContent = OG_AD_TERS ? '↑ Z-A' : 'A-Z ↓';
  } /* ok: A-Z yukarıdan aşağı ↓ (Z'nin sağında), Z-A aşağıdan yukarı ↑ (Z'nin solunda) */
  ['ad', 'son', 'ilk', 'pasif'].forEach(t => {
    const b = document.getElementById('sir-' + t);
    if (!b) return;
    b.classList.toggle('sir-act', tip === t);
    if (tip === t) {
      b.style.background = 'var(--greenbg)';
      b.style.color = 'var(--green)';
      b.style.border = '1px solid #34d39966';
      b.style.boxShadow = '0 3px 10px -3px #34d39970';
    } else {
      b.style.background = 'var(--surface2)';
      b.style.color = 'var(--text2)';
      b.style.border = '1px solid var(--border2)';
      b.style.boxShadow = 'none';
    }
  });
  ekraniCiz('ogrenciler');
}
/** @param {string} f */
function setOgrenciFilter(f) {
  ata_OG_FILTER(f);
  ata_OG_CINSIYET('hepsi');
  ekraniCiz('ogrenciler');
}
export function setOgDurum(d) {
  ata_OG_FILTER(d);
  ekraniCiz('ogrenciler');
}
export function setOgCinsiyet(c) {
  ata_OG_CINSIYET(c);
  ekraniCiz('ogrenciler');
}
export function ogFiltreTemizle() {
  ata_OG_FILTER('aktif');
  ata_OG_CINSIYET('hepsi');
  OG_EGITMEN = 'hepsi';
  OG_SINIF = 'hepsi';
  ata_OG_DANS('hepsi');
  ekraniCiz('ogrenciler');
}
/** @param {number} adet */
export function ogOzetYaz(adet) {
  const kutu = document.getElementById('og-ozet'),
    mt = document.getElementById('og-ozet-metin');
  if (!kutu || !mt) return;
  const varsayilan =
    OG_FILTER === 'aktif' &&
    OG_CINSIYET === 'hepsi' &&
    OG_EGITMEN === 'hepsi' &&
    OG_SINIF === 'hepsi' &&
    OG_DANS === 'hepsi';
  if (varsayilan) {
    kutu.style.display = 'none';
    return;
  }
  const p = [
    {
      aktif: t('filter_aktif'),
      pasif: t('og_seg_pasif') || t('filter_pasif'),
      dondu: t('donuk_kisa'),
      hepsi: t('tumu') || 'Tümü'
    }[OG_FILTER]
  ];
  if (OG_CINSIYET !== 'hepsi') p.push(OG_CINSIYET === 'k' ? t('ot_kadin') : t('ot_erkek'));
  if (OG_EGITMEN !== 'hepsi') {
    const e = S.egitmenler.find(x => x.id === OG_EGITMEN);
    if (e) p.push(e.ad);
  }
  if (OG_SINIF !== 'hepsi') p.push(OG_SINIF);
  if (OG_DANS !== 'hepsi' && typeof dansAd === 'function') p.push(dansAdCevir(dansAd(OG_DANS)));
  mt.innerHTML = p.join(' · ') + ' → <b style="color:var(--green);">' + adet + ' ' + t('og_adet_sfx') + '</b>';
  kutu.style.display = 'flex';
}
export function ogFiltreKutulari() {
  const es = document.getElementById('og-egitmen-sel'),
    ss = document.getElementById('og-sinif-sel');
  if (!es || !ss) return;
  if (OG_EGITMEN !== 'hepsi' && !S.egitmenler.some(e => e.id === OG_EGITMEN)) OG_EGITMEN = 'hepsi';
  es.innerHTML =
    '<option value="hepsi">' +
    (LANG === 'en'
      ? innerWidth < 350
        ? 'Instructors'
        : 'All instructors'
      : LANG === 'ru'
        ? innerWidth < 350
          ? 'Преподав.'
          : 'Все преподаватели'
        : innerWidth < 350
          ? 'Eğitmenler'
          : 'Tüm eğitmenler') +
    '</option>' +
    [...S.egitmenler]
      .sort((a, b) => (a.ad || '').localeCompare(b.ad || '', 'tr'))
      .map(e => `<option value="${e.id}">${e.ad}</option>`)
      .join('');
  es.value = OG_EGITMEN;
  const adlar = [
    ...new Set(
      S.siniflar
        .filter(x => OG_EGITMEN === 'hepsi' || x.egitmenId === OG_EGITMEN || x.egitmen2Id === OG_EGITMEN)
        .map(x => x.ad)
    )
  ].sort((a, b) => a.localeCompare(b, 'tr'));
  if (OG_SINIF !== 'hepsi' && !adlar.includes(OG_SINIF)) OG_SINIF = 'hepsi';
  ss.innerHTML =
    '<option value="hepsi">' +
    (LANG === 'en'
      ? innerWidth < 350
        ? 'Classes'
        : 'All classes'
      : LANG === 'ru'
        ? innerWidth < 350
          ? 'Классы'
          : 'Все классы'
        : innerWidth < 350
          ? 'Sınıflar'
          : 'Tüm sınıflar') +
    '</option>' +
    (() => {
      const acikAd = new Set(S.siniflar.filter(x => (x.durum || 'aktif') !== 'pasif').map(x => x.ad));
      const opt = a => `<option value="${a.replace(/"/g, '&quot;')}">${a}</option>`;
      const ac = adlar.filter(a => acikAd.has(a)),
        kp = adlar.filter(a => !acikAd.has(a));
      if (!kp.length || !ac.length) return adlar.map(opt).join('');
      return (
        '<optgroup label="' +
        L3('Açık sınıflar', 'Active classes', 'Активные группы') +
        '">' +
        ac.map(opt).join('') +
        '</optgroup><optgroup label="' +
        L3('Kapalı sınıflar', 'Closed classes', 'Закрытые группы') +
        '">' +
        kp.map(opt).join('') +
        '</optgroup>'
      );
    })();
  ss.value = OG_SINIF;
  ss.style.setProperty('background-color', OG_GRUPLU ? 'var(--greenbg)' : 'var(--surface2)', 'important');
  ss.style.setProperty('color', OG_GRUPLU ? 'var(--green)' : 'var(--text)', 'important');
  if (typeof ogDansKutu === 'function') ogDansKutu();
}
// Öğrenciler listesi: özel ders öğrencisi mi, bitmemiş paketi var mı ('aktif' / 'pasif'; değilse '')
/** @param {Ogrenci} o */
function ogSinifKaydiVar(o) {
  return S.siniflar.some(si => ogSinifUygun(si) && (si.kayitlar || []).some(k => k.ogrenciId === o.id));
}
/** @param {Ogrenci} o */
export function ogOzelDurum(o) {
  if (o.asistan || OG_SINIF !== 'hepsi' || OG_DANS !== 'hepsi') return '';
  const tum = S.ozelPaketler.filter(p => p.ogrenciId === o.id),
    durum = (o.durum || 'aktif') === 'aktif' ? 'aktif' : 'pasif';
  if (!tum.length) return o.sadeceOzelDers && OG_EGITMEN === 'hepsi' && !ogSinifKaydiVar(o) ? durum : ''; // işaretli, paketi henüz girilmemiş
  const pk = OG_EGITMEN === 'hepsi' ? tum : tum.filter(p => (p.egitmenIds || []).includes(OG_EGITMEN));
  if (!pk.length) return '';
  return durum === 'aktif' && pk.some(ozelPaketAktifMi) ? 'aktif' : 'pasif';
}
// Durum düğmesi (Aktif / Pasif / Donuk / Tümü) bu öğrenciyi listeye alır mı
/** @param {Ogrenci} o @param {string} f */
export function ogListedeMi(o, f) {
  if (f === 'hepsi') return true;
  if (f === 'dondu') return ogDonukMu(o);
  // Eğitmen seçiliyken onunla süren paketi de sınıfı da kalmamış aktif öğrenci listelenmez
  if (f === 'aktif' && OG_EGITMEN !== 'hepsi' && ogOzelDurum(o) === 'pasif' && !ogSinifKaydiVar(o)) return false;
  return ((o.durum || 'aktif') === 'pasif' ? 'pasif' : 'aktif') === f; // öğrencinin gerçek durumu; özel ders paketinin bitmesi pasif yapmaz
}
/** @param {Sinif} si */
export function ogSinifUygun(si) {
  return (
    (OG_DANS === 'hepsi' || (typeof dansTuruId === 'function' && dansTuruId(si) === OG_DANS)) &&
    (OG_SINIF === 'hepsi' || si.ad === OG_SINIF) &&
    (OG_EGITMEN === 'hepsi' || si.egitmenId === OG_EGITMEN || si.egitmen2Id === OG_EGITMEN)
  );
}
