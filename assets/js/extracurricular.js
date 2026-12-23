// Five worlds, one pinned scene each. Every scene is a timeline read by scroll; without motion the plain layout stays.
import { reduced, setTone, campus } from './site.js';
import { gsap, film } from './motion.js';
import { STROKES } from './mark.js';
import { court, microscope } from './extracurricular-3d.js';
import { CROWD } from './extracurricular-crowd.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = gsap.utils.clamp(0, 1), span = (p, a, b) => clamp((p - a) / (b - a));
const phone = () => innerWidth < 900;

/** Pinned scene: a timeline 100 units long, scrubbed over the section's runway. */
function scene(sel, onUpdate, scrub = 0.5) {
  const el = $(sel);
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: $('.run', el), start: 'top top', end: 'bottom bottom', scrub, invalidateOnRefresh: true },
    onUpdate: () => onUpdate?.(tl.progress())
  });
  tl.set({}, {}, 100);
  if (el.nextElementSibling.matches('.world')) tl.set($('.pin', el), { autoAlpha: 0 }, 99.9); // hand over to the world waiting underneath
  return { el, tl };
}

/* ---------- 1. The stroke opens like a curtain, then cuts, halves and a staff ---------- */
const PEAK = STROKES.a.d.split(/(-?\d+\.?\d*)/);
const FOCUS = [297, 232]; // a point well inside the stroke: the picture opens from here
function cutWindow(fig, grow) {
  const W = innerWidth, H = fig.clientHeight, ph = phone(), w = fig.clientWidth;
  const s0 = ph ? Math.min(W * 0.9 / 119, H * 0.5 / 118) : H * 0.74 / 118, s1 = Math.hypot(W, H) / 38;
  const cx0 = ph ? w * 0.47 : (w < W ? w * 0.48 : W * 0.73), cy0 = ph ? H * 0.7 : H * 0.44;
  const s = s0 * (s1 / s0) ** grow, cx = cx0 + (w / 2 - cx0) * grow, cy = cy0 + (H / 2 - cy0) * grow;
  let i = 0;
  fig.style.clipPath = grow >= 1 ? 'none' : `path("${PEAK.map((t, k) => (k % 2 ? ((t - FOCUS[i % 2]) * s + (i++ % 2 ? cy : cx)).toFixed(1) : t)).join('')}")`;
}

function martialArts() {
  const fig = $('.window'), dojo = $('.dojo'), sweep = $('.sweep'), grow = { v: 0 };
  dojo.removeAttribute('data-tone'); // while pinned, the section carries the tone; a hidden red panel would colour the header
  $$('.kw').forEach((h) => { h.innerHTML = `<span class="kw__half">${h.innerHTML}</span><span class="kw__half" aria-hidden="true">${h.innerHTML}</span>`; });
  const { el, tl } = scene('#martial-arts', (p) => {
    cutWindow(fig, grow.v); setTone(el, p < 0.09 ? 'paper' : p < 0.28 ? 'night' : p < 0.975 ? 'red' : 'blue');
  });
  addEventListener('resize', () => cutWindow(fig, grow.v)); cutWindow(fig, 0);
  tl.to(grow, { v: 1, duration: 15, ease: 'power2.in' }, 0)
    .to('.open__text', { xPercent: -14, autoAlpha: 0, duration: 7, ease: 'power2.in' }, 2)
    .to('.window figcaption', { opacity: 1, duration: 2 }, 15)
    .set('.shard', { visibility: 'visible' }, 20.9)
    .fromTo('.shard--a', { xPercent: -130, rotation: -14 }, { xPercent: 0, duration: 5, ease: 'expo.in' }, 21)
    .fromTo('.shard--b', { xPercent: 130, rotation: -14 }, { xPercent: 0, duration: 5, ease: 'expo.in' }, 23)
    .set(dojo, { visibility: 'visible' }, 28).set('.window', { visibility: 'hidden' }, 28).set('.shard', { visibility: 'hidden' }, 28.2);
  // One strike: the two halves of the word hit from opposite sides and lock; the picture opens along the same cut.
  const shut = 'polygon(0% 0%,0% 0%,-22% 100%,-22% 100%)', full = 'polygon(22% 0%,122% 0%,100% 100%,0% 100%)', gone = 'polygon(122% 0%,122% 0%,100% 100%,100% 100%)';
  $$('.strike').forEach((s, i) => {
    const at = 28 + i * 17, [a, b] = $$('.kw__half', s), last = i === 2;
    tl.fromTo(a, { x: () => -innerWidth * 1.1 }, { x: 0, duration: 3.2, ease: 'expo.out' }, at)
      .fromTo(b, { x: () => innerWidth * 1.1 }, { x: 0, duration: 3.2, ease: 'expo.out' }, at + 0.5)
      .fromTo($('.photo', s), { clipPath: shut }, { clipPath: full, duration: 3.6, ease: 'expo.out' }, at + 1.4)
      .fromTo($('p', s), { autoAlpha: 0, x: -30 }, { autoAlpha: 1, x: 0, duration: 1.4, ease: 'power3.out' }, at + 3);
    if (!last) tl.to(a, { x: () => innerWidth * 1.1, duration: 2, ease: 'expo.in' }, at + 15)
      .to(b, { x: () => -innerWidth * 1.1, duration: 2, ease: 'expo.in' }, at + 15)
      .to($('.photo', s), { clipPath: gone, duration: 2, ease: 'expo.in' }, at + 15).to($('p', s), { autoAlpha: 0, duration: 0.8 }, at + 15);
  });
  // The silambam staff makes one full turn and wipes the scene away behind it.
  const turn = { a: 0 }, draw = () => { sweep.style.setProperty('--a', turn.a + 'deg'); gsap.set('.staff', { rotation: turn.a - 188 }); };
  tl.set('.staff', { visibility: 'visible' }, 82).fromTo('.staff', { scaleX: 0 }, { scaleX: 1, duration: 3, ease: 'expo.out' }, 82)
    .set(sweep, { visibility: 'visible' }, 84.9)
    .to(turn, { a: 360, duration: 13.4, ease: 'power1.inOut', onUpdate: draw }, 85)
    .to('.staff', { autoAlpha: 0, duration: 0.6 }, 98.4); draw();
}

