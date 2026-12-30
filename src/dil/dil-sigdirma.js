import { boy, enBuyuk, geri, icTasar, oz, satirSay, sifirla, sorunlu, sp, turAyir, uzunMu } from './sigdirma-olcumu.js';
import { LANG } from './ceviri.js';
import { trkMetin, trkRev } from './turkce-karsiligi.js';

export let __trkHata;
/* Dil değişince kutuya sığdırma: Türkçe tasarım referanstır (her satır, etiket, düğme, hap Türkçe'de tek satıra ve kutusuna sığar; kart yükseklikleri buna göre).
   EN/RU'da çevrilmiş metin ikinci satıra düşüyor ya da kutudan taşıyorsa, yazının puntosu (içindeki alt yazılarla orantılı) tek satıra sığana kadar küçülür (en çok %62'ye kadar).
   Bu hâlde bile sığmazsa normal (çok satırlı) görünüme döner. Türkçe'de hiçbir şeye dokunmaz; Türkçe'ye dönünce eski punto geri gelir.
   Hedef: içinde blok öğe olmayan, en çok 100 karakterlik metin öğeleri (satır, etiket, düğme, hap, sekme, başlık). Uzun paragraflara dokunulmaz. */
export let FG = 0,
  kayit = new Set(),
  bekle = false,
  YOK = /^(SCRIPT|STYLE|SVG|PATH|OPTION|SELECT|TEXTAREA|INPUT|CANVAS|HEAD|META|LINK|BR)$/i;
function uygula(liste) {
  while (liste.length) {
    var t = turAyir(liste, function (x) {
      return x[0];
    });
    liste = t[1];
    /** @type {any[]} */
    var L = t[0].map(function (x) {
      var el = x[0],
        cs = getComputedStyle(el),
        d = { l: /** @type {any[]} */ ([]), nw: cs.whiteSpace !== 'nowrap', mw: !parseFloat(cs.minWidth) };
      if (d.nw && uzunMu(el)) d.nw = false; // uzun açıklamalar birden çok satırda kalır, yalnızca puntosu küçülür
      if (d.mw && !/flex/.test(getComputedStyle(el.parentElement || el).display)) d.mw = false;
      return { el: el, key: x[1], cs: cs, d: d, h0: 0, ok: false };
    });
    L.forEach(function (x) {
      if (x.d.nw) sp(x.el, 'white-space', 'nowrap');
      if (x.d.mw) sp(x.el, 'min-width', '0');
    });
    L.forEach(function (x) {
      var el = x.el,
        cs = x.cs,
        d = x.d;
      function lhOlc(e, c) {
        var v = c.lineHeight;
        if (/px$/.test(v)) return parseFloat(v);
        if (c.display === 'inline' || e.children.length) return 0;
        if (satirSay(e) !== 1) return 0;
        var h = e.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom);
        return h > 0 ? h : 0;
      }
      d.l.push({ e: el, f: parseFloat(cs.fontSize), h: lhOlc(el, cs) });
      el.querySelectorAll('*').forEach(function (c) {
        if (c.closest('svg')) return;
        var cc = getComputedStyle(c),
          f = parseFloat(cc.fontSize);
        if (f && !c.children.length) d.l.push({ e: c, f: f, h: lhOlc(c, cc) });
      });
      el.__ds = d;
      kayit.add(el);
      if (cs.display !== 'inline') {
        x.h0 = boy(el).height;
        if (cs.boxSizing !== 'border-box')
          x.h0 -=
            (parseFloat(cs.paddingTop) || 0) +
            (parseFloat(cs.paddingBottom) || 0) +
            (parseFloat(cs.borderTopWidth) || 0) +
            (parseFloat(cs.borderBottomWidth) || 0);
      }
    });
    enBuyuk(
      L,
      11,
      function (x, k) {
        var oran = 1 - k * 0.035;
        x.d.l.forEach(function (q) {
          sp(q.e, 'font-size', Math.round(q.f * oran * 2) / 2 + 'px', 1);
          if (q.h) sp(q.e, 'line-height', q.h + 'px', 1);
        });
      },
      function (x) {
        return !sorunlu(x.el);
      }
    );
    L.forEach(function (x) {
      x.ok = x.k >= 0;
    });
    L.forEach(function (x) {
      var el = x.el,
        d = x.d;
      if (!x.ok) {
        // en küçük puntoda da sığmadı: normal görünüme dön
        d.l.forEach(function (q) {
          geri(q.e);
        });
        geri(el);
        d.l = [];
        d.nw = false;
        d.mw = false;
      }
      if (x.ok && x.h0 > 0 && d.l.length) sp(el, 'min-height', x.h0 + 'px', 1); // yazı küçülse de kutu yüksekliği Türkçe'deki gibi kalır
      el.__dk = x.key;
      el.__fg = FG;
      if (!el.__dmg) x.dm = 1;
    });
    L.forEach(function (x) {
      if (x.dm) x.el.__dmg = damga(x.el);
    });
  }
}
let TRK_K = new Map(),
  TRK_IMZA = '';
