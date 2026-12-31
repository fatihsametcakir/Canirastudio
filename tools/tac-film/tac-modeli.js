/* Açılıştaki 3B taçların şekli: kral ve kraliçe tacı */
export function tacModeli(THREE, malzeme) {
  const { gold, goldK, goldP, goldB, goldE, goldI, zumrut, zGeo, cerceve } = malzeme;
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
  return tac;
}
