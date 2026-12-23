// The two 3D scenes of the Extracurricular page. Both are pure functions of scroll: set(0–1).
import { gsap } from './motion.js';
import { stage, enamel, BRAND } from './stage3d.js';

const clamp = gsap.utils.clamp(0, 1), span = (p, a, b) => clamp((p - a) / (b - a)), mix = gsap.utils.interpolate;
const io = gsap.parseEase('power2.inOut'), out = gsap.parseEase('power3.out');
/** Read a keyframe table [[p, ...values], …] at p, eased between rows. */
function keys(table, p) {
  let i = 0; while (i < table.length - 2 && p > table[i + 1][0]) i++;
  const a = table[i], b = table[i + 1], k = gsap.parseEase('sine.inOut')(span(p, a[0], b[0]));
  return a.slice(1).map((v, n) => mix(v, b[n + 1], k));
}
function driver(host, build, still, opts) {
  let p = still ?? 0, view;
  const s = stage(host, (kit) => { view = build(kit); return { frame: () => view.at(p), resize: (w, h) => view.resize?.(w, h) }; }, opts);
  return { set(v) { p = v; s.invalidate(); } };
}

/* ------------------------------------------------ one rally: shuttle → volleyball → runner's line */
// Hits: x, y, z, height of the arc to the next one. Metres along one long blue floor.
const HITS = [[-6.2, 1.5, 1.6, 3.6], [5.2, 1.2, -1.6, 6.4], [18.5, 2, 1.8, 4.6], [30, 1.6, -1.8, 3.4], [41, 0.5, 0, 0], [84, 0.5, 0, 0]];
const WHEN = [0.0, 0.3, 0.47, 0.71, 0.79, 1];
function path(s) { // s: 0–5, whole numbers are hits
  const i = Math.min(4, Math.floor(s)), k = s - i, a = HITS[i], b = HITS[i + 1];
  return [mix(a[0], b[0], k), mix(a[1], b[1], k) + a[3] * 4 * k * (1 - k), mix(a[2], b[2], k)];
}
const along = (p) => { let i = 0; while (i < 4 && p > WHEN[i + 1]) i++; return i + span(p, WHEN[i], WHEN[i + 1]); };

