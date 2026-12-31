// Açılış ekranı: DÖNEN taçlar. TESTTE, onay bekliyor (Fatih 31 Aralık 12:24); onaylanınca acilis/taclar.js'in yerine geçer.
// Eskisi telefonda canlı 3 boyutlu çizim yapıyordu (Three.js, açılışta internetten iniyor); açılış takılmasın diye dönüşü durdurulmuştu.
// Artık dönüşün 52 karesi aynı modelden önceden çizilmiştir (tools/tac-film); telefon yalnız oynatır: tek resim, yalnız transform,
// yani grafik işlemcisinde (pre-rendered sprite + compositor animation). Dilim 90°, bitişi başına eklenir, kesintisiz döner.
(async () => {
  const sp = document.getElementById('splash'),
    host = /** @type {HTMLElement | null} */ (sp && sp.querySelector('.sp-taclar'));
  if (!sp || !host) return;
  // taçlar ekranın en üstünde: imza bloğunun içinde durdukları için yukarı taşınır
  const yerles = () => {
    let y = 0,
      el = /** @type {any} */ (host.parentElement);
    while (el && el !== sp) {
      y += el.offsetTop;
      el = el.offsetParent;
    }
    host.style.top = Math.round((innerHeight < 760 ? 60 : 84) - y) + 'px';
  };
  yerles();
  setTimeout(yerles, 300);
  setTimeout(yerles, 1300);
  window.addEventListener('resize', yerles);
  try {
    // Her tacın kutusu: 390 × 150'lik sahnede sol, üst, en, boy; film 8 sütun
    const TAC = [
        [54, 34, 109, 95],
        [227, 43, 103, 86]
      ],
      KARE = 52,
      SUTUN = 8,
      SURE = 1745, // 90° (saniyede 0,9 radyan, eski hızı)
      HIZ = 1.75; // acilis-cikisi.js açılıştaki bütün animasyonları bu hıza alır; süre ona göre uzatılır
    const yol = /** @type {HTMLElement} */ (document.getElementById('tac-film')).dataset.src || '';
    const film = JSON.parse(await (await fetch(yol)).text());
    const resim = film.map(v => {
      const i = new Image();
      i.src = v;
      return i;
    });
    await Promise.all(resim.map(i => i.decode()));
    if (!document.body.contains(host)) return;
    const sahne = document.createElement('div');
    sahne.className = 'sp-tac3d';
    // eski çizim dar ekranda sahneyi 390'a esnetiyordu: yer ve boy aynı kalsın
    sahne.style.cssText =
      'position:absolute;left:50%;top:-33px;width:390px;height:150px;margin-left:-195px;opacity:.88;transform:scaleX(' +
      390 / Math.min(host.clientWidth || 390, 390) +
      ')';
    const az = matchMedia('(prefers-reduced-motion:reduce)').matches;
    resim.forEach((im, k) => {
      const [x, y, w, h] = TAC[k],
        kutu = document.createElement('div');
      // dar ekranda sahne 390 yerine ekran genişliğindeydi: taçlar ortadan sabit uzaklıkta durur
      kutu.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;overflow:hidden`;
      im.alt = '';
      im.style.cssText = `position:absolute;left:0;top:0;max-width:none;width:${w * SUTUN}px;height:${h * Math.ceil(KARE / SUTUN)}px;will-change:transform`;
      kutu.appendChild(im);
      sahne.appendChild(kutu);
      if (az) return;
      const kf = [];
      for (let n = 0; n < KARE; n++) {
        const t = `translate(${-(n % SUTUN) * w}px,${-Math.floor(n / SUTUN) * h}px)`;
        kf.push(
          { offset: n / KARE, transform: t },
          { offset: (n + 1) / KARE - (n < KARE - 1 ? 0.0001 : 0), transform: t }
        );
      }
      const a = im.animate(kf, { duration: SURE * HIZ, iterations: Infinity });
      a.playbackRate = HIZ;
    });
    host.appendChild(sahne);
    host.classList.add('uc-boyut');
  } catch (e) {
    host.classList.add('uc-2d'); // film inmedi: eskisi gibi düz taçlar
  }
})();