// Yalnızca GÖRÜNEN öğeler ve yazıları: gizli ekrandaki 'Yükleniyor…' ya da sayan özet rakamı görünen ekranı yeniden sığdırmasın (pırpır yasağı)
function trkGorunen() {
  var n = 0,
    u = 0,
    a = document.body.getElementsByTagName('*');
  for (var i = 0; i < a.length; i++) {
    var e = a[i];
    if (!e.offsetParent || e.classList.contains('stat-val') || e.classList.contains('para-b')) continue;
    n++;
    for (var c = e.firstChild; c; c = c.nextSibling) if (c.nodeType === 3) u += c.nodeValue.trim().length;
  }
  return n + '|' + u + '|' + document.body.scrollHeight;
}
function __trkSifirla() {
  TRK_IMZA = '';
}
/* Hız: yalnız YENİ ya da DEĞİŞEN öğe sığdırılır (incremental update). Damga = öğenin yazısı, sınıfı, üst kutusunun genişliği ve yazısı;
     aynıysa önceki sonuç geçerlidir. Gizli öğenin sonucu da saklanır (sekmeye dönünce yeniden hesaplanmaz) */
function damga(el) {
  var a = el.parentElement || el;
  return (
    LANG +
    '|' +
    innerWidth +
    '|' +
    FG +
    '|' +
    (document.documentElement.getAttribute('data-acik') || '') +
    '|' +
    a.clientWidth +
    '|' +
    el.textContent +
    '|' +
    (typeof el.className === 'string' ? el.className : '') +
    '|' +
    (a.children.length > 1 ? a.textContent.slice(0, 400) + a.textContent.length : '')
  );
}
function trKilit() {
  var imza = LANG + '|' + innerWidth + '|' + trkGorunen(),
    kopuk = false;
  kayit.forEach(function (e) {
    if (!e.isConnected) kopuk = true;
  }); // içerik aynı kalsa da yeniden çizildiyse (eski kutular DOM'dan düştü) kilit yeniden uygulanır
  if (imza === TRK_IMZA && !kopuk) return;
  kayit.forEach(function (e) {
    if (!e.isConnected) kayit.delete(e);
  });
  var eskiyen = [];
  kayit.forEach(function (e) {
    if ((e.offsetWidth || e.offsetHeight) && e.__dmg !== damga(e)) eskiyen.push(e);
  });
  eskiyen.forEach(function (e) {
    e.__dmg = null;
    sifirla(e);
  });
  trkRev();
  var tum = document.body.querySelectorAll('*'),
    C = [];
  for (var i = 0; i < tum.length; i++) {
    var el = tum[i];
    if (
      YOK.test(el.tagName) ||
      el.closest(
        'svg,#toast-container,.toast,.drawer-hizli,.stat-val,#portal-hos-geldin,.bil-satir,.oc-ust-sag,.bld-haplar,#od-ay-grid,.sg-sayac,#ben-ad-btn'
      )
    )
      continue;
    if (!oz(el) || !(el.offsetWidth || el.offsetHeight)) continue;
    var m = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!m || m.length > 600) continue;
    var cs = getComputedStyle(el);
    if (cs.display === 'inline' || cs.display === 'none' || /auto|scroll/.test(cs.overflowX)) continue;
    var dg = damga(el);
    if (el.__dmg === dg) continue;
    el.__dmg = dg;
    C.push(el);
  }
  C.forEach(function (el) {
    if (el.__ds) sifirla(el);
  });
  var sw = [],
    gor = new Set();
  C.forEach(function (el) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT),
      n;
    while ((n = w.nextNode())) {
      if (gor.has(n)) continue;
      gor.add(n);
      var tr = trkMetin(n);
      if (tr !== null && tr !== n.nodeValue) sw.push([n, n.nodeValue, tr]);
    }
  });
  var ol;
  try {
    sw.forEach(function (x) {
      x[0].nodeValue = x[2];
    });
    ol = C.map(function (el) {
      var r = boy(el);
      return { w: r.width, h: r.height, l: satirSay(el) };
    });
  } finally {
    sw.forEach(function (x) {
      x[0].nodeValue = x[1];
    }); // hata olsa bile metinler eski haline döner
  }
  var bek = [];
  C.forEach(function (el, i) {
    var T = ol[i];
    if (!T.w || !T.h) return;
    var cs0 = getComputedStyle(el);
    var kutu =
      el.tagName === 'BUTTON' ||
      /(^|[\s-])(btn|badge|pill|chip|tab|seg|hap|rozet)/.test(
        String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || '')
      ) ||
      (/rgba?\(/.test(cs0.backgroundColor) &&
        !/rgba?\([^)]*,\s*0\)$/.test(cs0.backgroundColor) &&
        cs0.backgroundColor !== 'rgba(0, 0, 0, 0)') ||
      (parseFloat(cs0.borderTopWidth) > 0 && cs0.borderTopStyle !== 'none');
    if (kutu) bek.push({ el: el, T: T }); // çerçevesiz/arka plansız düz yazı kutusu: Türkçe genişliğine kilitlenmez, genel sığdırıcı kapsayıcısına sığdırır
  });
  // Toplu: ölçüsü sapanlar birlikte kilitlenir; komşusu kilitlenince ölçüsü sapanlar sonraki turda (en çok 6 tur)
  for (var tur = 0; tur < 6 && bek.length; tur++) {
    var sapan = [],
      dogru = [];
    bek.forEach(function (x) {
      var r = boy(x.el);
      (Math.abs(r.width - x.T.w) < 1.5 && Math.abs(r.height - x.T.h) < 0.9 && satirSay(x.el) <= x.T.l
        ? dogru
        : sapan
      ).push(x);
    });
    if (!sapan.length) break;
    var ay = turAyir(sapan, function (x) {
        return x.el;
      }),
      L = ay[0];
    bek = dogru.concat(ay[1]);
    L.forEach(function (x) {
      var el = x.el,
        cs = getComputedStyle(el);
      x.d = {
        l: [{ e: el, f: parseFloat(cs.fontSize) }],
        nw: cs.whiteSpace !== 'nowrap' && x.T.l === 1,
        mw: false,
        k: ['width', 'min-width', 'max-width', 'height', 'box-sizing']
      };
      el.querySelectorAll('*').forEach(function (c) {
        if (c.closest('svg')) return;
        var f = parseFloat(getComputedStyle(c).fontSize);
        if (f && !c.children.length) x.d.l.push({ e: c, f: f });
      });
    });
    L.forEach(function (x) {
      var el = x.el;
      sp(el, 'box-sizing', 'border-box', 1);
      ['width', 'min-width', 'max-width'].forEach(function (p) {
        sp(el, p, x.T.w + 'px', 1);
      });
      if (x.d.nw) sp(el, 'white-space', 'nowrap');
      el.__ds = x.d;
      el.__trk = true;
      el.setAttribute('data-trk', '1');
      kayit.add(el);
    });
    // Kutu eni sabit olduğundan sonuç yalnız yazıya, sınıfa, puntoya ve kutuya bağlı: aynısı daha önce bulunduysa ölçmeden yazılır (memoization)
    var yaz = function (x, k) {
        var oran = 1 - k * 0.03;
        x.d.l.forEach(function (q) {
          sp(q.e, 'font-size', Math.round(q.f * oran * 2) / 2 + 'px', 1);
        });
      },
      yeni = [];
    if (TRK_K.size > 4000) TRK_K.clear();
    L.forEach(function (x) {
      x.mk = [
        LANG,
        FG,
        x.el.tagName,
        x.el.className,
        x.el.innerHTML,
        x.T.w,
        x.T.l,
        x.d.l
          .map(function (q) {
            return q.f;
          })
          .join()
      ].join('|');
      var k = TRK_K.get(x.mk);
      if (k === undefined) yeni.push(x);
      else if (k) yaz(x, k);
    });
    enBuyuk(yeni, 16, yaz, function (x) {
      return satirSay(x.el) <= x.T.l && x.el.scrollWidth <= x.el.clientWidth + 1 && !icTasar(x.el);
    });
    yeni.forEach(function (x) {
      TRK_K.set(x.mk, x.k < 0 ? 16 : x.k);
    });
    L.forEach(function (x) {
      sp(x.el, 'height', x.T.h + 'px', 1);
    });
  }
  try {
    __mo.takeRecords();
  } catch (e) {}
  TRK_IMZA = LANG + '|' + innerWidth + '|' + trkGorunen();
}
function hepsi() {
  bekle = false;
  if (LANG === 'tr') {
    kayit.forEach(sifirla);
    TRK_IMZA = '';
    return;
  }
  if (!KIRLI && TRK_IMZA === LANG + '|' + innerWidth + '|' + trkGorunen()) return; // ekranda hiçbir şey değişmedi: 1,5 sn'lik denetim boşuna tarama yapmasın
  if (KIRLI) KIRLI--; // değişiklikten sonra bir tur daha tam denetim, sonra dinlenir
  try {
    trKilit();
  } catch (e) {
    __trkHata = e.message + ' ' + String(e.stack || '').split('\n')[1];
  }
  var adaylar = [],
    tum = document.body.querySelectorAll('*');
  for (var i = 0; i < tum.length; i++) {
    var el = tum[i];
    if (
      YOK.test(el.tagName) ||
      el.closest('svg,.drawer-hizli,.stat-val,#portal-hos-geldin,.bil-satir,.oc-ust-sag,.bld-haplar,#od-ay-grid')
    )
      continue;
    if (el.__trk || el.closest('[data-trk]')) continue;
    if (
      el.__ds &&
      el.__dk &&
      el.__dk.split('|')[0] === (el.textContent || '').replace(/\s+/g, ' ').trim() &&
      el.__dk.indexOf('|' + innerWidth + '|' + LANG + '|') > 0 &&
      el.__fg === FG
    )
      continue; // zaten sığdırıldı
    if (!oz(el)) continue;
    var m = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!m || m.length > 100) continue;
    adaylar.push([el, m]);
  }
  var isle = [],
    bak = [];
  adaylar.forEach(function (a) {
    var el = a[0];
    if (!el.offsetWidth && !el.offsetHeight) return;
    var cs = getComputedStyle(el);
    if (cs.display === 'inline' && !el.closest('button,.btn,.badge') && satirSay(el) < 2) return;
    var key = a[1] + '|' + innerWidth + '|' + LANG + '|' + el.clientWidth;
    if (el.__dk === key && el.__fg === FG) return;
    bak.push([el, key]);
  });
  bak.forEach(function (x) {
    if (x[0].__ds) sifirla(x[0]);
  });
  bak.forEach(function (x) {
    if (sorunlu(x[0])) isle.push(x);
    else {
      x[0].__dk = x[1];
      x[0].__fg = FG;
    }
  });
  uygula(isle);
  // Yan yana eşit sekme/hap gruplarında hepsi aynı puntoda olsun (biri küçüldüyse kardeşleri de aynı puntoya iner)
  document.querySelectorAll('.og-seg,.tab-row,.seg-row,#od-hediye-tur').forEach(function (g) {
    var k = [].slice.call(g.children);
    if (k.length < 2) return;
    var en = 1e9;
    k.forEach(function (c) {
      var f = parseFloat(getComputedStyle(c).fontSize);
      if (f < en) en = f;
    });
    en = seciliyeGore(k, en);
    k.forEach(function (c) {
      var f = parseFloat(getComputedStyle(c).fontSize);
      if (Math.abs(f - en) < 0.1) return;
      if (!c.__ds) {
        c.__ds = { l: [{ e: c, f: f }], nw: false, mw: false };
        kayit.add(c);
      }
      sp(c, 'font-size', en + 'px', 1);
    });
    k.forEach(function (c) {
      // sayı gibi iç öğeler düğmenin puntosuna oranlı kalsın (ayrı ayrı küçülmesin)
      c.querySelectorAll('*').forEach(function (ch) {
        if (ch.__orj && ch.style.fontSize) geri(ch);
      });
    });
    k.forEach(function (c) {
      // yazı küçülünce satır yüksekliği (dolayısıyla kutu boyu) Türkçe'dekiyle aynı kalsın
      var h = c.__lh;
      if (!h) {
        var cc = getComputedStyle(c);
        h = /px$/.test(cc.lineHeight) ? parseFloat(cc.lineHeight) : 0;
      }
      if (h) sp(c, 'line-height', h + 'px', 1);
    });
  });
  // İmza, sığdırma BİTTİKTEN sonra alınır: kendi yaptığımız boy değişikliği 'ekran değişti' sayılıp her şey ikinci kez sığdırılmasın (pırpır yasağı)
  if (TRK_IMZA) TRK_IMZA = LANG + '|' + innerWidth + '|' + trkGorunen();
}
// Seçili düğmenin yazısı kalındır: punto, hangisi seçilirse seçilsin sığacak kadar olur (basınca yazılar büyüyüp küçülmesin)
let TUVAL;
/** @param {number} en */
function seciliyeGore(k, en) {
  var s = k.filter(function (c) {
    return c.classList.contains('active');
  })[0];
  if (!s || !k[0].closest('#od-hediye-tur')) return en;
  if (!TUVAL) TUVAL = document.createElement('canvas').getContext('2d');
  var cs = getComputedStyle(s);
  TUVAL.font = cs.fontWeight + ' 100px ' + cs.fontFamily;
  k.forEach(function (c) {
    var cc = getComputedStyle(c),
      yer = c.clientWidth - parseFloat(cc.paddingLeft) - parseFloat(cc.paddingRight) - 2,
      w = TUVAL.measureText(c.textContent).width / 100;
    if (c.clientWidth && w * en > yer) en = Math.floor((yer / w) * 2) / 2;
  });
  return en;
}
let KIRLI = 2;
function planla() {
  if (!bekle) {
    bekle = true;
    requestAnimationFrame(hepsi);
  }
}
function degisti() {
  KIRLI = 2;
  planla();
}
let __mo;

export function baslat() {
  __mo = new MutationObserver(degisti);
  __mo.observe(document.body, { subtree: true, childList: true, characterData: true });
  window.addEventListener('resize', degisti);
  window.addEventListener('load', degisti);
  if (document.fonts) {
    if (document.fonts.ready)
      document.fonts.ready.then(function () {
        FG++;
        degisti();
      });
    if (document.fonts.addEventListener)
      document.fonts.addEventListener('loadingdone', function () {
        FG++;
        __trkSifirla && __trkSifirla();
        degisti();
      });
  }
  // Sayfa/pencere yalnız sınıfı değişerek açılır, içeriği aynı kalabilir: 1,5 sn'lik denetimi beklemeden ekran boyanmadan sığdırılır (Rusça Yoklama sekmeleri önce iki satır görünüyordu)
  new MutationObserver(function (l) {
    if (
      LANG !== 'tr' &&
      l.some(function (x) {
        return x.target.matches('.page,.overlay,#drawer');
      })
    )
      planla();
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
  document.addEventListener(
    'click',
    function () {
      if (LANG !== 'tr') planla();
    },
    true
  );
  setInterval(function () {
    if (LANG !== 'tr' || kayit.size) planla();
  }, 1500);
}
