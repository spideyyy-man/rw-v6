import { gsap, ScrollTrigger, MQ, reduced } from './motion.js';
import { stage, BRAND } from './stage3d.js';
import { campus } from './site.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg';

/* ---- geometry: the star-and-cross pattern, built from its rule ----
   Star {8/2}: tips every 45° at radius R, inner corners at R·cos45°/cos22.5°. Stars sit 2R apart so their tips
   touch; the space left between four of them is the cross. */
export const star = (cx, cy, R) => Array.from({ length: 16 }, (_, i) => {
  const r = i % 2 ? R * Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8) : R, a = i * Math.PI / 8;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
});
export const cross = (cx, cy, R) => { // centre of a gap: walk the facing quarter of each of the four stars
  const out = [];
  for (const [sx, sy, from] of [[-1, -1, 0], [1, -1, 4], [1, 1, 8], [-1, 1, 12]]) {
    const s = star(cx + sx * R, cy + sy * R, R);
    for (let i = 4; i > 0; i--) out.push(s[(from + i) % 16]);
  }
  return out;
};
/** Move every edge of a closed polygon inwards by d (mitred corners). */
export const inset = (pts, d) => {
  const n = pts.length, area = pts.reduce((s, p, i) => s + p[0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * p[1], 0), k = Math.sign(area) * d;
  const edge = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); return [a[0] - y / l * k, a[1] + x / l * k, x, y]; };
  return pts.map((p, i) => {
    const [ax, ay, ux, uy] = edge(pts[(i + n - 1) % n], p), [bx, by, vx, vy] = edge(p, pts[(i + 1) % n]);
    const t = ((bx - ax) * vy - (by - ay) * vx) / (ux * vy - uy * vx);
    return [ax + ux * t, ay + uy * t];
  });
};

/* ---- hero: sunlight through a carved screen ---- */
const hero = $('.ie-hero'), sun = { p: 0 };
const screen = stage($('[data-ie-screen]'), ({ THREE, scene, camera, phone }) => {
  const R = 0.5, NX = 14, X0 = -4.5, NY = 7, W = NX * 2 * R, H = NY * 2 * R, path = (pts, T) => new T(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const wall = path([[X0 - 14, 0], [X0 + W + 14, 0], [X0 + W + 14, H + 4], [X0 - 14, H + 4]], THREE.Shape);
  const holes = [];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
    const x = X0 + R + i * 2 * R, y = R + j * 2 * R + 0.02;
    holes.push(star(x, y, R));
    if (i < NX - 1 && j < NY - 1) holes.push(cross(x + R, y + R, R));
  }
  wall.holes = holes.map((h) => path(inset(h, 0.034), THREE.Path));
  const carved = new THREE.Mesh(new THREE.ExtrudeGeometry(wall, { depth: 0.16, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0x0a0a3a, roughness: 0.7 }));
  carved.castShadow = true; scene.add(carved);

  // The sky behind the screen: a plain gradient, brightest where the sun is.
  const c = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), g = c.getContext('2d');
  const grad = g.createRadialGradient(118, 62, 4, 118, 80, 200); (campus ? ['#fff3dc', '#ffc56b', '#d9773a', '#6b2f55'] : ['#ffffff', '#b9b9ff', '#3a3aff', '#0000b4']).forEach((c, i) => grad.addColorStop([0, 0.28, 0.65, 1][i], c));
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(W + 3, H + 3), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); sky.position.set(X0 + W / 2, H / 2, -1.4); scene.add(sky);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshStandardMaterial({ color: 0x6a6ad8, roughness: 0.85, envMapIntensity: 0.05 }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = 12; floor.receiveShadow = true; scene.add(floor);
  scene.environmentIntensity = 0.12; scene.fog = new THREE.Fog(BRAND.night, 13, 26);

  const light = new THREE.DirectionalLight(0xe8e8ff, 5.5); light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048); light.shadow.radius = 2.2; light.shadow.bias = -0.0006;
  Object.assign(light.shadow.camera, { left: -11, right: 11, top: 10, bottom: -8, near: 1, far: 40 });
  scene.add(light, light.target);
  const look = new THREE.Vector3(); let shift = 0, back = 0;
  return {
    resize(w, h, aspect) { shift = phone ? 0 : 3.1 + Math.max(0, 1 - 1440 / w) * 3.5; back = aspect < 1 ? 3.6 : 0; },
    frame(t) {
      const p = sun.p, drift = Math.sin(t * 0.18) * 0.25;
      light.position.set(-5.5 + p * 9 + drift, 9 - p * 2.2, -11); light.target.position.set(0, 0, 3.5);
      camera.position.set(-shift + p * 1.4, 1.7 + p * 0.5, 10.4 + back - p * 3.2); look.set(-shift + p * 1.2, 2.7, 0); camera.lookAt(look);
    }
  };
}, { fov: 38, shadows: true });

