let SEC = 'button,a[href],[onclick],.btn,.tab-btn,.seg-btn,[role=button]',
  HEDEF = 44;
let isl = new WeakSet(),
  RAPOR = [];
/** @param {HTMLElement} e */
function ekran(e) {
  var o = e.closest('.overlay[id],.page[id],.topbar,.bottom-nav');
  return o ? o.id || o.className : '?';
}
/** @param {HTMLElement} e */
function ad(e) {
  return (
    (e.id ? '#' + e.id : '') +
      (e.className && typeof e.className === 'string'
        ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.')
        : '') || e.tagName.toLowerCase()
  );
}
function tara() {
  /* koruma: başka kod satır içi stili (cssText) baştan yazıp 'position'ı silerse görünmez alan en yakın konumlu atayı (pencereyi) kaplar; burada onarılır */
  [].forEach.call(document.querySelectorAll('.dk'), function (e) {
    if (getComputedStyle(e).position === 'static') {
      e.style.position = 'relative';
    }
  });
  var liste = [].slice.call(document.querySelectorAll(SEC)).filter(function (e) {
    return e.tagName !== 'INPUT';
  });
  if (
    liste.every(function (e) {
      return isl.has(e);
    })
  )
    return;
  /* Hız: yalnız görünenler karşılaştırılır; önce hepsi okunur, stiller en sonda toplu yazılır (batched read/write) */
  var gor = [];
  liste.forEach(function (e) {
    var r = e.getBoundingClientRect();
    if (r.width >= 2 && r.height >= 2) gor.push([e, r]);
  });
  var yaz = [];
  gor.forEach(function (g) {
    var e = g[0],
      r = g[1];
    if (isl.has(e)) return;
    var cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    isl.add(e);
    /* içinde başka dokunulabilir öğe barındıran sarmalayıcıya (ör. onclick="event.stopPropagation()" satırı) görünmez alan EKLENMEZ: altındaki düğmelerin üstüne binip basılmasını engelliyordu */
    if (
      [].some.call(e.querySelectorAll(SEC), function (x) {
        return x.tagName !== 'INPUT';
      })
    )
      return;
    var gx = Math.max(0, (HEDEF - r.width) / 2),
      gy = Math.max(0, (HEDEF - r.height) / 2);
    if (!gx && !gy) return;
    var kx = gx,
      ky = gy,
      kisit = false;
    for (var j = 0; j < gor.length; j++) {
      var o = gor[j][1];
      var yAra = o.top < r.bottom + ky && o.bottom > r.top - ky,
        xAra = o.left < r.right + kx && o.right > r.left - kx;
      if (!yAra && !xAra) continue;
      if (gor[j][0].contains(e)) continue; /* kendisi ya da onu saran */
      if (yAra) {
        var bos = o.left >= r.right ? o.left - r.right : o.right <= r.left ? r.left - o.right : -1;
        if (bos >= 0 && bos / 2 < kx) {
          kx = bos / 2;
          kisit = true;
        }
      }
      if (xAra) {
        var bosy = o.top >= r.bottom ? o.top - r.bottom : o.bottom <= r.top ? r.top - o.bottom : -1;
        if (bosy >= 0 && bosy / 2 < ky) {
          ky = bosy / 2;
          kisit = true;
        }
      }
    }
    yaz.push([e, cs.position === 'static', kx, ky]);
    if (kisit && (kx < gx - 1 || ky < gy - 1))
      RAPOR.push({
        ekran: ekran(e),
        el: ad(e),
        metin: (e.textContent || e.title || '').trim().slice(0, 24),
        w: Math.round(r.width),
        h: Math.round(r.height),
        elde: Math.round(r.width + 2 * kx) + 'x' + Math.round(r.height + 2 * ky)
      });
  });
  yaz.forEach(function (y) {
    var e = y[0];
    if (y[1]) e.style.position = 'relative';
    e.classList.add('dk');
    e.style.setProperty('--dkx', y[2].toFixed(1));
    e.style.setProperty('--dky', y[3].toFixed(1));
  });
}
let t = null;
function planla() {
  clearTimeout(t);
  t = setTimeout(tara, 350);
}

export function baslat() {
  document.addEventListener('DOMContentLoaded', function () {
    tara();
    new MutationObserver(function (ml) {
      for (var i = 0; i < ml.length; i++) {
        if (ml[i].addedNodes.length) {
          planla();
          return;
        }
      }
    }).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('click', planla, true);
  });
}
