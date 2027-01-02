/* bilgi haplari: yazı sığmazsa satırın puntosu birlikte küçülür (en çok %72'ye kadar), hap içinde "…" kalmaz */

let obs,
  zt = 0;
/** @param {HTMLElement} row */
function kesik(row) {
  var h = row.querySelectorAll('.bil-hap');
  for (var i = 0; i < h.length; i++) {
    if (h[i].scrollWidth > h[i].clientWidth + 1) return true;
  }
  return false;
}
/* Hız: satırlar birlikte küçültülür (önce hepsine yaz, sonra hepsini oku); içeriği ve eni değişmeyen satır atlanır */
/** @param {HTMLElement} row */
function damga(row) {
  return row.clientWidth + '|' + row.style.fontSize + '|' + row.innerHTML;
}
/** @param {HTMLElement[] | NodeList} liste */
function sigdir(liste) {
  var L = [].filter
      .call(liste, function (row) {
        return row.offsetParent && row.__bd !== damga(row);
      })
      .map(function (row) {
        if (row.__fs === undefined) row.__fs = parseFloat(getComputedStyle(row).fontSize) || 11;
        return { r: row, fs: row.__fs, alt: Math.max(8, row.__fs * 0.72) };
      }),
    yaz = function (/** @type {{ alt: number, fs: number, r: HTMLElement }} */ x) {
      x.r.style.setProperty('font-size', x.fs + 'px', 'important');
    };
  L.forEach(yaz);
  var k = L;
  while (
    (k = k.filter(function (x) {
      return x.fs > x.alt && kesik(x.r);
    })).length
  )
    k.forEach(function (x) {
      x.fs -= 0.5;
      yaz(x);
    });
  L.forEach(function (x) {
    x.r.__bd = damga(x.r);
  });
}
/* Sınıf adı: punto deneme yapılmadan hesaplanır (metnin doğal eni ölçülür), yalnızca sonuç değişirse yazılır: ekranda büyüyüp küçülme yok */
/** @param {Oge} el */
function adSigdir(el) {
  if (!el.offsetParent || !el.clientWidth) return;
  var su = parseFloat(getComputedStyle(el).fontSize) || 27;
  if (el.__fs === undefined) el.__fs = su;
  var r = document.createRange();
  r.selectNodeContents(el);
  var taban = el.__fs,
    dogal = (r.getBoundingClientRect().width * taban) / su,
    en = el.clientWidth - 1;
  var fs = dogal <= en ? taban : Math.max(taban * 0.6, Math.floor(((taban * en) / dogal) * 2) / 2);
  if (Math.abs(fs - su) > 0.1) el.style.fontSize = fs + 'px';
}
function hepsi() {
  try {
    sigdir(document.querySelectorAll('.bil-satir,.bil-sutun'));
  } catch (e) {}
  try {
    document.querySelectorAll('.sinif-detay-adi').forEach(adSigdir);
  } catch (e) {}
  if (obs) obs.takeRecords();
}
function zamanla() {
  if (zt) return;
  zt = setTimeout(function () {
    zt = 0;
    hepsi();
  }, 150);
}

export function baslat() {
  obs = new MutationObserver(function (ms) {
    /* yeni eklenen bilgi satırları boyanmadan önce sığdırılır (titreme olmasın) */
    var yeni = new Set();
    for (var i = 0; i < ms.length; i++) {
      var a = ms[i].addedNodes;
      if (!a) continue;
      for (var j = 0; j < a.length; j++) {
        var n = a[j];
        if (!n || n.nodeType !== 1) continue;
        if (n.matches('.bil-satir,.bil-sutun')) yeni.add(n);
        n.querySelectorAll('.bil-satir,.bil-sutun').forEach(function (/** @type {HTMLElement} */ q) {
          yeni.add(q);
        });
        try {
          if (n.matches('.sinif-detay-adi')) adSigdir(n);
          else n.querySelectorAll('.sinif-detay-adi').forEach(adSigdir);
        } catch (e) {}
      }
    }
    if (yeni.size)
      try {
        sigdir(Array.from(yeni));
      } catch (e) {}
    zamanla();
  });
  obs.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['style', 'class']
  });
  window.addEventListener('resize', zamanla);
  if (document.fonts && document.fonts.ready) {
    // Türkçe ve Kiril harflerin dosyası ilk kullanımda iniyor, başlık o an boy değiştiriyordu: açılışta hepsi istenir
    ['600 20px "Cormorant Garamond"', '400 14px Inter'].forEach(function (y) {
      document.fonts.load(y, 'Aığşİ₺Яж').catch(function () {});
    });
    document.fonts.ready.then(zamanla);
    document.fonts.addEventListener('loadingdone', zamanla);
  }
  window.addEventListener('load', function () {
    setTimeout(zamanla, 500);
  });
}
