import { sarmala } from '../cekirdek/ekler.js';
import { S } from '../cekirdek/durum.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { kayitOzet } from '../ogrenci/kayit-ozeti.js';
import { ogDonukMu } from '../ogrenci/ogrenci-bilgi.js';
import { toggleClear } from '../ortak/arama-kutusu.js';
import { ozelDersPaketiVarMi } from '../ozel-ders/ozel-ogrenciler.js';
import { ogDetayHak } from '../ortak/hak-metni.js';

/* Ana Sayfa arama */

let zt = 0,
  Q = '';
/** @param {string} x */
function ka(x) {
  return String(x || '')
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}
/** @param {string} x */
function esc(x) {
  return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
/** @param {number} n */
function para(n) {
  return Math.round(n || 0).toLocaleString((LC && LC()) || 'tr-TR') + ' ₺';
}
/** @param {string} s */
function tarih(s) {
  var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || '');
  if (!m) return '';
  return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString((LC && LC()) || 'tr-TR', {
    day: 'numeric',
    month: 'long'
  });
}
/** @param {string} hay @param {string[]} tokens */
function eslesir(hay, tokens) {
  for (var i = 0; i < tokens.length; i++) {
    if (hay.indexOf(tokens[i]) < 0) return false;
  }
  return true;
}
/** @param {Ogrenci} og */
function ogSinifKayitlari(og) {
  return S.siniflar.filter(function (si) {
    return (si.kayitlar || []).some(function (k) {
      return k.ogrenciId === og.id;
    });
  });
}
/** @param {Ogrenci} og */
function durumHap(og) {
  var d = og.durum || 'aktif';
  if (og.asistan) return L3('Asistan', 'Assistant', 'Ассистент');
  if (d === 'pasif') return L3('Pasif', 'Inactive', 'Неактивен');
  try {
    if (ogDonukMu(og)) return L3('Donuk', 'Frozen', 'Заморожен');
  } catch (e) {}
  return '';
}
/** @param {Ogrenci} og */
function ogKart(og) {
  var sinifs = ogSinifKayitlari(og),
    hap = durumHap(og);
  var chips = sinifs
    .map(function (si) {
      var h = '';
      try {
        h = ogDetayHak(og.id, si.id) || '';
      } catch (e) {}
      var pasifSi = (si.durum || 'aktif') === 'pasif';
      var _oz = null;
      try {
        _oz = kayitOzet(og.id, si.id);
      } catch (e) {}
      if (_oz)
        return (
          '<div class="ara-sk" onclick="openSinifDetay(\'' +
          esc(si.id) +
          '\')"><div class="cs-ust"><div style="min-width:0;flex:1;font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' +
          esc(si.ad) +
          (pasifSi ? ' (' + L3('kapalı', 'closed', 'закрыт') + ')' : '') +
          '</div>' +
          _oz.sag +
          '</div>' +
          _oz.alt +
          '</div>'
        );
      return (
        '<button class="ara-chip" onclick="openSinifDetay(\'' +
        esc(si.id) +
        '\')"><b>' +
        esc(si.ad) +
        (pasifSi ? ' (' + L3('kapalı', 'closed', 'закрыт') + ')' : '') +
        '</b>' +
        (h ? '<small>' + esc(h) + '</small>' : '') +
        '</button>'
      );
    })
    .join('');
  var ozel = false;
  try {
    ozel = ozelDersPaketiVarMi(og.id);
  } catch (e) {}
  if (ozel)
    chips +=
      '<span class="ara-chip" style="cursor:default"><b>' +
      L3('Özel ders', 'Private lessons', 'Индивидуальные') +
      '</b></span>';
  var od = S.odemeler
    .filter(function (o) {
      return o.ogrenciId === og.id;
    })
    .sort(function (a, b) {
      return String(b.tarih || '').localeCompare(String(a.tarih || '')) || (b.olusturma || 0) - (a.olusturma || 0);
    })
    .slice(0, 3);
  var odH = od.length
    ? od
        .map(function (o) {
          var si = S.siniflar.find(function (x) {
            return x.id === o.sinifId;
          });
          var ad = si ? si.ad : '';
          var net = (o.tutar || 0) - ((o.iade && o.iade.tutar) || 0);
          var son = o.hediye
            ? L3('Hediye', 'Gift', 'Подарок')
            : o.iade && o.iade.tutar
              ? para(net) + ' · ' + L3('iade', 'refund', 'возврат')
              : para(o.tutar);
          return (
            '<div class="ara-odeme"><span>' +
            esc(tarih(o.tarih)) +
            (ad ? ' · ' + esc(ad) : '') +
            '</span><span>' +
            son +
            '</span></div>'
          );
        })
        .join('')
    : '<div class="ara-alt">' + L3('Ödeme yok', 'No payments', 'Оплат нет') + '</div>';
  var ilk = sinifs.filter(function (si) {
    return (si.durum || 'aktif') !== 'pasif';
  })[0];
  return (
    '<div class="card ara-kart">' +
    '<div class="ara-ust"><div style="min-width:0"><div class="ara-ad"><span class="og-ad-r og-ad-' +
    esc(og.cinsiyet || '') +
    '">' +
    esc((og.ad || '') + ' ' + (og.soyad || '')) +
    '</span></div>' +
    (og.tel ? '<div class="ara-alt">' + esc(og.tel) + '</div>' : '') +
    '</div>' +
    (hap ? '<span class="ara-durum">' + hap + '</span>' : '') +
    '</div>' +
    (chips
      ? '<div class="ara-bol">' +
        (sinifs.length ? '<div class="ara-bol-et">' + L3('Sınıflar', 'Classes', 'Классы') + '</div>' : '') +
        '<div class="ara-chipler">' +
        chips +
        '</div></div>'
      : '') +
    '<div class="ara-bol"><div class="ara-bol-et">' +
    L3('Son ödemeler', 'Recent payments', 'Последние оплаты') +
    '</div>' +
    odH +
    '</div>' +
    '<div class="ara-islem"><button class="btn btn-accent btn-sm" onclick="openOgDetay(\'' +
    esc(og.id) +
    '\')">' +
    L3('Öğrenci Kartı', 'Student card', 'Карточка ученика') +
    '</button>' +
    (ilk
      ? '<button class="btn btn-ghost btn-sm" onclick="openOdemeModal(\'' +
        esc(og.id) +
        "','" +
        esc(ilk.id) +
        '\')">' +
        L3('Ödeme Al', 'Take payment', 'Принять оплату') +
        '</button>'
      : '') +
    '</div></div>'
  );
}
/** @param {Sinif} si */
function siniflKart(si) {
  var eg = [si.egitmenId, si.egitmen2Id]
    .map(function (id) {
      var e = S.egitmenler.find(function (x) {
        return x.id === id;
      });
      return e ? e.ad : '';
    })
    .filter(Boolean)
    .join(', ');
  var n = (si.kayitlar || [])
    .filter(function (k, i, a) {
      return (
        a.findIndex(function (x) {
          return x.ogrenciId === k.ogrenciId;
        }) === i
      );
    })
    .filter(function (k) {
      var og = S.ogrenciler.find(function (o) {
        return o.id === k.ogrenciId;
      });
      return og && (og.durum || 'aktif') !== 'pasif';
    }).length;
  var kapali = (si.durum || 'aktif') === 'pasif';
  var alt = [
    (si.gun || '') + (si.saat ? ' · ' + si.saat : ''),
    eg,
    L3(n + ' öğrenci', n + ' students', n + ' учеников')
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    '<div class="card ara-kart ara-sinif" onclick="openSinifDetay(\'' +
    esc(si.id) +
    '\')"><div class="ara-metin"><div class="ara-ad">' +
    esc(si.ad) +
    (kapali ? ' (' + L3('kapalı', 'closed', 'закрыт') + ')' : '') +
    '</div><div class="ara-alt">' +
    esc(alt) +
    '</div></div><span class="chev-btn">›</span></div>'
  );
}
function araCiz() {
  var el = document.getElementById('ara-sonuc');
  if (!el) return;
  var q = ka(Q).trim();
  if (!q) {
    el.innerHTML = '';
    return;
  }
  var tokens = q.split(/\s+/).filter(Boolean),
    rakam = q.replace(/\D/g, '');
  var ogs = S.ogrenciler.filter(function (o) {
    var hay = ka((o.ad || '') + ' ' + (o.soyad || '') + ' ' + (o.tel || ''));
    if (eslesir(hay, tokens)) return true;
    return (
      rakam.length >= 3 &&
      String(o.tel || '')
        .replace(/\D/g, '')
        .indexOf(rakam) >= 0
    );
  });
  ogs.sort(function (a, b) {
    var pa = a.durum === 'pasif' ? 1 : 0,
      pb = b.durum === 'pasif' ? 1 : 0;
    return pa - pb || ka(a.ad + a.soyad).localeCompare(ka(b.ad + b.soyad));
  });
  var sis = S.siniflar.filter(function (si) {
    var eg = [si.egitmenId, si.egitmen2Id]
      .map(function (id) {
        var e = S.egitmenler.find(function (x) {
          return x.id === id;
        });
        return e ? e.ad : '';
      })
      .join(' ');
    return eslesir(ka(si.ad + ' ' + (si.gun || '') + ' ' + (si.saat || '') + ' ' + eg), tokens);
  });
  sis.sort(function (a, b) {
    var pa = a.durum === 'pasif' ? 1 : 0,
      pb = b.durum === 'pasif' ? 1 : 0;
    return pa - pb || ka(a.ad).localeCompare(ka(b.ad));
  });
  var LO = 5,
    LS = 4,
    h = '';
  if (ogs.length) {
    h +=
      '<div class="ara-baslik">' +
      L3('Öğrenciler', 'Students', 'Ученики') +
      '</div>' +
      ogs.slice(0, LO).map(ogKart).join('');
    if (ogs.length > LO)
      h +=
        '<div class="ara-daha">' +
        L3(
          '+' + (ogs.length - LO) + ' daha — aramayı daraltın',
          '+' + (ogs.length - LO) + ' more — refine your search',
          'ещё ' + (ogs.length - LO) + ' — уточните запрос'
        ) +
        '</div>';
  }
  if (sis.length) {
    h +=
      '<div class="ara-baslik">' +
      L3('Sınıflar', 'Classes', 'Классы') +
      '</div>' +
      sis.slice(0, LS).map(siniflKart).join('');
    if (sis.length > LS)
      h +=
        '<div class="ara-daha">' +
        L3(
          '+' + (sis.length - LS) + ' daha — aramayı daraltın',
          '+' + (sis.length - LS) + ' more — refine your search',
          'ещё ' + (sis.length - LS) + ' — уточните запрос'
        ) +
        '</div>';
  }
  if (!h) h = '<div class="ara-bos">' + t('no_result') + '</div>';
  el.innerHTML = h;
}
/** @param {string} v */
export function araYaz(v) {
  Q = v || '';
  toggleClear('ara-input-clear', Q);
  clearTimeout(zt);
  zt = setTimeout(araCiz, 120);
}
export function araTemizle() {
  var i = document.getElementById('ara-input');
  if (i) {
    i.value = '';
    i.focus();
  }
  Q = '';
  toggleClear('ara-input-clear', '');
  araCiz();
}
function dilYenile() {
  var i = document.getElementById('ara-input');
  if (i) i.placeholder = L3('Öğrenci veya sınıf ara', 'Search student or class', 'Поиск ученика или класса');
  araCiz();
}
/** @param {string} ad */
function sar(ad) {
  var f = window[ad];
  if (typeof f !== 'function' || f.__ara) return;
  sarmala(
    ad,
    (/** @type {Function} */ f) =>
      function () {
        var r = f.apply(this, arguments);
        try {
          dilYenile();
        } catch (e) {}
        return r;
      }
  );
  window[ad].__ara = 1;
}

export function baslat() {
  window.addEventListener('load', function () {
    sar('renderAll');
    sar('cycleLang');
    setTimeout(dilYenile, 300);
  });
}
