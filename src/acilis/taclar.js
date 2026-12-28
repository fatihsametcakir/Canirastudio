// Açılış ekranı: gerçek 3D taçlar (Three.js). Yüklenemezse CSS taçlar kalır.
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
    // yansıma için yapay stüdyo ortamı
    const ec = document.createElement('canvas');
    ec.width = 512;
    ec.height = 256;
    const x = ec.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(0.42, '#f2dca0');
    gr.addColorStop(0.52, '#3a2a10');
    gr.addColorStop(1, '#a9792a');
    x.fillStyle = gr;
    x.fillRect(0, 0, 512, 256);
    x.fillStyle = '#fff';
    [
      [40, 40, 90, 50],
      [220, 30, 70, 60],
      [380, 50, 100, 40]
    ].forEach(b => x.fillRect(...b));
    x.fillStyle = '#120a02';
    [
      [130, 110, 60, 70],
      [300, 120, 50, 60],
      [450, 100, 40, 80]
    ].forEach(b => x.fillRect(...b));
    const et = new THREE.CanvasTexture(ec);
    et.mapping = THREE.EquirectangularReflectionMapping;
    et.colorSpace = THREE.SRGBColorSpace;
    const pm = new THREE.PMREMGenerator(r);
    const env = pm.fromEquirectangular(et).texture;
    const scene = new THREE.Scene();
    scene.environment = env;
    scene.add(new THREE.AmbientLight(0xffffff, 0.45));
    const dl = new THREE.DirectionalLight(0xfff1cf, 2.2);
    dl.position.set(-3, 5, 6);
    scene.add(dl);
    const cam = new THREE.PerspectiveCamera(25, W / H, 0.1, 50);
    cam.position.set(0, 0, 7);
    const gold = new THREE.MeshStandardMaterial({
      color: 0xe0b350,
      metalness: 1,
      roughness: 0.26,
      envMapIntensity: 1.3,
      side: THREE.DoubleSide
    });
    const pearl = new THREE.MeshStandardMaterial({
      color: 0xfff6e0,
      metalness: 0.15,
      roughness: 0.22,
      envMapIntensity: 1.1
    });
    const velvet = new THREE.MeshStandardMaterial({
      color: 0x8a0c20,
      metalness: 0,
      roughness: 0.9,
      side: THREE.DoubleSide
    });
    const ruby = new THREE.MeshStandardMaterial({
      color: 0xd0102e,
      metalness: 0.2,
      roughness: 0.08,
      envMapIntensity: 1.6,
      emissive: 0x3a0008
    });
    const safir = new THREE.MeshStandardMaterial({
      color: 0x1f64d8,
      metalness: 0.2,
      roughness: 0.08,
      envMapIntensity: 1.6,
      emissive: 0x061636
    });
    const elmas = new THREE.MeshStandardMaterial({
      color: 0xeaf6ff,
      metalness: 0.1,
      roughness: 0.03,
      envMapIntensity: 2.2,
      emissive: 0x1a2a3a
    });
    const P = (a, b, c) => new THREE.Vector3(a, b, c);
    const zumrut = new THREE.MeshPhysicalMaterial({
      color: 0x04602f,
      metalness: 0.1,
      roughness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.1,
      flatShading: true,
      emissive: 0x021f10,
      reflectivity: 0.9
    });
    // zümrüt kesim (basamaklı dikdörtgen, köşeleri kırık) ve çerçeve üreticileri
    function oktagon(w, h, c) {
      const sh = new THREE.Shape();
      sh.moveTo(-w + c, -h);
      sh.lineTo(w - c, -h);
      sh.lineTo(w, -h + c);
      sh.lineTo(w, h - c);
      sh.lineTo(w - c, h);
      sh.lineTo(-w + c, h);
      sh.lineTo(-w, h - c);
      sh.lineTo(-w, -h + c);
      sh.closePath();
      return sh;
    }
    function zGeo(w, h) {
      const b = Math.min(w, h) * 0.36;
      const geo = new THREE.ExtrudeGeometry(oktagon(w, h, Math.min(w, h) * 0.32), {
        depth: 0.012,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: b,
        bevelOffset: -b,
        bevelSegments: 3,
        curveSegments: 1
      });
      geo.translate(0, 0, -0.006);
      return geo;
    }
    function cerceve(w, h, t) {
      const sh = oktagon(w + t, h + t, Math.min(w, h) * 0.32 + t * 0.5);
      const hl = oktagon(w - 0.004, h - 0.004, Math.min(w, h) * 0.32);
      sh.holes.push(hl);
      const geo = new THREE.ExtrudeGeometry(sh, {
        depth: 0.02,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.008,
        bevelSegments: 2,
        curveSegments: 1
      });
      geo.translate(0, 0, -0.01);
      return geo;
    }
    const goldK = new THREE.MeshStandardMaterial({
      color: 0xc08a2a,
      metalness: 1,
      roughness: 0.4,
      envMapIntensity: 1,
      side: THREE.DoubleSide
    });
    const goldP = new THREE.MeshStandardMaterial({
      color: 0xf6d98a,
      metalness: 1,
      roughness: 0.12,
      envMapIntensity: 1.6
    });
    // oyma/kabartma doku: damask-volüt motifi cilalı, zemin mat noktalı (gerçek işçilikli altın gibi)
    function dokuUret(rep) {
      const S = 512;
      const mk = (bg, dot, fg) => {
        const c = document.createElement('canvas');
        c.width = c.height = S;
        const x = c.getContext('2d');
        x.fillStyle = bg;
        x.fillRect(0, 0, S, S);
        x.fillStyle = dot;
        for (let i = 0; i < 2600; i++) {
          x.beginPath();
          x.arc(Math.random() * S, Math.random() * S, 1.3, 0, 7);
          x.fill();
        }
        x.strokeStyle = fg;
        x.fillStyle = fg;
        x.lineCap = 'round';
        x.lineJoin = 'round';
        const h = S / 2;
        for (const [sx, sy] of [
          [1, 1],
          [-1, 1],
          [1, -1],
          [-1, -1]
        ]) {
          x.save();
          x.translate(h, h);
          x.scale(sx, sy);
          x.lineWidth = 9;
          x.beginPath();
          for (let t = 0; t <= 1.001; t += 0.015) {
            const ang = t * Math.PI * 5.4,
              r = (1 - t) * h * 0.2 + 4,
              px = h * 0.5 + Math.cos(ang) * r,
              py = h * 0.5 + Math.sin(ang) * r;
            t ? x.lineTo(px, py) : x.moveTo(px, py);
          }
          x.stroke();
          x.lineWidth = 8;
          x.beginPath();
          x.moveTo(14, 14);
          x.quadraticCurveTo(h * 0.55, h * 0.02, h * 0.72, h * 0.45);
          x.stroke();
          x.beginPath();
          x.moveTo(h * 0.3, h * 0.1);
          x.quadraticCurveTo(h * 0.45, h * 0.05, h * 0.5, h * 0.22);
          x.stroke();
          // yapraklar
          [
            [h * 0.28, h * 0.62, 0.8],
            [h * 0.62, h * 0.84, -0.35],
            [h * 0.86, h * 0.2, 1.2]
          ].forEach(l => {
            x.beginPath();
            x.ellipse(l[0], l[1], h * 0.15, h * 0.055, l[2], 0, 7);
            x.fill();
          });
          // noktalar
          [
            [h * 0.15, h * 0.4],
            [h * 0.4, h * 0.15],
            [h * 0.9, h * 0.62],
            [h * 0.62, h * 0.95]
          ].forEach(d => {
            x.beginPath();
            x.arc(d[0], d[1], 6, 0, 7);
            x.fill();
          });
          x.restore();
        }
        // merkez rozet
        x.lineWidth = 7;
        x.beginPath();
        x.moveTo(h, h - 60);
        x.lineTo(h + 38, h);
        x.lineTo(h, h + 60);
        x.lineTo(h - 38, h);
        x.closePath();
        x.stroke();
        x.beginPath();
        x.arc(h, h, 13, 0, 7);
        x.fill();
        x.lineWidth = 5;
        x.strokeRect(5, 5, S - 10, S - 10);
        const t = new THREE.CanvasTexture(x.canvas);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(rep[0], rep[1]);
        t.anisotropy = 8;
        return t;
      };
      return { bump: mk('#808080', '#4f4f4f', '#ffffff'), rough: mk('#8c8c8c', '#b0b0b0', '#2c2c2c') };
    }
    const dBant = dokuUret([12, 1]),
      dPanel = dokuUret([3.4, 3.4]),
      dInce = dokuUret([7, 7]);
    const altinDoku = (d, renk, bs) =>
      new THREE.MeshStandardMaterial({
        color: renk,
        metalness: 1,
        roughness: 1,
        roughnessMap: d.rough,
        bumpMap: d.bump,
        bumpScale: bs,
        envMapIntensity: 1.4,
        side: THREE.DoubleSide
      });
    const goldB = altinDoku(dBant, 0xe0b350, 5),
      goldE = altinDoku(dPanel, 0xe6bd5a, 6),
      goldI = altinDoku(dInce, 0xc08a2a, 4);
    function tac(kral) {
      const g = new THREE.Group(),
        Rr = 1,
        yb = 0.34;
      const M = (geo, mat, x, y, z, ry) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        if (ry !== undefined) m.rotation.y = ry;
        g.add(m);
        return m;
      };
      const halka = (y, r, t, mat) => {
        const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 96), mat);
        m.rotation.x = Math.PI / 2;
        m.position.y = y;
        g.add(m);
      };
      const boncuk = (y, n, rad, mat, off) => {
        const gg = new THREE.SphereGeometry(rad, 10, 8);
        for (let i = 0; i < n; i++) {
          const a = ((i + (off || 0)) / n) * Math.PI * 2;
          M(gg, mat, Math.sin(a) * 1.012, y, Math.cos(a) * 1.012);
        }
      };
      // gövde bandı: kalın, içeri kıvrımlı profil
      const prof = [
        [0.95, 0],
        [0.99, 0.02],
        [1, 0.06],
        [1, 0.3],
        [0.99, 0.34],
        [0.95, 0.37]
      ].map(p => new THREE.Vector2(p[0], p[1]));
      g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 96), goldB));
      // alt/üst kenar: kalın halka + boncuk dizisi, ince çizgi süslemeler
      halka(0.02, Rr, 0.036, gold);
      halka(0.36, Rr, 0.036, gold);
      halka(0.085, 1.004, 0.013, goldK);
      halka(0.295, 1.004, 0.013, goldK);
      boncuk(0.02, 56, 0.027, goldP);
      boncuk(0.36, 56, 0.027, goldP);
      const N = 8,
        dz = (x, z) => [x, z];
      if (kral) {
        // bant ortası: elmas desenli kabartma sırası
        const og = new THREE.OctahedronGeometry(0.05, 0);
        for (let i = 0; i < 32; i++) {
          const a = (i / 32) * Math.PI * 2;
          const m = M(og, i % 2 ? goldP : goldK, Math.sin(a) * 1.012, 0.19, Math.cos(a) * 1.012, a);
          m.scale.set(1, 1.55, 0.5);
        }
        halka(0.19, 1.003, 0.01, goldK);
      } else {
        // kraliçe bandı: sarmal kıvrım + granül (altın tanecik) süsü
        const gr = new THREE.SphereGeometry(0.026, 10, 8);
        for (let i = 0; i < N; i++) {
          const a = ((i + 0.5) / N) * Math.PI * 2,
            sx = Math.sin(a) * 1.012,
            cz = Math.cos(a) * 1.012;
          [0.1, 0.145, 0.19, 0.235, 0.28].forEach((y, k) => M(gr, goldP, sx, y, cz));
          M(cerceve(0.03, 0.045, 0.014), goldP, sx, 0.19, cz, a);
          M(zGeo(0.03, 0.045), zumrut, sx * 1.004, 0.19, cz * 1.004, a);
        }
      }
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2,
          sx = Math.sin(a),
          cz = Math.cos(a);
        const tall = kral ? i % 2 === 0 : true,
          hh = kral ? (tall ? 0.88 : 0.52) : 0.54;
        const ext = (shape, depth, bev) => {
          const geo = new THREE.ExtrudeGeometry(shape, {
            depth,
            bevelEnabled: true,
            bevelSize: bev,
            bevelThickness: bev,
            bevelSegments: 3,
            curveSegments: 18
          });
          geo.translate(0, 0, -depth / 2);
          return geo;
        };
        const sp = (sh, mat, r, y, dzz) => {
          const m = new THREE.Mesh(sh, mat);
          m.position.set(sx * (r + dzz), y, cz * (r + dzz));
          m.rotation.y = a;
          g.add(m);
          return m;
        };
        const s = new THREE.Shape();
        if (kral) {
          s.moveTo(-0.21, 0);
          s.lineTo(-0.05, hh * 0.5);
          s.lineTo(0, hh);
          s.lineTo(0.05, hh * 0.5);
          s.lineTo(0.21, 0);
        } else {
          s.moveTo(-0.21, 0);
          s.bezierCurveTo(-0.26, 0.22, -0.16, 0.38, -0.07, hh - 0.06);
          s.bezierCurveTo(-0.035, hh + 0.015, 0.035, hh + 0.015, 0.07, hh - 0.06);
          s.bezierCurveTo(0.16, 0.38, 0.26, 0.22, 0.21, 0);
        }
        s.closePath();
        sp(ext(s, 0.035, 0.016), goldE, 0.985, yb, 0);
        // kabartma iç motif (iki yüzde de)
        const t = new THREE.Shape();
        if (kral) {
          t.moveTo(-0.12, 0.05);
          t.lineTo(-0.025, hh * 0.5);
          t.lineTo(0, hh * 0.86);
          t.lineTo(0.025, hh * 0.5);
          t.lineTo(0.12, 0.05);
        } else {
          t.moveTo(-0.12, 0.05);
          t.bezierCurveTo(-0.15, 0.2, -0.09, 0.31, -0.04, hh - 0.12);
          t.bezierCurveTo(-0.02, hh - 0.07, 0.02, hh - 0.07, 0.04, hh - 0.12);
          t.bezierCurveTo(0.09, 0.31, 0.15, 0.2, 0.12, 0.05);
        }
        t.closePath();
        const tg = ext(t, 0.012, 0.01);
        sp(tg, goldI, 0.985, yb, 0.045);
        sp(tg, goldI, 0.985, yb, -0.045);
        // tabanda küçük kabartma taç tabanı süsü
        const oc = new THREE.OctahedronGeometry(0.04, 0);
        sp(oc, goldP, 0.995, yb + 0.045, 0).scale.set(1, 1.2, 0.6);
        if (kral) {
          // iki sivri arasında küçük sivri dilim
          const k = new THREE.Shape();
          k.moveTo(-0.1, 0);
          k.lineTo(0, 0.2);
          k.lineTo(0.1, 0);
          k.closePath();
          const a2 = a + Math.PI / N;
          const m = new THREE.Mesh(ext(k, 0.03, 0.012), goldE);
          m.position.set(Math.sin(a2) * 0.985, yb, Math.cos(a2) * 0.985);
          m.rotation.y = a2;
          g.add(m);
        } else {
          // taşlı yuva: çerçeveli (bezel) taş, yaprağın ortasında
          const gm = zumrut;
          M(zGeo(0.05, 0.082), zumrut, sx * 1.04, yb + 0.2, cz * 1.04, a);
          M(cerceve(0.05, 0.082, 0.017), goldP, sx * 1.034, yb + 0.2, cz * 1.034, a);
          // kenet tırnakları
          [
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1]
          ].forEach(p => {
            const bx = p[0] * 0.062,
              by = p[1] * 0.094;
            M(
              new THREE.SphereGeometry(0.014, 10, 8),
              goldP,
              sx * 1.045 + cz * bx,
              yb + 0.2 + by,
              cz * 1.045 - sx * bx,
              a
            );
          });
          // küçük ikinci taş (üstte) ve altta damla taş
          M(zGeo(0.02, 0.028), zumrut, sx * 1.03, yb + 0.37, cz * 1.03, a);
          M(cerceve(0.02, 0.028, 0.009), goldP, sx * 1.026, yb + 0.37, cz * 1.026, a);
          // yaprak kenarı boyunca boncuklu kontur
          const pts = s.getSpacedPoints(46),
            bg = new THREE.SphereGeometry(0.012, 8, 6);
          pts.forEach((p, k) => {
            if (p.y < 0.06 || k % 2) return;
            M(bg, goldP, sx * 1.0 + cz * p.x, yb + p.y, cz * 1.0 - sx * p.x);
          });
          // yaprağın iki yanında sarmal (volüt) süsleri
          [-1, 1].forEach(side => {
            const tr = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 20, Math.PI * 1.5), goldP);
            tr.position.set(sx * 1.03 + cz * side * 0.1, yb + 0.2 - 0.02, cz * 1.03 - sx * side * 0.1);
            tr.rotation.y = a;
            tr.rotation.z = side > 0 ? Math.PI * 0.25 : Math.PI * 1.25;
            g.add(tr);
            const tr2 = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.007, 6, 16, Math.PI * 1.5), goldP);
            tr2.position.set(sx * 1.03 + cz * side * 0.1, yb + 0.3, cz * 1.03 - sx * side * 0.1);
            tr2.rotation.y = a;
            tr2.rotation.z = side > 0 ? Math.PI * 0.75 : -Math.PI * 0.25;
            g.add(tr2);
          });
          // yaprak ucu: altın top + altında küçük halka
          M(new THREE.SphereGeometry(0.07, 20, 14), goldP, sx * 0.985, yb + hh + 0.035, cz * 0.985);
          const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 20), goldK);
          r2.position.set(sx * 0.985, yb + hh - 0.02, cz * 0.985);
          r2.rotation.x = Math.PI / 2;
          g.add(r2);
          // yapraklar arası yuvarlak kabartma
          const a2 = a + Math.PI / N,
            ga = new THREE.SphereGeometry(0.05, 14, 10);
          const m = M(ga, gold, Math.sin(a2) * 1.0, yb + 0.06, Math.cos(a2) * 1.0);
          m.scale.set(1, 1.1, 0.7);
          m.rotation.y = a2;
          M(new THREE.SphereGeometry(0.026, 10, 8), goldP, Math.sin(a2) * 1.0, yb + 0.13, Math.cos(a2) * 1.0);
        }
      }
      g.position.y = -0.62;
      return g;
    }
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
