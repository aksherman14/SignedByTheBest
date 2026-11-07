// 3D hero: a holographic dot-globe with letters flying between football
// cities and the USA, plus orbiting sticker cards. Built on three.js.
import * as THREE from 'three';

const CITIES: [number, number][] = [
  [40.42, -3.70], [41.39, 2.17], [51.51, -0.13], [53.48, -2.24], [48.14, 11.58],
  [48.86, 2.35], [45.46, 9.19], [45.07, 7.69], [38.72, -9.14], [52.37, 4.90],
  [-34.60, -58.38], [-23.55, -46.63], [-22.91, -43.17], [24.71, 46.68], [41.01, 28.98],
  [35.68, 139.69], [37.57, 126.98], [19.43, -99.13], [30.04, 31.24], [33.57, -7.59],
  [-33.87, 151.21], [-26.20, 28.05], [55.76, 37.62], [50.85, 4.35], [43.30, 5.37],
];
const HOME: [number, number] = [39.5, -98.35]; // geographic center of the USA

const R = 1;
function ll(lat: number, lon: number, r = R) {
  const phi = (90 - lat) * (Math.PI / 180), th = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
}

function footballSeams(r: number) {
  const p = (1 + Math.sqrt(5)) / 2;
  const V = [[-1, p, 0], [1, p, 0], [-1, -p, 0], [1, -p, 0], [0, -1, p], [0, 1, p], [0, -1, -p], [0, 1, -p], [p, 0, -1], [p, 0, 1], [-p, 0, -1], [-p, 0, 1]]
    .map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const adj = (a: number, b: number) => Math.abs(V[a].distanceTo(V[b]) - 2) < 1e-3;
  const cut = (a: number, b: number) => V[a].clone().lerp(V[b], 1 / 3);
  const arc = (a: THREE.Vector3, b: THREE.Vector3, out: number[]) => {
    for (let i = 0; i < 10; i++) {
      const s = a.clone().lerp(b, i / 10).normalize().multiplyScalar(r);
      const e = a.clone().lerp(b, (i + 1) / 10).normalize().multiplyScalar(r);
      out.push(s.x, s.y, s.z, e.x, e.y, e.z);
    }
  };
  const pent: number[] = [], hex: number[] = [];
  for (let v = 0; v < 12; v++) {
    const nb = [...Array(12).keys()].filter((n) => n !== v && adj(v, n));
    for (let i = 0; i < nb.length; i++) for (let j = i + 1; j < nb.length; j++) {
      if (adj(nb[i], nb[j])) arc(cut(v, nb[i]), cut(v, nb[j]), pent);
    }
    for (const n of nb) if (n > v) arc(cut(v, n), cut(n, v), hex);
  }
  const g = new THREE.Group();
  const seg = (pts: number[], color: number, opacity: number) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
  };
  g.add(seg(pent, 0xffffff, 0.35), seg(hex, 0x3df5ff, 0.16));
  return g;
}

