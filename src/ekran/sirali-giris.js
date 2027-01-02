import { sarmala } from '../cekirdek/ekler.js';
import { PAGE } from '../cekirdek/durum.js';
import { __swGecis } from './sekme-surukleme.js';

export let __sgIc, __sgIlkIptal, __sgSirali;

/* Sayfa açılışında sıralı giriş. Sayfa açıldıktan sonra içerik yeniden çizilirse (veri geç gelirse) yeni gelen bloklar aynı
   zaman çizelgesine katılır: zamanı gelmemişse gizli bekler, geçmişse hemen görünür, sürüyorsa kaldığı yerden devam eder (çift giriş yok). */

let ADIM = 160,
  MAXN = 24,
  SURE = 460,
  PENCERE = 2600,
  TOPLAM = 1000; /* her sayfa en çok TOPLAM ms'de tamamlanır: adım = min(ADIM(en çok),(TOPLAM-SURE)/(blok-1)) */
function azalt() {
  try {
    return matchMedia('(prefers-reduced-motion:reduce)').matches;
  } catch (e) {
    return false;
  }
}
/** @param {HTMLElement} c */
function gorunur(c) {
  if (!c || c.nodeType !== 1 || c.offsetHeight < 2) return false;
  var cs = getComputedStyle(c);
  if (
    cs.position === 'fixed' ||
    cs.position === 'sticky' ||
    cs.position === 'absolute' ||
    cs.display === 'none' ||
    cs.display === 'contents'
  )
    return false; /* mutlak konumlu öğe (arama kutusundaki 🔍 gibi) kendi transform'unu kullanır, ayrı blok olmaz: yoksa animasyon onu aşağıdan yukarı zıplatırdı */
  return true;
}
/* Düz kapsayıcı (arka plansız, çerçevesiz, birden çok çocuklu ya da tek çocuklu sarmalayıcı) içine inilir: böylece içerik
     birkaç kez yeniden çizilse de her seferinde aynı ayrıntı düzeyinde (kart kart) bloklanır, tüm sayfa tek blok olmaz. */
