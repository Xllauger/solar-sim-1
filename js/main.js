/* =====================================================
   Solar System — realistic 3D simulator (Three.js r128)
   Orbits are true Keplerian ellipses (Sun at one focus)
   with real eccentricity, inclination, node and
   perihelion orientation (approximate J2000 elements).
   Sizes and distances are compressed for visibility,
   while periods, rotation periods and tilts are real.
   ===================================================== */

/* ---------- Renderer, scene and camera ---------- */
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x02030a);

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 4000);
camera.position.set(0, 48, 96);

const controls = new THREE.OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 1.5;
controls.maxDistance = 800;

/* ---------- Data for the eight planets ----------
   a: semi-major axis (sim units)   e: eccentricity
   inc: inclination (°)             node: longitude of ascending node (°)
   peri: argument of perihelion (°)
   M0: mean anomaly at the J2000.0 epoch (°) → real positions for any date */
const PLANETS = [
  { name: 'Mercury', radius: 0.5,  a: 12, e: 0.2056, inc: 7.00,  node: 48.3,  peri: 29.1,  M0: 174.85, periodDays: 88,     rotationDays: 58.6,  tilt: 0.03,
    color: '#8a8580', banded: false, diameter: '4,879 km', moons: 0,   distText: '0.39 AU · 58 M km',  tiltText: '0.03°',
    desc: 'The smallest planet and the closest to the Sun. Its cratered surface endures temperatures from -180 °C to 430 °C.' },
  { name: 'Venus',   radius: 0.95, a: 17, e: 0.0068, inc: 3.39,  node: 76.7,  peri: 54.9,  M0: 50.38, periodDays: 224.7,  rotationDays: -243,  tilt: 177.4,
    color: '#d7b46a', banded: true,  diameter: '12,104 km', moons: 0,  distText: '0.72 AU · 108 M km', tiltText: '177.4°',
    desc: 'The hottest planet (465 °C) due to a runaway greenhouse effect. It rotates backwards, extremely slowly.' },
  { name: 'Earth',   radius: 1.0,  a: 23, e: 0.0167, inc: 0.00,  node: 0.0,   peri: 102.9, M0: 357.56, periodDays: 365.25, rotationDays: 1,     tilt: 23.4,
    color: '#2e6fb5', banded: false, diameter: '12,742 km', moons: 1,  distText: '1.00 AU · 150 M km', tiltText: '23.4°',
    desc: 'Our home: the only known world with liquid water oceans on its surface — and with life.' },
  { name: 'Mars',    radius: 0.7,  a: 30, e: 0.0934, inc: 1.85,  node: 49.6,  peri: 286.5, M0: 19.35, periodDays: 687,    rotationDays: 1.03,  tilt: 25.2,
    color: '#b5533c', banded: false, diameter: '6,779 km', moons: 2,   distText: '1.52 AU · 228 M km', tiltText: '25.2°',
    desc: 'The red planet, home to Olympus Mons, the tallest volcano in the Solar System.' },
  { name: 'Jupiter', radius: 2.6,  a: 42, e: 0.0489, inc: 1.30,  node: 100.5, peri: 273.9, M0: 19.95, periodDays: 4333,   rotationDays: 0.41,  tilt: 3.1, rings: { inner: 1.5, outer: 1.95, rgb: '170,150,130', style: 'faint', text: 'Faint dust ring system' },
    color: '#c9a06e', banded: true,  diameter: '139,820 km', moons: 95, distText: '5.20 AU · 778 M km', tiltText: '3.1°',
    desc: 'The largest planet: a gas giant with more mass than all the others combined, home to the Great Red Spot.' },
  { name: 'Saturn',  radius: 2.2,  a: 56, e: 0.0565, inc: 2.49,  node: 113.7, peri: 339.4, M0: 316.85, periodDays: 10759,  rotationDays: 0.45,  tilt: 26.7, rings: { inner: 1.4, outer: 2.3, rgb: '214,192,152', style: 'saturn', text: 'Bright icy rings with the Cassini division' },
    color: '#d8c092', banded: true,  diameter: '116,460 km', moons: 146, distText: '9.58 AU · 1,430 M km', tiltText: '26.7°',
    desc: 'Famous for its magnificent system of icy rings, the most visible in the Solar System.' },
  { name: 'Uranus',  radius: 1.6,  a: 70, e: 0.0472, inc: 0.77,  node: 74.0,  peri: 97.0,  M0: 142.24, periodDays: 30687,  rotationDays: -0.72, tilt: 97.8, rings: { inner: 1.6, outer: 2.05, rgb: '150,172,182', style: 'thin', text: '13 narrow, dark rings' },
    color: '#7fd4d8', banded: true,  diameter: '50,724 km', moons: 28,  distText: '19.2 AU · 2,870 M km', tiltText: '97.8°',
    desc: 'An ice giant tipped on its side: it rotates almost perpendicular to its orbital plane.' },
  { name: 'Neptune', radius: 1.55, a: 84, e: 0.0086, inc: 1.77,  node: 131.8, peri: 273.2, M0: 259.88, periodDays: 60190,  rotationDays: 0.67,  tilt: 28.3, rings: { inner: 1.6, outer: 2.3, rgb: '130,152,205', style: 'faint', text: 'Faint rings with arclumps' },
    color: '#3a66c9', banded: true,  diameter: '49,244 km', moons: 16,  distText: '30.1 AU · 4,500 M km', tiltText: '28.3°',
    desc: 'The most distant planet, with the fastest winds in the Solar System (up to 2,100 km/h).' }
];