/* ---- content the script adds in every mode ---- */
const juz = $('.ie-juz'); juz.innerHTML = '<i></i>'.repeat(30);
const grid = $('.ie-geo__grid'), cells = [];
for (let y = -4; y <= 4; y++) for (let x = -5; x <= 5; x++) if (x || y) {
  const u = document.createElementNS(NS, 'use'); u.setAttribute('href', '#ie-star'); u.setAttribute('x', x * 200); u.setAttribute('y', y * 200);
  grid.append(u); cells.push({ u, d: Math.hypot(x, y) });
}
cells.sort((a, b) => a.d - b.d);
const WIDE = '-620 -620 1240 1240';
if (reduced) { $('.ie-geo').setAttribute('viewBox', '-420 -420 840 840'); sun.p = 0.25; screen.invalidate(); }

gsap.matchMedia().add({ motion: MQ.motion, phone: MQ.phone }, ({ conditions: { motion, phone } }) => {
  if (!motion) return;
  document.documentElement.classList.add('ie-moves');
  const scrub = (trigger, o = {}) => ({ trigger, scrub: 0.8, start: 'top top', end: 'bottom bottom', ...o });

  gsap.to(sun, { p: 1, ease: 'none', scrollTrigger: scrub(hero, { end: 'bottom top' }) });

  // One circle → eight directions → two squares → a star → a pattern without an edge.
  // Times are fractions of the runway, matched to where each step's words are centred.
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: scrub('.ie-studies__steps', { start: 'top 75%' }) })
    .from('.ie-geo__circle', { drawSVG: '0%', duration: 0.2 }, 0)
    .from('.ie-geo__ray', { drawSVG: '50% 50%', duration: 0.1, stagger: 0.04 }, 0.24)
    .from('.ie-geo__sq', { drawSVG: '0%', duration: 0.13, stagger: 0.12 }, 0.49)
    .from('.ie-geo__star', { autoAlpha: 0, duration: 0.03 }, 0.74)
    .to('.ie-geo__guides, .ie-geo__sq', { opacity: 0, duration: 0.05 }, 0.78)
    .to('.ie-geo', { attr: { viewBox: WIDE }, duration: 0.2, ease: 'power1.inOut' }, 0.8)
    .from(cells.map((c) => c.u), { opacity: 0, duration: 0.03, stagger: 0.0015 }, 0.81);

  // Three states of one word. Each state is a whole piece of text, so the shaping is never broken.
  const [a, b, c] = $$('.ie-form'), near = phone ? 0.3 : 1.6;
  gsap.timeline({ defaults: { ease: 'power1.inOut' }, scrollTrigger: scrub('.ie-arabic') })
    .fromTo(a.querySelectorAll('span'), { x: (i) => (1.5 - i) * near * 40 }, { x: 0, duration: 1 })
    .to(a, { autoAlpha: 0, duration: 0.25 }, 0.95)
    .from(b, { autoAlpha: 0, duration: 0.25 }, 1.05)
    .fromTo(b.querySelectorAll('span'), { x: (i) => (1.5 - i) * near * 16 }, { x: 0, duration: 0.9 }, 1.05)
    .to(b, { autoAlpha: 0, duration: 0.2 }, 2)
    .from(c, { autoAlpha: 0, duration: 0.3 }, 2.05)
    .to({}, { duration: 0.7 });

  gsap.fromTo('.ie-juz i', { '--f': 0 }, { '--f': 1, ease: 'none', stagger: 0.35, scrollTrigger: scrub(juz, { start: 'top 88%', end: 'top 25%' }) });

  // The stroke keeps pace with the reader down the list.
  const rail = $('.ie-values__rail'), mark = rail.firstElementChild;
  gsap.to(mark, { y: () => rail.offsetHeight - mark.getBoundingClientRect().height - 24, ease: 'none', scrollTrigger: scrub(rail, { start: 'top 45%', end: 'bottom 55%', invalidateOnRefresh: true }) });

  // Knowledge → faith → character → today: each ring holds the one before it.
  const lines = $$('.ie-beyond__lines li'), rings = $$('.ie-rings use');
  const tl = gsap.timeline({ defaults: { ease: 'power2.out' }, scrollTrigger: scrub('.ie-beyond') });
  lines.forEach((l, i) => {
    if (i) tl.from(l, { autoAlpha: 0, y: 24, duration: 0.6 }, i);
    if (i) tl.from(rings[i], { autoAlpha: 0, scale: [0, 0.42, 0.86, 1.4][i], svgOrigin: '0 0', duration: 0.8 }, i);
    tl.to(rings[i], { strokeWidth: 6, duration: 0.3 }, i).to(rings[i], { strokeWidth: 3, duration: 0.3 }, i + 0.7);
  });
  tl.from('.ie-beyond__eg', { autoAlpha: 0, duration: 0.5 }, 4).to({}, { duration: 0.6 });
  ScrollTrigger.refresh();
  return () => document.documentElement.classList.remove('ie-moves');
});