/* ---------- 2. One rally, three games ---------- */
function sports() {
  const view = court($('.court'), reduced); if (reduced) return;
  let reel; film($('.play__film'), 'walk-5-volleyball-boys').then((f) => { reel = f; });
  const { el, tl } = scene('#sports', (p) => { view.set(p); reel?.set(span(p, 0.4, 0.74)); setTone(el, p > 0.985 ? 'white' : 'blue'); });
  const [a, b, c] = $$('.play'), off = () => innerWidth;
  // Panels travel the way the ball does: in from the right at speed, out to the left.
  [[a, 11, 31], [b, 42, 70], [c, 77, 93]].forEach(([n, i, o]) => {
    tl.set(n, { visibility: 'visible' }, i).fromTo(n, { x: off, skewX: -12 }, { x: 0, skewX: 0, duration: 4.5, ease: 'expo.out' }, i)
      .to(n, { x: () => -off() * 1.1, skewX: -10, duration: 3, ease: 'power3.in' }, o).set(n, { visibility: 'hidden' }, o + 3);
  });
  tl.to('.sports__h', { x: () => -off() * 0.6, autoAlpha: 0, duration: 4, ease: 'power3.in' }, 4)
    .to('.finish', { y: 0, yPercent: 0, startAt: { yPercent: 102 }, duration: 5, ease: 'power3.in' }, 94);
}

/* ---------- 3. Assemble it, label it, look into it ---------- */
function science() {
  const view = microscope($('.scope'), reduced); if (reduced) return;
  const iris = $('.iris');
  const { el, tl } = scene('#science', (p) => { view.set(p); setTone(el, p > 0.985 ? 'night' : 'white'); });
  $$('.note').forEach((n, i) => {
    const at = [1, 33, 60][i], img = $('img', n);
    tl.set(n, { visibility: 'visible' }, at)
      .fromTo($('h3', n), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 4, ease: 'power2.inOut' }, at)
      .fromTo(img, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 5, ease: 'power2.inOut' }, at + 1.5)
      .fromTo($('figcaption', n), { opacity: 0 }, { opacity: 1, duration: 2 }, at + 5);
    if (i < 2) tl.to(n, { autoAlpha: 0, duration: 2 }, [29, 56][i]);
  });
  const mid = () => { const r = $('.scope').getBoundingClientRect(); return { left: r.width / 2, top: r.height / 2 }; };
  tl.set(iris, { left: () => mid().left, top: () => mid().top }, 0).to(iris, { scale: 6, duration: 7, ease: 'power3.in', startAt: { scale: 0 } }, 92);
}