export function mountGlobe(host: HTMLElement) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    host.classList.add('no-webgl');
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0.2, 4.4);

  const world = new THREE.Group();
  world.rotation.x = 0.35;
  scene.add(world);

  // Dot sphere (fibonacci distribution)
  const N = 2600, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, rad = Math.sqrt(1 - y * y), th = i * 2.399963;
    pos.set([Math.cos(th) * rad, y, Math.sin(th) * rad], i * 3);
  }
  const dotsGeo = new THREE.BufferGeometry();
  dotsGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  world.add(new THREE.Points(dotsGeo, new THREE.PointsMaterial({ color: 0x6f8cff, size: 0.012, transparent: true, opacity: 0.75 })));

  // Inner core + wire shell
  world.add(new THREE.Mesh(new THREE.SphereGeometry(R * 0.985, 48, 48),
    new THREE.MeshBasicMaterial({ color: 0x070a1c, transparent: true, opacity: 0.85 })));
  // Football panel seams (truncated icosahedron projected onto the sphere)
  world.add(footballSeams(R * 1.004));

  // Atmosphere glow (fresnel)
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.18, 64, 64),
    new THREE.ShaderMaterial({
      transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false,
      vertexShader: `varying vec3 vN; void main(){ vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `varying vec3 vN; void main(){ float i = pow(0.72 - dot(vN, vec3(0,0,1.0)), 3.0); gl_FragColor = vec4(0.24,0.6,1.0,1.0)*i*1.6; }`,
    }),
  );
  scene.add(atmo);

  // Home beacon
  const home = ll(...HOME);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 16), new THREE.MeshBasicMaterial({ color: 0xffcf4a }));
  beacon.position.copy(home);
  world.add(beacon);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.04, 0.05, 32), new THREE.MeshBasicMaterial({ color: 0xffcf4a, side: THREE.DoubleSide, transparent: true }));
  ring.position.copy(home.clone().multiplyScalar(1.001));
  ring.lookAt(home.clone().multiplyScalar(2));
  world.add(ring);

  // Arcs + flying letters
  type Flight = { curve: THREE.QuadraticBezierCurve3; mover: THREE.Mesh; t: number; speed: number; inbound: boolean };
  const flights: Flight[] = [];
  const palette = [0x3df5ff, 0x8b5cff, 0xff4fd8, 0xffcf4a];
  CITIES.forEach(([lat, lon], i) => {
    const a = ll(lat, lon), b = home;
    const mid = a.clone().add(b).multiplyScalar(0.5);
    mid.normalize().multiplyScalar(R + a.distanceTo(b) * 0.55);
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const color = palette[i % palette.length];
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(curve.getPoints(64)),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.28 }),
    );
    world.add(line);
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), new THREE.MeshBasicMaterial({ color }));
    pin.position.copy(a);
    world.add(pin);
    const mover = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.034, 0.004), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    world.add(mover);
    flights.push({ curve, mover, t: Math.random(), speed: 0.0018 + Math.random() * 0.0025, inbound: i % 3 !== 0 });
  });

  // Orbiting holo sticker cards
  const cards: THREE.Mesh[] = [];
  const cardMat = (hue: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(hue, 0.9, 0.6), transparent: true, opacity: 0.22, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.3), cardMat(0.5 + i * 0.08));
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(card.geometry), new THREE.LineBasicMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.8 }));
    card.add(edge);
    g.add(card);
    card.position.set(1.65, 0, 0);
    g.rotation.set(Math.random() * 0.8 - 0.4, (i / 6) * Math.PI * 2, Math.random() * 0.6 - 0.3);
    scene.add(g);
    cards.push(card);
    (card as any).spin = 0.004 + Math.random() * 0.004;
    (g as any).orbit = 0.0012 + Math.random() * 0.001;
  }

  // Interaction: drag to spin, gentle parallax
  let drag = false, lx = 0, vel = 0.0016, targetTiltX = 0.35;
  renderer.domElement.addEventListener('pointerdown', (e) => { drag = true; lx = e.clientX; });
  addEventListener('pointerup', () => (drag = false));
  addEventListener('pointermove', (e) => {
    if (drag) { vel = (e.clientX - lx) * 0.0006; world.rotation.y += (e.clientX - lx) * 0.006; lx = e.clientX; }
    targetTiltX = 0.35 + ((e.clientY / innerHeight) - 0.5) * 0.25;
  });

  const resize = () => {
    const { width, height } = host.getBoundingClientRect();
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(host);
  resize();

  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(host);

  const clock = new THREE.Clock();
  const loop = () => {
    requestAnimationFrame(loop);
    if (!visible) return;
    const t = clock.getElapsedTime();
    if (!drag) { world.rotation.y += reduce ? 0 : vel; vel += (0.0016 - vel) * 0.02; }
    world.rotation.x += (targetTiltX - world.rotation.x) * 0.03;
    ring.scale.setScalar(1 + ((t * 0.8) % 1) * 2.5);
    (ring.material as THREE.MeshBasicMaterial).opacity = 1 - ((t * 0.8) % 1);
    for (const f of flights) {
      f.t += reduce ? 0 : f.speed;
      if (f.t > 1) f.t = 0;
      const p = f.curve.getPoint(f.inbound ? f.t : 1 - f.t);
      f.mover.position.copy(p);
      f.mover.lookAt(f.curve.getPoint(Math.min(1, (f.inbound ? f.t : 1 - f.t) + 0.01)));
    }
    cards.forEach((c) => {
      c.rotation.y += (c as any).spin;
      (c.parent as any).rotation.y += (c.parent as any).orbit;
    });
    renderer.render(scene, camera);
  };
  loop();
}
