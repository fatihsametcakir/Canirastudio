import { VIDEO_CACHE, VS_ACIK, VS_MENU_OPEN, ensureVideoCount, loadPlaylistInto } from './ders-videolari.js';
import { S } from '../cekirdek/durum.js';
import { sarmala } from '../cekirdek/ekler.js';
import { t } from '../dil/ceviri.js';
import { bosCta } from '../ortak/metin.js';
import { RENK_BAR } from '../ortak/renkler.js';

/* Ders Videoları: aktif/kapalı gruplar + sınıf filtresi */
let VS_FILTRE = '',
  VS_KAPALI_ACIK = false;
/** @param {string} x */
function vsEsc(x) {
  return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}
/** @param {string} x */
function vsNorm(x) {
  return (x || '').toString().trim().toLocaleLowerCase('tr');
}
function vsBagliSinif(vs) {
  var l = S.siniflar || [];
  if (vs.sinifId) {
    var b = l.find(function (s) {
      return s.id === vs.sinifId;
    });
    if (b) return b;
  }
  var n = vsNorm(vs.ad);
  var tam = l.filter(function (s) {
    return vsNorm(s.ad) === n;
  });
  if (tam.length)
    return tam.sort(function (a, b) {
      return (a.durum === 'pasif' ? 1 : 0) - (b.durum === 'pasif' ? 1 : 0);
    })[0];
  if (n.length < 4) return null;
  var kismi = l.filter(function (s) {
    var a = vsNorm(s.ad);
    return a.length >= 4 && (a.indexOf(n) >= 0 || n.indexOf(a) >= 0);
  });
  return kismi.length === 1 ? kismi[0] : null;
}
/** @param {{ ad: string, id: string, playlistId: string, durum?: Durum }} vs */
function vsKapaliMi(vs) {
  var s = vsBagliSinif(vs);
  return !!(s && s.durum === 'pasif');
}
let VS_FILTRE_KAPALI = '';
export let VS_LISTE = '';
/** @param {string} v */
export function vsFiltreSec(v) {
  VS_FILTRE = v;
  VS_LISTE = '';
  renderVideolar();
}
/** @param {string} v */
export function vsFiltreKapaliSec(v) {
  VS_FILTRE_KAPALI = v;
  VS_LISTE = '';
  VS_KAPALI_ACIK = true;
  renderVideolar();
}
export function vsKapaliToggle() {
  VS_KAPALI_ACIK = !VS_KAPALI_ACIK;
  renderVideolar();
}
/** @param {{ ad: string, id: string, playlistId: string, durum?: Durum }} vs @param {number} i */
function vsKartHtml(vs, i) {
  var acik = VS_ACIK.has(vs.id),
    renk = RENK_BAR[i % RENK_BAR.length],
    cached = VIDEO_CACHE[vs.playlistId];
  var badgeMetin = cached
    ? cached.items.length
      ? cached.items.length + ' ' + t('video')
      : t('henuz_video_yok')
    : t('yukleniyor');
  return (
    '<div class="video-kart' +
    (acik ? ' expanded' : '') +
    '" id="vs-card-' +
    vs.id +
    '" style="--vk-c:' +
    renk +
    ';" onclick="toggleVideoSinif(\'' +
    vs.id +
    '\')">' +
    '<div class="vk-satir"><div class="vk-ikon">🎬</div><div class="vk-metin"><div class="vk-ad">' +
    vs.ad +
    '</div><span class="vk-badge" id="vs-badge-' +
    vs.id +
    '">' +
    badgeMetin +
    '</span>' +
    (vsBagliSinif(vs)
      ? ''
      : '<span class="vk-bagsiz" onclick="event.stopPropagation();openVideoSinifModal(\'' +
        vs.id +
        '\')">Sınıf bağlı değil · bağla ›</span>') +
    '</div>' +
    '<span class="vk-dots" onclick="event.stopPropagation();toggleVideoMenu(\'' +
    vs.id +
    '\')">⋯</span><span class="vk-chevron">⌄</span></div>' +
    (VS_MENU_OPEN === vs.id
      ? '<div class="vk-menu" onclick="event.stopPropagation();"><button onclick="toggleVideoMenu(null);openVideoSinifModal(\'' +
        vs.id +
        '\')">' +
        t('btn_duzenle') +
        '</button><div class="vk-menu-divider"></div><button class="danger" onclick="toggleVideoMenu(null);silVideoSinif(\'' +
        vs.id +
        '\')">🗑 ' +
        t('btn_sil') +
        '</button></div>'
      : '') +
    (acik ? '<div id="vs-videos-' + vs.id + '"></div>' : '') +
    '</div>'
  );
}
export function renderVideolar() {
  var el = document.getElementById('videolar-list');
  if (!el) return;
  /* Filtre listesi açıkken (arka plan yenilemesi) öğeyi yeniden çizme: aksi halde açılır liste ekranda asılı kalır. Seçim yapılınca zaten çizilir. */
  var tum = /** @type {any[]} */ ([]).concat(S.videoSiniflar).sort(function (a, b) {
    return a.ad.localeCompare(b.ad, 'tr');
  });
  if (!tum.length) {
    el.className = '';
    el.innerHTML =
      '<div class="empty"><div class="empty-icon">🎬</div><div class="empty-text">' +
      t('empty_sinif') +
      '</div>' +
      bosCta('İlk sınıfı ekle', 'openVideoSinifModal()') +
      '</div>';
    return;
  }
  var idx = {};
  tum.forEach(function (v, i) {
    idx[v.id] = i;
  });
  var tumAktif = tum.filter(function (v) {
      return !vsKapaliMi(v);
    }),
    tumKapali = tum.filter(vsKapaliMi);
  if (
    VS_FILTRE &&
    !tumAktif.some(function (v) {
      return v.id === VS_FILTRE;
    })
  )
    VS_FILTRE = '';
  if (
    VS_FILTRE_KAPALI &&
    !tumKapali.some(function (v) {
      return v.id === VS_FILTRE_KAPALI;
    })
  )
    VS_FILTRE_KAPALI = '';
  var aktif = VS_FILTRE
    ? tumAktif.filter(function (v) {
        return v.id === VS_FILTRE;
      })
    : tumAktif;
  var kapali = VS_FILTRE_KAPALI
    ? tumKapali.filter(function (v) {
        return v.id === VS_FILTRE_KAPALI;
      })
    : tumKapali;
  var liste = aktif.concat(kapali);
  /** @param {{ ad: string, id: string, playlistId: string, durum?: Durum }[]} l @param {string} sec @param {string} fn @param {string} ad @param {string} key */
  function sel(l, sec, fn, ad, key) {
    return (
      '<div class="vs-filtre-kap"><select aria-label="' +
      ad +
      '" onchange="' +
      fn +
      '(this.value)"><option value="">' +
      ad +
      ' (' +
      l.length +
      ')</option>' +
      l
        .map(function (v) {
          return '<option value="' + v.id + '"' + (v.id === sec ? ' selected' : '') + '>' + vsEsc(v.ad) + '</option>';
        })
        .join('') +
      '</select></div>'
    );
  }
  var h = '';
  if (tumAktif.length) h += sel(tumAktif, VS_FILTRE, 'vsFiltreSec', 'Tüm aktif sınıflar', 'akt');
  h += '<div class="vs-baslik"><span>Aktif sınıflar (' + aktif.length + ')</span></div>';
  h += aktif.length
    ? aktif
        .map(function (v) {
          return vsKartHtml(v, idx[v.id]);
        })
        .join('')
    : '<div class="vs-bos">Aktif sınıf yok</div>';
  if (tumKapali.length) {
    h +=
      '<div class="vs-baslik tik" onclick="vsKapaliToggle()"><span>🔒 Kapalı sınıflar (' +
      tumKapali.length +
      ')</span><span class="vs-ok" style="transform:rotate(' +
      (VS_KAPALI_ACIK ? 180 : 0) +
      'deg)">⌄</span></div>';
    if (VS_KAPALI_ACIK) {
      h +=
        sel(tumKapali, VS_FILTRE_KAPALI, 'vsFiltreKapaliSec', 'Tüm kapalı sınıflar', 'kap') +
        kapali
          .map(function (v) {
            return vsKartHtml(v, idx[v.id]);
          })
          .join('');
    }
  }
  el.className = '';
  el.innerHTML = h;
  VS_ACIK.forEach(function (id) {
    var vs = liste.find(function (v) {
      return v.id === id;
    });
    if (vs && document.getElementById('vs-videos-' + id)) loadPlaylistInto(vs.playlistId, id);
  });
  liste.forEach(function (vs) {
    if (vs.playlistId) ensureVideoCount(vs.id, vs.playlistId);
  });
}
function sifirla() {
  VS_LISTE = '';
  VS_FILTRE = '';
  VS_FILTRE_KAPALI = '';
  VS_KAPALI_ACIK = false;
}