export function court(host, reduced) {
  return driver(host, ({ THREE, scene, camera, phone, host: el }) => {
    const flat = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
    const line = flat(0xa6a6ff), deep = flat(0x0000c8), white = flat(0xffffff);
    const lines = []; // each line grows from its start when its court is reached
    const add = (x0, z0, x1, z1, from, w = 0.09) => {
      const L = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(1, w).rotateX(-Math.PI / 2).translate(0.5, 0, 0), m = new THREE.Mesh(g, line);
      m.position.set(x0, 0.01, z0); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); scene.add(m); lines.push({ m, L, from });
    };
    const slab = (x, w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), deep); m.position.set(x, -0.01, 0); scene.add(m); };
    const box = (cx, hx, hz, from) => { add(cx - hx, -hz, cx + hx, -hz, from); add(cx - hx, hz, cx + hx, hz, from + 0.02); add(cx - hx, -hz, cx - hx, hz, from); add(cx + hx, -hz, cx + hx, hz, from + 0.05); };
    const net = (x, half, top, low) => {
      const pts = []; for (let y = low; y <= top + 0.01; y += (top - low) / 6) pts.push(x, y, -half, x, y, half); for (let z = -half; z <= half + 0.01; z += 0.3) pts.push(x, low, z, x, top, z);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xb9b9ff, transparent: true, opacity: 0.75 })));
      const tape = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, half * 2), white); tape.position.set(x, top, 0); scene.add(tape);
      for (const z of [-half - 0.05, half + 0.05]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, top + 0.05, 12), white); post.position.set(x, top / 2, z); scene.add(post); }
    };
    // Badminton (6.1 × 13.4 m), volleyball (9 × 18 m), six running lanes
    slab(0, 15.4, 8.1); box(0, 6.7, 3.05, -0.04); add(-6.7, -2.59, 6.7, -2.59, 0); add(-6.7, 2.59, 6.7, 2.59, 0); for (const s of [-1, 1]) { add(s * 1.98, -3.05, s * 1.98, 3.05, 0.02); add(s * 1.98, 0, s * 6.7, 0, 0.04); add(s * 5.94, -3.05, s * 5.94, 3.05, 0.05); } net(0, 3.05, 1.55, 0.79);
    slab(24.5, 20, 11); box(24.5, 9, 4.5, 0.36); add(21.5, -4.5, 21.5, 4.5, 0.42); add(27.5, -4.5, 27.5, 4.5, 0.44); add(24.5, -4.5, 24.5, 4.5, 0.4); net(24.5, 4.5, 2.43, 1.43);
    slab(66, 56, 9.4); for (let i = -3; i <= 3; i++) add(39, i * 1.22 + 0.61, 94, i * 1.22 + 0.61, 0.68 + Math.abs(i) * 0.012, 0.08);
    const fin = new THREE.Mesh(new THREE.PlaneGeometry(9, 9.4).rotateX(-Math.PI / 2), white); fin.position.set(92, 0.02, 0); scene.add(fin);

    // Shuttlecock, drawn about ten times life size so it can carry the scene
    const shuttle = new THREE.Group(), feather = new THREE.Shape();
    feather.moveTo(-0.02, 0); feather.lineTo(-0.03, 0.42); feather.quadraticCurveTo(-0.17, 0.62, -0.14, 0.95); feather.quadraticCurveTo(0, 1.12, 0.14, 0.95); feather.quadraticCurveTo(0.17, 0.62, 0.03, 0.42); feather.lineTo(0.02, 0);
    const fg = new THREE.ExtrudeGeometry(feather, { depth: 0.012, bevelEnabled: false, curveSegments: 6 }), fm = enamel(THREE, 0xffffff, { side: THREE.DoubleSide, clearcoat: 0, roughness: 0.75 });
    for (let i = 0; i < 16; i++) { const h = new THREE.Group(), f = new THREE.Mesh(fg, fm); f.position.set(0, 0.12, 0.17); f.rotation.set(0.42, 0.16, 0); h.rotation.y = i / 16 * Math.PI * 2; h.add(f); shuttle.add(h); }
    for (const [y, r] of [[0.36, 0.275], [0.55, 0.36]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 6, 48).rotateX(Math.PI / 2), enamel(THREE, BRAND.blue)); t.position.y = y; shuttle.add(t); }
    const cork = new THREE.Mesh(new THREE.SphereGeometry(0.2, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), fm), band = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.2, 0.15, 32), enamel(THREE, BRAND.red));
    cork.position.y = 0.02; band.position.y = 0.09; shuttle.add(cork, band); scene.add(shuttle);

    const ball = new THREE.Group(); ball.add(new THREE.Mesh(new THREE.SphereGeometry(0.62, 40, 28), enamel(THREE, 0xffffff, { roughness: 0.6 })));
    for (const [rx, rz] of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]]) for (const o of [-0.22, 0.22]) { const t = new THREE.Mesh(new THREE.TorusGeometry(Math.sqrt(0.62 ** 2 - o * o) + 0.002, 0.016, 6, 56).rotateX(Math.PI / 2), enamel(THREE, rx ? BRAND.red : BRAND.blue)); t.position.y = o; const g = new THREE.Group(); g.rotation.set(rx, 0, rz); g.add(t); ball.add(g); }
    scene.add(ball);

    // The flight, drawn behind whatever is flying
    const N = 520, curve = new THREE.CatmullRomCurve3(Array.from({ length: 261 }, (_, i) => new THREE.Vector3(...path(i / 260 * 5))));
    curve.getPoint = (t, v = new THREE.Vector3()) => v.set(...path(t * 5)); curve.getPointAt = curve.getPoint; curve.getTangentAt = curve.getTangent;
    const trail = new THREE.Mesh(new THREE.TubeGeometry(curve, N, 0.05, 6), white); scene.add(trail);
    const shade = new THREE.Mesh(new THREE.CircleGeometry(0.75, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x00005a, transparent: true, opacity: 0.55 })); scene.add(shade);
    const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(-4, 9, 7); scene.add(sun);

    // Camera, relative to the object: position x y z, then where to look
    const CAM = [[0, -3.1, 0.5, 2.3, 3, 0.5, -1.1], [0.09, -4.6, 0.8, 4.6, 2.6, 0.2, -0.6], [0.2, -1, 2.4, 12, 0.5, -0.4, 0], [0.33, -4.5, 5, 10, 1, -0.5, 0], [0.45, -1, 15.5, 6.5, -1, -1, 0], [0.52, 0, 21, 0.6, -2.5, 0, 0], [0.68, 0, 19, 0.6, -2.5, 0, 0], [0.78, -7, 2.6, 3.4, 5, 0, -0.6], [0.88, -5.2, 1.3, 1.9, 6, 0.2, -0.4], [1, -4.2, 1, 1.2, 8, 0.2, 0]];
    // Slides the picture sideways so the object is never behind the heading or the panel (+ moves it left)
    const SHIFT = [[0, -0.16], [0.08, -0.14], [0.16, 0.13], [0.36, 0.13], [0.46, -0.17], [0.7, -0.17], [0.79, 0.13], [0.95, 0.13], [1, 0]];
    const SHIFT_PHONE = [[0, 0, 0.1], [0.1, -0.24, 0.1], [0.2, -0.1, 0.15], [0.35, 0, 0.15], [0.46, 0, 0.26], [0.7, 0, 0.29], [0.8, -0.05, 0.31], [1, 0, 0.31]];
    let W = 1, H = 1;
    const up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
    return {
      resize(w, h) { 
        W = w; H = h;
        camera.fov = w / h < 0.8 ? 50 : 34; camera.updateProjectionMatrix();
      },
      at(p) {
        if (!reduced) { const [sx, sy = 0] = keys(phone ? SHIFT_PHONE : SHIFT, p); camera.setViewOffset(W, H, sx * W, sy * H, W, H); }
        const s = along(p), o = path(s), n = path(Math.min(5, s + 0.02)), k = keys(CAM, p);
        for (const l of lines) l.m.scale.x = Math.max(0.0001, io(span(p, l.from, l.from + 0.1)) * l.L);
        const swap = span(p, 0.36, 0.42), end = span(p, 0.8, 0.84);
        shuttle.position.set(...o); ball.position.set(...o);
        shuttle.scale.setScalar(Math.max(0.001, 1.25 * (1 - io(swap)))); ball.scale.setScalar(Math.max(0.001, io(swap) * (1 - 0.72 * io(end))));
        // A shuttle always flies cork first
        dir.set(n[0] - o[0], n[1] - o[1], n[2] - o[2]).normalize().negate(); shuttle.quaternion.setFromUnitVectors(up, dir); shuttle.rotateY(p * 30);
        ball.rotation.set(p * 9, p * 5, -p * 60);
        trail.geometry.setDrawRange(0, Math.floor(s / 5 * N) * 36);
        shade.position.set(o[0], 0.03, o[2]); shade.scale.setScalar(Math.max(0.25, 1.1 - o[1] * 0.12) * (1 - 0.6 * end));
        const y = 1 + (o[1] - 1) * 0.55; camera.position.set(o[0] + k[0], y + k[1], o[2] * 0.6 + k[2]); camera.lookAt(o[0] + k[3], y + k[4], o[2] * 0.6 + k[5]);
      }
    };
  }, reduced ? 0.2 : null, { env: 0.6, near: '150%' });
}

