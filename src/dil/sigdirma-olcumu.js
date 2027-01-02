/* Dil sığdırma: yazının kutuya sığıp sığmadığını ölçer, en büyük sığan puntoyu bulur, eski hale döndürür */

let BLOK = /^(DIV|P|UL|OL|LI|TABLE|SECTION|HEADER|FOOTER|NAV|FORM|H1|H2|H3|H4|H5|H6)$/i;
/** @param {HTMLElement} el */
export function oz(el) {
  // kendi metni var mı, blok çocuğu yok mu
  var kendi = false;
  for (var n = el.firstChild; n; n = n.nextSibling) {
    if (n.nodeType === 3) {
      if (n.nodeValue.trim()) kendi = true;
    } else if (n.nodeType === 1) {
      if (BLOK.test(n.tagName) || n.tagName === 'BUTTON') return false;
    }
  }
  if (!kendi && el.children.length >= 2 && el.children.length <= 4) {
    // "Brüt ₺" gibi iki parçalı hap: kendi metni yok, parçaları yan yana, tek satır
    var cs = getComputedStyle(el);
    if (
      /flex/.test(cs.display) &&
      cs.whiteSpace === 'nowrap' &&
      [].every.call(el.children, function (c) {
        return /^(SPAN|B|I|EM|STRONG)$/i.test(c.tagName) && !c.children.length;
      })
    )
      return true;
  }
  return kendi;
}
// Pencere açılırken ya da düğmeye basılıyken kutu geçici olarak küçük çizilir (transform: scale); ölçü her zaman gerçek boydan alınır
/** @param {HTMLElement} el */
function olcek(el) {
  var w = el.offsetWidth,
    r = w ? el.getBoundingClientRect().width : 0;
  return r && Math.abs(r - w) > 0.75 ? r / w : 1;
}
/** @param {HTMLElement} el */
export function boy(el) {
  var r = el.getBoundingClientRect();
  return olcek(el) === 1 ? { width: r.width, height: r.height } : { width: el.offsetWidth, height: el.offsetHeight };
}
// Aynı satırdaki parçaların (simge + yazı, kalın + ince) üst kenarı birkaç piksel farklıdır: yeni satır, parça önceki satırın ortasından aşağıda başlıyorsa sayılır.
// Üst kenarı yuvarlayıp karşılaştırma YAPMA: sonuç öğenin ekrandaki yerine göre değişir, tek satırlık yazı bazen iki satır sayılıp hiç küçültülmez
/** @param {HTMLElement} el */
export function satirSay(el) {
  var r = document.createRange();
  r.selectNodeContents(el);
  var l = [].filter
      .call(r.getClientRects(), function (q) {
        return q.width > 1;
      })
      .sort(function (a, b) {
        return a.top - b.top;
      }),
    n = 0,
    orta = -Infinity;
  l.forEach(function (q) {
    if (q.top < orta) return;
    n++;
    orta = q.top + q.height / 2;
  });
  return n;
}
// Uygulamanın kendi satır içi stilleri (örn. font-size:11.5px) silinmesin: ilk değer saklanır, sıfırlamada aynen geri yazılır
/** @param {string} p @param {string} v @param {number} [imp] @param {Oge} el */
export function sp(el, p, v, imp) {
  var o = el.__orj;
  if (!o) {
    o = el.__orj = {};
    el.__sO = el.getAttribute('style');
  }
  if (!(p in o)) o[p] = [el.style.getPropertyValue(p), el.style.getPropertyPriority(p)];
  el.style.setProperty(p, v, imp ? 'important' : '');
  el.__sA = el.getAttribute('style');
}
// Geri yazarken stil metni birebir eski haliyle döner (uygulamadaki [style*="font-size:11px"] gibi CSS kuralları eşleşmeye devam etsin); araya başka değişiklik girdiyse yalnızca bizim özellikler geri alınır
/** @param {Oge} el */
export function geri(el) {
  var o = el.__orj;
  if (!o) return;
  if (el.getAttribute('style') === el.__sA) {
    if (el.__sO === null) el.removeAttribute('style');
    else el.setAttribute('style', el.__sO);
  } else
    for (var p in o) {
      if (o[p][0]) el.style.setProperty(p, o[p][0], o[p][1]);
      else el.style.removeProperty(p);
    }
  el.__orj = null;
  el.__sO = el.__sA = undefined;
}
/** @param {Oge} el */
export function sifirla(el) {
  var d = el.__ds;
  if (!d) return;
  d.l.forEach(function (x) {
    geri(x.e);
  });
  geri(el);
  if (el.__trk) {
    el.__trk = false;
    el.removeAttribute('data-trk');
  }
  el.__ds = null;
  el.__dk = null;
  kayit.delete(el);
}
// Yazı, iç boşluğa (padding) taşmadan kutunun içeriğine sığmalı (rozet/hap kenarına değmesin)
/** @param {HTMLElement} el */
export function icTasar(el) {
  var cs = getComputedStyle(el),
    ic = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0),
    cw = el.clientWidth - ic;
  if (cw <= 0) return false;
  if (/flex/.test(cs.display) && el.children.length >= 2 && !el.firstChild.nodeValue) {
    // iki parçalı hap: justify-content:space-between aralığı uzattığından parçaların doğal genişliği toplanır
    var g = parseFloat(cs.columnGap) || 0,
      tw = g * (el.children.length - 1);
    [].forEach.call(el.children, function (c) {
      tw += c.getBoundingClientRect().width;
    });
    // İç boşluğu yoksa kutu yazısı kadar geniştir: tam oturması taşma değildir (aşağıdaki kuralla aynı)
    return tw / olcek(el) > cw + (ic ? -1 : 1);
  }
  var r = document.createRange();
  r.selectNodeContents(el);
  var b = r.getBoundingClientRect();
  // İç boşluğu olmayan öğe yazısı kadar geniştir: tam oturması taşma değildir (yoksa hangi puntoda olursa olsun 'sığmadı' sayılıp büyük kalıyordu)
  return b.width / olcek(el) > cw + (ic ? -1 : 1);
}
/** @param {HTMLElement} el */
export function uzunMu(el) {
  return (el.textContent || '').replace(/\s+/g, ' ').trim().length > 40;
}
/** @param {HTMLElement} el */
function disTasar(el) {
  // yazı, onu kırpan/saran üst kutunun (kart, açılır grup, pencere) sağ kenarından taşıyor mu
  var r = document.createRange();
  r.selectNodeContents(el);
  var b = r.getBoundingClientRect();
  if (!b.width) return false;
  for (var a = el.parentElement; a && a !== document.body; a = a.parentElement) {
    var c = getComputedStyle(a);
    if (
      /hidden|auto|scroll|clip/.test(c.overflowX) ||
      /(sheet|kart|card|govde|odeme-kutu|ki-)/.test(
        String(a.className && a.className.baseVal !== undefined ? a.className.baseVal : a.className || '')
      )
    ) {
      var ar = a.getBoundingClientRect();
      return b.right > ar.right - (parseFloat(c.paddingRight) || 0) + 0.5;
    }
  }
  return b.right > innerWidth;
}
/** @param {HTMLElement} el */
export function sorunlu(el) {
  return (uzunMu(el) ? false : satirSay(el) > 1) || el.scrollWidth > el.clientWidth + 1 || icTasar(el) || disTasar(el);
}
// Listeyi turlara böler: bir turda iç içe iki öğe birlikte işlenmez (iç öğe, dıştaki bittikten sonraki turda)
/** @param {((HTMLElement | string)[] | { T: { h: number, l: number, w: number }, el: HTMLElement })[]} l */
export function turAyir(l, al) {
  var set = new Set(l.map(al)),
    simdi = [],
    sonra = [];
  l.forEach(
    function (/** @type {(HTMLElement | string)[] | { T: { h: number, l: number, w: number }, el: HTMLElement }} */ x) {
      var ic = false;
      for (var a = al(x).parentElement; a && a !== document.body; a = a.parentElement)
        if (set.has(a)) {
          ic = true;
          break;
        }
      (ic ? sonra : simdi).push(x);
    }
  );
  return [simdi, sonra];
}
/* HIZ (Fatih 22 Aralık: EN/RU'da kart açmak çok yavaş; teknik adı: layout thrashing -> batched read/write):
     öğeler tek tek değil HEP BİRLİKTE küçültülür: önce hepsine yazılır, sonra hepsi okunur. Döngü içinde yaz-oku-yaz-oku YAPMA:
     her okuma tarayıcıya tüm sayfayı yeniden hesaplatır. */