export function baslat() {
  sarmala(
    'showPage',
    (/** @type {Function} */ sp) =>
      function (/** @type {string} */ p) {
        sifirla(); /* sayfaya girerken de, sayfadan çıkarken de filtreler sıfırlanır */
        var r = sp.apply(this, arguments);
        if (p === 'videolar') {
          try {
            renderVideolar();
          } catch (e) {}
        }
        return r;
      }
  );
  sarmala(
    'drawerAc',
    (/** @type {Function} */ da) =>
      function () {
        VS_LISTE = '';
        return da.apply(this, arguments);
      }
  );
  sarmala(
    'openVideoSinifModal',
    (/** @type {Function} */ orj) =>
      function (/** @type {string | undefined} */ id) {
        orj(id);
        var sel = document.getElementById('vs-sinif');
        if (!sel) return;
        var vs = id
          ? S.videoSiniflar.find(function (v) {
              return v.id === id;
            })
          : null;
        var l = /** @type {Sinif[]} */ ([]).concat(S.siniflar).sort(function (a, b) {
          var ap = a.durum === 'pasif' ? 1 : 0,
            bp = b.durum === 'pasif' ? 1 : 0;
          return ap - bp || a.ad.localeCompare(b.ad, 'tr');
        });
        sel.innerHTML =
          '<option value="">Otomatik (ada göre)</option>' +
          l
            .map(function (s) {
              return (
                '<option value="' + s.id + '">' + vsEsc(s.ad) + (s.durum === 'pasif' ? ' (kapalı)' : '') + '</option>'
              );
            })
            .join('');
        sel.value = (vs && vs.sinifId) || '';
      }
  );
}