/* ---------- 4. Spotlight, curtain, then a walk through the set ---------- */
function theatre() {
  const { tl } = scene('#events'), spot = $('.spot'), flats = $$('.flat');
  gsap.set(spot, { xPercent: -50, yPercent: -50, transform: 'none' });
  tl.fromTo(spot, { x: () => -innerWidth * 0.3, y: () => innerHeight * 0.08, scale: 0 }, { scale: 1, duration: 4, ease: 'back.out(1.4)' }, 0)
    .to(spot, { x: 0, y: 0, duration: 6, ease: 'power2.inOut' }, 3)
    .to(spot, { autoAlpha: 0, scale: 1.25, duration: 3, ease: 'power2.in' }, 15)
    .to('.curtain', { scaleX: 0.07, duration: 11, ease: 'power3.inOut' }, 15)
    .fromTo('.beams i', { opacity: 0, rotation: (i) => [30, 0, -30][i] }, { opacity: 1, duration: 6, stagger: 1 }, 19)
    .to('.beams i', { rotation: (i) => [-24, 16, 26][i], duration: 58, ease: 'sine.inOut' }, 25)
    .to('.beams i', { opacity: 0, duration: 5 }, 88);
  // Each picture is a piece of scenery: it waits at the back, comes to centre stage, then swings into the wings.
  const at = [16, 38, 57, 75];
  flats.forEach((f, i) => {
    const side = i % 2 ? 1 : -1, last = i === 3;
    tl.set(f, { visibility: 'visible' }, at[i])
      .fromTo(f, { z: -2600, x: () => -side * innerWidth * 0.3, y: () => -innerHeight * 0.1, rotationY: side * 16 }, { z: 0, x: 0, y: () => innerHeight * 0.03, rotationY: 0, duration: 11, ease: 'power2.out' }, at[i])
      .fromTo(f, { opacity: 0 }, { opacity: 1, duration: 3 }, at[i]);
    if (!last) tl.to(f, { x: () => side * innerWidth * 1.05, z: 420, rotationY: -side * 62, duration: 7, ease: 'power2.in' }, at[i] + 17).set(f, { visibility: 'hidden' }, at[i] + 24);
  });
}

/* ---------- 5. Dots find their places; the places turn out to be real children ---------- */
function together() {
  const canvas = $('.together__dots'), ctx = canvas.getContext('2d'), photo = $('.together__photo');
  const COLOURS = campus ? ['#FFF3DC', '#C98BB4'] : ['#0000FF', '#06062B'], N = CROWD.length;
  const seed = CROWD.map((_, i) => { const r = (k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }; return [r(1), r(2), r(3)]; });
  let W = 0, H = 0, dpr = 1, prog = 0;
  const ease = gsap.parseEase('power2.inOut');
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const s = Math.max(W / 1280, H / 720), ox = (W - 1280 * s) / 2, oy = (H - 720 * s) / 2, R = Math.max(5, 7.2 * s), lanes = phone() ? 11 : 7;
    for (let i = 0; i < N; i++) {
      const [fx, fy, c] = CROWD[i], [a, b, d] = seed[i];
      const x0 = a * W * 1.1 - W * 0.05, y0 = b * H * 1.1 - H * 0.05;                     // everyone apart
      const lane = i % lanes, along = Math.floor(i / lanes) / Math.ceil(N / lanes);          // marching files, still walking
      const x1 = ((along * 1.25 + prog * 0.9) % 1.25 - 0.12) * W, y1 = H * (0.12 + (phone() ? 0.54 : 0.66) * lane / (lanes - 1)) + Math.sin(x1 / W * 5 + 1) * H * 0.07;
      const x2 = ox + fx * 1280 * s, y2 = oy + fy * 720 * s;                                 // their real places in the picture
      const m = ease(span(prog, 0.03 + d * 0.12, 0.24 + d * 0.12)), n = ease(span(prog, 0.42 + d * 0.12, 0.64 + d * 0.12));
      const x = gsap.utils.interpolate(gsap.utils.interpolate(x0, x1, m), x2, n), y = gsap.utils.interpolate(gsap.utils.interpolate(y0, y1, m), y2, n);
      ctx.beginPath(); ctx.arc(x, y, R * (1 - 0.2 * n), 0, 7); ctx.fillStyle = COLOURS[c]; ctx.fill();
    }
  }
  new ResizeObserver(() => { dpr = Math.min(devicePixelRatio, 1.5); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; draw(); }).observe(canvas);
  const { tl } = scene('#taking-part', (p) => { if (p !== prog) { prog = p; draw(); } });
  tl.fromTo(photo, { autoAlpha: 0 }, { autoAlpha: 1, duration: 10 }, 79).to(canvas, { autoAlpha: 0, duration: 7 }, 85);
}

if (reduced) {
  const fig = $('.window'), cut = () => { if (phone()) fig.style.clipPath = ''; else cutStill(); };
  const cutStill = () => { const im = $('img', fig); im.style.clipPath = ''; cutWindow(fig, 0); im.style.clipPath = fig.style.clipPath; fig.style.clipPath = ''; };
  cut(); addEventListener('resize', cut); sports(); science();
} else {
  // Pictures that start hidden never trigger lazy loading, so each world fetches its own as it comes near.
  const near = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { near.unobserve(e.target); $$('img', e.target).forEach((i) => { i.loading = 'eager'; }); }
  }), { rootMargin: '150%' });
  $$('.world').forEach((w) => { w.classList.add('live'); near.observe(w); });
  martialArts(); sports(); science(); theatre(); together();
  if (location.hash) document.fonts.ready.then(() => $(location.hash)?.scrollIntoView());
}
/* national level: the line over each is drawn */
if (!reduced) $$('.list__national li').forEach((li) => gsap.fromTo(li, { '--on': 0 }, { '--on': 1, ease: 'power1.out', scrollTrigger: { trigger: li, start: 'top 95%', end: 'top 60%', scrub: 0.5 } }));
