// Nordfeste – die 3D-Welt: Insel, Meer, Himmel, Dorf, Kampf, Effekte, Kamera.
(function (root) {
  const D = root.NFD, M = root.NFM, K = root.NFK;
  const N = D.N, E = N / 2, WX = x => x - E;
  let T, R, scene, camera, over, ctx, sun, hemi, ray, plane, W = 0, H = 0, dpr = 1, clock = 0;
  let land, sea, seaMat, serpent, gulls = [], clouds = [], shadows = [], theme = null, quality = 'hoch';
  let root3, fxRoot, parts, partList = [], sprites = [], sprFree = [], rain, glowTex, dotTex, ringGeo, gridMesh, ghost = null, ghostKey = '', selRing, rangeRing, guide, zones, zoneSig = '';
  const nodes = new Map(), units = new Map(), shots = new Map(), residents = new Map();
  let frameNo = 0, corpses = [], rings = [], bolts = [], wallNode = null, wallSig = '', source = null, shake = 0, texts = [], intro = null;
  const cam = { x: E, y: E, dist: 34, yaw: Math.PI / 4, pitch: 0.86 };

  function tex(draw) { const c = document.createElement('canvas'); c.width = c.height = 64; draw(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }

  function init(glCanvas, overlay) {
    T = root.THREE; M.init(T); over = overlay; ctx = over.getContext('2d');
    R = new T.WebGLRenderer({ canvas: glCanvas, antialias: true, powerPreference: 'high-performance' });
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
    scene = new T.Scene(); scene.background = new T.Color('#9fd4ee'); scene.fog = new T.Fog('#9fd4ee', 60, 135);
    camera = new T.PerspectiveCamera(34, 1, 0.5, 260);
    ray = new T.Raycaster(); plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
    hemi = new T.HemisphereLight('#e2f2ff', '#78804e', 1.75); scene.add(hemi);
    sun = new T.DirectionalLight('#ffedc4', 2.5); sun.position.set(-16, 28, 12); sun.castShadow = true;
    const small = Math.min(innerWidth, innerHeight) < 700; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 23, bottom: -23, near: 8, far: 75 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; scene.add(sun);
    glowTex = tex(g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(0.35, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    dotTex = tex(g => { const r = g.createRadialGradient(32, 32, 6, 32, 32, 30); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    root3 = new T.Group(); scene.add(root3); fxRoot = new T.Group(); scene.add(fxRoot);
    ringGeo = new T.RingGeometry(0.86, 1, 40); ringGeo.rotateX(-Math.PI / 2);
    const flat = (color, op) => new T.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false });
    selRing = new T.Mesh(ringGeo, flat('#fff2a0', 0.95)); selRing.visible = false; scene.add(selRing);
    rangeRing = new T.Mesh(new T.CircleGeometry(1, 56).rotateX(-Math.PI / 2), flat('#ffffff', 0.16)); rangeRing.visible = false; scene.add(rangeRing);
    guide = new T.Group(); const g1 = new T.Mesh(ringGeo, flat('#ffe45a', 0.95)), g2 = new T.Mesh(new T.ConeGeometry(0.4, 0.8, 4), new T.MeshBasicMaterial({ color: '#ffd426' })); g2.rotation.x = Math.PI; guide.add(g1, g2); guide.visible = false; scene.add(guide);
    zones = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), flat('#ff2410', 0.3), N * N); zones.count = 0; zones.frustumCulled = false; scene.add(zones);
    // verfügbares Baugebiet als Raster
    const pts = []; for (let i = D.LO; i <= D.HI; i++) { pts.push(WX(i), 0.04, WX(D.LO), WX(i), 0.04, WX(D.HI), WX(D.LO), 0.04, WX(i), WX(D.HI), 0.04, WX(i)); }
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); gridMesh = new T.LineSegments(gg, new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.28 })); gridMesh.visible = false; scene.add(gridMesh);
    parts = new T.InstancedMesh(new T.BoxGeometry(0.12, 0.12, 0.12), new T.MeshBasicMaterial({ color: '#ffffff' }), 500); parts.count = 0; parts.frustumCulled = false; parts.setColorAt(0, new T.Color()); scene.add(parts);
    for (let i = 0; i < 220; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: dotTex, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); sprFree.push(s); }
    makeSea(); makeSerpent(); makeSky();
    setTheme(0);
  }

  function makeSea() {
    const g = new T.PlaneGeometry(300, 300, 150, 150); g.rotateX(-Math.PI / 2);
    seaMat = new T.ShaderMaterial({
      uniforms: { t: { value: 0 }, deep: { value: new T.Color('#12628c') }, light: { value: new T.Color('#33b4cf') }, sky: { value: new T.Color('#cfeefc') }, E: { value: E }, night: { value: 0 } },
      vertexShader: `uniform float t; varying vec3 vP; varying vec3 vN; varying float vH;
        void main(){ vec3 p = position; vec2 q = p.xz;
          float h = 0.0; vec2 d = vec2(0.0);
          vec3 w[4]; w[0]=vec3(0.42,0.11,1.2); w[1]=vec3(-0.21,0.53,1.5); w[2]=vec3(0.83,-0.62,2.1); w[3]=vec3(1.31,1.07,2.7);
          float a[4]; a[0]=0.17; a[1]=0.11; a[2]=0.05; a[3]=0.028;
          for(int i=0;i<4;i++){ float ph = dot(q,w[i].xy)+t*w[i].z; h += sin(ph)*a[i]; d += cos(ph)*a[i]*w[i].xy; }
          p.y += h; vH = h; vN = normalize(vec3(-d.x,1.0,-d.y)); vP = (modelMatrix*vec4(p,1.0)).xyz;
          gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.0); }`,
      fragmentShader: `uniform float t; uniform vec3 deep; uniform vec3 light; uniform vec3 sky; uniform float E; uniform float night; varying vec3 vP; varying vec3 vN; varying float vH;
        float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
        void main(){ vec3 V = normalize(cameraPosition - vP);
          vec3 n = normalize(vN + vec3(noise(vP.xz*1.7+t*0.6)-0.5, 0.0, noise(vP.xz*1.9-t*0.5)-0.5)*0.35);
          vec2 q = abs(vP.xz) - vec2(E-0.6); float dist = length(max(q,0.0)) + min(max(q.x,q.y),0.0);
          vec3 col = mix(light, deep, smoothstep(0.3, 9.0, dist));
          col += vH*0.22;
          float fr = pow(1.0 - max(dot(V,n),0.0), 3.0); col = mix(col, sky, fr*0.75);
          vec3 L = normalize(vec3(-0.5,0.75,0.4)); float sp = pow(max(dot(reflect(-L,n),V),0.0), 90.0); col += vec3(1.0,0.95,0.8)*sp*(1.0-night*0.7);
          float band = sin(dist*5.2 - t*2.2 + noise(vP.xz*0.8)*3.0);
          float foam = smoothstep(0.55,0.95,band)*smoothstep(3.4,0.4,dist) + smoothstep(0.75,0.1,dist + noise(vP.xz*3.0+t)*0.5);
          col = mix(col, vec3(0.96,0.99,1.0), clamp(foam,0.0,1.0)*(0.85-night*0.4));
          float far = smoothstep(60.0, 135.0, length(vP - cameraPosition)); col = mix(col, sky, far);
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    sea = new T.Mesh(g, seaMat); sea.position.y = -0.85; scene.add(sea);
  }
  function makeSerpent() {
    serpent = [];
    for (let i = 0; i < 20; i++) {
      const k = M.kit(), r = i === 0 ? 0.72 : 0.66 - i * 0.026;
      if (i === 0) { k.ball('#2f9a72', [0, 0.15, 0.1], 0.6, 0.5, 0.8).box('#2f9a72', [0, 0.1, 0.9], [0.8, 0.4, 0.9]).box('#1f7a58', [0, -0.2, 0.85], [0.66, 0.22, 0.8]); for (const s of [-1, 1]) { k.ball('#ffdc3a', [s * 0.4, 0.42, 0.55], 0.17, 0.19, 0.15, null, { glow: 0.9 }).box('#101810', [s * 0.55, 0.42, 0.62], [0.03, 0.22, 0.06]).tube('#ffd070', [[s * 0.35, 0.5, 0.1], [s * 0.7, 0.9, -0.3], [s * 0.7, 1.0, -0.8]], [0.13, 0.08, 0.02], 7).cone('#f2ead2', [s * 0.22, -0.05, 1.28], 0.08, 0.36, [Math.PI, 0, 0], 5); } }
      else { k.ball(i % 2 ? '#2f9a72' : '#27855f', [0, 0, 0], r, r * 0.95, r * 1.15).ball('#f0d070', [0, -r * 0.35, 0], r * 0.8, r * 0.66, r); k.cone('#5fe8c0', [0, r + 0.12, 0], r * 0.3, r * 1.1, [-0.5, 0, 0], 4); }
      if (i === 19) k.box('#5fe8c0', [0, 0, -0.6], [1.1, 0.08, 0.6], [0, 0, 0]);
      const m = k.mesh(); scene.add(m); serpent.push(m);
    }
  }
  function makeSky() {
    for (let i = 0; i < 6; i++) { const k = M.kit(); for (const s of [-1, 1]) k.box('#ffffff', [s * 0.28, 0, 0], [0.55, 0.04, 0.2], [0, s * 0.25, s * 0.35]); k.ball('#ffffff', [0, 0, 0], 0.09, 0.08, 0.2).cone('#ffb030', [0, 0, 0.25], 0.04, 0.12, [Math.PI / 2, 0, 0], 4); const m = k.mesh(); m.castShadow = false; scene.add(m); gulls.push(m); }
    for (let i = 0; i < 9; i++) { const k = M.kit(); for (let j = 0; j < 6; j++) k.ball('#ffffff', [(j - 2.5) * 1.2, Math.sin(j * 2) * 0.3, Math.cos(j * 3) * 0.8], 1.3 - Math.abs(j - 2.5) * 0.25, 0.7, 1.1); const m = k.mesh(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, fog: true })); m.castShadow = m.receiveShadow = false; m.userData = { a: i / 9 * 6.28, r: 55 + (i % 3) * 12, y: 3 + (i % 4) * 2.5 }; scene.add(m); clouds.push(m); }
    const sh = tex(g => { for (let i = 0; i < 7; i++) { const x = 18 + (i * 23) % 30, y = 20 + (i * 17) % 24, r = g.createRadialGradient(x, y, 0, x, y, 17); r.addColorStop(0, 'rgba(0,0,0,.45)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); } });
    for (let i = 0; i < 3; i++) { const m = new T.Mesh(new T.PlaneGeometry(15, 11).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: sh, transparent: true, depthWrite: false, opacity: 0.2 })); m.position.y = 0.06 + i * 0.002; scene.add(m); shadows.push(m); }
    const n = 700, pos = new Float32Array(n * 6); rain = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(pos, 3)), new T.LineBasicMaterial({ color: '#cfe4ff', transparent: true, opacity: 0.45 })); rain.visible = false; rain.frustumCulled = false; scene.add(rain);
  }

  function setTheme(i, opts) {
    const o = opts || {}, key = [i, o.cave ? 1 : 0, o.night ? 1 : 0, o.weather || '', o.rag || 0].join();
    if (theme === key) return; theme = key;
    const Rg = D.REGIONS[i] || D.REGIONS[0];
    let ground = Rg.ground, sand = Rg.sand, sky = Rg.sky, seaC = Rg.sea;
    if (o.rag && i === 0) { ground = ['#79b34b', '#c8a45a', '#7fa8a0', '#a070b0'][o.rag % 4]; }
    if (o.night) { sky = '#1c2248'; seaC = '#0e2448'; }
    if (o.cave) { sky = '#120e24'; seaC = '#1a1040'; ground = '#4a4658'; sand = '#38344a'; }
    if (o.weather === 'sturm') sky = '#66768c';
    if (o.weather === 'nebel') sky = '#c4d0d4';
    scene.background.set(sky); scene.fog.color.set(sky); scene.fog.near = o.weather === 'nebel' ? 34 : 60; scene.fog.far = o.weather === 'nebel' ? 85 : 140;
    seaMat.uniforms.sky.value.set(sky).convertLinearToSRGB(); seaMat.uniforms.deep.value.set(seaC).convertLinearToSRGB(); seaMat.uniforms.light.value.set(seaC).lerp(new T.Color('#7fe8e0'), o.night || o.cave ? 0.18 : 0.42).convertLinearToSRGB();
    // die Uniforms rechnen schon im Bildschirm-Farbraum
    seaMat.uniforms.night.value = o.night || o.cave ? 1 : 0;
    hemi.intensity = o.night ? 0.95 : o.cave ? 1.0 : o.weather === 'sturm' ? 1.35 : 1.75; hemi.color.set(o.night || o.cave ? '#8fa0e0' : '#e2f2ff');
    sun.intensity = o.night ? 1.0 : o.cave ? 0.9 : o.weather === 'sturm' ? 1.3 : o.weather === 'nebel' ? 1.7 : 2.5; sun.color.set(o.night ? '#a8b8ff' : o.cave ? '#c0a0ff' : '#ffedc4');
    rain.visible = o.weather === 'sturm';
    for (const s of shadows) s.visible = !o.night && !o.cave;
    for (const c of clouds) c.visible = !o.cave; for (const g of gulls) g.visible = !o.cave && !o.night;
    sea.position.y = o.weather === 'ebbe' ? -1.15 : -0.85;
    makeLand(ground, sand, o, i);
  }
  function makeLand(ground, sand, o, reg) {
    if (land) { scene.remove(land); land.traverse(m => m.geometry && m.geometry.dispose()); }
    land = new T.Group();
    const rnd = D.rng(reg * 91 + 5), c = new T.Color(), g0 = new T.Color(ground), s0 = new T.Color(sand), pos = [], col = [], nor = [];
    const SUB = 2, n = (N + 2) * SUB, step = (N + 2) / n, noise = (x, z) => Math.sin(x * 0.71 + z * 0.37) * Math.cos(z * 0.53 - x * 0.29) + Math.sin(x * 2.1 - z * 1.7) * 0.35;
    const vert = (x, z) => {
      const edge = Math.max(Math.abs(x), Math.abs(z)) + Math.sin(x * 1.3) * 0.22 + Math.cos(z * 1.1) * 0.22;
      const y = edge > E ? -(edge - E) * 0.75 : 0;
      const sf = Math.min(1, Math.max(0, (edge - (E - 1.5)) / 0.7)), v = noise(x, z);
      c.copy(g0).offsetHSL(v * 0.008, 0, v * 0.03); c.lerp(s0, sf);
      return [x, y, z, c.r, c.g, c.b];
    };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = -E - 1 + i * step, z = -E - 1 + j * step, a = vert(x, z), b = vert(x + step, z), d = vert(x, z + step), e = vert(x + step, z + step);
      const chk = ((Math.floor(i / SUB) + Math.floor(j / SUB)) % 2) ? 1.035 : 0.975;
      for (const q of [a, d, b, b, d, e]) { pos.push(q[0], q[1], q[2]); col.push(q[3] * chk, q[4] * chk, q[5] * chk); nor.push(0, 1, 0); }
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    const top = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true })); top.receiveShadow = true; land.add(top);
    const k = M.kit();
    k.box('#7a5c40', [0, -1.0, 0], [N - 0.8, 1.2, N - 0.8], null, { b: 0.1 }).box('#5f5c5a', [0, -2.0, 0], [N - 2, 1.2, N - 2]);
    for (let i = 0; i < 190; i++) { const side = i % 4, t = -E + rnd() * N, d = E - 0.1 + rnd() * 0.8; const [x, z] = side === 0 ? [t, d] : side === 1 ? [t, -d] : side === 2 ? [d, t] : [-d, t]; k.rock(i % 3 ? '#8b8680' : '#a29b90', [x, -1.0 + rnd() * 0.45, z], 0.35 + rnd() * 0.45, 0.35 + rnd() * 0.4, 0.35 + rnd() * 0.4, [rnd() * 3, rnd() * 6, 0], { v: i }); }
    const snow = reg === 3, ash = reg === 4 || o.cave, leaf = snow ? ['#5f8a88', '#dfeef4'] : ash ? ['#3a2f2c', '#5a4038'] : reg === 8 ? ['#4a3a68', '#7a5aa0'] : reg === 2 ? ['#55662e', '#74803a'] : ['#2f7a44', '#48a055'];
    for (let i = 0; i < 230; i++) { // Wald und Felsen im Randstreifen
      const side = i % 4, t = -E + 0.8 + rnd() * (N - 1.6), d = E - 0.9 - rnd() * 1.9; const [x, z] = side === 0 ? [t, d] : side === 1 ? [t, -d] : side === 2 ? [d, t] : [-d, t];
      if (z > E - 4 && x < -2 && x > -10) continue; // Platz für das Boot
      const r = rnd();
      if (r < 0.1) k.rock('#99a0a8', [x, 0.12, z], 0.25 + r * 2, 0.2, 0.28, [0, i, 0], { v: i });
      else if (r < 0.3) { for (let j = 0; j < 4; j++) k.cone(j % 2 ? leaf[1] : '#6aaa48', [x + Math.sin(j * 2) * 0.12, 0.09, z + Math.cos(j * 2) * 0.12], 0.035, 0.2, [Math.sin(j) * 0.4, 0, Math.cos(j) * 0.4], 4); if (!snow && !ash && i % 3 === 0) k.ball(['#ff7ab0', '#ffe45a', '#ffffff'][i % 9 / 3 | 0], [x, 0.17, z], 0.05); }
      else { const h = 0.9 + rnd() * 0.8; k.cyl('#6a4a30', [x, 0.2, z], 0.09, 0.42, null, 0.7, 6); for (let j = 0; j < 3; j++) { k.cone(j === 2 ? leaf[1] : leaf[0], [x, 0.5 + j * h * 0.27, z], 0.52 - j * 0.12, h * 0.52, [0, i + j, 0], 7); if (snow) k.cone('#ffffff', [x, 0.5 + j * h * 0.27 + h * 0.17, z], 0.22 - j * 0.04, h * 0.2, [0, i + j, 0], 7); } }
    }
    for (const [x, z, r] of [[-46, -30, 8], [-28, -52, 11], [36, -46, 9], [55, -6, 6], [-55, 16, 6], [20, 55, 5]]) { k.rock(reg === 4 ? '#4a3a3a' : '#6f7f92', [x, -0.6, z], r, r * 0.9, r, null, { v: 1 }); k.cone(reg === 4 ? '#5a4040' : '#8494a8', [x, r * 0.75, z], r * 0.62, r * 1.15, null, 7); k.cone(reg === 4 ? '#ff7a30' : '#f6faff', [x, r * 1.14, z], r * 0.27, r * 0.38, null, 7, reg === 4 ? { glow: 0.8 } : null); }
    // gestrandetes Drachenboot und Steg
    longship(k, -6, E - 2.1, 0.22, '#c0392b', -0.12);
    k.box('#8a5a33', [5, -0.18, E + 0.7], [1.5, 0.14, 2.6]); for (let i = 0; i < 8; i++) k.box('#c99a62', [5, -0.09, E - 0.4 + i * 0.32], [1.45, 0.05, 0.26]); for (const x of [4.4, 5.6]) for (const z of [E + 0.5, E + 1.9]) k.cyl('#53361f', [x, -0.55, z], 0.11, 1.1, null, 1, 7);
    longship(k, E + 3.6, -3, Math.PI / 2 - 0.12, '#2f6fb0', 0);
    land.add(k.mesh()); scene.add(land);
  }
  function longship(k, x, z, ry, sail, tilt) {
    const c = Math.cos(ry), s = Math.sin(ry), at = (lx, y, lz) => [x + lx * c + lz * s, y + lx * (tilt || 0), z - lx * s + lz * c];
    for (let i = 0; i < 3; i++) for (const e of [-1, 1]) k.tube(i % 2 ? '#a9743f' : '#8a5a33', [at(-2.1, -0.1 + i * 0.17, 0), at(-1.2, -0.42 + i * 0.2, e * (0.4 + i * 0.09)), at(0, -0.48 + i * 0.2, e * (0.52 + i * 0.09)), at(1.2, -0.42 + i * 0.2, e * (0.4 + i * 0.09)), at(2.1, -0.1 + i * 0.17, 0)], [0.08, 0.11, 0.12, 0.11, 0.08], 6);
    k.box('#6a4228', at(0, -0.38, 0), [3.2, 0.16, 0.85], [0, ry, 0]);
    k.tube('#8a5a33', [at(2.0, 0.1, 0), at(2.45, 0.6, 0), at(2.45, 1.15, 0), at(2.15, 1.35, 0)], [0.14, 0.11, 0.09, 0.08], 7); k.box('#ffc93c', at(2.06, 1.4, 0), [0.4, 0.22, 0.2], [0, ry, 0]); k.tube('#8a5a33', [at(-2.0, 0.1, 0), at(-2.45, 0.65, 0), at(-2.2, 1.0, 0)], [0.14, 0.09, 0.03], 7);
    k.cyl('#53361f', at(0, 0.9, 0), 0.07, 2.3, null, 0.8, 7); k.box('#53361f', at(0, 1.95, 0), [0.09, 0.09, 2.1], [0, ry, 0]);
    for (let i = 0; i < 6; i++) k.box(i % 2 ? '#efe4c8' : sail, at(0.1, 1.33, -0.8 + i * 0.32), [0.05, 1.2 - (i % 3) * 0.04, 0.32], [0, ry, 0.04]);
    for (let i = 0; i < 6; i++) for (const e of [-1, 1]) k.cyl(i % 2 ? '#c0392b' : '#e0b030', at(-1.25 + i * 0.5, 0.0, e * 0.7), 0.2, 0.06, [Math.PI / 2, 0, -ry], 1, 10);
  }

  // ---------- Effekte ----------
  const sprite = (x, y, z, color, size, life, o) => {
    const s = sprFree.pop(); if (!s) return; const op = o || {};
    s.material.map = op.glow ? glowTex : dotTex; s.material.blending = op.glow ? T.AdditiveBlending : T.NormalBlending; s.material.color.set(color); s.position.set(x, y, z); s.visible = true;
    sprites.push({ s, l: life, max: life, size, vx: op.vx || 0, vy: op.vy || 0, vz: op.vz || 0, grow: op.grow == null ? 1 : op.grow, a: op.a || 0.85 });
  };
  const chunk = (x, y, z, color, o) => { if (partList.length >= 500) return; const op = o || {}, a = Math.random() * 6.28, v = (op.spread || 2) * (0.3 + Math.random()); partList.push({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: (op.up || 3) * (0.4 + Math.random()), g: op.g == null ? 11 : op.g, l: op.life || 0.9, s: op.size || 1, c: color, r: Math.random() * 6 }); };
  const burst = (x, y, z, color, n, o) => { for (let i = 0; i < n; i++) chunk(x, y, z, color, o); };
  const dust = (x, z, n, size) => { for (let i = 0; i < n; i++) sprite(x + (Math.random() - 0.5) * size, 0.15 + Math.random() * 0.3, z + (Math.random() - 0.5) * size, '#d8c4a0', size * (0.5 + Math.random() * 0.5), 0.7 + Math.random() * 0.5, { vy: 0.5, vx: (Math.random() - 0.5), vz: (Math.random() - 0.5), grow: 2, a: 0.65 }); };
  const ring = (x, z, r, color, life, o) => { const m = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false })); m.position.set(x, 0.09, z); fxRoot.add(m); rings.push({ m, r, l: life, max: life, hold: o && o.hold }); };
  const bolt = (a, b) => { const pts = []; const A = new T.Vector3(WX(a.x), a.z, WX(a.y)), B = new T.Vector3(WX(b.x), b.z, WX(b.y)); for (let i = 0; i <= 7; i++) { const p = A.clone().lerp(B, i / 7); if (i && i < 7) p.add(new T.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.55)); pts.push(p); } const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, 'catmullrom', 0), 20, 0.045, 4), new T.MeshBasicMaterial({ color: '#d8faff', transparent: true })); fxRoot.add(m); bolts.push({ m, l: 0.18 }); sprite(B.x, B.y, B.z, '#8fe8ff', 0.9, 0.25, { glow: 1 }); };
  function coinRain(x, y, color) { for (let i = 0; i < 18; i++) chunk(WX(x), 1.2, WX(y), color, { up: 4, spread: 1.1, size: 1.1, life: 1 }); sprite(WX(x), 1.3, WX(y), color, 2, 0.4, { glow: 1 }); }
  function celebrate() { for (let i = 0; i < 220; i++) chunk(WX(cam.x) + (Math.random() - 0.5) * 14, 7 + Math.random() * 4, WX(cam.y) + (Math.random() - 0.5) * 14, ['#ffd23f', '#ff5a4a', '#4fc0ff', '#6fe06a', '#ffffff'][i % 5], { up: 0.5, spread: 0.7, g: 2.2, life: 3.2, size: 1.2 }); }
  const float = (x, y, h, text, color) => texts.push({ x, y, h, text, color, l: 1.4 });

  function events(bt) {
    for (const e of bt.ev) {
      if (e.t === 'spawn') { dust(WX(e.u.x), WX(e.u.y), 3, 0.5); }
      else if (e.t === 'hit') { burst(WX(e.x), 0.6, WX(e.y), '#fff2b0', 3, { up: 2, spread: 1.4, size: 0.6, life: 0.35 }); if (e.k === 'troll' || e.k === 'riese') { dust(WX(e.x), WX(e.y), 4, 0.9); shake = Math.min(1, shake + 0.12); } }
      else if (e.t === 'die') { const n = units.get(e.u.id); if (n) { units.delete(e.u.id); corpses.push({ g: n.g, u: e.u, t: 0, dur: e.u.k === 'schlange' || e.u.k === 'hydra' ? 1.8 : 1.3 }); } if (U(e.u.k).boom) n && root3.remove(n.g); }
      else if (e.t === 'bdie') { const b = e.b, x = WX(b.x + b.s / 2), z = WX(b.y + b.s / 2), big = b.wall ? 1 : b.s; burst(x, 0.7, z, '#9a8a76', big * 8, { up: 4, spread: 2.4, size: 1.6, life: 1.1 }); burst(x, 0.7, z, '#8a5a33', big * 5, { up: 5, spread: 2, size: 1.2, life: 1.1 }); dust(x, z, big * 4, big * 0.7); if (!b.wall) { shake = Math.min(1.2, shake + 0.28 * b.s); if (b.k === 'speicher' || b.k === 'mine' || b.k === 'halle') coinRain(b.x + b.s / 2, b.y + b.s / 2, '#ffd23f'); sprite(x, 1, z, '#ffb050', b.s * 1.6, 0.3, { glow: 1 }); } }
      else if (e.t === 'boom') { const x = WX(e.x), z = WX(e.y); sprite(x, 0.7, z, '#ffd060', e.r * 3, 0.35, { glow: 1 }); burst(x, 0.4, z, '#ff7a20', 22, { up: 5, spread: 3, size: 1.1, life: 0.8 }); dust(x, z, 8, e.r); ring(x, z, e.r, '#ffb040', 0.4); shake = Math.min(1.2, shake + 0.45); }
      else if (e.t === 'bolt') bolt(e.a, e.b);
      else if (e.t === 'impact') { const x = WX(e.x), z = WX(e.y), col = { fels: '#b0a498', eis: '#bff0ff', feuer: '#ff8a2a', wasser: '#7fd8ff', tinte: '#b060d0' }[e.k] || '#ffffff'; burst(x, 0.3, z, col, 14, { up: 3, spread: 2, size: 0.9, life: 0.6 }); ring(x, z, e.r, col, 0.35); if (e.k === 'fels') { dust(x, z, 5, 1); shake = Math.min(1, shake + 0.15); } else sprite(x, 0.6, z, col, e.r * 2, 0.3, { glow: 1 }); }
      else if (e.t === 'fire') { const n = nodes.get(e.b.id); if (n && e.b.k === 'feuer') { const x = WX(e.b.x + 1.5) + Math.sin(e.b.ang) * 1.3, z = WX(e.b.y + 1.5) + Math.cos(e.b.ang) * 1.3; for (let i = 0; i < 6; i++) sprite(x + Math.sin(e.b.ang) * i * 0.2, 1.7 - i * 0.07, z + Math.cos(e.b.ang) * i * 0.2, i % 2 ? '#ff7a20' : '#ffd040', 0.6 + i * 0.12, 0.35, { glow: 1, vy: 0.3 }); } }
      else if (e.t === 'heal') { ring(WX(e.x), WX(e.y), e.r, '#7dff8a', 0.55); for (let i = 0; i < 5; i++) sprite(WX(e.x) + (Math.random() - 0.5) * e.r, 0.4, WX(e.y) + (Math.random() - 0.5) * e.r, '#9fff9a', 0.35, 0.8, { glow: 1, vy: 1.2 }); }
      else if (e.t === 'spell') { const col = D.SPELLS[e.k].col; ring(WX(e.x), WX(e.y), e.r, col, e.k === 'heil' ? 6 : e.k === 'wut' ? 8 : 5, { hold: 1 }); for (let i = 0; i < 26; i++) sprite(WX(e.x) + (Math.random() - 0.5) * e.r * 1.7, 0.2 + Math.random(), WX(e.y) + (Math.random() - 0.5) * e.r * 1.7, col, 0.5, 1 + Math.random(), { glow: 1, vy: 0.9 }); }
      else if (e.t === 'skill') { const x = WX(e.u.x), z = WX(e.u.y), col = { torvald: '#ffd040', skadi: '#9fe8ff', astrid: '#c79aff', brokk: '#ff8a30' }[e.k]; ring(x, z, e.k === 'torvald' ? 7 : 3.4, col, 0.9); sprite(x, 1.2, z, col, 3.5, 0.6, { glow: 1 }); float(e.u.x, e.u.y, 2.2, D.H[e.k].skill + '!', col); }
      else if (e.t === 'volley') { for (let i = 0; i < 9; i++) sprite(WX(e.x) + (Math.random() - 0.5) * e.r * 1.6, 3 + Math.random(), WX(e.y) + (Math.random() - 0.5) * e.r * 1.6, '#bff4ff', 0.28, 0.4, { glow: 1, vy: -8, grow: 0 }); }
      else if (e.t === 'frost') { ring(WX(e.x), WX(e.y), 1.8, '#bff0ff', 0.5); burst(WX(e.x), 0.2, WX(e.y), '#e8fbff', 8, { up: 2, spread: 2, size: 0.7, life: 0.5 }); }
      else if (e.t === 'swirl') { ring(WX(e.x), WX(e.y), e.r * 0.8, '#4fd8ff', 0.6); }
      else if (e.t === 'rebirth') { const x = WX(e.u.x), z = WX(e.u.y); sprite(x, 1.5, z, '#ffb030', 4, 0.9, { glow: 1 }); burst(x, 1.5, z, '#ffd040', 26, { up: 3, spread: 2.4, life: 1 }); float(e.u.x, e.u.y, 2.6, 'Wiedergeburt!', '#ffc040'); }
      else if (e.t === 'revive') { for (let i = 0; i < 12; i++) sprite(WX(e.x), 0.2 + i * 0.22, WX(e.y), '#fff2a0', 0.8, 0.7, { glow: 1, vy: 1 }); }
      else if (e.t === 'grow') { sprite(WX(e.u.x), 1.5, WX(e.u.y), '#9fe060', 2, 0.4, { glow: 1 }); }
    }
    bt.ev.length = 0;
  }
  const U = k => D.U[k] || {};

  function stepFx(dt) {
    shake = Math.max(0, shake - dt * 2.4);
    for (const p of partList) { p.l -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += dt * 7; if (p.y < 0.05) { p.y = 0.05; p.vy *= -0.25; p.vx *= 0.7; p.vz *= 0.7; } }
    partList = partList.filter(p => p.l > 0);
    const m = new T.Matrix4(), q = new T.Quaternion(), eu = new T.Euler(), v = new T.Vector3(), s = new T.Vector3(), col = new T.Color();
    parts.count = partList.length;
    partList.forEach((p, i) => { const k = p.s * Math.min(1, p.l * 3); m.compose(v.set(p.x, p.y, p.z), q.setFromEuler(eu.set(p.r, p.r * 0.7, 0)), s.set(k, k, k)); parts.setMatrixAt(i, m); parts.setColorAt(i, col.set(p.c)); });
    parts.instanceMatrix.needsUpdate = true; parts.instanceColor.needsUpdate = true;
    for (const o of sprites) { o.l -= dt; const f = 1 - o.l / o.max; o.s.position.x += o.vx * dt; o.s.position.y += o.vy * dt; o.s.position.z += o.vz * dt; o.s.scale.setScalar(o.size * (1 + f * o.grow * 0.5)); o.s.material.opacity = o.a * Math.max(0, Math.min(1, (1 - f) * 2)) * Math.min(1, f * 8 + 0.3); if (o.l <= 0) { o.s.visible = false; sprFree.push(o.s); } }
    sprites = sprites.filter(o => o.l > 0);
    for (const r of rings) { r.l -= dt; const f = 1 - r.l / r.max; r.m.scale.setScalar(r.hold ? r.r * (1 + Math.sin(clock * 5) * 0.03) : r.r * (0.3 + f * 0.8)); r.m.material.opacity = r.hold ? 0.85 * Math.min(1, r.l) : 1 - f; if (r.l <= 0) { fxRoot.remove(r.m); r.m.material.dispose(); } }
    rings = rings.filter(r => r.l > 0);
    for (const b of bolts) { b.l -= dt; b.m.material.opacity = b.l / 0.18; if (b.l <= 0) { fxRoot.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); } }
    bolts = bolts.filter(b => b.l > 0);
    for (const t of texts) { t.l -= dt; t.h += dt * 0.9; } texts = texts.filter(t => t.l > 0);
  }

  // ---------- Dorf und Gebäude ----------
  function makeNode(o, state) {
    const g = new T.Group(), s = D.B[o.k].s;
    let model = null; const workers = [];
    if (state === 'ruin') g.add(M.rubble(s, o.id));
    else {
      if (state !== 'new') { model = M.building(o.k, Math.max(1, o.l)); g.add(model); }
      if (state === 'new' || state === 'up') { const sc = M.scaffold(s); g.add(sc); if (state === 'new') { const k = M.kit(); k.box('#a68c64', [0, 0.035, 0], [s - 0.1, 0.07, s - 0.1]); g.add(k.mesh()); }
        for (let i = 0; i < Math.min(2, s - 1 || 1); i++) { const w = M.unit('arbeiter'); w.position.set(i ? -s * 0.3 : s * 0.22, 0.07, s / 2 + 0.05); w.rotation.y = Math.PI + (i ? 0.4 : -0.3); g.add(w); workers.push({ w, act: 'schmieden', seed: i * 0.5, dust: 1 }); } }
    }
    const info = model ? model.userData : null, anim = [], glows = [];
    if (model) model.traverse(m => { if (m.userData && m.userData.a) { anim.push(m); if (quality !== 'hoch' && (m.userData.a === 'float' || m.userData.a === 'fire')) m.visible = false; if (m.userData.a === 'float' || m.userData.a === 'fire' || m.userData.a === 'flag') m.castShadow = false; } });
    if (info && state !== 'up') for (const q of info.workers || []) { const w = M.unit(q.act === 'wache' ? 'speerin' : 'arbeiter'); w.position.set(q.x, 0.07, q.z); w.rotation.y = q.ry; g.add(w); workers.push({ w, act: q.act, seed: q.x * 3 + o.id }); }
    if (info && quality === 'hoch') for (const [x, y, z, size, color] of info.glow || []) { const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.45 })); sp.position.set(x, y, z); sp.scale.setScalar(size); g.add(sp); glows.push(sp); }
    root3.add(g);
    return { g, anim, info, workers, glows, smokeT: Math.random() };
  }
  function animNode(n, o, dt, battle) {
    const t = clock, id = o.id || 1, def = D.B[o.k], rate = def.def ? def.def.rate : 1, atk = battle && o.atk > 0 ? 1 - o.atk / 0.5 : -1, ang = battle ? o.ang : Math.sin(t * 0.35 + id) * 0.9 + 0.6;
    for (const m of n.anim) {
      const u = m.userData;
      if (u.a === 'flag') { m.rotation.y = Math.sin(t * 2.4 + id + m.position.x) * 0.35 + 0.25; m.scale.x = 1 + Math.sin(t * 5 + id) * 0.04; }
      else if (u.a === 'fire') { m.scale.set(1 + Math.sin(t * 13 + id) * 0.13, 1 + Math.sin(t * 9 + id * 2) * 0.28, 1 + Math.cos(t * 11) * 0.13); m.rotation.y = t * 2; }
      else if (u.a === 'float') { m.position.y = u.y + Math.sin(t * 1.8 + (u.i || 0) * 1.7 + id) * 0.11; m.rotation.y = t * 0.9; }
      else if (u.a === 'orbit') { m.rotation.y = t * 0.8 + u.i; m.position.y = u.y + Math.sin(t * 2 + u.i * 3) * 0.13; }
      else if (u.a === 'cart') m.position.z = 0.55 + Math.sin(t * 0.8 + id) * 0.2;
      else if (u.a === 'stir') m.rotation.y = t * 2.6;
      else if (u.a === 'whirl') m.rotation.y = -t * (atk >= 0 ? 9 : 3);
      else if (u.a === 'swing') { m.rotation.x = Math.sin(t * 1.1) * 0.09; m.rotation.z = Math.cos(t * 0.9) * 0.06; }
      else if (u.a === 'bob') { m.position.y = u.y + Math.sin(t * 1.7 + id) * 0.035; m.rotation.z = Math.sin(t * 1.3 + id) * 0.06; }
      else if (u.a === 'beam') { m.rotation.y = t * 0.7; }
      else if (u.a === 'turret') {
        let d = ang - m.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); m.rotation.y += d * Math.min(1, dt * 9);
        if (n.info && n.info.archer) { M.animate(n.info.archer, { t, atk, moving: 0, hit: 0, dead: -1, seed: id }); n.info.archer.position.set(0, 0, 0); }
      }
      else if (u.a === 'lever') { if (u.jaw) m.rotation.x = atk >= 0 ? Math.sin(atk * Math.PI) * 0.7 : 0.1 + Math.max(0, Math.sin(t * 1.3 + id)) * 0.08; else m.rotation.x = atk >= 0 ? (atk < 0.25 ? atk * 6.4 : Math.max(0, 1.6 - (atk - 0.25) * 2.2)) : 0; }
      else if (u.a === 'bolt') m.visible = !(atk >= 0 && atk < 0.8);
      else if (u.a === 'drum') m.rotation.z += dt * (atk >= 0 ? 12 : 0.4);
    }
    for (const w of n.workers) {
      const s = { t: t + w.seed, moving: 0, walk: 0, atk: -1, hit: 0, dead: -1, seed: w.seed };
      if (w.act === 'schmieden' || w.act === 'hacken') { s.atk = ((t + w.seed) * 0.9) % 1; if (w.dust && s.atk > 0.5 && s.atk < 0.5 + dt && quality === 'hoch') { const p = new T.Vector3(); w.w.getWorldPosition(p); dust(p.x, p.z - 0.2, 1, 0.35); } }
      M.animate(w.w, s);
      if (w.act === 'ruehren') { const b = w.w.userData.b; b.shR.rotation.x = -1.1 + Math.sin(t * 2.6) * 0.25; b.shL.rotation.x = -1.1 - Math.sin(t * 2.6) * 0.25; b.chest.rotation.y = Math.cos(t * 2.6) * 0.2; }
    }
    for (let i = 0; i < n.glows.length; i++) n.glows[i].material.opacity = (seaMat.uniforms.night.value ? 0.8 : 0.34) * (0.85 + Math.sin(t * 7 + i * 3 + id) * 0.15);
    if (n.info && n.info.smoke && n.info.smoke.length && quality === 'hoch') { n.smokeT -= dt; if (n.smokeT <= 0) { n.smokeT = 0.45; for (const q of n.info.smoke) sprite(n.g.position.x + q[0], q[1], n.g.position.z + q[2], q[3] || '#e8e4e0', 0.28, 2.2, { vy: 0.45, vx: 0.18, grow: 2.6, a: 0.5 }); } }
  }
  function syncBuildings(list, battle, dt) {
    const seen = new Set(), walls = [];
    for (const o of list) {
      if (o.k === 'palisade') { if (!battle || o.hp > 0) walls.push(o); if (!battle || o.hp > 0) continue; }
      if (battle && D.B[o.k].trap && !battle.defense && o.armed) continue; // Fallen sind für Angreifer unsichtbar
      if (battle && D.B[o.k].trap && !o.armed) continue;
      const id = o.id, state = battle ? (o.hp > 0 ? 'ok' : 'ruin') : o.up ? (o.l ? 'up' : 'new') : 'ok', key = o.k + '|' + o.l + '|' + state;
      seen.add(id); let n = nodes.get(id);
      if (!n || n.key !== key) { if (n) { root3.remove(n.g); if (n.key.endsWith('up') && state === 'ok' || n.key.endsWith('new') && state === 'ok') { dust(n.g.position.x, n.g.position.z, 10, D.B[o.k].s * 0.8); sprite(n.g.position.x, 1.5, n.g.position.z, '#fff2a0', D.B[o.k].s * 2, 0.8, { glow: 1 }); } } n = makeNode(o, state); n.key = key; nodes.set(id, n); }
      const s = D.B[o.k].s; n.g.position.set(WX(o.x + s / 2), 0, WX(o.y + s / 2));
      if (battle && o.hit > 0 && o.hp > 0) n.g.position.x += Math.sin(clock * 90) * 0.035;
      if (battle && o.hp > 0 && o.stun > 0 && Math.random() < dt * 6) sprite(n.g.position.x + (Math.random() - 0.5) * s, 0.4 + Math.random() * 1.4, n.g.position.z + (Math.random() - 0.5) * s, '#bff0ff', 0.3, 0.6, { glow: 1 });
      if (battle && o.hp > 0 && o.hp < o.max * 0.5 && Math.random() < dt * 3) sprite(n.g.position.x + (Math.random() - 0.5) * s * 0.6, 1, n.g.position.z + (Math.random() - 0.5) * s * 0.6, o.hp < o.max * 0.25 ? '#ff8a30' : '#5a5250', 0.5, 1.1, { vy: 0.9, grow: 2, glow: o.hp < o.max * 0.25 ? 1 : 0 });
      if (n.key.endsWith('ok')) animNode(n, o, dt, battle); else if (!n.key.endsWith('ruin')) animNode(n, o, dt, null);
    }
    for (const [id, n] of nodes) if (!seen.has(id)) { root3.remove(n.g); nodes.delete(id); }
    const sig = walls.map(o => o.x + '.' + o.y + '.' + o.l).join();
    if (sig !== wallSig) { wallSig = sig; if (wallNode) { root3.remove(wallNode); wallNode.geometry.dispose(); wallNode = null; } if (walls.length) { wallNode = M.wallMesh(walls, E); root3.add(wallNode); } }
  }
  // Truppen, die im Dorf warten oder spazieren
  function syncResidents(S, dt) {
    const want = new Map(), camps = S.b.filter(o => o.k === 'heerlager' && o.l);
    if (camps.length) { let i = 0; for (const k in S.army) { const n = Math.min(S.army[k], D.U[k] && D.U[k].space >= 8 ? 1 : 3); for (let j = 0; j < n && i < 22; j++, i++) want.set(k + j, { k, camp: camps[i % camps.length], i }); } }
    const hh = S.b.find(o => o.k === 'heldenhalle' && o.l); if (hh) Object.keys(S.held).forEach((k, i) => want.set('h' + k, { k, camp: hh, i: i + 30, hero: 1 }));
    for (const [id, r] of residents) if (!want.has(id)) { root3.remove(r.g); residents.delete(id); }
    for (const [id, w] of want) {
      let r = residents.get(id);
      if (!r) { const g = M.unit(w.k, { lv: w.hero ? Math.min(8, 1 + (S.held[w.k].l >> 2)) : S.res[w.k] || 1, spec: S.spec[w.k], variant: S.beast[w.k] && S.beast[w.k].variant }); g.scale.setScalar(D.U[w.k] && D.U[w.k].space >= 12 ? 0.7 : 0.9); root3.add(g); r = { g, x: 0, z: 0, tx: 0, tz: 0, wait: Math.random() * 3, walk: 0, init: 0 }; residents.set(id, r); }
      const cx = WX(w.camp.x + 1.5), cz = WX(w.camp.y + 1.5), ring_ = w.hero ? 1.9 : 0.95 + (w.i % 3) * 0.5, a = w.i * 2.4;
      const hx = cx + Math.cos(a) * ring_, hz = cz + Math.sin(a) * ring_;
      if (!r.init) { r.init = 1; r.x = r.tx = hx; r.z = r.tz = hz; r.g.rotation.y = a + 3.14; }
      r.wait -= dt; if (r.wait <= 0) { r.wait = 4 + Math.random() * 6; r.tx = hx + (Math.random() - 0.5) * 0.9; r.tz = hz + (Math.random() - 0.5) * 0.9; }
      const dx = r.tx - r.x, dz = r.tz - r.z, d = Math.hypot(dx, dz), moving = d > 0.06 ? 1 : 0;
      if (moving) { const m = Math.min(d, 0.55 * dt); r.x += dx / d * m; r.z += dz / d * m; r.walk += dt * 6; let q = Math.atan2(dx, dz) - r.g.rotation.y; q = Math.atan2(Math.sin(q), Math.cos(q)); r.g.rotation.y += q * Math.min(1, dt * 6); }
      else { let q = Math.atan2(cx - r.x, cz - r.z) - r.g.rotation.y; q = Math.atan2(Math.sin(q), Math.cos(q)); r.g.rotation.y += q * Math.min(1, dt * 1.5); }
      r.g.position.set(r.x, (M.FLY_H[w.k] || 0) * 0.55 + 0.05, r.z);
      M.animate(r.g, { t: clock, moving, walk: r.walk, atk: -1, hit: 0, dead: -1, seed: w.i * 1.7 });
    }
  }
  const ENEMY_COL = bt => D.REGIONS[bt.enc.theme || 0].col;
  function syncUnits(bt, dt) {
    const alive = new Set();
    for (const u of bt.units) {
      alive.add(u.id); let n = units.get(u.id);
      if (!n) {
        const enemy = bt.defense ? u.side === 0 : u.side === 1;
        const kind = u.k, g = M.unit(kind, { lv: u.hero ? Math.min(8, 1 + (u.lv >> 2)) : u.lv, enemy: enemy ? ENEMY_COL(bt) : null, spec: u.spec, variant: u.variant });
        let mound = null; if (U(u.k).burrow) { const k = M.kit(); for (let i = 0; i < 9; i++) k.rock(i % 2 ? '#8a6a46' : '#6f5236', [Math.sin(i * 2.4) * 0.3 * (i / 9), 0.06 + (1 - i / 9) * 0.14, Math.cos(i * 2.4) * 0.3 * (i / 9)], 0.17, 0.12, 0.17, [i, i, 0], { v: i }); mound = k.mesh(); mound.visible = false; root3.add(mound); }
        let halo = null; if (u.hero || u.boss || enemy) { halo = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: u.hero ? '#ffd23f' : '#ff4a3a', transparent: true, opacity: 0.85, depthWrite: false })); halo.scale.setScalar(u.boss ? 1.6 * u.scale / 1.7 : 0.55); halo.position.y = 0.07; root3.add(halo); }
        root3.add(g); n = { g, mound, halo, walk: Math.random() * 6, yaw: u.dir || 0 }; units.set(u.id, n);
      }
      const x = WX(u.x), z = WX(u.y), def = U(u.k), under = def.burrow && u.under > 0, fly = u.air ? (M.FLY_H[u.k] || 0) : 0;
      let q = u.dir - n.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); n.yaw += q * Math.min(1, dt * 12);
      if (u.moving) n.walk += dt * u.v * (def.space >= 8 ? 3.4 : 5.4);
      n.g.visible = !under; n.g.position.set(x, fly + (u.hop > 0 ? Math.sin((0.5 - u.hop) / 0.5 * Math.PI) * 0.9 : 0), z); n.g.rotation.y = n.yaw; n.g.scale.setScalar(u.scale === 1.25 ? 1 : u.scale);
      if (n.mound) { n.mound.visible = under; n.mound.position.set(x, 0, z); n.mound.rotation.y += dt * 6; if (under && Math.random() < dt * 10) chunk(x, 0.15, z, '#8a6a46', { up: 2, spread: 1, life: 0.5 }); }
      if (n.halo) { n.halo.position.set(x, 0.07, z); }
      if (u.air && n.shadow == null) n.shadow = 0;
      if (!under) M.animate(n.g, { t: clock, moving: u.moving, walk: n.walk, atk: u.atk > 0 ? 1 - u.atk / 0.45 : -1, hit: u.hit, dead: -1, seed: u.id * 0.73, heads: u.heads, cheer: bt.over && u.side === (bt.defense ? (bt.won ? 1 : 0) : 0) && (bt.defense || bt.stars > 0) });
      if (u.buff > 0 && Math.random() < dt * 5) sprite(x, 0.2 + fly, z, '#ff7a30', 0.28, 0.6, { glow: 1, vy: 1.3 });
      if (u.k === 'phoenix' && Math.random() < dt * 14) sprite(x + (Math.random() - 0.5) * 0.7, fly - 0.1, z + (Math.random() - 0.5) * 0.7, Math.random() < 0.5 ? '#ff7a20' : '#ffd040', 0.3, 0.8, { glow: 1, vy: -0.7 });
      if ((u.k === 'skaldin' || u.k === 'weber') && Math.random() < dt * 2.5) sprite(x + (Math.random() - 0.5), 1.1, z + (Math.random() - 0.5), u.k === 'weber' ? '#5fd8ff' : '#ffb0e0', 0.26, 1, { glow: 1, vy: 0.8 });
      if (u.k === 'sturm' && Math.random() < dt * 2) sprite(x, 2.4, z, '#9fd8ff', 0.7, 0.2, { glow: 1 });
    }
    for (const [id, n] of units) if (!alive.has(id)) { root3.remove(n.g); n.mound && root3.remove(n.mound); n.halo && root3.remove(n.halo); units.delete(id); }
    for (const c of corpses) {
      c.t += dt; const f = Math.min(1, c.t / c.dur); M.animate(c.g, { t: clock, moving: 0, atk: -1, hit: 0, dead: f, seed: c.u.id, heads: c.u.heads });
      if (f > 0.75) c.g.position.y -= dt * 0.7;
      if (f >= 1) { root3.remove(c.g); sprite(c.g.position.x, 0.3, c.g.position.z, '#ffffff', 0.8, 0.5, { vy: 0.8, grow: 2, a: 0.5 }); }
    }
    corpses = corpses.filter(c => c.t < c.dur);
  }
  const SHOT = {};
  function shotMesh(kind) {
    if (!SHOT[kind]) {
      const k = M.kit();
      if (kind === 'fels') k.rock('#8b8680', [0, 0, 0], 0.24);
      else if (kind === 'pfeil' || kind === 'speer' || kind === 'harpune') { const s = kind === 'pfeil' ? 1 : kind === 'speer' ? 1.35 : 1.9; k.box('#8a5a33', [0, 0, 0], [0.045 * s, 0.045 * s, 0.5 * s]).cone('#e0e8f0', [0, 0, 0.32 * s], 0.07 * s, 0.17 * s, [Math.PI / 2, 0, 0], 4, { glow: 0.3 }).box('#ffffff', [0, 0, -0.24 * s], [0.13 * s, 0.015, 0.12 * s]); }
      else if (kind === 'eis') k.cone('#bff0ff', [0, 0, 0.1], 0.12, 0.45, [Math.PI / 2, 0, 0], 5, { glow: 0.8 }).cone('#8fd8ff', [0, 0, -0.18], 0.12, 0.2, [-Math.PI / 2, 0, 0], 5, { glow: 0.8 });
      else if (kind === 'feuer') k.ball('#ff8a20', [0, 0, 0], 0.24, 0.24, 0.3, null, { glow: 1 }).ball('#ffe060', [0, 0, 0.12], 0.15, 0.15, 0.15, null, { glow: 1 });
      else if (kind === 'wasser') k.ball('#7fd8ff', [0, 0, 0], 0.18, 0.18, 0.32, null, { glow: 0.6 }).ball('#ffffff', [0, 0, 0.2], 0.1, 0.1, 0.1, null, { glow: 0.7 });
      else if (kind === 'tinte') k.ball('#5a2a78', [0, 0, 0], 0.2).ball('#a860d8', [0.08, 0.08, 0], 0.09, 0.09, 0.09, null, { glow: 0.6 });
      else if (kind === 'rabe') k.ball('#17151f', [0, 0, 0], 0.09, 0.08, 0.15).box('#17151f', [0, 0, 0], [0.5, 0.02, 0.12]);
      else if (kind === 'note') k.ball('#ff9ad8', [0, 0, 0], 0.11, 0.09, 0.09, null, { glow: 0.9 }).box('#ff9ad8', [0.09, 0.15, 0], [0.03, 0.3, 0.03], null, { glow: 0.9 });
      else k.ball('#d8faff', [0, 0, 0], 0.18, 0.18, 0.18, null, { glow: 1 });
      SHOT[kind] = k.mesh(); SHOT[kind].castShadow = false;
    }
    return SHOT[kind].clone();
  }
  function syncShots(list, dt) {
    const seen = new Set(list);
    for (const [s, m] of shots) if (!seen.has(s)) { root3.remove(m); shots.delete(s); }
    const A = new T.Vector3(), B = new T.Vector3();
    const at = (p, s) => { const v = A.clone().lerp(B, p); if (s.arc) v.y += Math.sin(p * Math.PI) * s.arc; return v; };
    for (const s of list) {
      let m = shots.get(s); if (!m) { m = shotMesh(s.kind); shots.set(s, m); root3.add(m); }
      A.set(WX(s.x), s.z, WX(s.y)); B.set(WX(s.tx), s.tz, WX(s.ty)); const p = Math.min(1, s.p);
      m.position.copy(at(p, s)); if (s.arc) m.rotation.set(clock * 8, clock * 5, 0); else m.lookAt(at(Math.min(1.05, p + 0.06), s));
      if (s.kind !== 'pfeil' && s.kind !== 'fels' && Math.random() < dt * 30) sprite(m.position.x, m.position.y, m.position.z, { eis: '#bff0ff', feuer: '#ff9a30', wasser: '#9fe0ff', tinte: '#8a40b0', note: '#ffb0e0', harpune: '#ffffff', speer: '#ffffff', rabe: '#6a5a80' }[s.kind] || '#ffffff', 0.22, 0.3, { grow: -1, a: 0.6, glow: s.kind !== 'tinte' && s.kind !== 'rabe' });
      if (s.kind === 'pfeil' && Math.random() < dt * 20) sprite(m.position.x, m.position.y, m.position.z, '#fff6c0', 0.12, 0.22, { glow: 1, grow: -1 });
    }
  }
  function clearScene() {
    for (const n of nodes.values()) root3.remove(n.g); nodes.clear();
    root3.clear(); units.clear(); shots.clear(); residents.clear(); corpses = []; wallNode = null; wallSig = ''; zoneSig = ''; zones.count = 0;
    for (const r of rings) fxRoot.remove(r.m); rings = []; partList = []; texts = [];
    for (const o of sprites) { o.s.visible = false; sprFree.push(o.s); } sprites = [];
  }

  // ---------- Kamera ----------
  function setCam(tx, tz, dist, yaw, pitch) {
    camera.position.set(tx + Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, tz + Math.cos(yaw) * Math.cos(pitch) * dist); camera.lookAt(tx, 0.3, tz); camera.updateMatrixWorld();
  }
  const place = () => setCam(WX(cam.x), WX(cam.y), cam.dist, cam.yaw, cam.pitch);
  function unproject(sx, sy) { place(); ray.setFromCamera({ x: sx / W * 2 - 1, y: -(sy / H) * 2 + 1 }, camera); const v = new T.Vector3(); return ray.ray.intersectPlane(plane, v) ? { x: v.x + E, y: v.z + E } : { x: -99, y: -99 }; }
  function project(x, y, h) { const v = new T.Vector3(WX(x), h, WX(y)).project(camera); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, vis: v.z < 1 }; }
  function fit(battle) { cam.x = E; cam.y = E; cam.yaw = Math.PI / 4; cam.pitch = 0.86; cam.dist = W < H ? Math.min(90, (battle ? 26 : 20) / Math.max(0.4, W / H)) : battle ? 38 : 28; }
  const zoom = f => { cam.dist = Math.max(9, Math.min(95, cam.dist / f)); };
  const pan = (a, b) => { cam.x += a.x - b.x; cam.y += a.y - b.y; cam.x = Math.max(3, Math.min(N - 3, cam.x)); cam.y = Math.max(3, Math.min(N - 3, cam.y)); };
  function size(w, h) { W = w; H = h; dpr = Math.min(2, root.devicePixelRatio || 1); over.width = W * dpr; over.height = H * dpr; R.setPixelRatio(quality === 'hoch' ? Math.min(1.75, dpr) : Math.min(1, dpr)); R.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); }
  function setQuality(q) { quality = q; last = null; R.shadowMap.enabled = q === 'hoch'; sun.castShadow = q === 'hoch'; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); size(W, H); }

  // ---------- Overlay ----------
  function label(x, y, text, color, size) { ctx.font = `800 ${size || 14}px system-ui`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(30,18,8,.85)'; ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y); }
  function bar(x, y, w, f, color) { ctx.fillStyle = 'rgba(25,14,6,.75)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w / 2 - 2, y - 2, w + 4, 9, 4) : ctx.rect(x - w / 2 - 2, y - 2, w + 4, 9); ctx.fill(); ctx.fillStyle = color; ctx.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, f)), 5); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, f)), 2); }
  function overlay(src) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    if (src.battle) {
      const bt = src.battle;
      for (const o of bt.bs) if (o.hp > 0 && o.hp < o.max && !o.trap) { const n = nodes.get(o.id), top = o.wall ? 1 : (n && n.info && n.info.top) || 2; const p = project(o.x + o.s / 2, o.y + o.s / 2, top); bar(p.x, p.y, o.wall ? 20 : o.s * 18, o.hp / o.max, '#ff5a4a'); }
      for (const u of bt.units) {
        const h = (u.air ? (M.FLY_H[u.k] || 0) + 0.9 : (D.U[u.k] && D.U[u.k].space >= 8 ? 2.6 : u.hero ? 1.8 : 1.3)) * (u.boss ? u.scale : 1), p = project(u.x, u.y, h);
        if (u.boss) { bar(p.x, p.y, 90, u.hp / u.max, '#ff4a3a'); label(p.x, p.y - 8, bt.enc.boss.n, '#ffb0a0', 13); }
        else if (u.hp < u.max || u.hero) bar(p.x, p.y, u.hero ? 36 : 22, u.hp / u.max, (bt.defense ? u.side === 1 : u.side === 0) ? (u.hero ? '#ffd23f' : '#6fe060') : '#ff5a4a');
      }
    } else if (src.S) {
      const S = src.S, now = src.now;
      for (const o of S.b) {
        const n = nodes.get(o.id), p = project(o.x + D.B[o.k].s / 2, o.y + D.B[o.k].s / 2, (n && n.info && n.info.top) || 1.8);
        if (o.up) { const left = Math.max(0, (o.up - now) / 1000), total = D.buildTime(o.k, o.l + 1) || 1; bar(p.x, p.y + 4, 54, 1 - left / total, '#ffd23f'); label(p.x, p.y - 2, '🔨 ' + src.fmt(left), '#fff2c0', 13); }
        else if ((o.k === 'mine' || o.k === 'brauerei') && o.l && o.buf >= Math.max(25, D.MINE_H[o.l - 1] * 0.15)) { const y = p.y + Math.sin(clock * 3 + o.id) * 3, full = o.buf >= D.MINE_H[o.l - 1] * D.OFFLINE_H * 0.98; ctx.fillStyle = full ? '#7a2a14' : 'rgba(58,38,20,.94)'; ctx.beginPath(); ctx.arc(p.x, y, 15, 0, 7); ctx.fill(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.font = '16px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(o.k === 'mine' ? '🪙' : '🍺', p.x, y + 6); }
      }
    }
    for (const t of texts) { const p = project(t.x, t.y, t.h); ctx.globalAlpha = Math.min(1, t.l * 2); label(p.x, p.y, t.text, t.color, 16); ctx.globalAlpha = 1; }
  }

  // ---------- ein Bild ----------
  let last = null;
  // src: { S, now, fmt, battle, sel, ghost:{k,x,y,ok}, grid, guide:{x,y,h,r}, deploying }
  function frame(dt, src) {
    clock += dt; seaMat.uniforms.t.value = clock;
    const mode = src.battle || 'village'; if (mode !== last) { last = mode; clearScene(); }
    if (src.battle) { syncBuildings(src.battle.bs, src.battle, dt); events(src.battle); syncUnits(src.battle, dt); syncShots(src.battle.shots, dt); }
    else if (src.S) { syncBuildings(src.S.b, null, dt); syncResidents(src.S, dt); }
    stepFx(dt);
    // Seeschlange, Möwen, Wolken
    serpent.forEach((s, i) => {
      const an = clock * 0.09 - i * 0.043, r = 25 + Math.sin(an * 3) * 2;
      let x = Math.cos(an) * r, z = Math.sin(an) * r, y = -0.95 + Math.sin(clock * 2 - i * 0.62) * 0.65 + (i === 0 ? 0.8 : 0);
      if (intro && i < 20) { const f = Math.min(1, Math.max(0, intro.t - 2.2 - i * 0.07)); x = -4 + i * 0.35; z = E + 4.5 + Math.sin(i * 0.5 + clock * 3) * 0.7; y = -4 + Math.sin(f * Math.PI / 2) * (4.6 - i * 0.2); }
      s.position.set(x, y, z); s.rotation.y = intro ? -Math.PI / 2 : -an;
    });
    gulls.forEach((g, i) => { const a = clock * (0.22 + i * 0.015) + i * 1.9, r = 13 + i * 2.1; g.position.set(Math.cos(a) * r, 6 + Math.sin(clock + i) * 0.8 + i * 0.3, Math.sin(a) * r); g.rotation.y = -a; g.children; g.scale.y = 1 + Math.sin(clock * 8 + i) * 0.9; });
    clouds.forEach(c => { const a = c.userData.a + clock * 0.006; c.position.set(Math.cos(a) * c.userData.r, c.userData.y, Math.sin(a) * c.userData.r); });
    shadows.forEach((s, i) => { s.position.x = ((clock * (0.35 + i * 0.1) + i * 17) % 34) - 17; s.position.z = -9 + i * 8; });
    if (rain.visible) { const a = rain.geometry.attributes.position.array; for (let i = 0; i < 700; i++) { const x = ((i * 7.31) % 44) - 22 + WX(cam.x) * 0.3, z = ((i * 3.77) % 44) - 22, y = 14 - ((clock * 17 + i * 0.53) % 14); a.set([x, y, z, x - 0.12, y - 0.7, z], i * 6); } rain.geometry.attributes.position.needsUpdate = true; if (Math.random() < dt * 0.15) hemi.intensity = 3.4; else hemi.intensity += (1.35 - hemi.intensity) * Math.min(1, dt * 8); }
    // Markierungen
    const S = src.S, sel = !src.battle && src.sel;
    selRing.visible = !!sel; if (sel) { const s = D.B[sel.k].s; selRing.position.set(WX(sel.x + s / 2), 0.1, WX(sel.y + s / 2)); selRing.scale.setScalar(s * 0.74 + Math.sin(clock * 4) * 0.05); }
    const w = sel && D.B[sel.k].def; rangeRing.visible = !!w; if (w) { rangeRing.position.set(selRing.position.x, 0.08, selRing.position.z); rangeRing.scale.setScalar(w.r); }
    gridMesh.visible = !!src.grid;
    const gk = !src.battle && src.ghost ? src.ghost.k : '';
    if (gk !== ghostKey) { if (ghost) scene.remove(ghost); ghost = null; ghostKey = gk; if (gk) { ghost = new T.Group(); const m = gk === 'palisade' ? M.wallMesh([{ x: E - 0.5, y: E - 0.5, l: 1 }], E) : M.building(gk, 1); const mat = new T.MeshBasicMaterial({ color: '#7dff9a', transparent: true, opacity: 0.55 }); m.traverse(x => { if (x.isMesh) { x.material = mat; x.castShadow = false; } }); const pl = new T.Mesh(new T.PlaneGeometry(D.B[gk].s, D.B[gk].s).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#7dff9a', transparent: true, opacity: 0.4, depthWrite: false })); pl.position.y = 0.09; ghost.add(m, pl); ghost.userData = { mat, pl }; scene.add(ghost); } }
    if (ghost) { const s = D.B[gk].s; ghost.position.set(WX(src.ghost.x + s / 2), 0.04, WX(src.ghost.y + s / 2)); const col = src.ghost.ok ? '#7dff9a' : '#ff5a4a'; ghost.userData.mat.color.set(col); ghost.userData.pl.material.color.set(col); }
    const bt = src.battle, zs = bt && !bt.over && !bt.defense ? 'z' + bt.down + ':' + bt.bs.reduce((a, o) => a + (o.hp > 0), 0) : '';
    if (zs !== zoneSig) { zoneSig = zs; let n = 0; const m = new T.Matrix4(); if (zs) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!K.canDeploy(bt, x + 0.5, y + 0.5) && x > 0 && y > 0 && x < N - 1 && y < N - 1) { m.makeTranslation(WX(x + 0.5), 0.03, WX(y + 0.5)); zones.setMatrixAt(n++, m); } zones.count = n; zones.instanceMatrix.needsUpdate = true; }
    guide.visible = !!src.guide; if (src.guide) { const q = src.guide; guide.position.set(WX(q.x), 0, WX(q.y)); const r = (q.r || 1.5) * (1 + Math.sin(clock * 5) * 0.08); guide.children[0].scale.setScalar(r); guide.children[0].position.y = 0.12; guide.children[1].position.y = (q.h || 2.6) + Math.abs(Math.sin(clock * 4)) * 0.5; guide.children[1].rotation.y = clock * 2; }
    // Kamera
    if (intro) {
      intro.t += dt; const f = Math.min(1, intro.t / 6.5), e = f * f * (3 - 2 * f);
      setCam(-2 + e * 2, (E + 3) * (1 - e), 15 + e * (W < H ? 40 : 25), -0.4 + e * 1.185, 0.35 + e * 0.51);
      if (f >= 1) { const done = intro.done; intro = null; fit(false); done && done(); }
    } else {
      setCam(WX(cam.x) + (Math.random() - 0.5) * shake * 0.35, WX(cam.y) + (Math.random() - 0.5) * shake * 0.35, cam.dist, cam.yaw, cam.pitch);
    }
    // Schatten nur jedes dritte Bild neu rechnen (im Kampf jedes zweite)
    if (++frameNo % (src.battle ? 2 : 3) === 0 || frameNo < 5) R.shadowMap.needsUpdate = true;
    R.render(scene, camera);
    overlay(intro ? {} : src);
  }

  // kleine 3D-Vorschaubilder für die Menüs
  let iconR = null; const ICONS = {};
  function icon(type, k, level) {
    const id = type + k + (level || 1); if (ICONS[id]) return ICONS[id];
    if (!iconR) iconR = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    iconR.setSize(200, 170, false);
    const sc = new T.Scene(); sc.add(new T.HemisphereLight('#ffffff', '#7a6a50', 2.2)); const li = new T.DirectionalLight('#fff0cc', 2.2); li.position.set(-3, 6, 4); sc.add(li);
    let o, box;
    if (type === 'u') { o = M.unit(k, { lv: level || 1 }); M.animate(o, { t: 1, moving: 0, atk: -1, hit: 0, dead: -1 }); o.rotation.y = D.U[k] && D.U[k].air ? 1.0 : 0.5; const g = o.userData.mesh.geometry; g.computeBoundingBox(); box = g.boundingBox.clone(); const s = o.userData.mesh.scale.x; box.min.multiplyScalar(s); box.max.multiplyScalar(s); }
    else { o = k === 'palisade' ? M.wallMesh([{ x: 0, y: 0, l: level || 1 }, { x: 1, y: 0, l: level || 1 }], 1) : M.building(k, level || 1); box = new T.Box3().setFromObject(o); }
    sc.add(o);
    const c = box.getCenter(new T.Vector3()), r = box.getSize(new T.Vector3()).length() / 2;
    const ca = new T.PerspectiveCamera(28, 200 / 170, 0.1, 100), d = r * (type === 'u' ? 3.4 : 3.5); ca.position.set(c.x + d * 0.4, c.y + d * (type === 'u' ? 0.28 : 0.55), c.z + d * 0.78); ca.lookAt(c);
    iconR.render(sc, ca); return (ICONS[id] = iconR.domElement.toDataURL());
  }

  root.NFW = { init, frame, size, fit, zoom, pan, unproject, project, cam, setTheme, setQuality, icon, coinRain, celebrate, float, clear: () => { last = null; }, intro: done => { intro = { t: 0, done }; }, skipIntro: () => { if (intro) intro.t = 99; }, get info() { return R.info.render; } };
})(this);
