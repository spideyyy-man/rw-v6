import { gsap, ScrollTrigger, MQ, reduced } from './motion.js';
import { stage, enamel, BRAND } from './stage3d.js';
import { strokeGeometry, STROKES } from './mark.js';

const clamp = gsap.utils.clamp(0, 1), smooth = (x) => x * x * (3 - 2 * x);
/** 0…n with a rest at every whole number, so each chapter holds still long enough to read. */
const dwell = (v, rest) => { const i = Math.floor(v), f = v - i; return i + smooth(clamp((f - rest) / (1 - 2 * rest))); };

/* ------------------------------------------------ the four dimensions ---- */
const phil = document.querySelector('.ab-phil'), KEYS = ['w', 'y', 'tick', 'a'];
let P = reduced ? 4 : 0;
const st = stage(phil.querySelector('.stage'), ({ THREE, scene, camera, phone }) => {
  const R = 3.1, ring = new THREE.Group(), V = THREE.Vector3; scene.add(ring);
  const sun = new THREE.DirectionalLight(0xffffff, 1.15); sun.position.set(3, 6, 8); scene.add(sun);
  const blue = enamel(THREE, BRAND.blue), red = enamel(THREE, BRAND.red), pale = enamel(THREE, 0xd4d4e2);
  // The line that joins all four.
  const link = new THREE.Mesh(new THREE.TorusGeometry(R, 0.035, 10, 160), enamel(THREE, BRAND.ink)); link.rotation.x = Math.PI / 2; ring.add(link);

  const sys = KEYS.map((key, i) => {
    const g = new THREE.Group(), a = i * Math.PI / 2; g.position.set(Math.sin(a) * R, 0, Math.cos(a) * R); g.rotation.y = a; ring.add(g);
    const m = new THREE.Mesh(strokeGeometry(THREE, key, { depth: 0.4 }), key === 'tick' ? blue : red); g.add(m);
    const kit = new THREE.Group(); g.add(kit); return { g, m, kit, size: key === 'tick' || key === 'y' ? 0.95 : 1.35, parts: [] };
  });
  // Live: eight-point stars, each a pair of squares, turning gently inside one another.
  [1.2, 1.62, 2.04].forEach((r, n) => { const s = new THREE.Group(); for (const q of [0, Math.PI / 4]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 8, 4), n === 1 ? blue : pale); t.rotation.z = q; s.add(t); } s.position.z = -0.35 - n * 0.3; sys[0].kit.add(s); sys[0].parts.push(s); });
  // Survive: people as points, joined to one another.
  const pts = Array.from({ length: 13 }, (_, n) => { const y = 1 - 2 * (n + 0.5) / 13, r = Math.sqrt(1 - y * y), t = n * 2.4; return new V(Math.cos(t) * r * 1.75, y * 1.6, Math.sin(t) * r * 0.9 - 0.4); });
  pts.forEach((p, n) => { const s = new THREE.Mesh(new THREE.SphereGeometry(n % 4 ? 0.09 : 0.16, 20, 14), n % 4 ? pale : blue); s.position.copy(p); sys[1].kit.add(s); });
  const rod = new THREE.CylinderGeometry(0.018, 0.018, 1, 8), up = new V(0, 1, 0);
  pts.forEach((p, n) => pts.slice(n + 1).filter((o) => o.distanceTo(p) < 1.45).forEach((o) => { const c = new THREE.Mesh(rod, pale), d = o.clone().sub(p); c.position.copy(p).addScaledVector(d, 0.5); c.scale.y = d.length(); c.quaternion.setFromUnitVectors(up, d.normalize()); sys[1].kit.add(c); }));
  // Explore: the pages of a book opening behind the tick.
  const page = new THREE.BoxGeometry(1.75, 2.5, 0.025); page.translate(0.875, 0, 0);
  for (let n = 0; n < 11; n++) { const s = new THREE.Mesh(page, n === 0 || n === 10 ? red : pale); s.position.set(0, -0.1, -2); sys[2].kit.add(s); sys[2].parts.push(s); }
  // Achieve: throws and leaps, each with something in flight.
  [[1.25, 0.5], [1.65, 0.05], [2.05, -0.4]].forEach(([r, tilt], n) => { const s = new THREE.Group(); s.rotation.set(tilt, tilt * 0.8, 0); s.position.y = -0.75; s.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 8, 70, Math.PI), pale)); const b = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16), blue); s.add(b); sys[3].kit.add(s); sys[3].parts.push({ b, r, n }); });

  // Where the camera stands for each dimension, then high above for all four.
  const CAM = [[0, 0.3, 10.6], [1.7, -0.7, 9.6], [-2, 1.3, 10.2], [0.8, -1.5, 9.8], [0, 7.6, 11.5]].map((c) => new V(...c).multiplyScalar(phone ? (c[1] > 5 ? 1.45 : 1.2) : 1)), pos = new V(), look = new V();
  return {
    resize(w, h) { phone = w < 900; if (reduced) camera.clearViewOffset(); else camera.setViewOffset(w, h, phone ? 0 : -w * 0.2, phone ? h * 0.14 : 0, w, h); camera.fov = phone ? 46 : 32; camera.updateProjectionMatrix(); },
    frame(t) {
      const i = Math.min(3, Math.floor(P)), f = Math.min(1, P - i), end = clamp(P - 3);
      ring.rotation.y = -Math.min(P, 3) * Math.PI / 2 - end * Math.PI / 4;
      pos.lerpVectors(CAM[i], CAM[i + 1], f); camera.position.copy(pos); look.set(0, 0, 3.1 * (1 - end)); camera.lookAt(look);
      sys.forEach((s, n) => { // strokes away from the camera stay small, so one is always the subject
        const o = Math.max(end, clamp(1 - Math.abs(P - n) * 1.15)); // how open this system is
        s.kit.scale.setScalar(0.001 + o * (1 - end * 0.25)); s.m.scale.setScalar(s.size * (0.4 + 0.6 * o)); s.m.rotation.y = Math.sin(t * 0.5 + n) * 0.16 * (1 - end);
      });
      sys[0].parts.forEach((s, n) => { s.rotation.z = (n % 2 ? -1 : 1) * (P * 0.9 + t * 0.06); });
      sys[1].kit.rotation.y = (P - 1) * 1.1 + Math.sin(t * 0.3) * 0.12;
      const open = clamp(1 - Math.abs(P - 2) * 1.1) + end; sys[2].parts.forEach((s, n) => { s.rotation.y = -Math.PI / 2 + (n / 10 - 0.5) * 2.95 * Math.min(1, open); });
      sys[3].parts.forEach(({ b, r, n }) => { const a = Math.PI * (0.5 + 0.42 * Math.sin(P * 5 + t * 0.7 + n * 1.7)); b.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); });
    }
  };
});

