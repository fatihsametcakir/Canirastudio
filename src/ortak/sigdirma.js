// Ders satırı (örn. '4 ders (0 paket + 4 manuel = toplam 4) · Bitiş: 23 Ara') sığmazsa puntosu küçülür; alt satıra geçmez
// Gizliyken çizilen yazı ölçülemez; içerik aynı kalırsa ekran açılınca yeniden de çizilmez. Görünür olduğu an, boyanmadan sığdırılır
let yaziTuru = 0; // yazı tipi inince artar: yedek yazı tipiyle alınan ölçü geçersiz sayılır
/** @type {ResizeObserver | null} */
const gorununce =
  typeof ResizeObserver === 'function'
    ? new ResizeObserver(l => {
        l = l.filter(x => /** @type {HTMLElement} */ (x.target).offsetParent);
        l.forEach(x => /** @type {ResizeObserver} */ (gorununce).unobserve(x.target));
        if (l.length) odemeSatirSigdir();
      })
    : null;
export function odemeSatirSigdir() {
  // Eşzamanlı çalışır: içerik yeniden çizildiğinde ilk boyamadan ÖNCE sığdırılır (büyüyüp küçülme titremesi olmasın)
  document.querySelectorAll('.tek-satir-sigdir').forEach(el => {
    if (!el.offsetParent) {
      if (gorununce) gorununce.observe(el);
      return;
    }
    // Metin, genişlik ve son punto aynıysa baştan denemez (pırpır yasağı)
    const _tk = () => el.textContent + '|' + el.clientWidth + '|' + el.style.fontSize + '|' + yaziTuru;
    if (el.__tk && el.__tk === _tk()) return;
    if (!el.dataset.f0) el.dataset.f0 = parseFloat(getComputedStyle(el).fontSize) || 11;
    let f = parseFloat(el.dataset.f0),
      g = 0;
    if (el.style.fontSize !== f + 'px') el.style.fontSize = f + 'px';
    if (el.dataset.lhi === undefined) el.dataset.lhi = el.style.lineHeight || '';
    if (!el.dataset.lh0) {
      var _lh = parseFloat(getComputedStyle(el).lineHeight);
      if (!(_lh > 0)) _lh = Math.round(f * 1.3);
      el.dataset.lh0 = _lh;
    }
    while (el.scrollWidth > el.clientWidth + 0.5 && f > 7 && g++ < 20) {
      f -= 0.5;
      el.style.fontSize = f + 'px';
    }
    if (f < parseFloat(el.dataset.f0) && parseFloat(el.dataset.lh0) > 0) el.style.lineHeight = el.dataset.lh0 + 'px';
    else el.style.lineHeight = el.dataset.lhi;
    el.__tk = _tk();
  });
}

// Ödemeler > Özel Dersler > Paketler: öğrencinin paketlerini pop-up'ta gösterir (ekran değiştirmez)
// Başlık tek satırda kalsın: sığmıyorsa puntoyu küçült (alt satıra atma)
/** @param {Oge} el */
export function baslikSigdir(el) {
  if (!el) return;
  el.style.whiteSpace = 'nowrap';
  el.style.overflow = 'hidden';
  el.style.fontSize = '';
  const uygula = () => {
    el.style.fontSize = '';
    let fs = parseFloat(getComputedStyle(el).fontSize) || 21;
    let g = 0;
    // Yazı genişliği, ✕ düğmesine ayrılan sağ boşluk (padding-right) düşülerek ölçülür — başlık ✕'in altına girmesin
    const olc = () => {
      const cs = getComputedStyle(el);
      const r = document.createRange();
      r.selectNodeContents(el);
      return {
        yazi: r.getBoundingClientRect().width,
        alan: el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0)
      };
    };
    while (g++ < 40 && fs > 10) {
      const m = olc();
      if (m.alan <= 0 || m.yazi <= m.alan + 0.5) break;
      fs -= 0.5;
      el.style.fontSize = fs + 'px';
    }
  };
  requestAnimationFrame(() => requestAnimationFrame(uygula));
  setTimeout(uygula, 150);
  setTimeout(uygula, 450); // pencere açılırken genişlik 0 olabilir, birkaç kez dene
}

export function baslat() {
  document.addEventListener('DOMContentLoaded', () => {
    [
      'odeme-content',
      'sinif-detay-content',
      'ozel-list',
      'pg-aylik-gelir',
      'pg-gider-rapor',
      'pg-sinif-detaylari'
    ].forEach(id => {
      const el = document.getElementById(id);
      if (el)
        new MutationObserver(() => {
          try {
            odemeSatirSigdir();
          } catch (e) {}
        }).observe(el, { childList: true, subtree: true });
    });
  });
  window.addEventListener('resize', () => {
    try {
      odemeSatirSigdir();
    } catch (e) {}
  });
  // Yazı tipi geç inerse (ilk açılış) yedek yazı tipiyle alınan ölçü yanlış kalıp yazı kesiliyordu: inince bir kez daha
  if (document.fonts && document.fonts.addEventListener)
    document.fonts.addEventListener('loadingdone', () => {
      yaziTuru++;
      try {
        odemeSatirSigdir();
      } catch (e) {}
    });
}