/** @param {HTMLElement} c */
function kapsayici(c) {
  if (c.children.length < 1) return false;
  var cs = getComputedStyle(c);
  var yok =
    (cs.backgroundColor === 'rgba(0, 0, 0, 0)' || cs.backgroundColor === 'transparent') &&
    cs.backgroundImage === 'none' &&
    parseFloat(cs.borderTopWidth) === 0 &&
    parseFloat(cs.borderLeftWidth) === 0 &&
    cs.boxShadow === 'none';
  if (!yok) return false;
  var gc = [].slice.call(c.children).filter(gorunur);
  var dg = gc.filter(function (x) {
    return /^(BUTTON|SELECT)$/.test(x.tagName);
  }).length;
  if (gc.length >= 3 && dg >= gc.length * 0.6) return false; /* düğme/seçici satırı (gün butonları vb.) tek blok */
  return gc.length >= 2 || (gc.length === 1 && c.children.length === 1);
}
/** @param {number} d @param {HTMLElement} el @param {Element[]} out */
function topla(el, d, out) {
  var ch = [].slice.call(el.children).filter(gorunur);
  for (var i = 0; i < ch.length; i++) {
    var c = ch[i];
    if (c.classList && c.classList.contains('og-gruplar-kutu')) {
      /* altın çerçeveli sınıf grupları: önce çerçeve, sonra içindeki gruplar tek tek */
      out.push(c);
      [].slice
        .call(c.children)
        .filter(gorunur)
        .forEach(function (g) {
          out.push(g);
        });
      continue;
    }
    if (c.id === 'ot-legend') {
      out.push(c);
      continue;
    } /* özel ders gösterge satırı tek blok */
    if (c.classList && c.classList.contains('yatay-kaydirma-alani') && c.querySelector('.ot-grid')) {
      /* özel ders takvimi: yukarıdan aşağıya açılır */
      var og = c.querySelector('.ot-grid');
      og.style.setProperty('--sgn', Math.max(4, Math.round(og.offsetHeight / 40)));
      out.push(og);
      continue; /* saat satırı sayısı kadar adım: satır satır */
    }
    if (c.classList && c.classList.contains('gg-grid')) {
      /* Raporlar menü kartları: ızgaradaki kartlar tek tek */
      [].slice
        .call(c.children)
        .filter(gorunur)
        .forEach(function (g) {
          out.push(g);
        });
      continue;
    }
    if (c.classList && c.classList.contains('gider-ozet-kart')) {
      /* Gider Raporu kartları: satırlar tek tek gelir, kartın fonu/çerçevesi satırlardan sonra belirir */
      [].slice
        .call(c.children)
        .filter(gorunur)
        .forEach(function (g) {
          out.push(g);
        });
      continue;
    }
    if (c.classList && c.classList.contains('yen-bolum')) {
      /* Ana Sayfa kartları: önce kart, sonra başlık ve içindeki satırlar tek tek */
      out.push(c);
      [].slice
        .call(c.children)
        .filter(gorunur)
        .forEach(function (g) {
          if (/ozet$/.test(g.id || '')) {
            [].slice
              .call(g.children)
              .filter(gorunur)
              .forEach(function (r) {
                out.push(r);
              });
          } else out.push(g);
        });
      continue;
    }
    if (d < 3 && kapsayici(c)) topla(c, d + 1, out);
    else out.push(c);
  }
}
/** @param {HTMLElement} pg */
function bloklar(pg) {
  var h = innerHeight,
    out = [];
  topla(pg, 0, out);
  return out
    .filter(function (c) {
      var r = c.getBoundingClientRect();
      return r.bottom > 0 && r.top < h;
    })
    .slice(0, MAXN);
}
/** @param {number} gecikme @param {Oge} c */
function uygula(c, gecikme) {
  c.__sg = 1;
  if (gecikme <= 0 && c.__sgYeni)
    return; /* yeniden çizimde zamanı gelmiş blok: eskisi zaten görünürdü, tekrar solma yok */
  c.classList.remove('sg-gir');
  c.style.setProperty('--sgd', Math.round(gecikme) + 'ms');
  void c.offsetWidth;
  c.classList.add('sg-gir');
  var bit = function () {
    c.classList.remove('sg-gir');
    c.style.removeProperty('--sgd');
    c.removeEventListener('animationend', bit);
  };
  c.addEventListener('animationend', bit);
  setTimeout(bit, Math.max(300, gecikme + SURE + 300));
}
/** @param {Oge} pg */
function sirali(pg) {
  if (!pg || azalt()) {
    document.documentElement.classList.remove('sg-ilk');
    return;
  }
  if (pg.__sgObs) {
    try {
      pg.__sgObs.disconnect();
    } catch (e) {}
  }
  var t0 = performance.now();
  var LST = bloklar(pg);
  pg.__sgAdim = Math.min(ADIM, (TOPLAM - SURE) / Math.max(1, LST.length - 1));
  LST.forEach(function (c, i) {
    uygula(c, i * pg.__sgAdim);
  });
  var _kartSon = [];
  LST.forEach(function (c, i) {
    /* Gider Raporu kartı: fon, kartın son satırından sonra */
    var kp = c.parentNode;
    if (!(kp && kp.classList && kp.classList.contains('gider-ozet-kart'))) return;
    var j = _kartSon.indexOf(kp);
    if (j < 0) {
      _kartSon.push(kp);
      j = _kartSon.length - 1;
    }
    kp.__sgSon = i;
  });
  _kartSon.forEach(function (kp) {
    /* fon (!important kurallar yüzünden sınıfla) satırların sonunda yumuşakça belirir */
    kp.classList.add('sg-fon-gizli');
    setTimeout(
      function () {
        kp.classList.remove('sg-fon-gizli');
      },
      Math.round(kp.__sgSon * pg.__sgAdim) + 120
    );
  });
  LST.forEach(function (c, i) {
    /* özel ders takvimi: kutunun fonu da ızgarayla birlikte, en sona kalır */
    if (!(c.classList && c.classList.contains('ot-grid'))) return;
    var kt = c.closest('.yatay-kaydirma-alani');
    if (!kt) return;
    kt.style.setProperty('--sgd', Math.round(i * pg.__sgAdim) + 'ms');
    kt.classList.remove('sg-fon');
    void kt.offsetWidth;
    kt.classList.add('sg-fon');
    setTimeout(
      function () {
        kt.classList.remove('sg-fon');
        kt.style.removeProperty('--sgd');
      },
      i * pg.__sgAdim + SURE + 300
    );
  });
  document.documentElement.classList.remove('sg-ilk');
  try {
    var obs = new MutationObserver(function () {
      var el = performance.now() - t0;
      if (el > PENCERE) {
        obs.disconnect();
        return;
      }
      var liste = bloklar(pg);
      liste.forEach(function (c, i) {
        if (!c.__sg) {
          c.__sgYeni = 1;
          uygula(c, i * (pg.__sgAdim || ADIM) - el);
        }
      });
    });
    obs.observe(pg, { childList: true, subtree: true });
    pg.__sgObs = obs;
    setTimeout(function () {
      try {
        obs.disconnect();
      } catch (e) {}
    }, PENCERE + 100);
  } catch (e) {}
}
/** @param {string} ad @param {Function} sayfaBul */
function sar(ad, sayfaBul) {
  var o = window[ad];
  if (typeof o !== 'function') return;
  sarmala(
    ad,
    (/** @type {Function} */ o) =>
      function () {
        if (__sgIlkIptal) __sgIlkIptal();
        var ic = __sgIc > 0;
        __sgIc = (__sgIc || 0) + 1;
        var once = PAGE,
          r;
        try {
          r = o.apply(this, arguments);
        } finally {
          __sgIc--;
        }
        if (ic) return r; /* iç içe çağrıda yalnızca en dıştaki başlatır */
        var pg = sayfaBul.apply(null, arguments);
        if (pg && !__swGecis && (ad === 'menuSayfaAc' || PAGE !== once))
          sirali(pg); /* eşzamanlı: içerik bir kare bile tam görünüp sonra yeniden başlamaz */
        return r;
      }
  );
}

