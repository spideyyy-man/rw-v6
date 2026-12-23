// The travelling connection: one body of 1,440 slats that is first the school film, then a book, a star lattice,
// a trajectory, a network, four rings and finally the mark. Each form is f(i, h, t, o): it places slat i, given how far
// its chapter has been scrolled (h, 0–1) and the clock (t). blend() carries every slat from one form to the next.
import { STROKES, strokeShape } from './mark.js';
import { campus } from './site.js';

export const N = 1440;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, m) => a + (b - a) * m;
export const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const rnd = (i) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };

export function makeForms(THREE, { film, phone }) {
  const V = THREE.Vector3, col = (h) => new THREE.Color(h);
  const white = col(0xffffff), pale = col(0xb9b9ff), blue = col(0x0000ff), red = col(0xff0000), ink = col(0x06062b), night = col(0x04041c), markBlue = blue.clone(), markRed = red.clone();
  if (campus) { white.set(0xfff3dc); pale.set(0xe9c79a); blue.set(0xffb52e); red.set(0xe23d28); ink.set(0xe9c79a); night.set(0x6b2f55); }
  const slot = () => ({ p: new V(), q: new THREE.Quaternion(), s: new V(1, 1, 1), c: new THREE.Color() });
  const m4 = new THREE.Matrix4(), X = new V(), Y = new V(), Z = new V();
  /** Orient a slat: length along X, face towards Z. */
  const face = (o) => { Y.crossVectors(Z, X).normalize(); Z.crossVectors(X, Y).normalize(); m4.makeBasis(X, Y, Z); o.q.setFromRotationMatrix(m4); };

  /* the school film, cut into tiles */
  const cols = phone ? 30 : 48, rows = N / cols;
  function screen(i, h, t, o) {
    const c = i % cols, r = Math.floor(i / cols), w = film.w / cols, hh = film.h / rows;
    o.p.set(film.x - film.w / 2 + (c + 0.5) * w, film.y - film.h / 2 + (r + 0.5) * hh, film.z - 0.01); o.q.identity(); o.s.set(w, hh, 0.02); o.c.copy(white);
  }
  const tiles = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) tiles.set([(i % cols) / cols, Math.floor(i / cols) / rows, 1 / cols, 1 / rows], i * 4);

  /* 1 · an open book; scrolling turns its pages */
  const S = 10, PER = N / S, PC = 12, PR = PER / PC, PW = 2.15, PH = 2.9;
  const lay = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.92, 0, 0)), up = new V(0, 1, 0);
  function book(i, h, t, o) {
    const s = Math.floor(i / PER), j = i % PER, c = j % PC, r = Math.floor(j / PC), cover = s === 0 || s === S - 1;
    const turn = cover ? (s ? 0 : 1) : ease(((0.42 + h * 0.4) * (S + 2) - s - 0.6) / 3.4), th = Math.PI * turn;
    const w = cover ? PW * 1.05 : PW, ph = cover ? PH * 1.07 : PH;
    const cs = Math.cos(th), sn = Math.sin(th), bend = cover ? 0.12 : 1;
    const a0 = th + bend * (0.34 * cs + 0.55 * sn), k = -bend * (0.52 * cs + 1.05 * sn) || 1e-4, a = a0 + k * (c + 0.5) / PC;
    const lift = cover ? -0.1 : 0.02 * lerp(S - s, s, turn);
    o.p.set(w * (Math.sin(a) - Math.sin(a0)) / k, (r + 0.5) / PR * ph - ph / 2, -w * (Math.cos(a) - Math.cos(a0)) / k + lift).applyQuaternion(lay);
    X.set(Math.cos(a), 0, Math.sin(a)).applyQuaternion(lay); Z.copy(X).cross(Y.copy(up).applyQuaternion(lay)); face(o);
    o.s.set(w / PC * (cover ? 1.02 : 0.94), ph / PR * (cover ? 1.02 : 0.8), 0.035);
    o.c.copy(cover ? night : !cover && c > 8 && rnd(s * 31 + r) > 0.8 ? pale : white);
  }

  /* 2 · star and cross, the classic eight-point tiling: nine stars standing in one place unfold into the lattice */
  const R = 0.78, vert = (n, r) => { const q = n % 2 ? r * 0.7654 : r, a = n * Math.PI / 8; return [q * Math.cos(a), q * Math.sin(a)]; };
  const CELLS = [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];
  function lattice(i, h, t, o) {
    const s = Math.floor(i / 160), j = i % 160, e = Math.floor(j / 10), f = (j % 10 + 0.5) / 10, ring = s ? (s < 5 ? 1 : 2) : 0;
    const open = ease(h * 1.9 - (ring === 2 ? 0.62 : ring * 0.3)), nest = s ? 1.25 + s * 0.24 : 1, r = R * lerp(nest, 1, open);
    const spin = (1 - open) * (s * Math.PI / 16 + t * 0.05 * (s % 2 ? 1 : -1)), cs = Math.cos(spin), sn = Math.sin(spin);
    const a = vert(e, r), b = vert((e + 1) % 16, r), x = lerp(a[0], b[0], f), y = lerp(a[1], b[1], f), dx = b[0] - a[0], dy = b[1] - a[1];
    const [cx, cy] = CELLS[s];
    o.p.set(x * cs - y * sn + cx * 2 * R * open, x * sn + y * cs + cy * 2 * R * open, (1 - open) * (s ? -s * 0.2 : 0.3));
    X.set(dx * cs - dy * sn, dx * sn + dy * cs, 0).normalize(); Z.set(0, 0, 1); face(o);
    o.s.set(Math.hypot(dx, dy) / 10 * 1.04, 0.062, s ? 0.3 : 0.46); o.c.copy(s ? white : red);
  }

  /* 3 · a ball in flight and the trail it leaves */
  const BALL = 320, ARMS = 5, ALONG = (N - BALL) / ARMS;
  const HOPS = [[-6.4, -3.1, 2.1], [-3.1, 1.0, 2.9], [1.0, 6.2, 3.7]]; // from x, to x, height
  function flight(u, out) {
    const x = lerp(-6.4, 6.2, u), k = HOPS.find((q) => x <= q[1]) || HOPS[2], f = clamp((x - k[0]) / (k[1] - k[0]));
    return out.set(x, -1.25 + k[2] * 4 * f * (1 - f), Math.sin(u * 5) * 0.7);
  }
  const at = (h) => 0.42 + h * 0.44, a1 = new V(), a2 = new V();
  function arc(i, h, t, o) {
    const head = at(h);
    if (i < BALL) {
      const y = 1 - (i + 0.5) / BALL * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996, roll = h * 9 + t * 0.4;
      Z.set(Math.cos(a + roll) * r, y, Math.sin(a + roll) * r); X.set(-Z.z, 0, Z.x).normalize();
      flight(head, o.p).addScaledVector(Z, 0.62); face(o); o.s.set(0.155, 0.13, 0.07);
      o.c.copy(Math.abs(y) < 0.13 || Math.abs(Math.sin(a)) * r < 0.13 ? ink : white); return;
    }
    const n = i - BALL, arm = n % ARMS, f = Math.floor(n / ARMS) / ALONG, u = head - 0.012 - f * 0.4;
    flight(u, a1); flight(u + 0.004, a2); X.subVectors(a2, a1).normalize(); Z.set(0, 0, 1); face(o);
    const taper = Math.pow(1 - f, 0.8);
    o.p.copy(a1).addScaledVector(Y, (arm - 2) * (0.17 + f * 0.17)); o.p.z += (arm - 2) * 0.12 * (1 + f * 2);
    o.s.set(0.062, lerp(0.022, 0.1, taper), lerp(0.03, 0.14, taper)); o.c.copy(arm % 2 ? ink : white);
  }

  /* 4 · people finding each other: nodes link up one by one */
  const NODES = Array.from({ length: 12 }, (_, i) => { const y = 1 - (i + 0.5) / 12 * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; return new V(Math.cos(a) * r * 2.55, y * 1.75, Math.sin(a) * r * 1.9); });
  const LINKS = [];
  NODES.forEach((a, i) => NODES.map((b, j) => [a.distanceTo(b), j]).sort((p, q) => p[0] - q[0]).slice(1, 6).forEach(([, j]) => { if (!LINKS.some(([p, q]) => p === j && q === i)) LINKS.push([i, j]); }));
  LINKS.length = Math.min(LINKS.length, 28);
  const BALLS = 432, LN = (N - BALLS) / 28;
  const rot = (v, cs, sn) => { const x = v.x * cs + v.z * sn; v.z = -v.x * sn + v.z * cs; v.x = x; };
  function net(i, h, t, o) {
    const turn = -0.5 + h * 0.9 + t * 0.03, cs = Math.cos(turn), sn = Math.sin(turn);
    if (i < BALLS) {
      const n = Math.floor(i / 36), y = 1 - (i % 36 + 0.5) / 18, r = Math.sqrt(1 - y * y), a = i % 36 * 2.39996, size = 0.2 + (n * 5 % 4) * 0.055;
      Z.set(Math.cos(a) * r, y, Math.sin(a) * r); X.set(-Z.z, 0, Z.x).normalize(); o.p.copy(NODES[n]).addScaledVector(Z, size);
      rot(o.p, cs, sn); rot(Z, cs, sn); rot(X, cs, sn); face(o);
      o.s.set(size * 0.72, size * 0.66, 0.09); o.c.copy(n % 3 === 1 ? red : blue); return;
    }
    const l = Math.floor((i - BALLS) / LN), [a, b] = LINKS[l % LINKS.length], grow = ease(h * 3.4 - l / 28 * 2.2 + 0.5);
    o.p.lerpVectors(NODES[a], NODES[b], ((i - BALLS) % LN + 0.5) / LN * grow); X.subVectors(NODES[b], NODES[a]).normalize();
    rot(o.p, cs, sn); rot(X, cs, sn); Z.set(0, 0.3, 1); face(o);
    o.s.set(NODES[a].distanceTo(NODES[b]) / LN * grow * 0.86, 0.045, 0.045); o.c.copy(ink);
  }

  /* 5 · four rings, one for each pillar, turning inside each other … */
  const ringQ = [0, 1, 2, 3].map((k) => new THREE.Quaternion().setFromEuler(new THREE.Euler(k * 0.78, k * 0.42 + 0.3, 0)));
  const qq = new THREE.Quaternion(), axis = new V(0.2, 1, 0.1).normalize(), RC = [blue, red, ink, pale];
  function rings(i, h, t, o) {
    const k = i % 4, n = Math.floor(i / 4), a = Math.floor(n / 3) / 120 * Math.PI * 2, r = 1.18 + k * 0.2;
    X.set(-Math.sin(a), Math.cos(a), 0); Z.set(Math.cos(a), Math.sin(a), 0); o.p.copy(Z).multiplyScalar(r); o.p.z = (n % 3 - 1) * 0.12;
    qq.setFromAxisAngle(axis, (h * 3 + t * 0.12) * (k % 2 ? 1 : -1)).multiply(ringQ[k]);
    o.p.applyQuaternion(qq); X.applyQuaternion(qq); Z.applyQuaternion(qq); face(o); o.s.set(r * 0.055, 0.105, 0.07); o.c.copy(RC[k]);
  }
  /* … and the mark: each ring's slats fill one stroke */
  const STEP = 0.0745, spots = Object.keys(STROKES).map((key) => {
    const pts = strokeShape(THREE, key).getPoints(), out = [];
    const inside = (x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if (a.y > y !== b.y > y && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; };
    for (let y = 2.1; y > -2.1; y -= STEP) for (let x = -2.3; x < 2.3; x += STEP) if (inside(x, y)) out.push([x, y]);
    return out;
  });
  function mark(i, h, t, o) {
    const k = i % 4, list = spots[k], [x, y] = list[Math.floor(Math.floor(i / 4) * list.length / 360) % list.length];
    o.p.set(x, y, k ? 0.07 : 0.02); o.q.identity(); const z = STEP * 0.94 * (1 - ease((h - 0.72) / 0.12)); o.s.set(z, z, 0.2); o.c.copy(k ? markRed : markBlue);
  }

  /* carry a slat from form f to form g */
  const A = slot(), B = slot(), D = slot(), E = slot();
  function blend(i, f, hf, g, hg, m, t, o, a, b, reach) {
    const e = ease(m * 1.55 - rnd(i) * 0.3 - (i % 48) / 48 * 0.25);
    if (e <= 0) return f(i, hf, t, o); if (e >= 1) return g(i, hg, t, o);
    f(i, hf, t, a); g(i, hg, t, b);
    const swing = Math.sin(e * Math.PI) * reach;
    o.p.lerpVectors(a.p, b.p, e); o.p.x += swing * (rnd(i + 9) - 0.5) * 1.5; o.p.y += swing * (rnd(i + 5) - 0.35); o.p.z += swing * (rnd(i + 2) * 1.3 - 0.1);
    o.q.slerpQuaternions(a.q, b.q, e); o.s.lerpVectors(a.s, b.s, e); o.c.lerpColors(a.c, b.c, e);
  }
  const whole = (i, h, t, o) => blend(i, rings, h, mark, h, (h - 0.36) / 0.34, t, o, D, E, 0.5);

  const forms = [screen, book, lattice, arc, net, whole], out = slot(), mat = new THREE.Matrix4();
  /** Place every slat: between chapter k−1 and k by m, with each chapter's own progress in h. */
  function place(mesh, k, m, h, t) {
    for (let i = 0; i < N; i++) {
      if (m >= 1) forms[k](i, h[k], t, out); else blend(i, forms[k - 1], h[k - 1], forms[k], h[k], m, t, out, A, B, 1);
      mat.compose(out.p, out.q, out.s); mat.toArray(mesh.instanceMatrix.array, i * 16); out.c.toArray(mesh.instanceColor.array, i * 3);
    }
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  }
  return { place, tiles, ball: (h, v) => flight(at(h), v) };
}
