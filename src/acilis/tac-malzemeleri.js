/* Açılıştaki 3B taçların malzemeleri: yansıma ortamı, altın ve taşlar, kabartma doku, taş kesimi */
export function yansimaOrtami(THREE, r) {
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
  return env;
}
export function tacMalzemeleri(THREE) {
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
  return { gold, goldK, goldP, goldB, goldE, goldI, zumrut, zGeo, cerceve };
}