/* ------------------------------------------------------------- scenes ---- */
const mm = gsap.matchMedia();
mm.add(MQ.motion, () => {
  phil.classList.add('is-live');
  const lines = [...phil.querySelectorAll('.ab-phil__list li'), phil.querySelector('.ab-phil__sum')], s = { v: 0 };
  const show = () => {
    P = dwell(Math.min(4, s.v), 0.27); phil.dataset.dim = Math.round(P); st.invalidate();
    lines.forEach((l, n) => { const d = P - n; gsap.set(l, { autoAlpha: clamp(1 - Math.abs(d) * 2.6), y: -d * 130 }); });
  };
  show();
  gsap.to(s, { v: 4.4, ease: 'none', onUpdate: show, scrollTrigger: { trigger: phil, start: 'top top', end: 'bottom bottom', scrub: 0.5 } });

  // Four pictures arrive at different heights and settle level with one another.
  gsap.from('.ab-strips .photo', { y: (n) => [150, 60, 210, 100][n] * (innerWidth < 900 ? 0.3 : 1), ease: 'none', scrollTrigger: { trigger: '.ab-strips', start: 'top bottom', end: 'top 25%', scrub: 0.6 } });
  return () => { phil.classList.remove('is-live'); gsap.set(lines, { clearProps: 'all' }); };
});

const time = document.querySelector('.ab-time'), ringEl = time.querySelector('.ab-ring'), stops = [...ringEl.children];
mm.add(`${MQ.motion} and ${MQ.desk}`, () => {
  time.classList.add('is-ringed');
  const years = stops.map((l) => +l.dataset.y), digits = time.querySelectorAll('.ab-odo__d i'), mark = time.querySelector('.ab-scale__m'), s = { v: 0 }, N = stops.length - 1, STEP = 40;
  digits[0].textContent = '1\n2'; digits[1].textContent = '1234567890123456'.split('').join('\n'); // 2011 … 2026
  const show = () => {
    const p = dwell(Math.min(N, s.v), 0.24), i = Math.min(N - 1, Math.floor(p)), f = p - i, R = stops[0].offsetWidth * 1.62;
    ringEl.style.transform = `translateZ(${R - Math.sin(Math.PI * f) * 340}px) rotateY(${p * STEP}deg)`; // step back between years, close in at each one
    // The past fades quickly, clearing the space where the year stands.
    stops.forEach((l, n) => { l.style.transform = `rotateY(${-n * STEP}deg) translateZ(${-R}px)`; l.style.opacity = clamp(n < p ? 1 - (p - n) * 2.4 : 1.55 - (n - p)); });
    const y = years[i] + (years[i + 1] - years[i]) * f - 2011;
    digits[0].style.transform = `translateY(${-clamp(y - 8)}em)`; digits[1].style.transform = `translateY(${-y}em)`; mark.style.left = `calc((100% - 3px) * ${y / 15})`;
  };
  show();
  gsap.to(s, { v: N + 0.3, ease: 'none', onUpdate: show, scrollTrigger: { trigger: time, start: 'top top', end: 'bottom bottom', scrub: 0.5, onRefresh: show } });
  return () => { time.classList.remove('is-ringed'); ringEl.style.transform = ''; stops.forEach((l) => { l.style.transform = l.style.opacity = ''; }); };
});
mm.add(`${MQ.motion} and ${MQ.phone}`, () => {
  gsap.fromTo(ringEl, { '--line': 0 }, { '--line': 1, ease: 'none', scrollTrigger: { trigger: ringEl, start: 'top 70%', end: 'bottom 70%', scrub: 0.4 } });
});
ScrollTrigger.refresh();
/* vision and mission: each picture opens from the side its words are on */
if (!reduced) gsap.utils.toArray('.ab-aims img').forEach((im, i) => gsap.fromTo(im, { clipPath: i ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.out', scrollTrigger: { trigger: im.closest('.photo'), start: 'top 92%', end: 'top 40%', scrub: 0.5 } }));