/* ------------------------------------------------ a microscope: apart → together → through the eyepiece */
export function microscope(host, reduced) {
  const labels = [...host.querySelectorAll('[data-part]')], svg = host.querySelector('.scope__lines');
  return driver(host, ({ THREE, scene, camera, phone }) => {
    const NS = 'http://www.w3.org/2000/svg', M = { white: enamel(THREE, 0xf2f2f7), ink: enamel(THREE, BRAND.ink), blue: enamel(THREE, BRAND.blue), red: enamel(THREE, BRAND.red), glass: enamel(THREE, 0xdfe6ff, { roughness: 0.1 }) };
    const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
    const cyl = (a, b, h, n = 48) => new THREE.CylinderGeometry(a, b, h, n), rbox = (w, h, d, r = 0.06) => new THREE.RoundedBoxGeometry(w, h, d, 3, r);
    const scope = new THREE.Group(); scene.add(scope); const parts = [];
    // part(home position, exploded offset, turn, when it arrives, …meshes)
    const part = (home, away, turn, t, ...ms) => { const g = new THREE.Group(); g.add(...ms); scope.add(g); parts.push({ g, home, away, turn, t }); return g; };
    part([0, 0, 0], [0, -1.15, 0], 0.5, 0, mesh(rbox(2.3, 0.3, 2.5, 0.12), M.ink, 0, 0, 0.1));
    const lamp = part([0, 0.28, 0.45], [0, -0.75, 1.3], -2, 0.1, mesh(cyl(0.34, 0.4, 0.26), M.white), mesh(cyl(0.25, 0.25, 0.04), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, 0.14, 0));
    // The arm: a C cut from one plate
    const c = new THREE.Shape(); c.moveTo(-1.05, 0); c.lineTo(-0.45, 0); c.bezierCurveTo(-0.72, 1, -0.85, 2.1, -0.2, 2.72); c.lineTo(0.42, 2.72); c.lineTo(0.42, 3.3); c.lineTo(-0.3, 3.3); c.bezierCurveTo(-1.62, 2.75, -1.42, 1, -1.05, 0);
    const arm = new THREE.ExtrudeGeometry(c, { depth: 0.36, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 24 }).translate(0, 0, -0.18).rotateY(-Math.PI / 2);
    part([0, 0.15, 0.45], [0, 0.1, -2], 0.35, 0.2, mesh(arm, M.blue));
    const slide = mesh(rbox(1.05, 0.03, 0.34, 0.01), M.red, 0, 0.09, 0);
    part([0, 1.55, 0.45], [-1.7, -0.25, 0.5], 1.1, 0.32, mesh(rbox(1.9, 0.12, 1.5, 0.05), M.ink), mesh(cyl(0.2, 0.2, 0.05), M.glass, 0, 0.05, 0), slide, mesh(rbox(0.09, 0.03, 0.6, 0.01), M.white, -0.42, 0.12, -0.1), mesh(rbox(0.09, 0.03, 0.6, 0.01), M.white, 0.42, 0.12, -0.1));
    const knob = part([0, 1.05, -0.45], [2, 0.15, 0], 3.4, 0.44, ...[-1, 1].flatMap((s) => [mesh(cyl(0.3, 0.3, 0.2).rotateZ(Math.PI / 2), M.white, s * 0.4, 0, 0), mesh(cyl(0.17, 0.17, 0.16).rotateZ(Math.PI / 2), M.red, s * 0.57, 0, 0)]));
    const lens = (a) => { const g = new THREE.Group(); g.add(mesh(cyl(0.15, 0.15, 0.34), M.white, 0, -0.28, 0), mesh(cyl(0.155, 0.155, 0.06), M.red, 0, -0.36, 0), mesh(cyl(0.12, 0.07, 0.17), M.ink, 0, -0.53, 0)); g.rotation.z = a; return g; };
    const nose = part([0, 2.62, 0.45], [1.5, 0.1, 0.9], 4, 0.55, mesh(new THREE.SphereGeometry(0.38, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1), M.ink), mesh(cyl(0.38, 0.3, 0.12), M.ink, 0, -0.05, 0), lens(0), lens(0.85), lens(-0.85));
    part([0, 3.55, 0.45], [0, 0.85, 0], 1.6, 0.68, mesh(cyl(0.31, 0.31, 1.45), M.white), mesh(cyl(0.325, 0.325, 0.1), M.blue, 0, -0.45, 0));
    const eye = part([0, 4.42, 0.45], [0, 1.65, 0], 5, 0.8, mesh(cyl(0.24, 0.24, 0.3), M.ink), mesh(cyl(0.33, 0.28, 0.2), M.ink, 0, 0.22, 0), mesh(cyl(0.21, 0.21, 0.01), new THREE.MeshBasicMaterial({ color: BRAND.night }), 0, 0.326, 0));
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: BRAND.blue, opacity: 0.16 })); floor.receiveShadow = true; scope.add(floor);
    const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(-4, 9, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 6, bottom: -5 }); sun.shadow.radius = 6; scene.add(sun);
    scope.position.y = -2.3;

    // Labels sit on a solid ground beside the model and point at the real part
    const ANCHOR = { eyepiece: [eye, 0, 0.2, 0.2], objectives: [nose, 0.35, -0.35, 0.2], slide: [slide, -0.45, 0, 0.15], focus: [knob, 0.62, 0, 0.1], light: [lamp, -0.2, 0, 0.3] };
    const SPOT = phone ? { eyepiece: [0.95, 0.24], objectives: [0.98, 0.5], slide: [0.05, 0.52], focus: [0.98, 0.72], light: [0.05, 0.76] } : { eyepiece: [0.76, 0.2], objectives: [0.86, 0.46], slide: [0.13, 0.5], focus: [0.86, 0.68], light: [0.13, 0.74] };
    const pins = labels.map((el, i) => { const l = document.createElementNS(NS, 'line'), d = document.createElementNS(NS, 'circle'); d.setAttribute('r', 4); svg.append(l, d); return { el, l, d, a: ANCHOR[el.dataset.part], s: SPOT[el.dataset.part], i }; });
    const v = new THREE.Vector3(), CAM = [[0, 7.5, 3.4, 13.2, 0], [0.34, 3.5, 2.6, 12.2, 0], [0.55, 4.6, 1.7, 9.8, 0], [0.8, 3.6, 2.2, 9.8, 0], [0.9, 0.4, 7.5, 3.6, 1.6], [1, 0, 3.1, 0.47, 2.5]];
    let W = 1, H = 1;
    return {
      resize(w, h) { W = w; H = h; camera.fov = w / h < 0.95 ? 40 : 34; camera.updateProjectionMatrix(); },
      at(p) {
        const build = span(p, 0.06, 0.5), seen = reduced ? 1 : null;
        for (const q of parts) {
          const k = 1 - out(span(build, q.t * 0.8, q.t * 0.8 + 0.34));
          q.g.position.set(q.home[0] + q.away[0] * k, q.home[1] + q.away[1] * k, q.home[2] + q.away[2] * k); q.g.rotation.y = q.turn * k;
        }
        floor.material.opacity = 0.16 * span(p, 0.2, 0.45); floor.position.y = -0.16 + parts[0].g.position.y;
        const [x, y, z, look] = keys(CAM, p); camera.position.set(x, y, z);
        camera.up.set(0, p > 0.86 ? Math.max(0.02, 1 - span(p, 0.86, 0.97)) : 1, p > 0.86 ? -span(p, 0.86, 0.97) : 0).normalize();
        camera.lookAt(0, look, p > 0.8 ? 0.45 * span(p, 0.8, 0.9) : 0); camera.updateMatrixWorld(); scope.updateMatrixWorld(true);
        for (const n of pins) {
          const k = seen ?? Math.min(io(span(p, 0.52 + n.i * 0.025, 0.58 + n.i * 0.025)), 1 - span(p, 0.8, 0.83)), on = k > 0.01;
          n.el.style.visibility = on ? 'visible' : 'hidden'; n.l.style.opacity = n.d.style.opacity = on ? 1 : 0; if (!on) continue;
          const [o, ax, ay, az] = n.a; v.set(ax, ay, az).applyMatrix4(o.matrixWorld).project(camera);
          const X = (v.x + 1) / 2 * W, Y = (1 - v.y) / 2 * H, right = n.s[0] > 0.5, lx = n.s[0] * W, ly = n.s[1] * H, w = n.el.offsetWidth;
          const left = right ? Math.min(lx, W - (phone ? 8 : 32) - w) : lx, ex = right ? left - 8 : left + w + 8;
          n.el.style.transform = `translate(${left}px,${ly}px) translateY(-50%)`; n.el.style.opacity = k;
          n.d.setAttribute('cx', X); n.d.setAttribute('cy', Y); n.l.setAttribute('x1', X); n.l.setAttribute('y1', Y); n.l.setAttribute('x2', mix(X, ex, k)); n.l.setAttribute('y2', mix(Y, ly, k));
        }
      }
    };
  }, reduced ? 0.7 : null, { shadows: true, env: 0.75, near: '150%' });
}