/* ---------- Dwarf planets (hidden by default) ---------- */
const DWARFS = [
  { name: 'Ceres', radius: 0.3, a: 37,  e: 0.0758, inc: 10.59, node: 80.3,  peri: 73.6,  M0: 158.0, periodDays: 1680,   rotationDays: 0.38, tilt: 4,
    color: '#8d8d8d', banded: false, dwarf: true, diameter: '939 km', moons: 0, distText: '2.77 AU · 413 M km', tiltText: '4°',
    desc: 'The largest object in the asteroid belt and the only dwarf planet of the inner Solar System.' },
  { name: 'Pluto', radius: 0.35, a: 96, e: 0.2488, inc: 17.16, node: 110.3, peri: 113.8, M0: 15.9, periodDays: 90560,  rotationDays: 6.39, tilt: 122.5,
    color: '#cbb29a', banded: false, dwarf: true, diameter: '2,377 km', moons: 5, distText: '39.5 AU · 5,900 M km', tiltText: '122.5°',
    desc: 'The most famous dwarf planet. Its highly eccentric, steeply tilted orbit takes it inside Neptune\u2019s path near perihelion.' },
  { name: 'Haumea', radius: 0.3, a: 104, e: 0.1913, inc: 28.19, node: 121.9, peri: 272.2, M0: 236.0, periodDays: 103910, rotationDays: 0.16, tilt: 0,
    color: '#d9d9e3', banded: false, dwarf: true, diameter: '1,630 km', moons: 2, distText: '43.3 AU · 6,450 M km', tiltText: '—',
    desc: 'An egg-shaped icy world that spins once every 3.9 hours — the fastest rotator known.' },
  { name: 'Makemake', radius: 0.3, a: 108, e: 0.1590, inc: 29.0, node: 79.3, peri: 116.6, M0: 14.5, periodDays: 111950, rotationDays: 7.8,  tilt: 0,
    color: '#c58e74', banded: false, dwarf: true, diameter: '1,430 km', moons: 1, distText: '45.4 AU · 6,800 M km', tiltText: '—',
    desc: 'A reddish, icy dwarf planet of the scattered disc, the second brightest after Pluto.' },
  { name: 'Eris', radius: 0.35, a: 122, e: 0.4374, inc: 44.04, node: 122.2, peri: 149.1, M0: 235.0, periodDays: 204200, rotationDays: 1.08, tilt: 0,
    color: '#d0d0d0', banded: false, dwarf: true, diameter: '2,376 km', moons: 1, distText: '67.8 AU · 10,200 M km', tiltText: '—',
    desc: 'The most massive dwarf planet known — heavier than Pluto — on a steeply inclined, eccentric orbit far beyond Neptune.' }
];

const SUN_INFO = {
  name: 'Sun', diameter: '1,392,700 km', distText: '—', periodDays: null,
  rotationDays: 25.4, tiltText: '7.25°',
  desc: 'The star at the heart of the system: a ball of hot plasma that contains 99.8% of the Solar System\u2019s mass. Dark sunspots drift across its surface as it turns.'
};