// Sığan en büyük puntoyu ikiye bölerek arar (binary search): 17 yerine en çok 6 ölçüm. yaz(x,k) puntoyu uygular, tamam(x) sığdı mı; sonuç x.k (sığmazsa -1)
/** @param {number} son @param {Function} yaz @param {Function} tamam @param {any[]} L */
export function enBuyuk(L, son, yaz, tamam) {
  L.forEach(function (x) {
    x.k = x.lo = 0;
    x.hi = son;
    x.den = 0;
  });
  var ac = L.filter(function (/** @type {any[]} */ x) {
    return !tamam(x);
  });
  ac.forEach(function (x) {
    x.den = son;
    yaz(x, son);
  });
  ac = ac.filter(function (x) {
    x.k = son;
    if (tamam(x)) return true;
    x.k = -1;
    return false;
  });
  while (
    (ac = ac.filter(function (x) {
      return x.hi - x.lo > 1;
    })).length
  ) {
    ac.forEach(function (x) {
      x.den = (x.lo + x.hi) >> 1;
      yaz(x, x.den);
    });
    ac.forEach(function (x) {
      if (tamam(x)) {
        x.hi = x.k = x.den;
      } else x.lo = x.den;
    });
  }
  L.forEach(function (x) {
    if (x.k > 0 && x.den !== x.k) yaz(x, x.k);
  });
}

/* Dil değişince kutuya sığdırma: Türkçe tasarım referanstır (her satır, etiket, düğme, hap Türkçe'de tek satıra ve kutusuna sığar; kart yükseklikleri buna göre).
   EN/RU'da çevrilmiş metin ikinci satıra düşüyor ya da kutudan taşıyorsa, yazının puntosu (içindeki alt yazılarla orantılı) tek satıra sığana kadar küçülür (en çok %62'ye kadar).
   Bu hâlde bile sığmazsa normal (çok satırlı) görünüme döner. Türkçe'de hiçbir şeye dokunmaz; Türkçe'ye dönünce eski punto geri gelir.
   Hedef: içinde blok öğe olmayan, en çok 100 karakterlik metin öğeleri (satır, etiket, düğme, hap, sekme, başlık). Uzun paragraflara dokunulmaz. */
export let FG = 0,
  kayit = new Set(),
  bekle = false,
  YOK = /^(SCRIPT|STYLE|SVG|PATH|OPTION|SELECT|TEXTAREA|INPUT|CANVAS|HEAD|META|LINK|BR)$/i;

/** @param {boolean} v */
export function ata_bekle(v) {
  return (bekle = v);
}

/** @param {number} v */
export function ata_FG(v) {
  return (FG = v);
}