export function baslat() {
  /* Uygulama ilk açıldığında Ana Sayfa da sıralı gelir; yalnızca bir kez. İçerik, açılış ekranı sönüp sayfada içerik oluşana
     kadar gizli tutulur (en geç 5 sn; sekmeye geçilirse hemen kalkar). */
  (function () {
    var h = document.documentElement,
      yapildi = false,
      n = 0,
      t;
    function bitir() {
      yapildi = true;
      clearInterval(t);
      h.classList.remove('sg-ilk');
    }
    h.classList.add('sg-ilk');
    t = setInterval(function () {
      if (yapildi) return;
      if (++n > 400 || azalt()) {
        bitir();
        return;
      }
      var app = document.getElementById('app'),
        sp = document.getElementById('splash'),
        lg = document.getElementById('login-screen'),
        ld = document.getElementById('loading');
      if (!app || getComputedStyle(app).display === 'none') return;
      if (ld && getComputedStyle(ld).display !== 'none') return;
      if (lg && getComputedStyle(lg).display !== 'none') return;
      if (sp && document.body.contains(sp) && getComputedStyle(sp).display !== 'none' && !sp.classList.contains('out'))
        return;
      var pg = document.getElementById('pg-' + PAGE);
      if (pg && !bloklar(pg).length && n < 50) return; /* içerik henüz oluşmadı: en çok 5 sn bekle */
      yapildi = true;
      clearInterval(t);
      if (pg) sirali(pg);
      else h.classList.remove('sg-ilk');
    }, 100);
    __sgIlkIptal = bitir;
  })();
  /* Öğrenci portalı, eğitmen paneli ve asistan paneli (sayfa değil, ayrı ekranlar): açılışta ekranın gövdesi, sekme değişince içerik sıralı gelir */
  (function () {
    var EK = [
      ['portal-screen', '#portal-icerik'],
      ['egitmen-screen', '#eg-icerik'],
      ['asistan-screen', '#as-icerik']
    ];
    EK.forEach(function (e) {
      var scr = document.getElementById(e[0]);
      if (!scr) return;
      var gorunurMu = function () {
        return getComputedStyle(scr).display !== 'none';
      };
      var kontrol = function () {
        var g = gorunurMu();
        if (!g) {
          scr.__sgAcik = false;
          return;
        }
        if (scr.__sgAcik) return;
        scr.__sgAcik = true;
        var body = scr.querySelector('.portal-body'),
          ic = scr.querySelector(e[1]);
        if (!body || !ic || azalt()) return;
        ic.classList.add('sg-bekle'); /* içerik gelene kadar gizli; veri geç gelirse (asistan) bekler */
        var n = 0,
          t = setInterval(function () {
            n++;
            if (!gorunurMu()) {
              clearInterval(t);
              ic.classList.remove('sg-bekle');
              return;
            }
            if (bloklar(ic).length || n > 40) {
              clearInterval(t);
              sirali(body);
              ic.classList.remove('sg-bekle');
            }
          }, 100);
      };
      try {
        new MutationObserver(kontrol).observe(scr, { attributes: true, attributeFilter: ['style', 'class'] });
      } catch (x) {}
      kontrol();
    });
    /** @param {string} ad @param {string} scrId @param {string} icSel */
    function sekme(ad, scrId, icSel) {
      var o = window[ad];
      if (typeof o !== 'function') return;
      sarmala(
        ad,
        (/** @type {Function} */ o) =>
          function () {
            var r = o.apply(this, arguments);
            var scr = document.getElementById(scrId);
            if (scr && scr.__sgAcik) {
              var ic = scr.querySelector(icSel);
              if (ic) sirali(ic);
            } /* açılış anındaki çağrı atlanır (gözlemci halleder) */
            return r;
          }
      );
    }
    sekme('portalTab', 'portal-screen', '#portal-icerik');
    sekme('egTab', 'egitmen-screen', '#eg-icerik');
  })();
  __sgSirali = sirali; /* test yamaları (açılır kart/sekme animasyonları) sıralı girişi buradan çağırır */
  sar('goTo', function (/** @type {string} */ p) {
    return document.getElementById('pg-' + p);
  });
  sar('openRaporSayfa', function (/** @type {string} */ id) {
    return document.getElementById('pg-' + id);
  });
  sar('menuSayfaAc', function (/** @type {{ baslik: Function, pg: string }} */ ms) {
    return document.getElementById('pg-' + ms.pg);
  });
}
