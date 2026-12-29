// Açılış ekranı: gerçek 3D taçlar (Three.js). Yüklenemezse CSS taçlar kalır.
import { tacMalzemeleri, yansimaOrtami } from './tac-malzemeleri.js';
import { tacModeli } from './tac-modeli.js';
(async () => {
  try {
    const sp = document.getElementById('splash');
    const host = sp && sp.querySelector('.sp-taclar');
    if (!host) return;
    // taçlar ekranın en üstünde: imza bloğunun içinde durdukları için yukarı taşı (3D yüklenmese de CSS taçlar için geçerli)
    const tasi = () => {
      let y = 0,
        el = host.parentElement;
      while (el && el !== sp) {
        y += el.offsetTop;
        el = el.offsetParent;
      }
      host.style.top = Math.round((innerHeight < 760 ? 60 : 84) - y) + 'px';
    };
    tasi();
    setTimeout(tasi, 300);
    setTimeout(tasi, 1300);
    window.addEventListener('resize', tasi);
    const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
    if (!document.body.contains(host)) return;
    const W = Math.min(host.clientWidth || 390, 390),
      H = 150;
    const cv = document.createElement('canvas');
    cv.className = 'sp-tac3d';
    const r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.setSize(W, H, false);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    const env = yansimaOrtami(THREE, r);
    const scene = new THREE.Scene();
    scene.environment = env;
    scene.add(new THREE.AmbientLight(0xffffff, 0.45));
    const dl = new THREE.DirectionalLight(0xfff1cf, 2.2);
    dl.position.set(-3, 5, 6);
    scene.add(dl);
    const cam = new THREE.PerspectiveCamera(25, W / H, 0.1, 50);
    cam.position.set(0, 0, 7);
    const tac = tacModeli(THREE, tacMalzemeleri(THREE));
    function yuva(kral, xpos) {
      const tilt = new THREE.Group(),
        don = new THREE.Group();
      tilt.rotation.order = 'ZXY';
      tilt.rotation.set(0.2, 0, kral ? THREE.MathUtils.degToRad(30) : THREE.MathUtils.degToRad(-30));
      don.add(tac(kral));
      tilt.add(don);
      tilt.position.set(xpos, -0.1, 0);
      tilt.scale.setScalar(0.88);
      scene.add(tilt);
      return don;
    }
    const dK = yuva(true, -1.75),
      dQ = yuva(false, 1.75);
    cv.style.opacity = '.88';
    host.appendChild(cv);
    host.classList.add('uc-boyut');
    // taçları "Management" altındaki çizgi ile "Created by" arasındaki boşluğun tam ortasına yerleştir
    function ortala() {
      const cizgi = sp.querySelector('.sp-line'),
        kucuk = sp.querySelector('.sp-imza small');
      if (!cizgi || !kucuk) return;
      // animasyon (transform) ölçümü kaydırmasın diye offset tabanlı yerleşim koordinatı kullan
      const yt = el => {
        let y = 0;
        while (el && el !== sp) {
          y += el.offsetTop;
          el = el.offsetParent;
        }
        return y;
      };
      // taçlar ekranın en üstünde (imza bloğunun içinde durduğu için yukarı taşınır)
      const imza = host.parentElement;
      host.style.top = Math.round((innerHeight < 760 ? 60 : 84) - yt(imza)) + 'px';
    }
    ortala();
    setTimeout(ortala, 300);
    setTimeout(ortala, 1300);
    window.addEventListener('resize', ortala);
    const TAC_DONSUN = false; /* true yapılırsa taçlar yeniden döner */
    let t0 = performance.now();
    if (!TAC_DONSUN) {
      r.render(scene, cam);
      setTimeout(() => {
        try {
          r.dispose();
        } catch (x) {}
      }, 4000);
    } else
      (function dongu(t) {
        if (!document.body.contains(host)) {
          r.dispose();
          return;
        }
        const dt = Math.min(0.05, (t - t0) / 1000);
        t0 = t;
        dK.rotation.y -= dt * 0.9;
        dQ.rotation.y += dt * 0.9;
        r.render(scene, cam);
        requestAnimationFrame(dongu);
      })(t0);
  } catch (e) {
    try {
      var h = document.querySelector('#splash .sp-taclar');
      if (h && !h.classList.contains('uc-boyut')) h.classList.add('uc-2d');
    } catch (x) {}
  }
})();