/* Precompute orbital element angles in radians */
[...PLANETS, ...DWARFS].forEach(p => {
  p.incRad = THREE.MathUtils.degToRad(p.inc);
  p.nodeRad = THREE.MathUtils.degToRad(p.node);
  p.periRad = THREE.MathUtils.degToRad(p.peri);
  p.M0Rad = THREE.MathUtils.degToRad(p.M0);
});

/* ---------- Keplerian orbit math ---------- */
/* Solve Kepler's equation  E - e·sin(E) = M  (Newton–Raphson) */
function solveKepler(M, e) {
  let E = M;
  for (let k = 0; k < 8; k++) {
    E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  }
  return E;
}

/* Position on the ellipse for eccentric anomaly E, Sun at the focus.
   Inclined and oriented by node/perihelion; ecliptic = XZ plane. */
function ellipsePoint(p, E, out) {
  const e = p.e;
  const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2),
                            Math.sqrt(1 - e) * Math.cos(E / 2));
  const r = p.a * (1 - e * Math.cos(E));
  const u = p.periRad + nu;
  const cosU = Math.cos(u), sinU = Math.sin(u);
  const cosO = Math.cos(p.nodeRad), sinO = Math.sin(p.nodeRad);
  const cosI = Math.cos(p.incRad), sinI = Math.sin(p.incRad);
  out.set(
    r * (cosO * cosU - sinO * sinU * cosI),
    r * sinU * sinI,
    r * (sinO * cosU + cosO * sinU * cosI)
  );
}

/* ---------- Procedural textures (no external files) ---------- */
function makeCanvasTexture(draw, width = 256, height = 128) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  draw(c.getContext('2d'), width, height);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function planetTexture(p) {
  return makeCanvasTexture((g, w, h) => {
    g.fillStyle = p.color;
    g.fillRect(0, 0, w, h);
    if (p.name === 'Earth') {
      g.fillStyle = '#1d4f9e';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2f7d3a';
      for (let i = 0; i < 28; i++) {
        g.beginPath();
        g.ellipse(Math.random() * w, 15 + Math.random() * (h - 30),
          8 + Math.random() * 22, 4 + Math.random() * 9, Math.random() * Math.PI, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = 'rgba(255,255,255,0.45)';
      for (let i = 0; i < 40; i++) {
        g.beginPath();
        g.ellipse(Math.random() * w, Math.random() * h,
          6 + Math.random() * 16, 2 + Math.random() * 3, 0, 0, Math.PI * 2);
        g.fill();
      }
    } else if (p.banded) {
      for (let i = 0; i < 14; i++) {
        g.fillStyle = i % 2 ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.10)';
        g.fillRect(0, Math.random() * h, w, 3 + Math.random() * 9);
      }
      if (p.name === 'Jupiter') {
        /* Great Red Spot: an anticyclonic storm at ~22° S. Baked into the
           texture, so it rotates with the planet (0.41-day day). */
        const sx = w * 0.30, sy = h * 0.62;   /* southern hemisphere */
        const rx = w * 0.045, ry = h * 0.060;
        g.fillStyle = 'rgba(216,140,95,0.45)';  /* warm halo */
        g.beginPath();
        g.ellipse(sx, sy, rx * 1.55, ry * 1.55, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = 'rgba(182,58,38,0.95)';   /* saturated red body */
        g.beginPath();
        g.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = 'rgba(122,28,22,0.95)';   /* dark core */
        g.beginPath();
        g.ellipse(sx, sy, rx * 0.5, ry * 0.5, 0, 0, Math.PI * 2);
        g.fill();
      }
    } else {
      for (let i = 0; i < 1200; i++) {
        g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.08)';
        g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3);
      }
    }
  });
}

function ringTexture(style, rgb) {
  return makeCanvasTexture((g, w, h) => {
    for (let x = 0; x < w; x++) {
      const t = x / w;
      let alpha;
      if (style === 'saturn') {
        alpha = 0.35 + 0.28 * Math.sin(t * 60) * Math.sin(t * 13);
        if (t > 0.6 && t < 0.7) alpha *= 0.15; /* Cassini division */
      } else if (style === 'thin') {
        alpha = Math.sin(t * 42) > 0.45 ? 0.45 : 0.04; /* narrow dark bands (Uranus) */
      } else {
        alpha = 0.09 + 0.05 * Math.sin(t * 25) + 0.03 * Math.sin(t * 7); /* faint dust */
      }
      g.fillStyle = 'rgba(' + rgb + ', ' + Math.max(alpha, 0.02) + ')';
      g.fillRect(x, 0, 1, h);
    }
  }, 256, 4);
}

