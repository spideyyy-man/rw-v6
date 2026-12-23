import { gsap, ScrollTrigger, MQ, film, reduced } from './motion.js';
import { stage, enamel, BRAND } from './stage3d.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const mm = gsap.matchMedia();

/* the corridor: real film, walked by scrolling */
const canvas = $('.ac-walk__film');
let walk; new IntersectionObserver(([e], io) => {
  if (!e.isIntersecting) return; io.disconnect(); film(canvas, 'walk-2-corridor').then((f) => { walk = f; ScrollTrigger.update(); });
}, { rootMargin: '120%' }).observe(canvas);

mm.add({ motion: MQ.motion, desk: MQ.desk }, (c) => {
  const { motion, desk } = c.conditions; if (!motion) return;
  gsap.fromTo('.ac-hero__pic img', { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.ac-hero', start: 0, end: 'bottom top', scrub: 0.4 } });

  /* three pictures arrive as one thought: each uncovered from the last */
  $$('.ac-think__steps .photo img').forEach((im) => gsap.fromTo(im, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.inOut', scrollTrigger: { trigger: im, start: 'top 92%', end: 'top 45%', scrub: 0.5 } }));

  /* the line. One unit of timeline = one stage of school; the pen stays about 62% across the screen */
  const run = $('.ac-way__run'), stages = $$('.ac-stage'), PEN = 0.62, bars = $$('.ac-classes li'), counts = [2, 5, 3, 2];
  const drawStage = (tl, s, at, len) => {
    tl.fromTo($('.line', s), { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none', duration: len }, at);
    $$('.extra', s).forEach((x) => tl.from(x, { autoAlpha: 0, y: 16, duration: 0.1 * len, ease: 'power2.out' }, at + x.dataset.at * len));
  };
  if (desk) {
    run.classList.add('is-pan');
    const tl = gsap.timeline({ scrollTrigger: { trigger: run, start: 'top 60%', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true } });
    let b = 0;
    stages.forEach((s, i) => {
      drawStage(tl, s, i, 1);
      for (let k = 0; k < counts[i]; k++) tl.fromTo(bars[b++], { '--on': 0 }, { '--on': 1, ease: 'none', duration: 1 / counts[i] }, i + k / counts[i]);
    });
    tl.to('.ac-way__track', { x: () => -3 * innerWidth, ease: 'none', duration: 3 }, PEN).to({}, { duration: 0.3 });
  } else stages.forEach((s) => drawStage(gsap.timeline({ scrollTrigger: { trigger: s, start: 'top 80%', end: 'top 15%', scrub: 0.5 } }), s, 0, 1));

  /* lesson pictures laid one over the other on a slant, like pages */
  if (desk) {
    const grid = $('.ac-how__grid'), items = $$('.ac-how__item', grid); grid.classList.add('is-live');
    $$('.photo', grid).forEach((p, i) => i && gsap.fromTo(p, { clipPath: 'polygon(0% 100%, 100% 140%, 100% 140%, 0% 140%)' }, { clipPath: 'polygon(0% -40%, 100% 0%, 100% 140%, 0% 140%)', ease: 'none', scrollTrigger: { trigger: items[i], start: 'top 75%', end: 'top 15%', scrub: 0.4 } }));
  }

  /* corridor opens from a doorway to the full screen */
  const sec = $('.ac-walk'); sec.classList.add('is-live');
  gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top 70%', end: 'bottom bottom', scrub: 0.4, onUpdate: (s) => walk?.set((s.progress - 0.12) / 0.88) } })
    .fromTo(canvas, { clipPath: desk ? 'inset(12% 36% 0% 36%)' : 'inset(14% 20% 0% 20%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power1.inOut', duration: 0.45 }).to({}, { duration: 0.55 });

  $$('.ac-can__list > div').forEach((d) => gsap.fromTo(d, { '--on': 0 }, { '--on': 1, ease: 'none', scrollTrigger: { trigger: d, start: 'top 85%', end: 'top 50%', scrub: 0.4 } }));
  ScrollTrigger.refresh();
  return () => { run.classList.remove('is-pan'); $('.ac-how__grid').classList.remove('is-live'); sec.classList.remove('is-live'); };
});

/* discovery: loose particles leave the flask and settle into a double helix */
const host = $('#flask');
let prog = reduced ? 0.8 : 0;
if (!reduced) ScrollTrigger.create({ trigger: '.ac-lab', start: 'top 50%', end: 'bottom bottom', onUpdate: (s) => { prog = s.progress; } });
stage(host, ({ THREE, scene, camera, phone }) => {
  const g = new THREE.Group(); scene.add(g);
  const V = (x, y) => new THREE.Vector2(x, y);
  const wall = [V(0, -1.6), V(1.18, -1.6), V(1.32, -1.5), V(1.3, -1.35), V(0.36, 0.35), V(0.34, 1.05), V(0.46, 1.12)];
  const glass = new THREE.Mesh(new THREE.LatheGeometry(wall, 64), new THREE.MeshPhysicalMaterial({ color: 0xdfe3ff, transparent: true, opacity: 0.16, roughness: 0.06, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }));
  glass.renderOrder = 2;
  const liquid = new THREE.Mesh(new THREE.LatheGeometry([V(0, -1.55), V(1.15, -1.55), V(1.26, -1.47), V(1.23, -1.33), V(0.8, -0.56), V(0, -0.56)], 64), enamel(THREE, BRAND.blue, { envMapIntensity: 0.1, clearcoat: 0, specularIntensity: 0.25 }));
  g.add(liquid, glass);
  const N = 132, balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.088, 20, 14), enamel(THREE, 0xffffff), N), o = new THREE.Object3D(), rnd = (i, k) => { const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5; return s - Math.floor(s); };
  const red = new THREE.Color(BRAND.red), blue = new THREE.Color(BRAND.blue), ink = new THREE.Color(BRAND.ink);
  const P = Array.from({ length: N }, (_, i) => {
    const row = Math.floor(i / 6), k = i % 6, h = row / 21, a = h * Math.PI * 3.4, r = 0.78; // 6 balls per rung: two ends, four between
    const f = -1 + (k / 5) * 2, q = rnd(i, 1) * 6.28, rr = Math.sqrt(rnd(i, 2)) * 0.85;
    balls.setColorAt(i, k === 0 ? blue : k === 5 ? red : ink);
    return { s: [Math.cos(q) * rr, -0.5 + rnd(i, 3) * 0.05, Math.sin(q) * rr], e: [Math.cos(a) * r * f, 1.5 + h * 3.1, Math.sin(a) * r * f], end: k === 0 || k === 5, d: h * 0.5 + rnd(i, 4) * 0.12 };
  });
  scene.add(balls); balls.frustumCulled = false;
  const sun = new THREE.DirectionalLight(0xffffff, 1.9); sun.position.set(3, 6, 5); scene.add(sun);
  let sm = prog;
  return {
    resize(w, h, a) { const d = Math.max(12.4, 6.6 / a); const x = phone ? 0 : 0.85; camera.position.set(x, 1.5, d); camera.lookAt(x, 1.5, 0); },
    frame(t, dt) {
      sm += (prog - sm) * (dt ? Math.min(1, dt * 5) : 1);
      const ry = t * 0.25;
      for (let i = 0; i < N; i++) {
        const { s, e, d, end } = P[i], u = Math.min(1, Math.max(0, (sm * 1.35 - d * 1.05) / 0.42)), k = u * u * (3 - 2 * u), up = Math.min(1, u * 1.7);
        const neck = 1 - Math.sin(Math.PI * Math.min(1, u)) * 0.72; // squeeze through the neck on the way up
        const cx = Math.cos(ry), sx = Math.sin(ry), ex = e[0] * cx - e[2] * sx, ez = e[0] * sx + e[2] * cx;
        o.position.set((s[0] + (ex - s[0]) * k) * (u < 1 ? neck : 1), s[1] + (e[1] - s[1]) * (u < 1 ? up * k + (1 - up) * k : 1) + (1 - k) * Math.sin(t * 1.6 + i) * 0.03, (s[2] + (ez - s[2]) * k) * (u < 1 ? neck : 1));
        o.scale.setScalar(end ? 1.25 : 0.62); o.updateMatrix(); balls.setMatrixAt(i, o.matrix);
      }
      balls.instanceMatrix.needsUpdate = true;
    }
  };
});
