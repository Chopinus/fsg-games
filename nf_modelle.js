// Nordfeste – alle 3D-Modelle und Animationen (im Code gebaut). Getrennt von Regeln und Kampf,
// damit einzelne Modelle später durch Blender-Dateien ersetzt werden können (NFM.unit / NFM.building).
(function (root) {
  let T, MAT, FLASH, GHOSTY;
  const GEO = {}, UNITS = {}, BUILDS = {};
  const V = (x, y, z) => new T.Vector3(x, y, z);

  function init(THREE) {
    if (T) return; T = THREE;
    const patch = m => { m.onBeforeCompile = sh => {
      sh.vertexShader = 'attribute float glow;\nvarying float vGlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
      sh.fragmentShader = 'varying float vGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (vGlow + 0.22 * pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 2.5));');
    }; return m; };
    MAT = patch(new T.MeshLambertMaterial({ vertexColors: true }));
    FLASH = new T.MeshBasicMaterial({ color: '#ffffff' });
    GHOSTY = patch(new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false }));
  }

  // ---------- Grundformen ----------
  const cached = (id, make) => GEO[id] || (GEO[id] = (() => { let g = make(); if (g.index) g = g.toNonIndexed(); return g; })());
  // Kiste mit abgeschrägten Kanten (44 Dreiecke), weiche Normalen lassen sie rund wirken
  function chamfer(w, h, d, b) {
    const hw = w / 2, hh = h / 2, hd = d / 2; b = Math.min(b, hw * 0.9, hh * 0.9, hd * 0.9);
    const P = [], Nn = [], idx = {};
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      const key = '' + sx + sy + sz; idx[key] = P.length;
      P.push([sx * hw, sy * (hh - b), sz * (hd - b)], [sx * (hw - b), sy * hh, sz * (hd - b)], [sx * (hw - b), sy * (hh - b), sz * hd]);
      Nn.push([sx, 0, 0], [0, sy, 0], [0, 0, sz]);
    }
    const v = (sx, sy, sz, a) => idx['' + sx + sy + sz] + a, tris = [];
    const quad = (a, b2, c, d2) => tris.push([a, b2, c], [a, c, d2]);
    for (const s of [-1, 1]) {
      quad(v(s, -1, -1, 0), v(s, 1, -1, 0), v(s, 1, 1, 0), v(s, -1, 1, 0));
      quad(v(-1, s, -1, 1), v(1, s, -1, 1), v(1, s, 1, 1), v(-1, s, 1, 1));
      quad(v(-1, -1, s, 2), v(1, -1, s, 2), v(1, 1, s, 2), v(-1, 1, s, 2));
    }
    for (const a of [-1, 1]) for (const c of [-1, 1]) {
      quad(v(a, c, -1, 0), v(a, c, 1, 0), v(a, c, 1, 1), v(a, c, -1, 1));
      quad(v(a, -1, c, 0), v(a, 1, c, 0), v(a, 1, c, 2), v(a, -1, c, 2));
      quad(v(-1, a, c, 1), v(1, a, c, 1), v(1, a, c, 2), v(-1, a, c, 2));
    }
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tris.push([v(x, y, z, 0), v(x, y, z, 1), v(x, y, z, 2)]);
    const pos = [], nor = [];
    for (let [a, b2, c] of tris) { // Wicklung nach außen drehen
      const A = P[a], B = P[b2], C = P[c];
      const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
      if ((uy * vz - uz * vy) * (A[0] + B[0] + C[0]) + (uz * vx - ux * vz) * (A[1] + B[1] + C[1]) + (ux * vy - uy * vx) * (A[2] + B[2] + C[2]) < 0) [b2, c] = [c, b2];
      for (const i of [a, b2, c]) { pos.push(...P[i]); nor.push(...Nn[i]); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g;
  }
  function tubeGeo(points, radii, seg) {
    const pos = [], nor = [], P = points.map(p => V(...p)), n = P.length, rings = [];
    let side = V(1, 0, 0);
    for (let i = 0; i < n; i++) {
      const dir = P[Math.min(n - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize();
      let a = side.clone().sub(dir.clone().multiplyScalar(side.dot(dir))); if (a.lengthSq() < 1e-4) a = V(0, 0, 1).cross(dir); a.normalize(); side = a;
      const b = dir.clone().cross(a).normalize(), r = radii[i], ring = [];
      for (let j = 0; j < seg; j++) { const t = j / seg * Math.PI * 2, nn = a.clone().multiplyScalar(Math.cos(t)).add(b.clone().multiplyScalar(Math.sin(t))); ring.push([P[i].clone().add(nn.clone().multiplyScalar(r)), nn]); }
      rings.push(ring);
    }
    const put = q => { pos.push(q[0].x, q[0].y, q[0].z); nor.push(q[1].x, q[1].y, q[1].z); };
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; [rings[i][j], rings[i][k], rings[i + 1][k], rings[i][j], rings[i + 1][k], rings[i + 1][j]].forEach(put); }
    for (const [i, sgn] of [[0, -1], [n - 1, 1]]) { const dir = P[Math.min(n - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize().multiplyScalar(sgn); const tip = [P[i].clone().add(dir.clone().multiplyScalar(radii[i] * 0.6)), dir]; for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; (sgn > 0 ? [rings[i][j], rings[i][k], tip] : [rings[i][k], rings[i][j], tip]).forEach(put); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g;
  }

  // Sammelt Formen zu einem Netz mit Eckfarben; "bone" für bewegliche Figuren
  function kit() {
    const pos = [], nor = [], col = [], glo = [], bon = [];
    const m = new Float32Array(0); void m;
    const mat = new T.Matrix4(), qt = new T.Quaternion(), eu = new T.Euler(), nm = new T.Matrix3(), c = new T.Color(), v = new T.Vector3();
    let off = [0, 0, 0], bone = 0, seed = 7;
    const jitter = () => { seed = (seed * 16807) % 2147483647; return 0.965 + (seed / 2147483647) * 0.07; };
    function add(g, color, p, s, r, o) {
      mat.compose(V(p[0] + off[0], p[1] + off[1], p[2] + off[2]), qt.setFromEuler(eu.set(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0)), V(s[0], s[1], s[2]));
      nm.getNormalMatrix(mat); c.set(color);
      const P = g.attributes.position, NN = g.attributes.normal, glow = (o && o.glow) || 0, j = glow ? 1 : jitter(), flip = s[0] * s[1] * s[2] < 0;
      if (!g.boundingBox) g.computeBoundingBox();
      const y0 = g.boundingBox.min.y, yh = g.boundingBox.max.y - y0 || 1;
      for (let t = 0; t < P.count; t += 3) for (let q = 0; q < 3; q++) {
        const i = t + (flip ? (q === 1 ? 2 : q === 2 ? 1 : 0) : q);
        const shade = glow ? 1 : (0.8 + 0.28 * (P.getY(i) - y0) / yh) * j;
        v.fromBufferAttribute(P, i).applyMatrix4(mat); pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(NN, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
        col.push(c.r * shade, c.g * shade, c.b * shade); glo.push(glow); bon.push(bone);
      }
    }
    const k = {
      at(o, b) { off = o; if (b != null) bone = b; return k; },
      box(color, p, s, r, o) { const bev = (o && o.b != null) ? o.b : Math.min(s[0], s[1], s[2]) * 0.22; const big = Math.max(s[0], s[1], s[2]); if (big < 0.075 || bev === 0) add(cached('box', () => new T.BoxGeometry(1, 1, 1)), color, p, s, r, o); else add(cached(`c${s[0].toFixed(3)}_${s[1].toFixed(3)}_${s[2].toFixed(3)}_${bev.toFixed(3)}`, () => chamfer(s[0], s[1], s[2], bev)), color, p, [1, 1, 1], r, o); return k; },
      cyl(color, p, r, h, rot, top, seg, o) { const t = top == null ? 1 : top, n = seg || 8; add(cached('cy' + n + '_' + t, () => new T.CylinderGeometry(t, 1, 1, n)), color, p, [r, h, r], rot, o); return k; },
      cone(color, p, r, h, rot, seg, o) { const n = seg || 7; add(cached('co' + n, () => new T.ConeGeometry(1, 1, n)), color, p, [r, h, r], rot, o); return k; },
      ball(color, p, rx, ry, rz, rot, o) { const d = (o && o.d != null) ? o.d : Math.max(rx, ry || rx, rz || rx) > 0.09 ? 1 : 0; add(cached('ico' + d, () => { const g = new T.IcosahedronGeometry(1, d); g.setAttribute('normal', new T.Float32BufferAttribute(g.attributes.position.array.slice(), 3)); return g; }), color, p, [rx, ry == null ? rx : ry, rz == null ? rx : rz], rot, o); return k; },
      rock(color, p, rx, ry, rz, rot, o) { add(cached('rock' + (((o && o.v) || 0) % 4), () => { const g = new T.DodecahedronGeometry(1, 0); const a = g.attributes.position, vv = ((o && o.v) || 0) % 4; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), f = 1 + 0.22 * Math.sin(x * 5.1 + vv * 2) * Math.cos(y * 4.3 + z * 3.7 + vv); a.setXYZ(i, x * f, y * f, z * f); } g.computeVertexNormals(); return g; }), color, p, [rx, ry == null ? rx : ry, rz == null ? rx : rz], rot, o); return k; },
      tube(color, points, radii, seg, o) { add(tubeGeo(points, radii, seg || 6), color, [0, 0, 0], [1, 1, 1], null, o); return k; },
      geo(skin) {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('glow', new T.Float32BufferAttribute(glo, 1));
        if (skin) { const si = new Uint16Array(bon.length * 4), sw = new Float32Array(bon.length * 4); for (let i = 0; i < bon.length; i++) { si[i * 4] = bon[i]; sw[i * 4] = 1; } g.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4)); }
        return g;
      },
      mesh(material) { const me = new T.Mesh(k.geo(), material || MAT); me.castShadow = me.receiveShadow = true; return me; },
      get count() { return pos.length / 9; },
    };
    return k;
  }
  // Gerüst aus Knochen: bone(name, Elter, Position relativ zum Elter)
  function rig() {
    const k = kit(), bones = [], idx = {};
    const R = {
      k,
      bone(name, parent, p) { const base = parent ? bones[idx[parent]].world : [0, 0, 0]; idx[name] = bones.length; bones.push({ name, parent: parent ? idx[parent] : -1, local: p, world: [base[0] + p[0], base[1] + p[1], base[2] + p[2]] }); return R; },
      on(name) { return k.at(bones[idx[name]].world, idx[name]); },
      done() { return { geo: k.geo(true), bones }; },
    };
    R.bone('root', null, [0, 0, 0]);
    return R;
  }

  // ---------- Figuren ----------
  const SKIN = '#f0b98e', WOOD = '#8a5a33', DARK = '#53361f', LIGHT = '#c99a62', BONE = '#f2ead2', IRON = '#59626e', GOLD = '#ffc93c', LEATHER = '#7a4e2c', EYE = '#23202a';
  const GEAR = [{ m: '#8c6a48', t: '#a9825a' }, { m: '#7c8794', t: '#aab4c0' }, { m: '#aebdd0', t: '#5fe4ff', rune: 1 }, { m: '#f2bd3a', t: '#fff0a0', glow: 1 }];
  const gearOf = lv => GEAR[Math.max(0, Math.min(3, Math.floor((lv - 1) / 2)))];

  // Zweibeiner mit Kopf, Rumpf, Ellbogen, Knien, Händen und Gesicht. h = Gesamthöhe, w = Breite
  function biped(R, o, pre, ox) {
    const h = o.h, w = o.w || 1, p = pre || '', X = ox || [0, 0, 0];
    const legH = h * 0.27, torso = h * 0.3, hr = h * (o.head || 0.17), sh = h * 0.17 * w, hipW = h * 0.085 * w, armR = h * 0.052 * (o.arm || 1), legR = h * 0.062 * (o.leg || 1);
    R.bone(p + 'hips', 'root', [X[0], legH + X[1], X[2]]).bone(p + 'chest', p + 'hips', [0, torso * 0.45, 0]).bone(p + 'head', p + 'chest', [0, torso * 0.58, 0]);
    for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
      R.bone(p + 'sh' + n, p + 'chest', [s * (sh + armR * 0.5), torso * 0.36, 0]).bone(p + 'el' + n, p + 'sh' + n, [s * armR * 0.3, -torso * 0.5, 0]).bone(p + 'hand' + n, p + 'el' + n, [0, -torso * 0.48, 0]);
      R.bone(p + 'leg' + n, p + 'hips', [s * hipW, 0, 0]).bone(p + 'knee' + n, p + 'leg' + n, [0, -legH * 0.5, 0]);
    }
    const skin = o.skin || SKIN, tunic = o.tunic, pants = o.pants || '#4c3b2b', boot = o.boot || DARK;
    for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
      R.on(p + 'leg' + n).tube(pants, [[0, 0.01, 0], [0, -legH * 0.5, 0]], [legR * 1.15, legR], 6);
      const kn = R.on(p + 'knee' + n); kn.tube(pants, [[0, 0, 0], [0, -legH * 0.36, 0]], [legR, legR * 0.85], 6);
      kn.box(boot, [0, -legH * 0.42, legR * 0.5], [legR * 2.4, legH * 0.2, legR * 3.4]).cyl(o.cuff || LEATHER, [0, -legH * 0.28, 0], legR * 1.15, legH * 0.09, null, 1, 7);
      R.on(p + 'sh' + n).ball(o.pad || tunic, [0, 0, 0], armR * 1.55).tube(o.sleeve || skin, [[0, 0, 0], [s * armR * 0.3, -torso * 0.5, 0]], [armR * 1.2, armR], 6);
      R.on(p + 'el' + n).tube(o.sleeve || skin, [[0, 0, 0], [0, -torso * 0.44, 0]], [armR, armR * 0.9], 6).cyl(o.bracer || LEATHER, [0, -torso * 0.28, 0], armR * 1.2, torso * 0.2, null, 0.95, 7);
      R.on(p + 'hand' + n).ball(o.glove || skin, [0, -armR * 0.4, 0], armR * 1.25, armR * 1.15, armR * 1.25).ball(o.glove || skin, [-s * armR * 0.8, -armR * 0.2, armR * 0.8], armR * 0.55);
    }
    const hips = R.on(p + 'hips');
    hips.box(pants, [0, 0, 0], [sh * 1.55, torso * 0.28, sh * 1.1]).cyl(LEATHER, [0, torso * 0.16, 0], sh * 0.92, torso * 0.13, null, 1, 9).box(o.buckle || GOLD, [0, torso * 0.16, sh * 0.92], [sh * 0.34, torso * 0.14, sh * 0.14]);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; hips.box(i % 2 ? tunic : (o.trim || tunic), [Math.sin(a) * sh * 0.82, -torso * 0.06, Math.cos(a) * sh * 0.62], [sh * 0.62, torso * 0.32, sh * 0.16], [-Math.cos(a) * 0.22, a, 0]); }
    const ch = R.on(p + 'chest');
    ch.tube(tunic, [[0, -torso * 0.4, 0], [0, -torso * 0.05, 0], [0, torso * 0.26, 0], [0, torso * 0.46, 0]], [sh * 0.78, sh * 0.92, sh, sh * 0.62], 9);
    ch.box(o.trim || LEATHER, [0, torso * 0.08, sh * 0.9], [sh * 0.22, torso * 0.8, sh * 0.16], [0, 0, 0.62]);
    if (o.collar) for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2; ch.rock(o.collar, [Math.sin(a) * sh * 0.72, torso * 0.42, Math.cos(a) * sh * 0.66], sh * 0.28, sh * 0.2, sh * 0.28, [i, a, 0], { v: i }); }
    const he = R.on(p + 'head'), hy = hr * 0.8;
    he.ball(skin, [0, hy, 0], hr, hr * 0.95, hr * 0.92, null, { d: 1 });
    for (const s of [-1, 1]) {
      he.ball('#ffffff', [s * hr * 0.36, hy + hr * 0.08, hr * 0.83], hr * 0.19, hr * 0.2, hr * 0.1, null, { glow: 0.25 }).ball(o.eye || EYE, [s * hr * 0.34, hy + hr * 0.07, hr * 0.93], hr * 0.1, hr * 0.12, hr * 0.06, null, o.eyeGlow ? { glow: 1 } : null);
      he.box(o.brow || o.hair || DARK, [s * hr * 0.37, hy + hr * 0.34, hr * 0.87], [hr * 0.4, hr * 0.12, hr * 0.14], [0, 0, s * (o.angry ? 0.35 : -0.05)]);
      he.ball(skin, [s * hr * 0.96, hy, 0], hr * 0.17, hr * 0.24, hr * 0.14);
      if (o.paint) he.box(o.paint, [s * hr * 0.52, hy - hr * 0.16, hr * 0.8], [hr * 0.32, hr * 0.09, hr * 0.07], [0, s * 0.55, s * 0.3]);
    }
    he.ball(o.nose || '#e29a74', [0, hy - hr * 0.1, hr * 0.96], hr * 0.15, hr * 0.17, hr * 0.17);
    if (!o.beard) he.box('#a8505a', [0, hy - hr * 0.45, hr * 0.84], [hr * 0.34, hr * 0.09, hr * 0.08]);
    if (o.hair) { he.ball(o.hair, [0, hy + hr * 0.26, -hr * 0.16], hr * 1.07, hr * 0.92, hr * 1.02, null, { d: 1 }); for (const s of [-1, 1]) he.ball(o.hair, [s * hr * 0.7, hy + hr * 0.46, hr * 0.45], hr * 0.42, hr * 0.3, hr * 0.4); }
    if (o.beard) {
      R.bone(p + 'beard', p + 'head', [0, hy - hr * 0.42, hr * 0.66]);
      const b = R.on(p + 'beard'), L = o.long || 1;
      b.ball(o.beard, [0, -hr * 0.18, 0], hr * 0.66, hr * 0.46, hr * 0.38).ball(o.beard, [0, -hr * 0.55 * L, hr * 0.06], hr * 0.45, hr * 0.5 * L, hr * 0.3);
      for (const s of [-1, 1]) { b.tube(o.beard, [[s * hr * 0.1, hr * 0.12, hr * 0.28], [s * hr * 0.5, -hr * 0.02, hr * 0.22], [s * hr * 0.68, -hr * 0.4, hr * 0.12]], [hr * 0.14, hr * 0.12, hr * 0.03], 5); if (o.braided) { for (let i = 0; i < 3; i++) b.ball(o.beard, [s * hr * 0.24, -hr * (0.75 + i * 0.27), hr * 0.18], hr * (0.17 - i * 0.025)); b.cyl(GOLD, [s * hr * 0.24, -hr * 1.5, hr * 0.18], hr * 0.1, hr * 0.12); } }
    }
    if (o.braid) {
      R.bone(p + 'braid', p + 'head', [0, hy, -hr * 0.85]);
      const b = R.on(p + 'braid');
      for (const s of (o.twin ? [-1, 1] : [0])) { for (let i = 0; i < 6; i++) b.ball(o.braid, [s * hr * 0.72 + (i % 2 ? 0.012 : -0.012), -hr * (0.2 + i * 0.34), (s ? hr * 0.7 : -hr * 0.1)], hr * (0.26 - i * 0.018), hr * 0.22, hr * 0.22); b.cyl(o.tie || '#c0392b', [s * hr * 0.72, -hr * 2.3, s ? hr * 0.7 : -hr * 0.1], hr * 0.15, hr * 0.14); }
    }
    if (o.cape) {
      R.bone(p + 'cape', p + 'chest', [0, torso * 0.4, -sh * 0.8]).bone(p + 'cape2', p + 'cape', [0, -torso * 0.65, -sh * 0.25]);
      const a = R.on(p + 'cape'); for (let i = -2; i <= 2; i++) a.box(o.cape, [i * sh * 0.4, -torso * 0.34, -sh * 0.12 - (i % 2 ? 0.01 : 0)], [sh * 0.46, torso * 0.74, sh * 0.12], [0.16, i * -0.12, 0]);
      const c2 = R.on(p + 'cape2'); for (let i = -2; i <= 2; i++) c2.box(o.cape, [i * sh * 0.46, -torso * 0.3, -sh * 0.05 - (i % 2 ? 0.015 : 0)], [sh * 0.52, torso * (0.66 - (i % 2 ? 0.1 : 0)), sh * 0.11], [0.12, i * -0.14, 0]);
    }
    return { hr, hy, sh, torso, legH, armR, hips: p + 'hips', head: p + 'head', chest: p + 'chest', handR: p + 'handR', handL: p + 'handL' };
  }
  const helmet = (R, B, g, type) => {
    const he = R.on(B.head), r = B.hr, y = B.hy;
    he.ball(g.m, [0, y + r * 0.36, -r * 0.04], r * 1.12, r * 0.82, r * 1.1, null, { d: 1, glow: g.glow ? 0.25 : 0 });
    he.cyl(g.t, [0, y + r * 0.42, -r * 0.02], r * 1.14, r * 0.17, null, 0.98, 12, g.glow || g.rune ? { glow: 0.7 } : null);
    he.box(g.m, [0, y + r * 0.2, r * 1.02], [r * 0.17, r * 0.5, r * 0.14]);
    if (type === 'horns') for (const s of [-1, 1]) he.tube(BONE, [[s * r * 0.95, y + r * 0.55, 0], [s * r * 1.5, y + r * 0.75, 0], [s * r * 1.68, y + r * 1.25, r * 0.08], [s * r * 1.5, y + r * 1.62, r * 0.12]], [r * 0.26, r * 0.2, r * 0.11, r * 0.02], 6);
    if (type === 'wings') for (const s of [-1, 1]) for (let i = 0; i < 4; i++) he.box(i ? '#ffffff' : GOLD, [s * (r * 1.08 + i * r * 0.1), y + r * (0.62 + i * 0.2), -r * i * 0.12], [r * 0.12, r * (0.85 - i * 0.12), r * 0.3], [-0.45, 0, -s * (0.5 + i * 0.18)]);
  };
  const axe = (R, hand, g, s, two) => { const h = R.on(hand), L = s * (two ? 1.5 : 1), zz = L * 0.55, yy = L * 0.06; h.tube(WOOD, [[0, -L * 0.18, 0], [0, 0, 0], [0, yy, L * 0.66]], [s * 0.05, s * 0.05, s * 0.045], 6); for (const d of (two ? [-1, 1] : [1])) { h.box(g.m, [0, yy + d * s * 0.08, zz], [s * 0.11, s * 0.13, s * 0.22]); h.box(g.m, [0, yy + d * s * 0.21, zz], [s * 0.075, s * 0.17, s * 0.4]); h.box(g.t, [0, yy + d * s * 0.31, zz], [s * 0.055, s * 0.045, s * 0.47], null, g.rune || g.glow ? { glow: 0.8 } : null); } h.cyl(IRON, [0, -L * 0.19, 0], s * 0.065, s * 0.07); };
  const roundShield = (R, bone, color, g, r, z) => { const h = R.on(bone); h.cyl(color, [-r * 0.3, 0, z], r, r * 0.16, [Math.PI / 2, 0, 0], 1, 14).cyl(g.m, [-r * 0.3, 0, z - r * 0.03], r * 1.08, r * 0.11, [Math.PI / 2, 0, 0], 1, 14).ball(g.t, [-r * 0.3, 0, z + r * 0.12], r * 0.27, r * 0.27, r * 0.16); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; h.box(BONE, [-r * 0.3 + Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, z + r * 0.09], [r * 0.55, r * 0.14, r * 0.04], [0, 0, a]); } };
  const bow = (R, hand, col, s, glow) => { const h = R.on(hand); h.tube(col, [[0, s * 0.46, -s * 0.04], [0, s * 0.3, s * 0.12], [0, 0, s * 0.17], [0, -s * 0.3, s * 0.12], [0, -s * 0.46, -s * 0.04]], [s * 0.015, s * 0.032, s * 0.04, s * 0.032, s * 0.015], 5, glow ? { glow: 0.5 } : null); h.tube(BONE, [[0, s * 0.46, -s * 0.04], [0, -s * 0.46, -s * 0.04]], [0.006, 0.006], 3); };
  const spear = (R, hand, g, s) => { const h = R.on(hand); h.tube(WOOD, [[0, 0, -s * 0.5], [0, 0, s * 0.55]], [s * 0.025, s * 0.025], 5).cone(g.m, [0, 0, s * 0.66], s * 0.06, s * 0.24, [Math.PI / 2, 0, 0], 4).cyl(g.t, [0, 0, s * 0.53], s * 0.04, s * 0.05, [Math.PI / 2, 0, 0]); };

  const BLUE = '#2f6fd0';
  // team = Farbe der Kleidung (eigene Truppen blau-gold, Gegner Regionsfarbe)
  const MAKE = {
    berserker(R, g, team) { const B = biped(R, { h: 0.95, w: 1.22, arm: 1.3, tunic: team, trim: GOLD, beard: '#d9541f', braided: 1, paint: '#2f7fe8', angry: 1, collar: '#8a6a4a', brow: '#b8461c' }); helmet(R, B, g, 'horns'); axe(R, B.handR, g, 0.5); roundShield(R, 'elL', team, g, 0.17, 0.1); return { type: 'biped', swing: 'chop' }; },
    bogen(R, g, team) { const B = biped(R, { h: 0.93, w: 0.88, tunic: '#3f9a52', trim: team, sleeve: '#2f7a40', braid: '#ffd45a', hair: '#ffd45a', collar: null, cape: '#2f7a40', pants: '#5a4a38' }); const he = R.on(B.head); he.ball('#2f8a48', [0, B.hy + B.hr * 0.36, -B.hr * 0.24], B.hr * 1.17, B.hr * 1.02, B.hr * 1.08).cone('#2f8a48', [0, B.hy + B.hr * 0.9, -B.hr * 0.9], B.hr * 0.5, B.hr, [-1.5, 0, 0]).cyl(g.t, [0, B.hy + B.hr * 0.9, B.hr * 0.35], B.hr * 0.55, B.hr * 0.1, [0.5, 0, 0]);
      bow(R, B.handL, g.rune ? '#cfe8ff' : WOOD, 0.62, g.glow); const c = R.on(B.chest); c.cyl(LEATHER, [0.07, 0.02, -0.16], 0.055, 0.3, [0, 0, -0.45], 1.15); for (let i = 0; i < 4; i++) c.tube(WOOD, [[0.11 + i * 0.012, 0.12, -0.16 + (i % 2) * 0.02], [0.17 + i * 0.018, 0.27, -0.16]], [0.007, 0.007], 3).box(g.t, [0.175 + i * 0.018, 0.28, -0.16], [0.02, 0.05, 0.035]); return { type: 'biped', swing: 'bow' }; },
    troll(R, g) { const c1 = '#8a9c8c', c2 = '#6f8374', moss = '#5fa046';
      R.bone('hips', 'root', [0, 0.52, 0]).bone('chest', 'hips', [0, 0.3, 0]).bone('head', 'chest', [0, 0.4, 0.32]);
      for (const [s, n] of [[-1, 'L'], [1, 'R']]) R.bone('sh' + n, 'chest', [s * 0.56, 0.24, 0]).bone('el' + n, 'sh' + n, [s * 0.09, -0.38, 0]).bone('hand' + n, 'el' + n, [0, -0.38, 0.04]).bone('leg' + n, 'hips', [s * 0.24, 0, 0]).bone('knee' + n, 'leg' + n, [0, -0.26, 0]);
      R.on('hips').rock(c2, [0, 0.02, 0], 0.34, 0.22, 0.28, null, { v: 1 }).rock('#5a6a52', [0, -0.08, 0.2], 0.16, 0.13, 0.08);
      const c = R.on('chest'); c.rock(c1, [0, 0.12, 0], 0.55, 0.45, 0.4, null, { v: 2 }).rock(c2, [-0.28, 0.3, -0.1], 0.24, 0.2, 0.22, [1, 2, 0], { v: 3 }).rock(c2, [0.3, 0.34, -0.12], 0.2, 0.2, 0.2, [2, 1, 0]).rock('#9db09e', [0, -0.02, 0.26], 0.3, 0.24, 0.16, null, { v: 1 });
      for (let i = 0; i < 12; i++) c.rock(moss, [Math.sin(i * 2.4) * 0.34, 0.46 + (i % 3) * 0.05, -0.12 - Math.cos(i * 1.9) * 0.17], 0.13, 0.07, 0.12, [0, i, 0], { v: i });
      for (let i = 0; i < 4; i++) c.cone(g.rune || g.glow ? g.t : '#4f8a3a', [-0.3 + i * 0.2, 0.62, -0.18], 0.03, 0.18, [-0.3, 0, (i - 1.5) * 0.2], 5, g.glow || g.rune ? { glow: 0.9 } : null);
      if (g.rune || g.glow) { c.box(g.t, [0, 0.13, 0.41], [0.04, 0.24, 0.02], null, { glow: 1 }).box(g.t, [0.06, 0.2, 0.41], [0.14, 0.035, 0.02], [0, 0, 0.7], { glow: 1 }); }
      const h = R.on('head'); h.rock(c1, [0, 0.08, 0], 0.26, 0.23, 0.24, null, { v: 2 }).rock(c2, [0, 0.22, 0.1], 0.24, 0.08, 0.14, null, { v: 1 }).rock(c2, [0, -0.07, 0.1], 0.22, 0.11, 0.17, null, { v: 3 }).ball('#7d8e7e', [0, 0.05, 0.24], 0.07, 0.09, 0.08);
      for (const s of [-1, 1]) h.ball('#ffd426', [s * 0.1, 0.13, 0.215], 0.05, 0.036, 0.03, null, { glow: 1 }).tube(BONE, [[s * 0.11, -0.07, 0.22], [s * 0.15, -0.01, 0.29], [s * 0.15, 0.08, 0.29]], [0.036, 0.026, 0.005], 5).rock(c2, [s * 0.26, 0.1, -0.02], 0.08, 0.12, 0.06);
      for (const [s, n] of [[-1, 'L'], [1, 'R']]) { R.on('sh' + n).rock(c1, [s * 0.02, 0, 0], 0.22, 0.2, 0.2, [s, 1, 0]).rock(moss, [s * 0.04, 0.16, -0.02], 0.12, 0.06, 0.11).rock(c2, [s * 0.05, -0.2, 0], 0.13, 0.21, 0.13); R.on('el' + n).rock(c1, [0, -0.17, 0.02], 0.17, 0.23, 0.17, null, { v: 2 }); R.on('hand' + n).rock(c2, [0, -0.08, 0.02], 0.23, 0.2, 0.23, [0, s, 0], { v: 3 }); for (let i = 0; i < 3; i++) R.on('hand' + n).rock(c1, [(i - 1) * 0.12, -0.2, 0.14], 0.07, 0.08, 0.07);
        R.on('leg' + n).rock(c2, [0, -0.11, 0], 0.18, 0.2, 0.18); R.on('knee' + n).rock(c1, [0, -0.11, 0.02], 0.17, 0.17, 0.18, null, { v: 1 }).rock(c2, [0, -0.21, 0.09], 0.2, 0.08, 0.24); }
      return { type: 'biped', swing: 'slam', crumble: 1, heavy: 1 }; },
    speerin(R, g, team) { const B = biped(R, { h: 0.95, w: 1, tunic: team, trim: GOLD, braid: '#b5562a', twin: 1, hair: '#b5562a', collar: '#c8a87a' }); const he = R.on(B.head); he.cyl(g.t, [0, B.hy + B.hr * 0.4, 0], B.hr * 1.12, B.hr * 0.14, null, 1, 12); spear(R, B.handR, g, 0.72); const c = R.on(B.chest); for (let i = 0; i < 2; i++) c.tube(WOOD, [[-0.14 + i * 0.07, -0.18, -0.17], [0.04 + i * 0.07, 0.34, -0.17]], [0.012, 0.012], 4).cone(g.m, [0.065 + i * 0.07, 0.41, -0.17], 0.028, 0.1, [0, 0, -0.35], 4); return { type: 'biped', swing: 'throw' }; },
    gnom(R, g) { const B = biped(R, { h: 0.62, w: 1.15, head: 0.2, tunic: '#d07a24', beard: '#f4f1e8', long: 1.4, nose: '#e5866a' }); const he = R.on(B.head), r = B.hr; he.tube('#d63a2f', [[0, B.hy + r * 0.45, 0], [0, B.hy + r * 1.15, -r * 0.1], [r * 0.15, B.hy + r * 1.7, -r * 0.5], [r * 0.25, B.hy + r * 1.7, -r * 1.05]], [r * 1.02, r * 0.55, r * 0.25, r * 0.08], 8).ball(BONE, [r * 0.27, B.hy + r * 1.62, -r * 1.15], r * 0.2);
      R.bone('barrel', 'chest', [0, 0.2, -0.17]); const b = R.on('barrel'); b.cyl(LIGHT, [0, 0.07, 0], 0.17, 0.17, null, 1.18, 10).cyl(LIGHT, [0, 0.22, 0], 0.2, 0.15, null, 0.86, 10); for (const y of [0, 0.14, 0.28]) b.cyl(g.m, [0, y, 0], y === 0.14 ? 0.208 : 0.178, 0.035, null, 1, 10); b.cyl(DARK, [0, 0.31, 0], 0.15, 0.02).tube('#3a2a1a', [[0, 0.3, 0], [0.04, 0.37, 0], [0.09, 0.39, 0.02]], [0.014, 0.012, 0.01], 4).ball('#ffe45a', [0.1, 0.395, 0.025], 0.035, 0.035, 0.035, null, { glow: 1 }); b.box('#ffffff', [0, 0.14, 0.2], [0.09, 0.07, 0.02]).box('#23202a', [0, 0.14, 0.213], [0.04, 0.03, 0.01]);
      return { type: 'biped', swing: 'butt', hasty: 1 }; },
    krabbe(R, g) { const c1 = '#ee6a35', c2 = '#c9471f';
      R.bone('body', 'root', [0, 0.36, 0]); const b = R.on('body');
      b.ball(c1, [0, 0.1, 0], 0.52, 0.28, 0.4, null, { d: 2 }).ball('#ffd9a8', [0, 0.02, 0.02], 0.44, 0.18, 0.34).ball(c2, [0, 0.19, -0.02], 0.4, 0.2, 0.3);
      for (let i = 0; i < 9; i++) b.cone('#e8dcc4', [Math.sin(i * 2.4) * 0.3, 0.34 - Math.abs(Math.sin(i * 2.4)) * 0.07, Math.cos(i * 1.7) * 0.18 - 0.05], 0.045 - (i % 3) * 0.008, 0.06, null, 6);
      if (g.rune || g.glow) for (let i = 0; i < 3; i++) b.box(g.t, [-0.16 + i * 0.16, 0.38, -0.02], [0.03, 0.02, 0.18], [0, 0.3 * i, 0], { glow: 1 });
      for (const s of [-1, 1]) { b.tube(c1, [[s * 0.13, 0.16, 0.34], [s * 0.16, 0.37, 0.42]], [0.04, 0.032], 6).ball('#ffffff', [s * 0.16, 0.41, 0.43], 0.075, 0.075, 0.075, null, { glow: 0.2 }).ball(EYE, [s * 0.165, 0.42, 0.495], 0.037); b.box('#7a2a14', [s * 0.08, 0.04, 0.39], [0.09, 0.025, 0.03], [0, 0, s * 0.4]); }
      for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
        const big = s > 0 ? 1.45 : 0.85;
        R.bone('claw' + n, 'body', [s * 0.4, 0.04, 0.24]).bone('jaw' + n, 'claw' + n, [s * 0.1 * big, 0.04, 0.24 * big]);
        R.on('claw' + n).tube(c2, [[0, 0, 0], [s * 0.17, 0.05, 0.08], [s * 0.1 * big, 0.04, 0.2 * big]], [0.07, 0.065, 0.06], 6).ball(c1, [s * 0.1 * big, 0.02, 0.24 * big], 0.12 * big, 0.1 * big, 0.14 * big).cone(c1, [s * 0.06 * big, -0.02, 0.42 * big], 0.065 * big, 0.2 * big, [Math.PI / 2, 0, 0]);
        R.on('jaw' + n).cone(c2, [s * 0.04, 0.05 * big, 0.15 * big], 0.055 * big, 0.22 * big, [Math.PI / 2, 0, 0]).cone(BONE, [s * 0.04, 0.02 * big, 0.14 * big], 0.018, 0.05, [Math.PI, 0, 0], 4);
        for (let i = 0; i < 3; i++) { R.bone('leg' + n + i, 'body', [s * 0.4, -0.02, 0.08 - i * 0.17]); R.on('leg' + n + i).tube(c2, [[0, 0, 0], [s * 0.24, 0.08, -i * 0.02], [s * 0.38, -0.34, -i * 0.05]], [0.055, 0.05, 0.012], 5); }
      }
      return { type: 'crab' }; },
    schild(R, g, team) { const B = biped(R, { h: 1.0, w: 1.05, tunic: '#c7d0db', trim: team, sleeve: '#aeb8c4', braid: '#2a2430', hair: '#2a2430', pad: g.m, bracer: g.m, cape: team }); helmet(R, B, g, 'plain');
      const h = R.on('elL'); h.box(team, [-0.03, -0.06, 0.19], [0.38, 0.7, 0.06], null, { b: 0.03 }).box(g.m, [-0.03, 0.3, 0.19], [0.42, 0.06, 0.08]).box(g.m, [-0.03, -0.42, 0.19], [0.42, 0.06, 0.08]).box(g.m, [-0.22, -0.06, 0.19], [0.05, 0.72, 0.08]).box(g.m, [0.16, -0.06, 0.19], [0.05, 0.72, 0.08]);
      h.ball('#23202a', [-0.03, 0.02, 0.23], 0.07, 0.085, 0.02).ball('#23202a', [-0.03, 0.11, 0.235], 0.045).cone(GOLD, [-0.03, 0.1, 0.285], 0.02, 0.06, [1.7, 0, 0]); for (const s of [-1, 1]) h.box('#23202a', [-0.03 + s * 0.09, 0.03, 0.228], [0.12, 0.05, 0.015], [0, 0, s * 0.5]);
      axe(R, B.handR, g, 0.4); return { type: 'biped', swing: 'bash', guard: 1 }; },
    wolf(R, g, team) { return quad(R, g, { c1: '#9aa0ab', c2: '#d8dbe2', s: 1, rider: team }); },
    wolfi(R, g) { return quad(R, g, { c1: '#eef2f8', c2: '#ffffff', s: 0.72, eye: '#6fd8ff' }); },
    fenris(R, g) { return quad(R, g, { c1: '#2a2c44', c2: '#474a6e', s: 1.5, eye: '#ff3a2a', chain: 1, mane: '#1a1b2e' }); },
    drache(R, g) { return flyer(R, g, { c1: '#2cb9ac', c2: '#1c8590', belly: '#d6f2c8', wing: '#ff7f66', spike: '#ff7f50' }); },
    phoenix(R, g) { return flyer(R, g, { c1: '#ff8a1e', c2: '#ffb82e', belly: '#ffe27a', wing: '#ff5a1e', spike: '#ffd23a', fire: 1 }); },
    skaldin(R, g, team) { const B = biped(R, { h: 0.94, w: 0.9, tunic: '#8e52c4', trim: team, sleeve: '#a56ad8', braid: '#f0a060', hair: '#f0a060', buckle: g.t }); const h = R.on(B.hips); h.cyl('#8e52c4', [0, -0.11, 0], 0.2, 0.24, null, 0.62, 10).cyl(GOLD, [0, -0.22, 0], 0.205, 0.025, null, 1, 10);
      const he = R.on(B.head); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; he.ball(['#ff7ab0', '#ffe45a', '#ffffff'][i % 3], [Math.sin(a) * B.hr * 1.02, B.hy + B.hr * 0.66, Math.cos(a) * B.hr * 0.98], B.hr * 0.2); he.ball('#4f9a40', [Math.sin(a + 0.35) * B.hr * 1.02, B.hy + B.hr * 0.6, Math.cos(a + 0.35) * B.hr * 0.98], B.hr * 0.14); }
      const l = R.on('elL'); for (const s of [-1, 1]) l.tube(g.m, [[s * 0.03, -0.16, 0.1], [s * 0.11, -0.04, 0.12], [s * 0.095, 0.12, 0.12]], [0.022, 0.022, 0.018], 5); l.box(GOLD, [0, 0.11, 0.12], [0.24, 0.025, 0.025]).box(g.m, [0, -0.16, 0.1], [0.09, 0.04, 0.04]); for (let i = -2; i <= 2; i++) l.box(BONE, [i * 0.028, -0.025, 0.115], [0.005, 0.27, 0.005]);
      return { type: 'biped', swing: 'play', dancer: 1 }; },
    riese(R, g) { const ice = '#bff2ff'; const B = biped(R, { h: 2.15, w: 1.25, arm: 1.35, leg: 1.2, head: 0.13, skin: '#8fc6ea', nose: '#79aed2', tunic: '#4a6a90', trim: '#dff4ff', pants: '#3a4a68', beard: '#eafaff', long: 1.2, eye: '#e8ffff', eyeGlow: 1, brow: '#eafaff', collar: '#f4fbff', angry: 1 });
      const b = R.on('beard'); for (let i = -2; i <= 2; i++) b.cone(ice, [i * B.hr * 0.24, -B.hr * (1.15 - Math.abs(i) * 0.12), B.hr * 0.12], B.hr * 0.13, B.hr * 0.75, [Math.PI, 0, 0], 5, { glow: 0.35 });
      const he = R.on(B.head); for (let i = -2; i <= 2; i++) he.cone(ice, [i * B.hr * 0.38, B.hy + B.hr * (1.15 - Math.abs(i) * 0.1), -B.hr * 0.1], B.hr * 0.18, B.hr * 0.8, [0, 0, -i * 0.25], 5, { glow: 0.45 });
      for (const n of ['L', 'R']) for (let i = 0; i < 3; i++) R.on('sh' + n).cone(ice, [(n === 'L' ? -1 : 1) * i * 0.05, 0.13 - i * 0.02, (i - 1) * 0.08], 0.055, 0.28, [(i - 1) * 0.35, 0, (n === 'L' ? 1 : -1) * 0.35], 5, { glow: 0.4 });
      const h = R.on(B.handR); h.tube('#6aa8cc', [[0, 0, -0.14], [0, 0, 0.35], [0, 0, 1.0]], [0.07, 0.1, 0.24], 7); h.rock(ice, [0, 0, 0.98], 0.28, 0.28, 0.3, null, { glow: 0.3, v: 1 }); for (let i = 0; i < 7; i++) h.cone('#e8fcff', [Math.sin(i) * 0.24, Math.cos(i) * 0.24, 0.8 + (i % 3) * 0.17], 0.06, 0.22, [Math.cos(i) * 1.2, 0, -Math.sin(i) * 1.2], 5, { glow: 0.5 });
      return { type: 'biped', swing: 'slam', heavy: 1, shatter: 1 }; },
    qualle(R, g) {
      R.bone('body', 'root', [0, 0.75, 0]); const b = R.on('body');
      b.ball('#c79aff', [0, 0.16, 0], 0.46, 0.36, 0.46, null, { d: 2, glow: 0.18 }).ball('#fff0ff', [0, 0.14, 0], 0.17, 0.15, 0.17, null, { glow: 1 }).cyl('#a878e8', [0, 0.0, 0], 0.45, 0.07, null, 0.98, 14);
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; b.ball('#e4c4ff', [Math.sin(a) * 0.44, -0.03, Math.cos(a) * 0.44], 0.075, 0.055, 0.075, null, { glow: 0.5 }); }
      for (const s of [-1, 1]) b.ball('#ffffff', [s * 0.13, 0.17, 0.43], 0.07, 0.085, 0.03, null, { glow: 0.6 }).ball(EYE, [s * 0.13, 0.16, 0.465], 0.035, 0.048, 0.018);
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.3, x = Math.sin(a) * 0.28, z = Math.cos(a) * 0.28; R.bone('t' + i, 'body', [x, -0.02, z]).bone('t' + i + 'b', 't' + i, [x * 0.12, -0.3, z * 0.12]); R.on('t' + i).tube('#b88af0', [[0, 0, 0], [x * 0.12, -0.3, z * 0.12]], [0.034, 0.022], 5, { glow: 0.3 }); R.on('t' + i + 'b').tube('#d8b8ff', [[0, 0, 0], [x * 0.2, -0.16, z * 0.2], [x * 0.1, -0.3, z * 0.1]], [0.022, 0.015, 0.006], 4, { glow: 0.4 }).ball(g.t, [x * 0.1, -0.31, z * 0.1], 0.025, 0.025, 0.025, null, { glow: 1 }); }
      return { type: 'jelly', ghost: 1 }; },
    ramme(R, g, team) {
      const men = [[-0.33, 0, 0.16, '#d9541f'], [0.33, 0, 0.02, '#ffd45a'], [-0.31, 0, -0.42, '#6a4228']];
      men.forEach(([x, y, z, beard], i) => { const B = biped(R, { h: 0.9, w: 1.18, tunic: team, trim: GOLD, beard, angry: 1 }, 'm' + i + '_', [x, y, z]); helmet(R, B, g, i === 1 ? 'horns' : 'plain'); });
      R.bone('log', 'root', [0, 0.55, 0]); const l = R.on('log');
      l.tube(WOOD, [[0, 0, -0.72], [0, 0, 0.1], [0, 0, 0.74]], [0.15, 0.16, 0.15], 9); for (const z of [-0.55, 0, 0.5]) l.cyl(IRON, [0, 0, z], 0.17, 0.07, [Math.PI / 2, 0, 0], 1, 10);
      l.cyl(LIGHT, [0, 0, -0.8], 0.14, 0.03, [Math.PI / 2, 0, 0], 1, 9); l.box(g.m, [0, 0.02, 0.84], [0.3, 0.3, 0.26]).box(g.m, [0, -0.04, 1.0], [0.18, 0.17, 0.14]); for (const s of [-1, 1]) l.tube(BONE, [[s * 0.1, 0.15, 0.82], [s * 0.25, 0.21, 0.76], [s * 0.3, 0.05, 0.74], [s * 0.22, -0.04, 0.86], [s * 0.16, 0.05, 0.94]], [0.062, 0.055, 0.047, 0.035, 0.012], 6).ball('#ff5a2a', [s * 0.09, 0.07, 0.975], 0.03, 0.03, 0.02, null, { glow: 1 });
      return { type: 'ram' }; },
    walkuere(R, g, team) { const B = biped(R, { h: 1.15, w: 1, tunic: '#f4f0e2', trim: GOLD, sleeve: '#e8e2cc', pad: GOLD, bracer: GOLD, boot: GOLD, pants: '#d8d0b8', braid: '#ffe08a', hair: '#ffe08a' }); helmet(R, B, { m: '#f6e7b0', t: GOLD, glow: g.glow }, 'wings'); const h = R.on(B.handR); h.tube('#f4e8c0', [[0, 0, -0.5], [0, 0, 0.75]], [0.022, 0.022], 6).cone(g.rune ? g.t : GOLD, [0, 0, 0.92], 0.07, 0.36, [Math.PI / 2, 0, 0], 4, { glow: 0.4 }).cyl(GOLD, [0, 0, 0.72], 0.07, 0.04, [Math.PI / 2, 0, 0]); roundShield(R, 'elL', '#f4f0e2', { m: GOLD, t: team }, 0.18, 0.11);
      for (const [s, n] of [[-1, 'L'], [1, 'R']]) { R.bone('wing' + n, B.chest, [s * 0.08, 0.1, -0.17]); const w = R.on('wing' + n); for (let i = 0; i < 7; i++) w.box(i % 2 ? '#fff7c8' : '#ffffff', [s * (0.13 + i * 0.12), 0.09 + Math.sin(i * 0.5) * 0.14 - i * 0.02, -0.03 - i * 0.012], [0.12, 0.5 - i * 0.04, 0.025], [0, 0, s * (0.55 + i * 0.09)], { glow: 0.65 }); }
      return { type: 'biped', swing: 'thrust', wings: 1, light: 1, hover: 0.1 }; },
    weber(R, g, team) { const B = biped(R, { h: 1.0, w: 1, tunic: '#2f58b8', trim: GOLD, sleeve: '#3a68cc', beard: '#f4f4f4', long: 1.8, braided: 1, brow: '#ffffff', cape: '#27479a' }); const h0 = R.on(B.hips); h0.cyl('#2f58b8', [0, -0.12, 0], 0.22, 0.26, null, 0.62, 10).cyl(GOLD, [0, -0.24, 0], 0.225, 0.025, null, 1, 10);
      const he = R.on(B.head); he.ball('#27479a', [0, B.hy + B.hr * 0.3, -B.hr * 0.28], B.hr * 1.18, B.hr * 1.05, B.hr * 1.1).cyl(GOLD, [0, B.hy + B.hr * 0.74, B.hr * 0.4], B.hr * 0.62, B.hr * 0.09, [0.55, 0, 0]);
      const h = R.on(B.handR); h.tube(WOOD, [[0, -0.34, 0], [0.01, 0, 0.01], [-0.02, 0.28, 0], [0.01, 0.52, 0.02]], [0.026, 0.032, 0.028, 0.04], 6); h.rock(g.t === '#a9825a' ? '#5fe4ff' : g.t, [0.01, 0.62, 0.02], 0.065, 0.11, 0.065, null, { glow: 1 }); for (const s of [-1, 1]) h.tube(WOOD, [[0, 0.5, 0], [s * 0.09, 0.59, 0], [s * 0.06, 0.68, 0]], [0.02, 0.016, 0.006], 5);
      return { type: 'biped', swing: 'cast' }; },
    draugr(R, g) { const bone = '#cfe8c4'; const B = biped(R, { h: 1.2, w: 0.92, arm: 0.72, leg: 0.7, skin: bone, tunic: '#38524a', trim: '#6a5a30', sleeve: bone, pants: bone, boot: '#2c3a34', nose: '#3a4a3c', eye: '#5fffb0', eyeGlow: 1, angry: 1, brow: '#9ab89a', cape: '#2b3f3a', glove: bone, buckle: '#b89a40' });
      const he = R.on(B.head), r = B.hr; he.cyl('#2a2420', [0, B.hy + r * 0.75, 0], r * 1.5, r * 0.18, null, 1, 12).cyl('#2a2420', [0, B.hy + r * 1.12, 0], r * 0.85, r * 0.7, null, 0.8, 10).box(GOLD, [0, B.hy + r * 1.05, r * 0.82], [r * 0.4, r * 0.4, r * 0.1], [0, 0, 0.78]); for (let i = -2; i <= 2; i++) he.box(BONE, [i * r * 0.17, B.hy - r * 0.45, r * 0.82], [r * 0.12, r * 0.16, r * 0.08]);
      const c = R.on(B.chest); for (let i = 0; i < 3; i++) c.box(bone, [0, 0.07 - i * 0.07, 0.17], [0.2 - i * 0.02, 0.028, 0.03], null, { glow: 0.3 });
      const h = R.on(B.handR); h.box('#8a6a4a', [0, 0, 0.1], [0.14, 0.035, 0.04]).box('#9a7a62', [0, 0.01, 0.4], [0.035, 0.1, 0.56]).box('#b05a30', [0, 0.03, 0.36], [0.04, 0.04, 0.14]).cyl(WOOD, [0, 0, 0.03], 0.025, 0.14, [Math.PI / 2, 0, 0]);
      R.on(B.handL).tube('#e8d8a8', [[0, 0, 0], [-0.04, -0.03, 0.14], [-0.03, 0.08, 0.24]], [0.022, 0.045, 0.07], 7).cyl(GOLD, [-0.03, 0.085, 0.245], 0.074, 0.02, [0.7, 0, 0]);
      return { type: 'biped', swing: 'chop', limp: 1, crumble: 1 }; },
    arbeiter(R, g) { const B = biped(R, { h: 0.8, w: 1.1, tunic: '#b5794a', trim: '#6a4228', beard: '#7a4a24', pants: '#4a5a6a' }); const he = R.on(B.head); he.ball('#e0a830', [0, B.hy + B.hr * 0.5, 0], B.hr * 1.08, B.hr * 0.66, B.hr * 1.08).cyl('#c89020', [0, B.hy + B.hr * 0.45, 0], B.hr * 1.22, B.hr * 0.12, null, 1, 12); R.on(B.chest).box('#6a4228', [0, -0.07, 0.14], [0.18, 0.2, 0.03]); const h = R.on(B.handR); h.tube(WOOD, [[0, 0, -0.05], [0, 0, 0.26]], [0.018, 0.018], 5).box(IRON, [0, 0.01, 0.28], [0.07, 0.17, 0.08]); void g; return { type: 'biped', swing: 'chop' }; },
    skelett(R, g) { const bone = '#dfe8d0'; const B = biped(R, { h: 0.78, w: 0.8, arm: 0.6, leg: 0.6, skin: bone, tunic: '#5a6a58', sleeve: bone, pants: bone, boot: '#4a5a48', nose: '#4a5a48', eye: '#5fffb0', eyeGlow: 1, glove: bone }); const h = R.on(B.handR); h.tube(WOOD, [[0, -0.05, -0.04], [0, 0.04, 0.4]], [0.018, 0.018], 5).box(LIGHT, [0, 0.045, 0.43], [0.03, 0.14, 0.14]); void g; return { type: 'biped', swing: 'chop', limp: 1, crumble: 1 }; },
    krake(R, g) { const c1 = '#9a46b4', c2 = '#74318c', pink = '#ff9ad0';
      R.bone('body', 'root', [0, 0.82, 0]).bone('dome', 'body', [0, 0.36, -0.1]);
      R.on('body').ball(c1, [0, 0.1, 0.04], 0.6, 0.44, 0.56, null, { d: 2 });
      const d = R.on('dome'); d.ball(c1, [0, 0.34, -0.08], 0.6, 0.72, 0.58, null, { d: 2 }).ball(c2, [0, 0.62, -0.26], 0.42, 0.5, 0.38); for (let i = 0; i < 16; i++) d.ball('#c274da', [Math.sin(i * 2.4) * 0.46, 0.3 + (i % 5) * 0.15, -0.08 + Math.cos(i * 2.4) * 0.44], 0.07 - (i % 3) * 0.012);
      const b = R.on('body'); for (const s of [-1, 1]) b.ball('#ffe45a', [s * 0.27, 0.22, 0.5], 0.17, 0.17, 0.12, null, { glow: 0.55 }).box('#1a1020', [s * 0.27, 0.22, 0.625], [0.055, 0.17, 0.025]).ball('#ffffff', [s * 0.31, 0.28, 0.62], 0.034, 0.034, 0.02, null, { glow: 1 }).tube(c2, [[s * 0.09, 0.4, 0.55], [s * 0.3, 0.45, 0.57], [s * 0.46, 0.34, 0.45]], [0.055, 0.075, 0.03], 6);
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2 + 0.39, dx = Math.sin(a), dz = Math.cos(a), n = 't' + i;
        R.bone(n, 'body', [dx * 0.36, -0.16, dz * 0.36]).bone(n + 'b', n, [dx * 0.34, -0.36, dz * 0.34]).bone(n + 'c', n + 'b', [dx * 0.34, -0.19, dz * 0.34]);
        const seg = (nm, from, to, r1, r2) => { R.on(nm).tube(i % 2 ? c2 : c1, [[0, 0, 0], from, to], [r1, (r1 + r2) / 2, r2], 7); for (let j = 1; j < 4; j++) { const f = j / 4; R.on(nm).ball(pink, [to[0] * f, to[1] * f - (r1 + (r2 - r1) * f) * 0.75, to[2] * f], (r1 + (r2 - r1) * f) * 0.4); } };
        seg(n, [dx * 0.2, -0.17, dz * 0.2], [dx * 0.34, -0.36, dz * 0.34], 0.17, 0.12); seg(n + 'b', [dx * 0.17, -0.14, dz * 0.17], [dx * 0.34, -0.19, dz * 0.34], 0.12, 0.075); seg(n + 'c', [dx * 0.18, -0.02, dz * 0.18], [dx * 0.27, 0.14, dz * 0.27], 0.075, 0.02);
      }
      if (g.rune || g.glow) R.on('body').box(g.t, [0, 0.46, 0.5], [0.09, 0.09, 0.03], [0, 0, 0.78], { glow: 1 });
      return { type: 'octo' }; },
    hydra(R, g) { const c1 = '#5a8a3a', c2 = '#436a2c', belly = '#cfd48a';
      R.bone('body', 'root', [0, 0.62, -0.12]); const b = R.on('body');
      b.ball(c1, [0, 0, 0], 0.54, 0.4, 0.66, null, { d: 2 }).ball(belly, [0, -0.12, 0.14], 0.42, 0.3, 0.5); for (let i = 0; i < 7; i++) b.cone(c2, [0, 0.4 - Math.abs(i - 2) * 0.035, 0.28 - i * 0.14], 0.07, 0.22, [-0.4, 0, 0], 5);
      for (const [x, z] of [[-0.4, 0.34], [0.4, 0.34], [-0.4, -0.34], [0.4, -0.34]]) { const n = 'leg' + (x < 0 ? 'L' : 'R') + (z > 0 ? 'f' : 'b'); R.bone(n, 'body', [x, -0.12, z]); R.on(n).tube(c2, [[0, 0, 0], [x * 0.25, -0.22, 0], [x * 0.2, -0.44, 0.06]], [0.18, 0.13, 0.11], 7); for (let j = -1; j <= 1; j++) R.on(n).cone(BONE, [x * 0.2 + j * 0.07, -0.47, 0.18], 0.03, 0.1, [1.7, 0, 0], 4); }
      R.bone('tail', 'body', [0, -0.05, -0.55]); R.on('tail').tube(c1, [[0, 0, 0], [0, -0.14, -0.35], [0.12, -0.36, -0.62], [0.3, -0.4, -0.85]], [0.22, 0.14, 0.08, 0.02], 7);
      for (let i = 0; i < 7; i++) {
        const s = i === 0 ? 0 : (i % 2 ? -1 : 1) * Math.ceil(i / 2), x = s * 0.2, up = 1 - Math.abs(s) * 0.12, n = 'n' + i;
        R.bone(n, 'body', [x, 0.14, 0.38]).bone(n + 'b', n, [x * 0.55, 0.42 * up, 0.14]).bone(n + 'h', n + 'b', [x * 0.4, 0.38 * up, 0.18]);
        R.on(n).tube(c1, [[0, 0, 0], [x * 0.4, 0.2 * up, 0.14], [x * 0.55, 0.42 * up, 0.14]], [0.14, 0.11, 0.095], 7);
        R.on(n + 'b').tube(c1, [[0, 0, 0], [x * 0.15, 0.24 * up, 0.01], [x * 0.4, 0.38 * up, 0.18]], [0.095, 0.085, 0.078], 7);
        const h = R.on(n + 'h'); h.ball(c1, [0, 0.03, 0.07], 0.12, 0.1, 0.14).box(c1, [0, 0.02, 0.2], [0.14, 0.08, 0.17]).box(c2, [0, -0.06, 0.18], [0.11, 0.04, 0.17], [0.25, 0, 0]); for (const e of [-1, 1]) h.ball('#ffdc3a', [e * 0.085, 0.07, 0.13], 0.032, 0.038, 0.03, null, { glow: 1 }).cone(BONE, [e * 0.045, -0.025, 0.27], 0.017, 0.07, [Math.PI, 0, 0], 4).cone(c2, [e * 0.07, 0.15, 0.02], 0.035, 0.14, [-0.7, 0, -e * 0.3], 5);
        if (g.glow || g.rune) h.box(g.t, [0, 0.13, 0.1], [0.03, 0.025, 0.12], null, { glow: 1 });
      }
      return { type: 'hydra' }; },
    sturm(R, g, team) { const B = biped(R, { h: 2.3, w: 1.05, head: 0.125, arm: 1.1, skin: '#5d6fc0', nose: '#4f5fa8', tunic: '#2c3470', trim: GOLD, pants: '#222852', hair: '#f6f8ff', brow: '#ffffff', eye: '#bff6ff', eyeGlow: 1, pad: g.m, bracer: g.m, cape: '#39428a' });
      R.bone('hair', B.head, [0, B.hy + B.hr * 0.3, -B.hr * 0.8]); const h = R.on('hair'); for (let i = -2; i <= 2; i++) h.tube('#eef2ff', [[i * B.hr * 0.38, 0, 0], [i * B.hr * 0.6, -B.hr * 0.5, -B.hr * 0.9], [i * B.hr * 0.85, -B.hr * 1.7, -B.hr * 1.5], [i * B.hr, -B.hr * 2.8, -B.hr * 1.4]], [B.hr * 0.36, B.hr * 0.3, B.hr * 0.18, B.hr * 0.02], 6, { glow: 0.25 });
      const c = R.on(B.chest); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.ball(i % 2 ? '#d6dcf4' : '#aab2d8', [Math.sin(a) * 0.52, 0.3 + (i % 3) * 0.05, Math.cos(a) * 0.4], 0.17, 0.12, 0.17, null, { glow: 0.12 }); }
      const m = R.on(B.handR); m.tube(WOOD, [[0, 0, -0.2], [0, 0, 0.82]], [0.045, 0.045], 7).box(g.m, [0, 0, 0.9], [0.52, 0.34, 0.34], null, { b: 0.07 }).box(GOLD, [0, 0, 0.9], [0.1, 0.37, 0.37]); for (const s of [-1, 1]) m.box('#8fe6ff', [s * 0.265, 0, 0.9], [0.015, 0.18, 0.18], [0.78, 0, 0], { glow: 1 });
      void team; return { type: 'biped', swing: 'slam', heavy: 1 }; },
    schlange(R, g) { const c1 = '#169a68', gold = '#f2c64a', fin = '#3fe0b0';
      const pts = [[0, 0.16, -1.1], [0, 0.2, -0.75], [0, 0.2, -0.4], [0, 0.34, -0.05], [0, 0.72, 0.16], [0, 1.18, 0.14], [0, 1.58, 0.2], [0, 1.88, 0.4]];
      let prev = 'root', pw = [0, 0, 0];
      pts.forEach((p, i) => { R.bone('s' + i, prev, [p[0] - pw[0], p[1] - pw[1], p[2] - pw[2]]); prev = 's' + i; pw = p; });
      for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], r1 = 0.07 + Math.min(i, 4) * 0.05, r2 = 0.07 + Math.min(i + 1, 4) * 0.05; const k = R.on('s' + i); k.tube(c1, [[0, 0, 0], d], [r1, r2], 9); k.ball(c1, d, r2 * 0.99); for (let j = 0; j < 3; j++) k.ball(gold, [d[0] * j / 3, d[1] * j / 3 - (i < 3 ? r1 * 0.6 : 0), d[2] * j / 3 + (i >= 3 ? r1 * 0.72 : 0)], r1 * 0.62, r1 * 0.45, r1 * 0.45); k.cone(fin, [d[0] * 0.5, d[1] * 0.5 + (i < 3 ? r1 * 1.15 : 0), d[2] * 0.5 - (i >= 3 ? r1 * 1.15 : 0)], r1 * 0.35, r1 * 1.6, [i >= 3 ? -1.9 : -0.35, 0, 0], 4, { glow: 0.25 }); }
      R.bone('head', 's7', [0, 0, 0]).bone('jaw', 'head', [0, -0.07, 0.08]);
      const h = R.on('head'); h.ball(c1, [0, 0.08, 0.08], 0.28, 0.23, 0.3, null, { d: 2 }).box(c1, [0, 0.06, 0.38], [0.34, 0.17, 0.4]).box(gold, [0, 0.16, 0.5], [0.2, 0.05, 0.14]);
      for (const s of [-1, 1]) { h.ball('#ffdc3a', [s * 0.19, 0.17, 0.27], 0.07, 0.08, 0.06, null, { glow: 1 }).box('#101810', [s * 0.235, 0.17, 0.31], [0.02, 0.09, 0.025]).cone(BONE, [s * 0.1, -0.06, 0.52], 0.035, 0.18, [Math.PI, 0, 0], 5).tube(gold, [[s * 0.18, 0.24, 0.02], [s * 0.32, 0.4, -0.18], [s * 0.34, 0.46, -0.42]], [0.06, 0.04, 0.008], 6); for (let j = 0; j < 3; j++) h.cone(fin, [s * 0.3, 0.1 - j * 0.1, -0.05], 0.05, 0.28, [0, 0, -s * (1.2 + j * 0.3)], 4, { glow: 0.3 }); }
      R.on('jaw').box('#0f7a52', [0, -0.02, 0.24], [0.28, 0.08, 0.38]).box('#d0405a', [0, 0.025, 0.24], [0.18, 0.02, 0.3]); void g;
      return { type: 'serpent' }; },
    geschuetz(R, g) { R.bone('base', 'root', [0, 0.14, 0]).bone('turret', 'base', [0, 0.26, 0]); const b = R.on('base'); b.cyl(IRON, [0, -0.04, 0], 0.34, 0.2, null, 0.8, 10); for (let i = 0; i < 3; i++) { const a = i * 2.09; b.box(IRON, [Math.sin(a) * 0.3, -0.07, Math.cos(a) * 0.3], [0.1, 0.12, 0.28], [0, a, 0]); } const t = R.on('turret'); t.box(g.m, [0, 0, 0], [0.34, 0.26, 0.36]).cyl(DARK, [0, 0.02, 0.32], 0.09, 0.36, [Math.PI / 2, 0, 0], 1, 10).cyl(GOLD, [0, 0.02, 0.5], 0.11, 0.05, [Math.PI / 2, 0, 0], 1, 10).ball('#ff8a2a', [0, 0.17, -0.06], 0.07, 0.07, 0.07, null, { glow: 1 }); return { type: 'turret' }; },
    // Helden
    torvald(R, g, team) { const B = biped(R, { h: 1.25, w: 1.25, arm: 1.2, tunic: team, trim: GOLD, beard: '#c8ccd4', long: 1.5, braided: 1, hair: '#b8bcc6', brow: '#e8ecf4', collar: '#6a4a30', cape: '#7a5236', pad: '#6a4a30' }); helmet(R, B, { m: '#b8c2cf', t: GOLD, glow: g.glow }, 'horns'); axe(R, B.handR, g, 0.62, true); const h = R.on(B.hips); h.tube('#f0dcae', [[-0.2, 0.05, 0.06], [-0.25, -0.05, 0.12], [-0.23, -0.1, 0.22]], [0.02, 0.04, 0.06], 7).cyl(GOLD, [-0.232, -0.098, 0.217], 0.062, 0.018, [1.2, 0, 0]); return { type: 'biped', swing: 'chop', heavy: 1 }; },
    skadi(R, g, team) { const B = biped(R, { h: 1.18, w: 0.95, tunic: '#eaf4fa', trim: team, sleeve: '#d8e8f2', collar: '#ffffff', braid: '#e8f0ff', hair: '#e8f0ff', cape: '#cfe4f4', pants: '#6a88a8', eye: '#2a6ab0' }); const he = R.on(B.head); he.cyl('#ffffff', [0, B.hy + B.hr * 0.55, 0], B.hr * 1.14, B.hr * 0.26, null, 0.96, 12).ball('#7fe4ff', [0, B.hy + B.hr * 0.55, B.hr * 1.1], B.hr * 0.13, B.hr * 0.16, B.hr * 0.08, null, { glow: 1 }); bow(R, B.handL, '#9fe8ff', 0.8, 1); const c = R.on(B.chest); c.cyl('#8aa8c8', [0.08, 0.02, -0.2], 0.065, 0.36, [0, 0, -0.45], 1.15); for (let i = 0; i < 4; i++) c.box('#9fefff', [0.2 + i * 0.015, 0.31, -0.2 + (i % 2) * 0.025], [0.022, 0.09, 0.03], [0, 0, -0.45], { glow: 0.8 }); return { type: 'biped', swing: 'bow' }; },
    astrid(R, g, team) { const B = biped(R, { h: 1.2, w: 0.95, tunic: '#4a3a6a', trim: team, sleeve: '#5a4a7a', braid: '#cfd4e8', twin: 1, hair: '#cfd4e8', eye: '#7a4ad0', cape: '#1c1a28' }); const h0 = R.on(B.hips); h0.cyl('#4a3a6a', [0, -0.15, 0], 0.26, 0.32, null, 0.62, 11); for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2; R.on(B.chest).cone('#1c1a28', [Math.sin(a) * 0.2, 0.1, Math.cos(a) * 0.17], 0.045, 0.18, [Math.cos(a) * 2.5, 0, -Math.sin(a) * 2.5], 4); }
      const he = R.on(B.head); he.ball('#1c1a28', [0, B.hy + B.hr * 0.32, -B.hr * 0.3], B.hr * 1.17, B.hr * 1.05, B.hr * 1.08).ball('#c79aff', [0, B.hy + B.hr * 0.72, B.hr * 0.78], B.hr * 0.14, B.hr * 0.18, B.hr * 0.1, null, { glow: 1 });
      const s = R.on(B.handR); s.tube('#6a4a8a', [[0, -0.4, 0], [0, 0.6, 0]], [0.028, 0.032], 6).rock('#c79aff', [0, 0.72, 0], 0.08, 0.12, 0.08, null, { glow: 1 });
      for (let i = 0; i < 2; i++) { R.bone('raven' + i, 'root', [0, 1.35, 0]); const r = R.on('raven' + i), x = i ? -0.55 : 0.55; r.ball('#17151f', [x, 0, 0], 0.07, 0.06, 0.12).ball('#17151f', [x, 0.04, 0.12], 0.045).cone(GOLD, [x, 0.03, 0.18], 0.017, 0.06, [Math.PI / 2, 0, 0], 4).box('#17151f', [x - 0.12, 0.02, 0], [0.18, 0.012, 0.09], [0, 0, -0.2]).box('#17151f', [x + 0.12, 0.02, 0], [0.18, 0.012, 0.09], [0, 0, 0.2]); }
      return { type: 'biped', swing: 'cast', ravens: 1 }; },
    brokk(R, g, team) { const B = biped(R, { h: 1.05, w: 1.55, arm: 1.45, leg: 1.2, head: 0.19, tunic: team, trim: '#6a4228', beard: '#c9521f', long: 1.7, braided: 1, brow: '#a8401a', angry: 1, glove: '#5a3a22' }); helmet(R, B, g, 'plain'); const c = R.on(B.chest); c.box('#6a4228', [0, -0.12, 0.27], [0.3, 0.32, 0.05]); const a = R.on(B.chest); a.box(IRON, [0, 0.07, -0.33], [0.38, 0.14, 0.2]).box(IRON, [0, -0.05, -0.33], [0.16, 0.13, 0.14]).box(IRON, [0, -0.14, -0.33], [0.27, 0.06, 0.17]).cone(IRON, [0.27, 0.08, -0.33], 0.07, 0.17, [0, 0, -Math.PI / 2]); const h = R.on(B.handR); h.tube(WOOD, [[0, 0, -0.1], [0, 0, 0.42]], [0.035, 0.035], 6).box('#ff9a3a', [0, 0, 0.48], [0.3, 0.19, 0.19], null, { glow: 0.85, b: 0.04 }).box(IRON, [0, 0, 0.48], [0.1, 0.21, 0.21]); return { type: 'biped', swing: 'slam' }; },
  };
  function quad(R, g, o) {
    const s = o.s, c1 = o.c1, c2 = o.c2, S = (x, y, z) => [x * s, y * s, z * s];
    R.bone('body', 'root', S(0, 0.52, 0)).bone('neck', 'body', S(0, 0.12, 0.34)).bone('head', 'neck', S(0, 0.16, 0.14)).bone('jaw', 'head', S(0, -0.06, 0.08)).bone('tail', 'body', S(0, 0.08, -0.42));
    const b = R.on('body'); b.ball(c1, S(0, 0, 0.14), 0.25 * s, 0.24 * s, 0.31 * s, null, { d: 2 }).ball(c1, S(0, -0.01, -0.22), 0.2 * s, 0.2 * s, 0.27 * s).ball(c2, S(0, -0.11, 0.1), 0.18 * s, 0.14 * s, 0.34 * s);
    for (let i = 0; i < 8; i++) b.cone(o.mane || c2, S(Math.sin(i * 2.4) * 0.12, 0.18 - (i % 3) * 0.02, 0.34 - i * 0.07), 0.07 * s, 0.17 * s, [-1.1, 0, Math.sin(i) * 0.4], 5);
    R.on('neck').tube(c1, [[0, 0, 0], S(0, 0.16, 0.14)], [0.17 * s, 0.13 * s], 7); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; R.on('neck').cone(o.mane || c2, S(Math.sin(a) * 0.14, 0.04 + Math.cos(a) * 0.1, 0.02), 0.065 * s, 0.18 * s, [-1.5 + Math.cos(a), 0, -Math.sin(a)], 4); }
    const h = R.on('head'); h.ball(c1, S(0, 0.03, 0.04), 0.17 * s, 0.15 * s, 0.17 * s, null, { d: 2 }).box(c1, S(0, 0, 0.21), S(0.15, 0.11, 0.2)).ball(EYE, S(0, 0.04, 0.32), 0.045 * s, 0.035 * s, 0.035 * s);
    for (const e of [-1, 1]) h.cone(c1, S(e * 0.11, 0.2, -0.01), 0.06 * s, 0.17 * s, [0, 0, -e * 0.3], 4).cone('#e8a0a0', S(e * 0.108, 0.19, 0.012), 0.03 * s, 0.1 * s, [0, 0, -e * 0.3], 4).ball(o.eye || '#ffc93c', S(e * 0.085, 0.07, 0.17), 0.033 * s, 0.027 * s, 0.025 * s, null, { glow: 1 }).cone(BONE, S(e * 0.05, -0.065, 0.27), 0.017 * s, 0.06 * s, [Math.PI, 0, 0], 4);
    R.on('jaw').box(c2, S(0, -0.02, 0.14), S(0.12, 0.045, 0.2)).box('#c0405a', S(0, 0.006, 0.14), S(0.07, 0.01, 0.14));
    R.on('tail').tube(c1, [[0, 0, 0], S(0, 0.06, -0.18), S(0, 0.18, -0.34), S(0, 0.3, -0.42)], [0.09 * s, 0.11 * s, 0.07 * s, 0.01 * s], 6);
    for (const [x, z, n] of [[-0.15, 0.24, 'FL'], [0.15, 0.24, 'FR'], [-0.14, -0.3, 'BL'], [0.14, -0.3, 'BR']]) { R.bone('leg' + n, 'body', S(x, -0.08, z)).bone('knee' + n, 'leg' + n, S(0, -0.22, 0)); R.on('leg' + n).tube(c1, [[0, 0, 0], S(0, -0.22, z > 0 ? 0 : -0.03)], [0.095 * s, 0.065 * s], 6); R.on('knee' + n).tube(c1, [[0, 0, 0], S(0, -0.18, 0.02)], [0.062 * s, 0.05 * s], 6).box(c2, S(0, -0.2, 0.06), S(0.12, 0.07, 0.16)); for (let j = -1; j <= 1; j++) R.on('knee' + n).cone(BONE, S(j * 0.035, -0.215, 0.145), 0.012 * s, 0.04 * s, [1.6, 0, 0], 3); }
    if (o.chain) for (let i = 0; i < 9; i++) { const a = i / 8 * 4.7 - 0.8; R.on('neck').box('#8f98a6', S(Math.sin(a) * 0.19, 0.03 - Math.cos(a) * 0.1, 0.06), S(0.07, 0.07, 0.035), [0, a, i % 2 ? 1.57 : 0]); if (i > 5) R.on('neck').box('#8f98a6', S(0.05, -0.17 - (i - 6) * 0.07, 0.1), S(0.04, 0.07, 0.04), [0, i, 0]); }
    if (o.rider) {
      R.on('body').box('#7a2f2a', S(0, 0.23, -0.04), S(0.36, 0.07, 0.34)).box(LEATHER, S(0, 0.27, -0.04), S(0.2, 0.06, 0.22));
      R.bone('rider', 'body', S(0, 0.3, -0.05)).bone('rhead', 'rider', [0, 0.3, 0]).bone('rarm', 'rider', [0.15, 0.22, 0]);
      const r = R.on('rider'); r.tube(o.rider, [[0, 0, 0], [0, 0.14, 0.01], [0, 0.26, 0.02]], [0.12, 0.14, 0.09], 8); for (const e of [-1, 1]) r.tube('#4c3b2b', [[e * 0.08, 0.03, 0], [e * 0.25, -0.03, 0.08], [e * 0.26, -0.2, 0.06]], [0.065, 0.055, 0.045], 6).box(DARK, [e * 0.265, -0.22, 0.09], [0.08, 0.06, 0.13]).tube(SKIN, [[-0.13, 0.22, 0], [-0.17, 0.08, 0.12], [-0.06, 0.04, 0.24]], [0.045, 0.04, 0.035], 5);
      const rh = R.on('rhead'); rh.ball(SKIN, [0, 0.08, 0.02], 0.12, 0.12, 0.11).ball('#6a6f7a', [0, 0.14, -0.02], 0.14, 0.11, 0.14); for (const e of [-1, 1]) rh.cone('#6a6f7a', [e * 0.08, 0.26, -0.02], 0.04, 0.11, [0, 0, -e * 0.3], 4).ball(EYE, [e * 0.042, 0.095, 0.12], 0.016); rh.ball('#8a4a24', [0, 0.01, 0.08], 0.085, 0.07, 0.06);
      const a = R.on('rarm'); a.tube(SKIN, [[0, 0, 0], [0.06, -0.12, 0.08], [0.04, -0.08, 0.19]], [0.05, 0.042, 0.038], 5).tube(WOOD, [[0.04, -0.12, -0.16], [0.04, -0.07, 0.56]], [0.018, 0.018], 5).cone(g.m, [0.04, -0.065, 0.66], 0.045, 0.18, [Math.PI / 2, 0, 0], 4);
    }
    return { type: 'quad', big: s > 1 };
  }
  function flyer(R, g, o) {
    const { c1, c2, belly, wing, spike } = o, gl = o.fire ? { glow: 0.45 } : null;
    R.bone('body', 'root', [0, 0, 0]).bone('neck', 'body', [0, 0.1, 0.34]).bone('head', 'neck', [0, 0.28, 0.2]).bone('jaw', 'head', [0, -0.05, 0.07]).bone('tail', 'body', [0, 0, -0.36]).bone('tail2', 'tail', [0, -0.03, -0.36]);
    const b = R.on('body'); b.ball(c1, [0, 0, 0], 0.24, 0.23, 0.42, null, { d: 2, glow: o.fire ? 0.3 : 0 }).ball(belly, [0, -0.08, 0.05], 0.18, 0.17, 0.34, null, gl);
    for (let i = 0; i < 4; i++) b.cone(spike, [0, 0.24 - i * 0.012, 0.2 - i * 0.17], 0.05, 0.17, [-0.5, 0, 0], 4, gl);
    for (const s of [-1, 1]) b.tube(c2, [[s * 0.13, -0.14, 0.1], [s * 0.16, -0.28, 0.16], [s * 0.15, -0.33, 0.26]], [0.07, 0.045, 0.025], 6);
    R.on('neck').tube(c1, [[0, 0, 0], [0, 0.18, 0.06], [0, 0.28, 0.2]], [0.14, 0.095, 0.09], 8);
    const h = R.on('head'); h.ball(c1, [0, 0.03, 0.04], 0.15, 0.13, 0.17, null, { d: 2 });
    if (o.fire) { h.cone(GOLD, [0, 0, 0.27], 0.07, 0.24, [1.75, 0, 0], 6); for (let i = 0; i < 5; i++) h.cone(i % 2 ? '#ffe45a' : '#ff5a1e', [(i - 2) * 0.045, 0.22, -0.04], 0.035, 0.28, [-0.7, 0, -(i - 2) * 0.28], 5, { glow: 0.8 }); }
    else { h.box(c1, [0, 0, 0.21], [0.18, 0.11, 0.2]).box(c2, [0, 0.07, 0.28], [0.11, 0.035, 0.05]); for (const s of [-1, 1]) h.tube(BONE, [[s * 0.08, 0.12, -0.02], [s * 0.13, 0.26, -0.14], [s * 0.13, 0.28, -0.28]], [0.038, 0.025, 0.005], 5).cone(c2, [s * 0.17, 0.02, -0.03], 0.06, 0.2, [0, 0, -s * 1.9], 3).cone(BONE, [s * 0.05, -0.06, 0.28], 0.015, 0.05, [Math.PI, 0, 0], 4); R.on('jaw').box(belly, [0, -0.02, 0.14], [0.14, 0.04, 0.18]); }
    for (const s of [-1, 1]) h.ball('#ffd83a', [s * 0.1, 0.08, 0.13], 0.042, 0.045, 0.03, null, { glow: 1 }).box(EYE, [s * 0.115, 0.08, 0.158], [0.012, 0.05, 0.012]);
    if (o.fire) { for (let i = -2; i <= 2; i++) R.on('tail').tube(i % 2 ? '#ffd23a' : '#ff5a1e', [[i * 0.02, 0, 0], [i * 0.1, -0.05, -0.4], [i * 0.18, -0.02, -0.75]], [0.07, 0.05, 0.012], 5, { glow: 0.75 }); for (let i = -2; i <= 2; i++) R.on('tail2').tube(i % 2 ? '#ff7a1e' : '#ffe45a', [[i * 0.13, 0, -0.25], [i * 0.2, 0.03, -0.55], [i * 0.24, 0.12, -0.8]], [0.045, 0.03, 0.004], 5, { glow: 0.9 }); }
    else { R.on('tail').tube(c1, [[0, 0, 0], [0, -0.03, -0.36]], [0.13, 0.08], 7).cone(spike, [0, 0.09, -0.18], 0.04, 0.12, [-0.5, 0, 0], 4); R.on('tail2').tube(c1, [[0, 0, 0], [0, -0.02, -0.22], [0, 0.03, -0.4]], [0.08, 0.045, 0.02], 6).box(spike, [0, 0.03, -0.48], [0.34, 0.025, 0.17], [0, 0.78, 0]); }
    for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
      R.bone('wing' + n, 'body', [s * 0.18, 0.12, 0.08]).bone('tip' + n, 'wing' + n, [s * 0.46, 0.08, 0]);
      const w = R.on('wing' + n); w.tube(c2, [[0, 0, 0], [s * 0.25, 0.08, 0.06], [s * 0.46, 0.08, 0]], [0.055, 0.042, 0.035], 6);
      for (let i = 0; i < 4; i++) w.box(i % 2 ? wing : spike, [s * (0.07 + i * 0.12), 0.045 + i * 0.012, -0.16], [0.13, 0.018, 0.3 + i * 0.025], [0.06, s * i * 0.08, 0], gl);
      const t = R.on('tip' + n); t.tube(c2, [[0, 0, 0], [s * 0.28, -0.02, -0.02], [s * 0.5, -0.08, -0.12]], [0.035, 0.022, 0.008], 5);
      for (let i = 0; i < 4; i++) t.box(i % 2 ? wing : spike, [s * (0.05 + i * 0.12), 0.0 - i * 0.025, -0.18 - i * 0.015], [0.13, 0.016, 0.36 - i * 0.055], [0.04, s * (0.2 + i * 0.16), -s * 0.12], gl);
    }
    void g; return { type: 'flyer', fire: o.fire };
  }

  const SIZE = { drache: 1.5, phoenix: 1.55, troll: 1.15, krabbe: 1.15, hydra: 1.12, riese: 1.1, sturm: 1.2, walkuere: 1.1 };
  const FLY_H = { drache: 1.7, phoenix: 1.85, qualle: 0.75 };
  // Erzeugt eine Figur. opts: { lv, enemy: Farbe, variant, spec }
  function unit(kind, opts) {
    const o = opts || {}, lv = o.lv || 1, tier = Math.max(0, Math.min(3, Math.floor((lv - 1) / 2)));
    const key = [kind, tier, o.enemy || '', o.variant ? 1 : 0, o.spec || ''].join('|');
    let def = UNITS[key];
    if (!def) {
      const R = rig(); let g = gearOf(lv);
      if (o.spec) g = { ...g, t: o.spec === 'a' ? '#ff5a3a' : '#4fe08a', rune: 1 };
      const info = (MAKE[kind] || MAKE.berserker)(R, g, o.enemy || BLUE);
      def = { ...R.done(), info };
      if (o.variant) { const c = def.geo.attributes.color, col = new T.Color(), hsl = {}; for (let i = 0; i < c.count; i++) { col.setRGB(c.getX(i), c.getY(i), c.getZ(i)).getHSL(hsl); col.setHSL((hsl.h + 0.45) % 1, hsl.s, hsl.l); c.setXYZ(i, col.r, col.g, col.b); } }
      UNITS[key] = def;
    }
    const mesh = new T.SkinnedMesh(def.geo, def.info.ghost ? GHOSTY : MAT), bones = def.bones.map(b => { const bn = new T.Bone(); bn.name = b.name; bn.position.set(...b.local); return bn; });
    def.bones.forEach((b, i) => { if (b.parent >= 0) bones[b.parent].add(bones[i]); });
    mesh.add(bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new T.Skeleton(bones)); mesh.scale.setScalar(SIZE[kind] || 1);
    mesh.castShadow = true; mesh.receiveShadow = false; mesh.frustumCulled = false;
    const group = new T.Group(); group.add(mesh);
    const map = {}; for (const b of bones) map[b.name] = b;
    group.userData = { kind, mesh, b: map, rest: def.bones.map(b => b.local), bones, info: def.info, mat: mesh.material, fly: FLY_H[kind] || 0 };
    return group;
  }

  // ---------- Animationen ----------
  const ease = x => x * x * (3 - 2 * x);
  // Angriffsverlauf: ausholen (0..0.35), zuschlagen (0.35..0.5), nachschwingen
  const swingCurve = p => p < 0.35 ? -ease(p / 0.35) : p < 0.52 ? -1 + 2.0 * ease((p - 0.35) / 0.17) : 1 - ease((p - 0.52) / 0.48);
  // s: { t, walk (Phase), moving (0..1), atk (0..1 oder -1), hit, dead (0..1 oder -1), cheer, seed }
  function animate(g, s) {
    const U = g.userData, b = U.b, I = U.info, t = s.t + (s.seed || 0), m = s.moving || 0, w = s.walk || 0, A = s.atk >= 0 ? s.atk : -1, sw = A >= 0 ? swingCurve(A) : 0, dead = s.dead >= 0 ? s.dead : -1;
    for (let i = 1; i < U.bones.length; i++) { const bn = U.bones[i]; bn.rotation.set(0, 0, 0); bn.scale.set(1, 1, 1); bn.position.set(...U.rest[i]); }
    const root = U.bones[0]; root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.scale.set(1, 1, 1);
    U.mesh.material = s.hit > 0.09 ? FLASH : U.mat;
    if (s.hit > 0) root.scale.set(1 + s.hit * 0.9, 1 - s.hit * 0.9, 1 + s.hit * 0.9);
    const st = Math.sin(w), br = Math.sin(t * 2.2);
    const R = (n, x, y, z) => { const o = b[n]; if (o) { o.rotation.x += x; o.rotation.y += y || 0; o.rotation.z += z || 0; } };
    if (I.type === 'biped') {
      const hv = I.heavy ? 0.7 : 1;
      if (b.hips) b.hips.position.y += Math.abs(Math.cos(w)) * 0.045 * m * (I.heavy ? 1.6 : 1) - 0.02 * m;
      R('hips', 0.2 * m * (I.heavy ? 0.4 : 1), st * 0.13 * m, I.dancer || I.limp ? Math.sin(w * 0.5 + t) * 0.12 : st * 0.04 * m);
      R('chest', br * 0.025, -st * 0.18 * m, 0); if (b.chest) b.chest.scale.y = 1 + br * 0.015;
      const look = m || A >= 0 ? 0 : Math.max(0, Math.sin(t * 0.45)) * Math.sin(t * 1.1) * 0.55;
      R('head', br * 0.03 - 0.12 * m, look, 0);
      R('legL', st * 0.85 * m * hv); R('kneeL', Math.max(0, -Math.cos(w)) * 1.1 * m); R('legR', -st * 0.85 * m * hv); R('kneeR', Math.max(0, Math.cos(w)) * 1.1 * m);
      R('shL', -st * 0.6 * m + br * 0.04, 0, -0.1); R('shR', st * 0.6 * m - br * 0.04, 0, 0.1); R('elL', -0.35 - 0.3 * m); R('elR', -0.35 - 0.3 * m);
      R('beard', -0.08 * m + br * 0.03 + Math.abs(Math.sin(w)) * 0.16 * m, 0, st * 0.08 * m);
      R('braid', 0.5 * m + Math.sin(w * 2 - 1) * 0.18 * m + br * 0.04, 0, Math.sin(w - 0.8) * 0.22 * m);
      R('hair', 0.25 * m + Math.sin(t * 3) * 0.1, Math.sin(t * 2.1) * 0.12);
      R('cape', 0.55 * m + 0.05 + Math.sin(t * 2.6) * 0.04); R('cape2', 0.35 * m + Math.sin(w * 2 - 1.5) * 0.25 * m + Math.sin(t * 2.6 - 1) * 0.07);
      R('barrel', Math.sin(w * 2) * 0.1 * m, 0, st * 0.18 * m);
      if (I.wings) { const f = Math.sin(t * (m ? 11 : 4.5)); R('wingL', 0, -0.25 + f * 0.45, f * 0.15); R('wingR', 0, 0.25 - f * 0.45, -f * 0.15); }
      if (I.ravens) for (let i = 0; i < 2; i++) if (b['raven' + i]) { b['raven' + i].rotation.y = t * 1.6 + i * 3.14; b['raven' + i].position.y += Math.sin(t * 3 + i * 2) * 0.1; }
      if (I.guard) { R('shL', -0.5); R('elL', -0.5); }
      if (U.kind === 'bogen' || U.kind === 'skadi') { R('shL', -0.2 * (1 - m)); }
      if (A >= 0) {
        const k = I.swing, up = Math.max(0, -sw), dn = Math.max(0, sw);
        if (k === 'chop') { R('shR', -2.7 * up - 0.9 * dn, 0, 0.25 * up); R('elR', -0.7 * up + 0.25 * dn); R('chest', -0.25 * up + 0.45 * dn, 0.45 * up - 0.35 * dn); R('hips', 0.2 * dn); R('legR', -0.35 * dn); R('legL', 0.25 * dn); }
        else if (k === 'slam') { for (const n of ['L', 'R']) { R('sh' + n, -2.8 * up - 1.0 * dn); R('el' + n, -0.5 * up + 0.2 * dn); } R('chest', -0.4 * up + 0.65 * dn); R('head', 0.2 * up - 0.3 * dn); if (b.hips) b.hips.position.y += 0.09 * up - 0.13 * dn; }
        else if (k === 'bow') { const draw = A < 0.5 ? ease(A / 0.5) : Math.max(0, 1 - (A - 0.5) * 6); R('chest', -0.06 * draw, -0.65, 0); R('head', 0, 0.55); R('shL', -1.45, 0.5, -0.1); R('elL', 0.3); R('shR', -1.3 - 0.15 * draw, -0.2 + 0.55 * draw, 0.3 * draw); R('elR', -1.6 * draw); }
        else if (k === 'throw') { R('chest', -0.25 * up + 0.4 * dn, 0.8 * up - 0.6 * dn); R('shR', -2.5 * up - 1.4 * dn, 0, 0.35 * up); R('elR', -1.2 * up + 0.2 * dn); R('shL', -1.1 * up); R('legL', -0.5 * dn); R('legR', 0.4 * dn); }
        else if (k === 'thrust') { R('chest', 0.35 * dn - 0.2 * up, 0.5 * up - 0.4 * dn); R('shR', 0.5 * up - 1.5 * dn); R('elR', -1.4 * up + 0.3 * dn); if (b.hips) { b.hips.position.z += 0.22 * dn - 0.08 * up; } }
        else if (k === 'bash') { R('shL', -0.5 * dn + 0.4 * up); R('elL', -0.3 * dn); R('chest', 0.3 * dn, -0.5 * up + 0.5 * dn); if (b.hips) b.hips.position.z += 0.2 * dn - 0.1 * up; R('shR', -2.2 * up - 0.7 * dn); }
        else if (k === 'butt') { R('chest', -0.4 * up + 0.8 * dn); if (b.hips) b.hips.position.y += 0.18 * up; }
        else if (k === 'play') { R('shR', -0.9, -0.5 + Math.sin(A * 20) * 0.35, 0); R('elR', -1.3); R('shL', -0.5); R('elL', -1.1); R('chest', 0, Math.sin(A * 6) * 0.2, 0); R('head', -0.15, 0, Math.sin(A * 6) * 0.2); }
        else if (k === 'cast') { R('shR', -2.3 * Math.sin(A * Math.PI)); R('shL', -1.9 * Math.sin(A * Math.PI), 0, -0.5 * Math.sin(A * Math.PI)); R('elL', -0.4); R('chest', -0.18 * Math.sin(A * Math.PI)); R('head', -0.2 * Math.sin(A * Math.PI)); }
      } else if (!m && !s.cheer && dead < 0) { // kleine Eigenheiten beim Warten
        const q = (t * 0.17 + (s.seed || 0) * 0.37) % 1;
        if (q < 0.12) { const f = Math.sin(q / 0.12 * Math.PI); if (U.kind === 'berserker' || U.kind === 'torvald') { R('shL', -1.3 * f, 0, 0.4 * f); R('elL', -1.2 * f); R('shR', -1.2 * f + Math.sin(t * 18) * 0.15 * f); R('elR', -1.4 * f); } else if (U.kind === 'troll') { R('shR', -2.2 * f, 0, -0.6 * f); R('elR', -2.0 * f + Math.sin(t * 14) * 0.2 * f); R('head', 0.2 * f, -0.3 * f); } else if (I.swing === 'bow') { R('shR', -1.9 * f); R('elR', -1.6 * f); R('head', -0.25 * f, -0.4 * f); } else if (U.kind === 'gnom') { R('head', 0, Math.sin(t * 9) * 0.5 * f); R('barrel', -0.3 * f); } else { R('shR', -2.4 * f); R('elR', -0.6 * f); R('head', -0.15 * f); } }
      }
      if (s.cheer) { const j = Math.abs(Math.sin(t * 6)); root.position.y = j * 0.16; for (const n of ['L', 'R']) { R('sh' + n, -2.7 + Math.sin(t * 12) * 0.2, 0, (n === 'L' ? -0.35 : 0.35)); R('el' + n, -0.2); R('knee' + n, (1 - j) * 0.7); R('leg' + n, -(1 - j) * 0.35); } R('head', -0.3); if (I.dancer || U.kind === 'gnom') root.rotation.y = t * 5; }
      if (I.hover) root.position.y += I.hover + Math.sin(t * 3) * 0.05;
      if (dead >= 0) {
        if (I.crumble || I.shatter) { U.bones.forEach((bn, i) => { if (!i) return; const a = i * 2.4; bn.position.x += Math.sin(a) * dead * 0.12; bn.position.z += Math.cos(a) * dead * 0.12; bn.position.y -= bn.parent === root ? U.rest[i][1] * Math.min(1, dead * dead * 1.8) * 0.85 : Math.abs(U.rest[i][1]) * dead * 0.5; bn.rotation.x += Math.sin(a * 3) * dead * 1.6; bn.rotation.z += Math.cos(a * 2) * dead * 1.2; }); }
        else if (I.light) { root.position.y += dead * dead * 3; root.scale.set(1 - dead * 0.8, 1 + dead, 1 - dead * 0.8); U.mesh.material = FLASH; }
        else if (U.kind === 'bogen' || U.kind === 'skaldin' || U.kind === 'skadi') { const k = Math.min(1, dead * 1.8); R('kneeL', 1.9 * k); R('kneeR', 1.9 * k); R('legL', -0.4 * k); R('legR', -0.4 * k); if (b.hips) b.hips.position.y -= U.rest[1][1] * 0.55 * k; R('chest', 0.8 * Math.max(0, dead - 0.4)); R('head', 0.6 * k); }
        else { const k = ease(Math.min(1, dead * 1.7)); root.rotation.x = -1.55 * k; root.position.y = Math.sin(k * Math.PI) * 0.22 + 0.08 * k; R('shL', -1.4 * k, 0, -0.9 * k); R('shR', -1.8 * k, 0, 0.9 * k); R('legL', -0.5 * k); }
      }
    } else if (I.type === 'quad') {
      const gallop = Math.sin(w * 0.9), g2 = Math.sin(w * 0.9 + 1.9), idle = 1 - m;
      if (b.body) { b.body.position.y += Math.abs(Math.sin(w * 0.9)) * 0.12 * m + br * 0.008; } R('body', gallop * 0.11 * m);
      R('legFL', gallop * 0.9 * m); R('legFR', Math.sin(w * 0.9 + 0.5) * 0.9 * m); R('kneeFL', Math.max(0, -Math.cos(w * 0.9)) * 1.1 * m); R('kneeFR', Math.max(0, -Math.cos(w * 0.9 + 0.5)) * 1.1 * m);
      R('legBL', -g2 * 0.9 * m); R('legBR', -Math.sin(w * 0.9 + 2.4) * 0.9 * m); R('kneeBL', Math.max(0, Math.cos(w * 0.9 + 1.9)) * 0.9 * m); R('kneeBR', Math.max(0, Math.cos(w * 0.9 + 2.4)) * 0.9 * m);
      R('tail', -0.3 * m + Math.sin(t * 5) * 0.12, Math.sin(t * 3.3) * 0.35 * idle);
      R('neck', -gallop * 0.1 * m + br * 0.03); R('head', 0, Math.sin(t * 0.7) * 0.45 * idle * (A < 0 ? 1 : 0)); R('jaw', Math.max(0, Math.sin(t * 8)) * 0.18 * (0.3 + m));
      R('rider', 0.12 * m - gallop * 0.12 * m); R('rhead', -0.1 * m); R('rarm', -0.2 * m);
      if (A >= 0) { const up = Math.max(0, -sw), dn = Math.max(0, sw); R('body', -0.35 * up + 0.2 * dn); R('neck', -0.3 * up + 0.55 * dn); R('jaw', 0.75 * up + 0.1); R('legFL', -0.7 * up - 0.5 * dn); R('legFR', -0.7 * up - 0.5 * dn); R('rarm', -1.4 * up + 0.2 * dn); if (b.body) { b.body.position.z += 0.3 * dn; b.body.position.y += 0.1 * up; } }
      if (s.cheer) { R('body', -0.35); R('neck', -0.6); R('jaw', 0.5 + Math.sin(t * 9) * 0.1); }
      if (dead >= 0) { if (U.kind === 'fenris') { root.scale.set(1 + dead * 0.2, Math.max(0.02, 1 - dead), 1 + dead * 0.2); } else { const k = ease(Math.min(1, dead * 2)); root.rotation.z = 1.45 * k; root.position.y = 0.2 * k; R('jaw', 0.6); if (dead > 0.5) root.position.z -= (dead - 0.5) * 3; } }
    } else if (I.type === 'crab') {
      R('body', 0, m ? 0.9 : Math.sin(t * 0.6) * 0.2, Math.sin(w * 2) * 0.06 * m); if (b.body) b.body.position.y += Math.abs(Math.sin(w * 2)) * 0.05 * m + br * 0.012;
      for (const n of ['L', 'R']) for (let i = 0; i < 3; i++) R('leg' + n + i, Math.sin(w * 2 + i * 2 + (n === 'L' ? 3 : 0)) * 0.4 * m, 0, Math.max(0, Math.cos(w * 2 + i * 2 + (n === 'L' ? 3 : 0))) * (n === 'L' ? -0.3 : 0.3) * m);
      const snap = Math.max(0, Math.sin(t * 3)) * 0.3; R('jawL', -snap); R('jawR', -Math.max(0, Math.sin(t * 2.3 + 1)) * 0.3); R('clawL', Math.sin(t * 1.7) * 0.07); R('clawR', Math.sin(t * 1.7 + 2) * 0.07);
      if (A >= 0) { const up = Math.max(0, -sw), dn = Math.max(0, sw); R('clawR', -1.0 * up + 0.4 * dn, -0.5 * dn); R('jawR', -0.9 * up); R('clawL', -0.5 * up, 0.4 * dn); R('body', -0.25 * up + 0.2 * dn); }
      if (s.cheer) { R('clawL', -1.1 + Math.sin(t * 9) * 0.3); R('clawR', -1.1 - Math.sin(t * 9) * 0.3); }
      if (dead >= 0) { const k = ease(Math.min(1, dead * 1.6)); root.rotation.z = Math.PI * k; root.position.y = Math.sin(k * Math.PI) * 0.4 + 0.65 * k; for (const n of ['L', 'R']) for (let i = 0; i < 3; i++) R('leg' + n + i, Math.sin(t * 14 + i) * 0.5 * (1 - dead)); }
    } else if (I.type === 'flyer') {
      const f = Math.sin(t * (7 + m * 3)), lag = Math.sin(t * (7 + m * 3) - 1);
      root.position.y = -f * 0.07; R('body', 0.1 * m + f * 0.03);
      R('wingL', 0, 0, -f * 0.65); R('tipL', 0, 0, -lag * 0.5); R('wingR', 0, 0, f * 0.65); R('tipR', 0, 0, lag * 0.5);
      R('neck', br * 0.08 - 0.05 * m); R('head', Math.sin(t * 1.4) * 0.07, Math.sin(t * 0.8) * 0.3 * (1 - m)); R('tail', Math.sin(t * 3) * 0.15, Math.sin(t * 2) * 0.28); R('tail2', Math.sin(t * 3 - 1) * 0.2, Math.sin(t * 2 - 1.2) * 0.4);
      if (A >= 0) { const up = Math.max(0, -sw), dn = Math.max(0, sw); R('neck', -0.6 * up + 0.5 * dn); R('head', -0.2 * up + 0.2 * dn); R('jaw', 0.8 * Math.max(up, dn)); R('body', -0.35 * up); }
      if (dead >= 0) { root.rotation.z = dead * 9; root.position.y = -dead * dead * (U.fly || 1.7); R('wingL', 0, 0, 1); R('wingR', 0, 0, -1); if (U.info.fire) root.scale.setScalar(Math.max(0.05, 1 - dead)); }
    } else if (I.type === 'jelly') {
      const p = Math.sin(t * 3.2); if (b.body) { b.body.scale.set(1 - p * 0.09, 1 + p * 0.13, 1 - p * 0.09); b.body.position.y += p * 0.09; } R('body', 0.18 * m, t * 0.2, 0);
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.3; R('t' + i, Math.cos(a) * -p * 0.3 + 0.35 * m + Math.sin(t * 2 + i) * 0.12, 0, Math.sin(a) * p * 0.3); R('t' + i + 'b', Math.sin(t * 2.4 + i - 1.2) * 0.3 + 0.2 * m, 0, Math.cos(t * 2 + i) * 0.25); }
      if (A >= 0) { if (b.body) b.body.scale.multiplyScalar(1 + Math.sin(A * Math.PI) * 0.2); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.3; R('t' + i, -Math.cos(a) * Math.sin(A * Math.PI) * 0.9, 0, Math.sin(a) * Math.sin(A * Math.PI) * 0.9); } }
      if (dead >= 0) root.scale.set(1 + dead * 1.6, Math.max(0.03, 1 - dead), 1 + dead * 1.6);
    } else if (I.type === 'ram') {
      const up = A >= 0 ? Math.max(0, -sw) : 0, dn = A >= 0 ? Math.max(0, sw) : 0, push = 0.35 * dn - 0.3 * up;
      for (let i = 0; i < 3; i++) { const p = 'm' + i + '_', ph = Math.sin(w), side = i === 1 ? -1 : 1;
        R(p + 'legL', ph * 0.75 * m - 0.4 * dn); R(p + 'legR', -ph * 0.75 * m + 0.4 * dn); R(p + 'kneeL', Math.max(0, -Math.cos(w)) * m); R(p + 'kneeR', Math.max(0, Math.cos(w)) * m);
        R(p + 'shL', -0.9, 0, side > 0 ? -0.2 : 0.4); R(p + 'shR', -0.9, 0, side > 0 ? -0.4 : 0.2); R(p + 'elL', -0.6); R(p + 'elR', -0.6); R(p + 'chest', 0.2 * m + 0.35 * dn - 0.2 * up); R(p + 'beard', Math.abs(ph) * 0.2 * m);
        if (b[p + 'hips']) { b[p + 'hips'].position.z += push; b[p + 'hips'].position.y += Math.abs(Math.cos(w)) * 0.04 * m; }
        if (s.cheer) { R(p + 'shL', -1.8); R(p + 'shR', -1.8); }
      }
      if (b.log) { b.log.position.z += push * 1.35; b.log.position.y += Math.abs(Math.cos(w)) * 0.04 * m + (s.cheer ? 0.45 + Math.abs(Math.sin(t * 6)) * 0.15 : 0); }
      if (dead >= 0) { const k = ease(Math.min(1, dead * 1.8)); if (b.log) b.log.position.y -= 0.42 * k; R('log', 0, k * 0.4, k * 0.5); for (let i = 0; i < 3; i++) { R('m' + i + '_hips', (i === 1 ? 1 : -1) * 1.45 * k); if (b['m' + i + '_hips']) b['m' + i + '_hips'].position.y -= 0.16 * k; } }
    } else if (I.type === 'octo') {
      if (b.body) b.body.position.y += br * 0.05 + Math.abs(Math.sin(w)) * 0.1 * m; if (b.dome) b.dome.scale.set(1 + br * 0.035, 1 - br * 0.045, 1 + br * 0.035); R('body', 0.1 * m, 0, Math.sin(w) * 0.07 * m); R('dome', -0.1 * m + Math.sin(t * 1.3) * 0.05, 0, Math.sin(t * 0.9) * 0.07);
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.39, ph = w + i * 1.57, lift = Math.max(0, Math.sin(ph)) * m, tx = Math.cos(a), tz = -Math.sin(a);
        const curl = Math.sin(t * 1.9 + i * 1.3) * 0.2; R('t' + i, tx * -lift * 0.4, Math.sin(t * 1.4 + i) * 0.15 + Math.sin(ph) * 0.2 * m, tz * -lift * 0.4); R('t' + i + 'b', tx * -(curl * 0.6 + lift * 0.4), 0, tz * -(curl * 0.6 + lift * 0.4)); R('t' + i + 'c', tx * -curl, 0, tz * -curl);
        if (A >= 0 && (i === 0 || i === 7 || i === 1)) { const up = Math.max(0, -sw), dn = Math.max(0, sw); R('t' + i, tx * (-1.6 * up - 0.3 * dn), 0, tz * (-1.6 * up - 0.3 * dn)); R('t' + i + 'b', tx * (-0.8 * up + 0.3 * dn), 0, tz * (-0.8 * up + 0.3 * dn)); }
        if (s.cheer) { R('t' + i, tx * -1.2 * (i % 2), 0, tz * -1.2 * (i % 2)); R('t' + i + 'b', tx * Math.sin(t * 8 + i) * 0.7, 0, tz * Math.sin(t * 8 + i) * 0.7); }
      }
      if (A >= 0 && b.dome) b.dome.scale.multiplyScalar(1 + Math.sin(A * Math.PI) * 0.14);
      if (dead >= 0) { root.scale.set(1 + dead * 0.7, Math.max(0.06, 1 - dead * 0.95), 1 + dead * 0.7); }
    } else if (I.type === 'hydra') {
      const heads = s.heads || 3, attacker = Math.floor((s.t + (s.seed || 0)) * 0.9) % heads;
      for (let i = 0; i < 7; i++) {
        const n = 'n' + i; if (i >= heads) { if (b[n]) b[n].scale.setScalar(0.001); continue; }
        R(n, Math.sin(t * 1.7 + i * 1.9) * 0.13, Math.sin(t * 1.1 + i) * 0.2, Math.cos(t * 1.4 + i * 2) * 0.08); R(n + 'b', Math.sin(t * 1.7 + i * 1.9 - 0.9) * 0.16); R(n + 'h', -Math.sin(t * 1.7 + i * 1.9) * 0.15, Math.sin(t * 0.9 + i * 3) * 0.3);
        if (A >= 0 && i === attacker) { const up = Math.max(0, -sw), dn = Math.max(0, sw); R(n, -0.45 * up + 0.7 * dn); R(n + 'b', -0.3 * up + 0.55 * dn); R(n + 'h', 0.1 * up - 0.5 * dn); if (b[n + 'h']) b[n + 'h'].scale.setScalar(1 + dn * 0.25); }
        if (s.cheer) { R(n, -0.35); R(n + 'h', -0.5); }
        if (dead >= 0) { const k = ease(Math.max(0, Math.min(1, dead * 2.4 - i * 0.18))); R(n, 1.1 * k); R(n + 'b', 0.8 * k); R(n + 'h', -0.5 * k); }
      }
      R('legLf', st * 0.4 * m); R('legRf', -st * 0.4 * m); R('legLb', -st * 0.4 * m); R('legRb', st * 0.4 * m); R('tail', 0, Math.sin(t * 1.8) * 0.35);
      if (b.body) b.body.position.y += Math.abs(Math.cos(w)) * 0.04 * m + br * 0.015; if (dead > 0.6 && b.body) b.body.position.y -= (dead - 0.6) * 0.9;
    } else if (I.type === 'serpent') {
      for (let i = 1; i < 8; i++) R('s' + i, Math.sin(t * 2 - i * 0.7) * 0.05, Math.sin(t * 1.6 + w - i * 0.8) * (0.1 + 0.16 * m), 0);
      R('jaw', 0.14 + Math.max(0, Math.sin(t * 1.9)) * 0.14); R('head', 0, Math.sin(t * 0.8) * 0.25 * (1 - m));
      if (A >= 0) { const up = Math.max(0, -sw), dn = Math.max(0, sw); for (let i = 3; i < 8; i++) R('s' + i, -0.13 * up + 0.19 * dn); R('jaw', 0.8 * Math.max(up, dn)); R('head', -0.3 * up); }
      if (s.cheer) { for (let i = 4; i < 8; i++) R('s' + i, -0.08, Math.sin(t * 5 - i) * 0.2); R('jaw', 0.6); }
      if (dead >= 0) { root.position.y = -dead * dead * 2.4; root.rotation.y = dead * 7; }
    } else if (I.type === 'turret') { if (b.turret && A >= 0) b.turret.position.z -= Math.max(0, sw) * 0.09; if (dead >= 0) root.scale.set(1, Math.max(0.05, 1 - dead), 1); }
  }

  root.NFM = { init, kit, unit, animate, FLY_H, get mat() { return MAT; }, gearOf, MAKE };
})(this);