/* ---------- Sun and its glow ---------- */
const sunTexture = makeCanvasTexture((g, w, h) => {
  g.fillStyle = '#ffcf3d';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(255,110,0,0.25)' : 'rgba(255,255,190,0.25)';
    g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 2 + Math.random() * 4);
  }
  /* Sunspots: dark groups (umbra + penumbra) in the activity belts, ±30° latitude */
  const drawSpot = (x, y, r) => {
    g.fillStyle = 'rgba(150, 75, 20, 0.55)';
    g.beginPath(); g.ellipse(x, y, r * 1.6, r * 1.1, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(40, 18, 4, 0.92)';
    g.beginPath(); g.ellipse(x, y, r, r * 0.7, 0, 0, Math.PI * 2); g.fill();
  };
  const groups = 5 + Math.floor(Math.random() * 3);
  for (let s = 0; s < groups; s++) {
    const cy = h / 2 - ((Math.random() * 2 - 1) * 30 / 90) * h;
    const cx = Math.random() * w;
    const n = 2 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) {
      const x = cx + (Math.random() - 0.5) * 30;
      const y = cy + (Math.random() - 0.5) * 9;
      const r = 1 + Math.random() * 1.8;
      drawSpot(x, y, r);
      if (x < 40) drawSpot(x + w, y, r);   /* wrap across the texture seam */
      if (x > w - 40) drawSpot(x - w, y, r);
    }
  }
});
const sun = new THREE.Mesh(
  new THREE.SphereGeometry(5, 48, 48),
  new THREE.MeshBasicMaterial({ map: sunTexture })
);
sun.userData.info = SUN_INFO;
scene.add(sun);

const glowTexture = makeCanvasTexture((g, w, h) => {
  const grad = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  grad.addColorStop(0, 'rgba(255,220,140,0.9)');
  grad.addColorStop(0.35, 'rgba(255,160,50,0.35)');
  grad.addColorStop(1, 'rgba(255,120,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
}, 128, 128);
const glow = new THREE.Sprite(new THREE.SpriteMaterial({
  map: glowTexture, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true
}));
glow.scale.set(24, 24, 1);
scene.add(glow);

/* ---------- Lighting ---------- */
scene.add(new THREE.AmbientLight(0xffffff, 0.25));
const sunLight = new THREE.PointLight(0xffffff, 1.5, 0);
scene.add(sunLight);

/* ---------- Starfield ---------- */
const STAR_COUNT = 2500;
const starPositions = new Float32Array(STAR_COUNT * 3);
for (let i = 0; i < STAR_COUNT; i++) {
  const r = 700 + Math.random() * 500;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  starPositions[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
  starPositions[i * 3 + 1] = r * Math.cos(phi);
  starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
}
const starGeometry = new THREE.BufferGeometry();
starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
scene.add(new THREE.Points(starGeometry, new THREE.PointsMaterial({
  color: 0xffffff, size: 1.5, sizeAttenuation: false, transparent: true, opacity: 0.8
})));

/* ---------- Labels ---------- */
function makeLabel(text, scaleW, scaleH) {
  const tex = makeCanvasTexture((g, w, h) => {
    g.font = '600 30px "Segoe UI", sans-serif';
    g.textAlign = 'center';
    g.fillStyle = 'rgba(255,255,255,0.92)';
    g.shadowColor = 'rgba(0,0,0,0.8)';
    g.shadowBlur = 6;
    g.fillText(text, w / 2, 42);
  }, 256, 64);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sprite.scale.set(scaleW || 9, scaleH || 2.25, 1);
  return sprite;
}

/* ---------- Build planets and dwarf planets ---------- */
const orbitMaterial = new THREE.LineBasicMaterial({ color: 0x46587e, transparent: true, opacity: 0.45 });
const orbitLines = [];
const dwarfOrbitLines = [];
const labelSprites = [];
const moonLabelSprites = [];
const selectable = [sun];

function buildBody(p, angle0) {
  const holder = new THREE.Group();
  scene.add(holder);

  /* Tilt group: applies the axial tilt; the mesh spins inside it */
  const tiltGroup = new THREE.Group();
  tiltGroup.rotation.z = THREE.MathUtils.degToRad(p.tilt);
  holder.add(tiltGroup);

  const segments = p.dwarf ? 20 : 32;
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(p.radius, segments, segments),
    new THREE.MeshStandardMaterial({ map: planetTexture(p), roughness: 1, metalness: 0 })
  );
  mesh.userData.info = p;
  tiltGroup.add(mesh);
  selectable.push(mesh);

  if (p.rings) {
    const inner = p.radius * p.rings.inner;
    const outer = p.radius * p.rings.outer;
    const geo = new THREE.RingGeometry(inner, outer, 64);
    /* Remap UVs so the band texture runs radially across the ring */
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const v = new THREE.Vector3();
    for (let j = 0; j < pos.count; j++) {
      v.fromBufferAttribute(pos, j);
      uv.setXY(j, (v.length() - inner) / (outer - inner), 0.5);
    }
    const ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      map: ringTexture(p.rings.style, p.rings.rgb), side: THREE.DoubleSide, transparent: true, depthWrite: false
    }));
    ring.rotation.x = Math.PI / 2;
    tiltGroup.add(ring);
  }

  const label = makeLabel(p.name);
  label.position.y = p.radius + 1.7;
  holder.add(label);
  labelSprites.push(label);

  /* Orbit path: the real 3D ellipse, sampled over the eccentric anomaly */
  const points = [];
  const tmp = new THREE.Vector3();
  for (let j = 0; j <= 180; j++) {
    ellipsePoint(p, (j / 180) * Math.PI * 2, tmp);
    points.push(tmp.clone());
  }
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), orbitMaterial);
  scene.add(line);

  return { data: p, holder, mesh, angle0, line };
}

