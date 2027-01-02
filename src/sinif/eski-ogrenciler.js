import { sarmala } from '../cekirdek/ekler.js';
import { S } from '../cekirdek/durum.js';
import { AYLAR } from '../cekirdek/tarih.js';
import { L3, LANG, LC } from '../dil/ceviri.js';

export let __eskiOgAcik;

/* Kapalı sınıf: Eski Öğrenciler (99xze) */

/** @param {string} s */
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;');
}
/** @param {Tarih} t */
function tarihUzun(t) {
  if (!t) return '';
  var p = String(t).split('-');
  if (p.length < 3) return t;
  var ay = AYLAR[parseInt(p[1], 10) - 1] || '';
  try {
    if (typeof LANG !== 'undefined' && LANG !== 'tr') {
      return new Date(t + 'T00:00:00').toLocaleDateString(LC(), { day: 'numeric', month: 'long', year: 'numeric' });
    }
  } catch (e) {}
  return parseInt(p[2], 10) + ' ' + ay + ' ' + p[0];
}
/* Kapalı sınıfın eski öğrencileri: {og, tarih, neden} */
/** @param {Sinif} si */
function sinifEskiOgrenciler(si) {
  var simdi = new Set(
    (si.kayitlar || []).map(function (k) {
      return k.ogrenciId;
    })
  );
  var g = S.ogrenciGecmisi || [],
    map = {};
  g.forEach(function (e) {
    if (e.olay !== 'cikis') return;
    var esles = e.sinifId ? e.sinifId === si.id : e.sinifAdi && e.sinifAdi === si.ad;
    if (!esles || simdi.has(e.ogrenciId)) return;
    var o = map[e.ogrenciId];
    if (
      !o ||
      String(e.tarih || '') > String(o.tarih || '') ||
      (e.tarih === o.tarih && (e.olusturma || 0) > (o.olusturma || 0))
    )
      map[e.ogrenciId] = e;
  });
  var sonuc = [];
  Object.keys(map).forEach(function (id) {
    var og = S.ogrenciler.find(function (x) {
      return x.id === id;
    });
    if (!og) return;
    var e = map[id],
      neden;
    var tasindi = g.some(function (x) {
      return (
        x.ogrenciId === id &&
        x.olay === 'giris' &&
        x.sinifId &&
        x.sinifId !== si.id &&
        e.olusturma &&
        x.olusturma &&
        Math.abs(x.olusturma - e.olusturma) < 120000
      );
    });
    var pasif = g.some(function (x) {
      return x.ogrenciId === id && x.olay === 'pasif' && x.tarih === e.tarih;
    });
    neden = tasindi ? 'tasindi' : pasif || (og.durum || 'aktif') === 'pasif' ? 'pasif' : 'cikti';
    sonuc.push({ og: og, tarih: e.tarih || '', neden: neden });
  });
  /* Ödemesi olup çıkış kaydı olmayanlar */
  var odId = {};
  S.odemeler.forEach(function (od) {
    if (od.sinifId === si.id && od.ogrenciId && !simdi.has(od.ogrenciId) && !map[od.ogrenciId]) {
      const t = od.tarih || '';
      if (!(odId[od.ogrenciId] >= t)) odId[od.ogrenciId] = t; // en yeni ödeme
    }
  });
  Object.keys(odId).forEach(function (id) {
    var og = S.ogrenciler.find(function (x) {
      return x.id === id;
    });
    if (!og) return;
    sonuc.push({ og: og, tarih: '', neden: 'kayitsiz', sonOdeme: odId[id] });
  });
  sonuc.sort(function (a, b) {
    return (
      String(b.tarih || '').localeCompare(String(a.tarih || '')) ||
      ((a.og.ad || '') + (a.og.soyad || '')).localeCompare((b.og.ad || '') + (b.og.soyad || ''), 'tr')
    );
  });
  return sonuc;
}
let NEDEN = {
  tasindi: function () {
    return L3('Taşındı', 'Moved', 'Переведён');
  },
  pasif: function () {
    return L3('Pasife Alındı', 'Made Inactive', 'Неактивен');
  },
  cikti: function () {
    return L3('Çıkarıldı', 'Removed', 'Исключён');
  },
  kayitsiz: function () {
    return L3('Çıkış Kaydı Yok', 'No Exit Record', 'Нет записи');
  }
};
/** @param {Sinif} si */
function kartHtml(si) {
  var l = sinifEskiOgrenciler(si);
  var satirlar = l.length
    ? l
        .map(function (x) {
          var og = x.og,
            nm = ((og.ad || '') + ' ' + (og.soyad || '')).trim();
          var alt = x.tarih
            ? L3('Sınıftan Ayrılış: ', 'Left Class: ', 'Выход из группы: ') + tarihUzun(x.tarih)
            : x.sonOdeme
              ? L3('Son ödeme: ', 'Last payment: ', 'Посл. оплата: ') + tarihUzun(x.sonOdeme)
              : '';
          return (
            '<div class="eski-og-satir" style="display:flex;align-items:center;gap:8px;padding:8px 0;border-top:1px solid var(--border2);">' +
            '<div style="min-width:0;flex:1;"><div style="font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"><span class="og-ad-r og-ad-' +
            (og.cinsiyet || '') +
            '">' +
            esc(nm) +
            '</span></div>' +
            (alt
              ? '<div style="font-size:11px;color:var(--text3);margin-top:2px;white-space:nowrap;">' +
                esc(alt) +
                '</div>'
              : '') +
            '</div>' +
            '<span class="bil-hap" style="flex:none;">' +
            esc(NEDEN[x.neden]()) +
            '</span></div>'
          );
        })
        .join('')
    : '<div style="font-size:13px;color:var(--text3);padding:10px 0 2px;text-align:center;border-top:1px solid var(--border2);">' +
      esc(L3('Kayıtlı eski öğrenci bulunamadı', 'No former students found', 'Бывших учеников не найдено')) +
      '</div>';
  var acik = !!__eskiOgAcik[si.id];
  var oc = 'color-mix(in srgb,var(--text) 50%,transparent)';
  return (
    '<div class="card eski-og-kart" data-si="' +
    esc(si.id) +
    '" style="padding:10px 14px;margin-top:var(--bosluk,4px);">' +
    '<div class="eski-og-bas" onclick="eskiOgAcKapat(this)" style="display:flex;align-items:center;gap:8px;cursor:pointer;">' +
    '<div style="font-size:13px;font-weight:700;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">🎓 ' +
    esc(L3('Eski Öğrenciler', 'Former Students', 'Бывшие ученики')) +
    ' · ' +
    l.length +
    '</div>' +
    '<span class="eski-og-ok" style="display:inline-flex;align-items:center;justify-content:center;flex:none;box-sizing:border-box;width:var(--ok-boy,28px);height:var(--ok-boy,28px);border-radius:50%;border:1.5px solid ' +
    oc +
    ';background:color-mix(in srgb,var(--text) 8%,transparent);color:var(--text2);font-size:20px;font-weight:700;line-height:1;padding:0 0 2px;transform:rotate(' +
    (acik ? 180 : 0) +
    'deg);">⌄</span></div>' +
    '<div class="eski-og-govde" style="display:' +
    (acik ? 'block' : 'none') +
    ';margin-top:8px;">' +
    satirlar +
    '</div></div>'
  );
}
export function eskiOgAcKapat(bas) {
  var k = bas.closest('.eski-og-kart');
  if (!k) return;
  var g = k.querySelector('.eski-og-govde'),
    ok = k.querySelector('.eski-og-ok');
  var ac = g.style.display === 'none';
  g.style.display = ac ? 'block' : 'none';
  ok.style.transform = 'rotate(' + (ac ? 180 : 0) + 'deg)';
  __eskiOgAcik[k.getAttribute('data-si')] = ac;
}

export function baslat() {
  __eskiOgAcik = __eskiOgAcik || {};
  sarmala(
    'renderSinifDetay',
    (/** @type {Function} */ o) =>
      function (/** @type {string | null} */ siId) {
        var r = o.apply(this, arguments);
        try {
          var el = document.getElementById('sinif-detay-content');
          if (!el) return r;
          var eskiK = el.querySelector('.eski-og-kart');
          if (eskiK) eskiK.remove();
          var si = S.siniflar.find(function (x) {
            return x.id === siId;
          });
          /* Kapalı sınıfta her zaman; aktif sınıfta yalnızca eski öğrenci varsa (Fatih 20 Aralık 21:20). Sınıfa geri dönen öğrenci 'simdi' kümesinde olduğundan listeden düşer */
          if (si && (si.durum === 'pasif' || sinifEskiOgrenciler(si).length))
            el.insertAdjacentHTML('beforeend', kartHtml(si));
        } catch (e) {}
        return r;
      }
  );
}
