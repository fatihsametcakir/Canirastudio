// Ders satırı (örn. '4 ders (0 paket + 4 manuel = toplam 4) · Bitiş: 23 Ara') sığmazsa puntosu küçülür; alt satıra geçmez
export function odemeSatirSigdir() {
  // Eşzamanlı çalışır: içerik yeniden çizildiğinde ilk boyamadan ÖNCE sığdırılır (büyüyüp küçülme titremesi olmasın)
  document.querySelectorAll('.tek-satir-sigdir').forEach(el => {
    if (!el.offsetParent) return;
    // Metin, genişlik ve son punto aynıysa baştan denemez (pırpır yasağı)
    const _tk = () =>
      el.textContent +
      '|' +
      el.clientWidth +
      '|' +
      el.style.fontSize +
      '|' +
      (document.fonts ? document.fonts.status : '');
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
      try {
        odemeSatirSigdir();
      } catch (e) {}
    });
}