const planetObjects = PLANETS.map((p, i) => {
  const o = buildBody(p, i * 1.9);
  orbitLines.push(o.line);
  return o;
});
const dwarfObjects = DWARFS.map((p, i) => {
  const o = buildBody(p, i * 2.6);
  dwarfOrbitLines.push(o.line);
  return o;
});

/* ---------- Asteroid belt (between Mars and Jupiter) ---------- */
const BELT_COUNT = 1200;
const beltData = [];
for (let i = 0; i < BELT_COUNT; i++) {
  const r = 33.5 + Math.random() * 6;
  const s = 0.06 + Math.random() * 0.08;
  beltData.push({
    r,
    angle0: Math.random() * Math.PI * 2,
    /* Kepler's third law, relative to Earth (23 units = 1 AU) */
    omega: (Math.PI * 2) / (365.25 * Math.pow(r / 23, 1.5)),
    y: (Math.random() - 0.5) * 1.2,
    /* Rounded-rock look: random size, slight squash, random spin */
    sx: s * (0.75 + Math.random() * 0.5),
    sy: s * (0.85 + Math.random() * 0.3),
    sz: s * (0.75 + Math.random() * 0.5),
    rotX: Math.random() * Math.PI * 2,
    rotY: Math.random() * Math.PI * 2,
    rotZ: Math.random() * Math.PI * 2
  });
}
/* Rounded, faceted rocks drawn as one instanced mesh (single draw call) */
const beltGeometry = new THREE.IcosahedronGeometry(1, 1);
const belt = new THREE.InstancedMesh(
  beltGeometry,
  new THREE.MeshStandardMaterial({ color: 0x9c8f7f, roughness: 1, metalness: 0 }),
  BELT_COUNT
);
belt.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
belt.frustumCulled = false; /* instances span the whole belt, not the base geometry */
scene.add(belt);

/* Scratch objects for building the per-instance matrices */
const beltPos = new THREE.Vector3();
const beltQuat = new THREE.Quaternion();
const beltEuler = new THREE.Euler();
const beltScale = new THREE.Vector3();
const beltMatrix = new THREE.Matrix4();

/* ---------- Major moons of the planets ---------- */
/* dist/periods are compressed for the view but keep the real ordering;
   Triton is retrograde. Each moon rides its own pivot so it can have a
   different angular speed. */
const MOON_DATA = {
  Earth:   [{ name: 'Moon', radius: 0.27, dist: 2.3, periodDays: 27.3, color: '#9a9a9a' }],
  Mars:    [
    { name: 'Phobos', radius: 0.05, dist: 1.3, periodDays: 0.32, color: '#8a7a6a' },
    { name: 'Deimos', radius: 0.04, dist: 1.9, periodDays: 1.26, color: '#9a8a7a' }
  ],
  Jupiter: [
    { name: 'Io', radius: 0.12, dist: 5.4, periodDays: 1.77, color: '#d8b06a' },
    { name: 'Europa', radius: 0.10, dist: 6.0, periodDays: 3.55, color: '#c9bba8' },
    { name: 'Ganymede', radius: 0.15, dist: 6.7, periodDays: 7.15, color: '#a89880' },
    { name: 'Callisto', radius: 0.14, dist: 7.5, periodDays: 16.7, color: '#8a7f70' }
  ],
  Saturn:  [{ name: 'Titan', radius: 0.17, dist: 6.6, periodDays: 15.9, color: '#d0a050' }],
  Uranus:  [
    { name: 'Miranda', radius: 0.06, dist: 4.0, periodDays: 1.41, color: '#9aa5b0' },
    { name: 'Ariel', radius: 0.08, dist: 4.5, periodDays: 2.52, color: '#aab5c0' },
    { name: 'Umbriel', radius: 0.08, dist: 5.0, periodDays: 4.14, color: '#8a95a0' },
    { name: 'Titania', radius: 0.09, dist: 5.6, periodDays: 8.71, color: '#a0aab5' },
    { name: 'Oberon', radius: 0.09, dist: 6.2, periodDays: 13.46, color: '#9aa5b0' }
  ],
  Neptune: [{ name: 'Triton', radius: 0.15, dist: 4.4, periodDays: 5.88, color: '#b0c0d0', retro: true }],
  Pluto:   [{ name: 'Charon', radius: 0.18, dist: 1.7, periodDays: 6.39, color: '#9a9088' }]
};

const allBodies = planetObjects.concat(dwarfObjects); /* Pluto lives in DWARFS */
const moonPivots = [];
for (const name in MOON_DATA) {
  const parent = allBodies.find(o => o.data.name === name);
  if (!parent) continue;
  MOON_DATA[name].forEach((m, i) => {
    const pivot = new THREE.Group();
    parent.holder.add(pivot); /* orbits with the planet; hidden with it too */
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(m.radius, 16, 16),
      new THREE.MeshStandardMaterial({
        map: planetTexture({ name: m.name, color: m.color, banded: false }), roughness: 1
      })
    );
    mesh.position.x = m.dist;
    pivot.add(mesh);
    /* Smaller label than the planets'; hidden until the box is ticked */
    const label = makeLabel(m.name, 4, 1);
    label.position.y = m.radius + 0.5;
    label.visible = false;
    mesh.add(label);
    moonLabelSprites.push(label);
    moonPivots.push({ pivot, periodDays: m.periodDays, angle0: i * 1.3, retro: !!m.retro });
  });
}

/* ---------- UI elements ---------- */
const timeEl = document.getElementById('time');
const speedSlider = document.getElementById('speed');
const speedValueEl = document.getElementById('speed-value');
const pauseBtn = document.getElementById('pause');
const infoEl = document.getElementById('info');
const infoContentEl = document.getElementById('info-content');

let paused = false;
const clock = new THREE.Clock();

/* Real-time anchor: J2000.0 epoch. simDays = days since J2000, so the
   planets sit at their real orbital positions for the current date. */
const EPOCH_MS = Date.UTC(2000, 0, 1, 12, 0, 0);
const MS_PER_DAY = 86400000;
const daysSinceEpoch = ms => (ms - EPOCH_MS) / MS_PER_DAY;

let simDays = daysSinceEpoch(Date.now()); /* start at the current real time */
/* Discrete speed presets (simulated seconds per real second): 1 hour/s
   (initial), 1 day/s, 7 days/s, 30 days/s, 1 year/s. The slider selects
   one of these five steps. */
const SPEED_STEPS = [
  { ts: 3600,     label: '1 hour/s' },
  { ts: 86400,    label: '1 day/s' },
  { ts: 604800,   label: '7 days/s' },
  { ts: 2592000,  label: '30 days/s' },
  { ts: 31557600, label: '1 year/s' }
];
let timeScale = SPEED_STEPS[0].ts;  /* start at 1 hour/s */

speedSlider.addEventListener('input', () => {
  const step = SPEED_STEPS[parseInt(speedSlider.value, 10)];
  timeScale = step.ts;
  speedValueEl.textContent = step.label;
});

pauseBtn.addEventListener('click', () => {
  paused = !paused;
  pauseBtn.innerHTML = paused ? '&#9654; Resume' : '&#10531; Pause';
});
document.getElementById('now').addEventListener('click', () => {
  simDays = daysSinceEpoch(Date.now()); /* re-sync to the real current time */
});
document.getElementById('home').addEventListener('click', flyHome);

let showOrbits = true;
let showDwarfs = true;

function applyVisibility() {
  orbitLines.forEach(l => { l.visible = showOrbits; });
  dwarfOrbitLines.forEach(l => { l.visible = showOrbits && showDwarfs; });
  dwarfObjects.forEach(o => { o.holder.visible = showDwarfs; });
}

document.getElementById('orbits').addEventListener('change', e => {
  showOrbits = e.target.checked;
  applyVisibility();
});
document.getElementById('labels').addEventListener('change', e => {
  labelSprites.forEach(s => { s.visible = e.target.checked; });
});
document.getElementById('moon-labels').addEventListener('change', e => {
  moonLabelSprites.forEach(s => { s.visible = e.target.checked; });
});
document.getElementById('belt').addEventListener('change', e => {
  belt.visible = e.target.checked;
});
document.getElementById('dwarfs').addEventListener('change', e => {
  showDwarfs = e.target.checked;
  applyVisibility();
});
document.getElementById('info-close').addEventListener('click', () => infoEl.classList.add('hidden'));
applyVisibility();

/* ---------- Click a body: data panel + zoom-in & follow ---------- */
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downAt = null;

let focusMesh = null;   /* body the camera stays centred on (null = free camera) */
let flight = null;      /* in-progress fly-to animation */
const FOCUS_FLIGHT_MS = 1400;
const focusPos = new THREE.Vector3();
const focusEnd = new THREE.Vector3();

function bodyVisible(obj) {
  for (let o = obj; o; o = o.parent) { if (!o.visible) return false; }
  return true;
}

function startFocus(mesh) {
  mesh.getWorldPosition(focusPos);
  const dir = camera.position.clone().sub(focusPos);
  if (dir.lengthSq() < 1e-6) dir.set(0, 0.35, 1);
  dir.normalize();
  const radius = mesh.geometry.parameters.radius || 1;
  flight = {
    mesh,
    fromCam: camera.position.clone(),
    fromTarget: controls.target.clone(),
    dir,
    dist: Math.max(radius * 5.5, 3),
    start: performance.now()
  };
  focusMesh = null;
  controls.enabled = false; /* no fighting with drag/wheel during the flight */
}

function releaseFocus() {
  focusMesh = null;
  flight = null;
  controls.enabled = true;
}

/* Initial overview camera position — captured before any focus/flight moves it */
const HOME_CAM = camera.position.clone();
const HOME_TARGET = controls.target.clone();

/* Fly the camera back to the initial overview position (release any focus) */
function flyHome() {
  infoEl.classList.add('hidden');
  focusMesh = null;
  flight = {
    home: true,
    fromCam: camera.position.clone(),
    fromTarget: controls.target.clone(),
    start: performance.now()
  };
  controls.enabled = false;
}

canvas.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
canvas.addEventListener('click', e => {
  if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  /* Ignore hidden bodies (e.g. dwarf planets while the toggle is off) */
  const hits = raycaster.intersectObjects(selectable, false).filter(h => bodyVisible(h.object));
  if (hits.length > 0) {
    showInfo(hits[0].object.userData.info);
    startFocus(hits[0].object);
  } else {
    infoEl.classList.add('hidden');
    releaseFocus();
  }
});

function showInfo(p) {
  const period = p.periodDays == null ? '—' : p.periodDays.toLocaleString() + ' days';
  const rot = p.rotationDays == null ? '—'
    : Math.abs(p.rotationDays) + ' days' + (p.rotationDays < 0 ? ' (retrograde)' : '');
  const ecc = p.e == null ? '—' : p.e.toFixed(3);
  const inc = p.inc == null ? '—' : p.inc.toFixed(1) + '°';
  const moons = p.moons == null ? '—' : p.moons;
  infoContentEl.innerHTML =
    '<h2>' + p.name + '</h2><p>' + p.desc + '</p><ul>' +
    '<li><span>Diameter</span><b>' + p.diameter + '</b></li>' +
    '<li><span>Distance from Sun</span><b>' + p.distText + '</b></li>' +
    '<li><span>Eccentricity</span><b>' + ecc + '</b></li>' +
    '<li><span>Inclination</span><b>' + inc + '</b></li>' +
    '<li><span>Orbital period</span><b>' + period + '</b></li>' +
    '<li><span>Day length</span><b>' + rot + '</b></li>' +
    '<li><span>Axial tilt</span><b>' + p.tiltText + '</b></li>' +
    '<li><span>Moons</span><b>' + moons + '</b></li>' +
    (p.rings ? '<li><span>Rings</span><b>' + p.rings.text + '</b></li>' : '') +
    '</ul>';
  infoEl.classList.remove('hidden');
}

/* ---------- Main loop ---------- */
function placeBody(o) {
  const p = o.data;
  const M = (p.M0Rad + (Math.PI * 2 / p.periodDays) * simDays) % (Math.PI * 2);
  const E = solveKepler(M, p.e);
  ellipsePoint(p, E, o.holder.position);
  o.mesh.rotation.y = (simDays / p.rotationDays) * Math.PI * 2;
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);
  if (!paused) simDays += (timeScale / 86400) * dt;

  planetObjects.forEach(placeBody);
  dwarfObjects.forEach(placeBody);

  if (belt.visible) {
    for (let i = 0; i < BELT_COUNT; i++) {
      const b = beltData[i];
      const a = b.angle0 + b.omega * simDays;
      beltPos.set(Math.cos(a) * b.r, b.y, Math.sin(a) * b.r);
      beltEuler.set(b.rotX, b.rotY, b.rotZ);
      beltQuat.setFromEuler(beltEuler);
      beltScale.set(b.sx, b.sy, b.sz);
      beltMatrix.compose(beltPos, beltQuat, beltScale);
      belt.setMatrixAt(i, beltMatrix);
    }
    belt.instanceMatrix.needsUpdate = true;
  }

  moonPivots.forEach(m => {
    m.pivot.rotation.y = m.angle0 + (m.retro ? -1 : 1) * (simDays / m.periodDays) * Math.PI * 2;
  });
  sun.rotation.y = (simDays / 25.4) * Math.PI * 2;

  /* Camera focus: fly to the clicked body, then follow it as it moves */
  const focused = flight ? flight.mesh : focusMesh;
  if (focused && !bodyVisible(focused)) {
    releaseFocus();
    infoEl.classList.add('hidden');
  }
  if (flight) {
    const t = Math.min((performance.now() - flight.start) / FOCUS_FLIGHT_MS, 1);
    const k = t * t * t * (t * (t * 6 - 15) + 10); /* smootherstep easing */
    if (flight.home) {
      camera.position.lerpVectors(flight.fromCam, HOME_CAM, k);
      controls.target.lerpVectors(flight.fromTarget, HOME_TARGET, k);
    } else {
      flight.mesh.getWorldPosition(focusPos);
      focusEnd.copy(flight.dir).multiplyScalar(flight.dist).add(focusPos);
      camera.position.lerpVectors(flight.fromCam, focusEnd, k);
      controls.target.lerpVectors(flight.fromTarget, focusPos, k);
    }
    if (t >= 1) { focusMesh = flight.mesh || null; flight = null; controls.enabled = true; }
  } else if (focusMesh) {
    /* Follow mode: move camera and target together so the body stays centred */
    focusMesh.getWorldPosition(focusPos);
    focusPos.sub(controls.target);
    controls.target.add(focusPos);
    camera.position.add(focusPos);
  }

  controls.update();
  renderer.render(scene, camera);

  const d = new Date(EPOCH_MS + simDays * MS_PER_DAY);
  let dateText;
  try { dateText = d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC'; }
  catch (e) { dateText = 'Year ' + (2000 + Math.floor(simDays / 365.25)); }
  timeEl.textContent = dateText;
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});