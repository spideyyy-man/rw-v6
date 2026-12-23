// One small red figure walks through six spaces, one per life skill. Everything is a function of u:
// u = -1…0 the school gate (real film), 0…6 the six skills. The still version draws one frame per skill.
import { gsap, ScrollTrigger, film, reduced } from './motion.js';
import { setTone } from './site.js';
import { stage, enamel, BRAND } from './stage3d.js';
import { strokeGeometry } from './mark.js';

const world = document.querySelector('[data-world]'), host = world.querySelector('[data-stage]');
const panels = [...world.querySelectorAll('[data-panel]')], tones = panels.map((p) => p.dataset.tone);
const GAP = 40, HOLD = 0.84; // each space stands 40 units further on; the last 16% of a chapter is the walk to the next
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const state = { u: reduced ? 0 : -1 };

function build({ THREE, scene, camera, renderer }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), spaces = [];
  const mat = (c, o) => enamel(THREE, c, o);
  const cast = (m, on = true) => { m.castShadow = on; m.receiveShadow = true; return m; };

  // The person: a turned form and a head. No face, no gender, any child.
  const body = new THREE.LatheGeometry([[0, 0], [0.33, 0], [0.36, 0.05], [0.3, 0.4], [0.23, 0.8], [0.17, 0.98], [0.08, 1.06], [0, 1.08]].map(([x, y]) => new THREE.Vector2(x, y)), 28);
  const head = new THREE.SphereGeometry(0.23, 24, 16); head.translate(0, 1.33, 0);
  const person = THREE.mergeGeometries([body, head]);
  const hero = cast(new THREE.Mesh(person, mat(BRAND.red))); scene.add(hero);

  const O = new THREE.Object3D();
  const crowd = (n, material) => { const m = cast(new THREE.InstancedMesh(person, material, n)); m.frustumCulled = false; return m; };
  const put = (m, i, x, y, z, s = 1, rx = 0, rz = 0, sy = s) => { O.position.set(x, y, z); O.rotation.set(rx, 0, rz); O.scale.set(s, sy, s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); };
  const space = (make) => { const g = new THREE.Group(); g.position.z = -spaces.length * GAP; scene.add(g); spaces.push({ g, ...make(g) }); };

  /* 1 Confidence: out of the crowd, up a step, into the light */
  space((g) => {
    const seats = [];
    for (let r = 0; r < 7; r++) { const R = 4.1 + r * 1.15, n = 9 + r * 3; for (let i = 0; i < n; i++) { const a = lerp(-1.25, 1.25, (i + (r % 2) * 0.5) / n); if (Math.abs(a) > 0.09 + 0.25 / R || r > 5) seats.push([Math.sin(a) * R, Math.cos(a) * R, r]); } }
    const m = crowd(seats.length, mat(0x2a2aff)); g.add(m);
    const step = cast(new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.78, 0.32, 64), mat(BRAND.white))); step.position.y = 0.16; g.add(step);
    const mic = new THREE.Group(), dark = mat(0x3a3a8c);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.25, 12), dark); pole.position.y = 0.62;
    const top = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.16, 6, 16), dark); top.position.y = 1.32; top.rotation.x = -0.9;
    mic.add(cast(pole), cast(top)); mic.position.set(0, 0.32, 0.72); g.add(mic);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.7, 9, 48, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 0 } },
      vertexShader: 'varying float h; void main(){ h=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float k; varying float h; void main(){ gl_FragColor=vec4(.82,.84,1.,k*.2*pow(1.-h,1.6)); }' })); cone.position.y = 4.8; g.add(cone);
    return {
      hero: (q) => { const k = ss(0.02, 0.62, q); return V(0, 0.32 * ss(0.78, 0.9, k), lerp(9.5, 0.05, k)); },
      cam: (q) => [V(lerp(4.6, 1.7, ss(0, 1, q)), lerp(5.4, 2.9, ss(0, 1, q)), lerp(15.5, 9.4, ss(0, 1, q))), V(0, 0.9, lerp(2.4, 0, ss(0, 1, q)))],
      set: (q) => { const lit = ss(0.5, 0.75, q); cone.material.uniforms.k.value = lit; seats.forEach(([x, z, r], i) => put(m, i, x, 0, z, 0.92 + ((i * 7) % 5) * 0.04, -0.13 * ss(0.55 + r * 0.03, 0.75 + r * 0.03, q))); m.instanceMatrix.needsUpdate = true; }
    };
  });

  /* 2 Communication: two voices; one listens and reshapes until they fit */
  space((g) => {
    const N = 11, bar = new THREE.RoundedBoxGeometry(1, 0.2, 0.62, 3, 0.05);
    const a = cast(new THREE.InstancedMesh(bar, mat(BRAND.red), N)), b = cast(new THREE.InstancedMesh(bar, mat(BRAND.blue), N)); a.frustumCulled = b.frustumCulled = false; g.add(a, b);
    const other = cast(new THREE.Mesh(person, mat(BRAND.blue))); other.position.set(3.55, 0, 0); other.scale.setScalar(1.45); g.add(other);
    const L = Array.from({ length: N }, (_, i) => 1.75 + Math.sin(i * 1.35 + 0.6) * 0.62 + Math.sin(i * 2.9) * 0.24), wrong = Array.from({ length: N }, (_, i) => 1.35 + Math.cos(i * 2.3) * 0.55), W = 5.1;
    return {
      heroScale: 1.45, hero: () => V(-3.55, 0, 0),
      cam: (q) => [V(lerp(-3.4, 1.1, ss(0, 1, q)), 2.5, lerp(10.4, 11.4, q)), V(0, 1.3, 0)],
      set: (q) => {
        for (let i = 0; i < N; i++) {
          const y = 0.3 + i * 0.226, say = ss(0.02 + i * 0.022, 0.16 + i * 0.022, q), hear = ss(0.4 + i * 0.03, 0.56 + i * 0.03, q), tryIt = ss(0.2 + i * 0.015, 0.34 + i * 0.015, q);
          const l = Math.max(0.001, L[i] * say), r = Math.max(0.001, lerp(wrong[i], W - L[i] - 0.05, hear) * tryIt);
          O.rotation.set(0, 0, 0); O.scale.set(l, 1, 1); O.position.set(-W / 2 + l / 2, y, 0); O.updateMatrix(); a.setMatrixAt(i, O.matrix);
          O.scale.set(r, 1, 1); O.position.set(W / 2 - r / 2, y, 0); O.updateMatrix(); b.setMatrixAt(i, O.matrix);
        }
        a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = true;
      }
    };
  });

  /* 3 Decision-making: many paths, one chosen */
  space((g) => {
    const ribbon = (pts, w, y) => {
      const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, y, z))), n = 90, pos = [], idx = [];
      for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), t = c.getTangentAt(i / n); pos.push(p.x - t.z * w, y, p.z + t.x * w, p.x + t.z * w, y, p.z - t.x * w); if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return { geo, c, n };
    };
    const dim = new THREE.MeshBasicMaterial({ color: 0x3434e0, side: THREE.DoubleSide }), end = new THREE.CylinderGeometry(0.72, 0.72, 0.14, 40);
    const trunk = [[0, 7], [0, 4.4], [0, 2.2]];
    [[[-1.6, 0.4], [-4.3, -1.6], [-5.2, -5]], [[-1.6, 0.4], [-2.7, -2.2], [-2, -6.4]], [[1.6, 0.6], [4.2, -0.6], [5.9, -3.2]], [[0.9, -0.4], [0.2, -3.4], [0.6, -8.6]]].forEach((b) => { g.add(new THREE.Mesh(ribbon([...trunk, ...b], 0.24, 0.02).geo, dim)); const [x, z] = b[2], d = new THREE.Mesh(end, dim); d.position.set(x, 0.05, z); g.add(d); });
    const chosen = [...trunk, [1, -0.1], [2.5, -2.6], [3.1, -6.6]]; g.add(new THREE.Mesh(ribbon(chosen, 0.24, 0.02).geo, dim));
    const way = ribbon(chosen, 0.3, 0.05), lit = new THREE.Mesh(way.geo, new THREE.MeshBasicMaterial({ color: BRAND.white, side: THREE.DoubleSide })); lit.receiveShadow = true; g.add(lit);
    const goal = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1, 0.22, 48), mat(BRAND.white))); goal.position.set(3.1, 0.11, -6.6); g.add(goal);
    const walk = (q) => 0.34 * ss(0, 0.26, q) + 0.66 * ss(0.46, 0.92, q); // stops at the fork to think
    return {
      hero: (q) => { const k = walk(q), p = way.c.getPointAt(k); return V(p.x, 0.05 + 0.17 * ss(0.93, 0.98, k), p.z); },
      cam: (q) => [V(lerp(-1.2, -2.6, q), lerp(9.8, 6.4, ss(0.2, 1, q)), lerp(12.5, 7.2, ss(0.2, 1, q))), V(lerp(0, 1.5, q), 0, lerp(-0.4, -3.2, q))],
      set: (q) => { way.geo.setDrawRange(0, Math.round(clamp(walk(q) + 0.02) * way.n) * 6); goal.scale.setScalar(0.72 + 0.28 * ss(0.8, 0.95, q)); }
    };
  });

  /* 4 Responsibility: a day's duties arrive one by one; the beam tips, and is brought level */
  space((g) => {
    const beam = new THREE.Group(); beam.position.y = 2.42; g.add(beam);
    const plank = cast(new THREE.Mesh(new THREE.RoundedBoxGeometry(7.4, 0.14, 0.95, 3, 0.05), mat(BRAND.ink))); beam.add(plank);
    const blue = mat(BRAND.blue), white = mat(BRAND.white);
    const things = [ // [mesh, x, height above plank, weight]
      [new THREE.Mesh(new THREE.RoundedBoxGeometry(1.15, 0.8, 0.7, 3, 0.12), blue), -2.7, 0.47, 1],
      [new THREE.Mesh(new THREE.SphereGeometry(0.44, 32, 24), white), 2.55, 0.51, 1],
      [new THREE.Mesh(new THREE.RoundedBoxGeometry(1.0, 0.2, 0.72, 2, 0.04), white), -1.15, 0.17, 0.7],
      [new THREE.Mesh(new THREE.RoundedBoxGeometry(0.9, 0.2, 0.66, 2, 0.04), blue), -1.1, 0.38, 0.5],
      [new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.05, 32), blue), 1.2, 0.6, 1.35]
    ];
    const balance = things.reduce((s, [, x, , w]) => s + x * w, 0);
    things.forEach(([m]) => beam.add(cast(m)));
    return {
      heroScale: 1.65, hero: (q) => V(-0.12 * Math.sin(q * 9) * (1 - ss(0.7, 0.85, q)), 0, 0),
      cam: (q) => [V(lerp(3.2, -1.6, q), lerp(2.2, 3, q), 11.8), V(0, 1.95, 0)],
      set: (q) => {
        let tilt = 0;
        things.forEach(([m, x, y, w], i) => { const t = 0.06 + i * 0.13, k = ss(t, t + 0.1, q); m.position.set(x, y + (1 - k) * 5, 0); m.visible = k > 0.001; m.rotation.y = (1 - k) * 1.5; tilt += ss(t + 0.08, t + 0.16, q) * x * w; });
        beam.rotation.z = -(tilt - balance * ss(0.72, 0.88, q)) * 0.045 + Math.sin(q * 40) * 0.018 * (1 - ss(0.72, 0.88, q));
      }
    };
  });

  /* 5 Social adaptability: a circle, all sizes, opens to let one more in */
  space((g) => {
    const N = 11, R = 3.5, kinds = [mat(BRAND.blue), mat(BRAND.ink), mat(0x8c8cff)], sets = kinds.map((k, j) => crowd(Math.ceil((N - j) / 3), k)); sets.forEach((s) => g.add(s));
    const size = Array.from({ length: N }, (_, i) => 0.88 + ((i * 5) % 7) * 0.085);
    const turn = (q) => 0.5 * ss(0.62, 1, q);
    return {
      hero: (q) => { const k = ss(0.04, 0.58, q), a = turn(q), r = lerp(9.5, R, k); return V(Math.sin(a) * r, 0, Math.cos(a) * r); },
      cam: (q) => [V(lerp(5.5, 1.6, q), lerp(4.4, 8.2, ss(0.1, 1, q)), lerp(12.6, 9, ss(0.1, 1, q))), V(0, 0.4, lerp(1.2, 0.2, q))],
      set: (q) => {
        const open = ss(0.22, 0.56, q), near = ss(0.5, 0.66, q);
        for (let i = 0; i < N; i++) {
          const shut = ((i + 0.5) / N) * Math.PI * 2, made = ((i + 1) / (N + 1)) * Math.PI * 2, a = lerp(shut, made, open) + turn(q), lean = 0.1 * near, s = size[i];
          put(sets[i % 3], Math.floor(i / 3), Math.sin(a) * R, 0, Math.cos(a) * R, s, -Math.cos(a) * lean, Math.sin(a) * lean, s * (1 + 0.1 * (i % 2)));
        }
        sets.forEach((s) => { s.instanceMatrix.needsUpdate = true; });
      }
    };
  });

  /* 6 Real-world readiness: the scale opens to a horizon */
  space((g) => {
    const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0); const lots = [];
    for (let x = -13; x <= 13; x++) for (let z = 1; z <= 19; z++) { if (Math.abs(x) < 1) continue; const n = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1; if (n < 0.4) continue; lots.push([x * 1.7 + (x > 0 ? -0.4 : 0.4), -z * 1.7 + 2, 0.25 + n * n * (0.7 + z * 0.2) * Math.min(1, Math.abs(x) / 4), z + Math.abs(x) * 0.4, n]); }
    const m = cast(new THREE.InstancedMesh(box, mat(BRAND.white), lots.length)); m.frustumCulled = false; g.add(m);
    const tint = new THREE.Color(); lots.forEach(([, , , , n], i) => m.setColorAt(i, tint.set([0xffffff, 0x8c8cff, 0x3a3aff][Math.floor(n * 91) % 3])));
    const road = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 46), new THREE.MeshStandardMaterial({ color: BRAND.white, roughness: 0.9 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, -14); road.receiveShadow = true; g.add(road);
    const y = cast(new THREE.Mesh(strokeGeometry(THREE, 'y', { depth: 0.5 }), mat(BRAND.white))); y.scale.setScalar(4.2); y.position.set(0, 5.6, -35); g.add(y);
    return {
      hero: (q) => V(0, 0.02, lerp(5, -5, ss(0, 1, q))),
      cam: (q) => { const k = ss(0.05, 1, q); return [V(lerp(1.1, 3.4, k), lerp(1.6, 4.9, k), lerp(9.8, 7.2, k)), V(0, lerp(1.4, 2.5, k), lerp(-2, -14, k))]; },
      set: (q) => { lots.forEach(([x, z, h, d], i) => { const k = ss(d * 0.026, d * 0.026 + 0.3, q); O.rotation.set(0, 0, 0); O.position.set(x, 0, z); O.scale.set(1.02, Math.max(0.02, h * k), 1.1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.instanceMatrix.needsUpdate = true; }
    };
  });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShadowMaterial({ color: 0x000020, opacity: 0.22 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 50 }); scene.add(sun, sun.target);

  let back = 1; const at = (i, v) => { v.z -= i * GAP; return v; };
  function pose(u) {
    const i = clamp(Math.floor(u), 0, 5), f = clamp(u - i), q = clamp(f / HOLD), b = i < 5 ? ss(HOLD, 1, f) : 0, s = spaces[i], n = spaces[i + 1];
    spaces.forEach((sp, k) => { sp.g.visible = k === i || (b > 0 && k === i + 1); });
    s.set(q); if (b) n.set(0);
    const p = at(i, s.hero(q)), [c, l] = s.cam(q); at(i, c); at(i, l); let size = s.heroScale || 1;
    c.sub(l).multiplyScalar(back).add(l);
    if (b) { const [c2, l2] = n.cam(0); at(i + 1, c2); at(i + 1, l2); c2.sub(l2).multiplyScalar(back).add(l2); c.lerp(c2, b); l.lerp(l2, b); p.lerp(at(i + 1, n.hero(0)), b); p.y += Math.sin(b * Math.PI) * 1.2; size = lerp(size, n.heroScale || 1, b); }
    hero.position.copy(p); hero.scale.setScalar(size);
    camera.position.copy(c); camera.lookAt(l);
    floor.position.set(0, 0, l.z); sun.target.position.set(0, 0, l.z); sun.position.set(-6, 15, l.z + 9);
  }
  function stills() { // still version: draw each skill once into its own figure
    panels.forEach((panel, i) => {
      const fig = panel.querySelector('[data-fig]'); let c = fig.querySelector('canvas'); if (!c) { c = document.createElement('canvas'); fig.prepend(c); }
      pose(i + HOLD * 0.97); renderer.render(scene, camera); const d = renderer.domElement; c.width = d.width; c.height = d.height; c.getContext('2d').drawImage(d, 0, 0);
    });
  }
  return { frame: () => (reduced ? stills() : pose(clamp(state.u, 0, 6))), resize: (w, h, aspect) => { back = Math.max(1, 1.42 / aspect); } };
}

const st = stage(host, build, { fov: 34, shadows: true, near: '150%' });

if (!reduced && !('fallback' in host.dataset)) {
  const gate = world.querySelector('[data-gate]'), hole = gate.querySelector('[data-gate-film]'), text = gate.querySelector('[data-gate-text]');
  world.classList.add('is-live'); panels.forEach((p) => p.removeAttribute('data-tone')); // the world carries the tone now
  let reel; film(gate.querySelector('[data-film]'), 'walk-7-gate-again').then((f) => { reel = f; update(); }).catch(() => {}); // the photograph underneath stays
  const update = () => {
    const u = state.u, g = clamp(u + 1), open = ss(0.62, 1, g);
    reel?.set(g / 0.7);
    // Walk through the gate: a doorway in the film grows until the film is gone.
    const x = 50, y = 58, w = open ** 2.4 * 62, up = open ** 1.15 * 70, dn = open ** 1.15 * 60 /* a tall doorway first, then wide */;
    [['--l', x - w], ['--r', x + w], ['--t', y - up], ['--b', y + dn]].forEach(([k, v]) => hole.style.setProperty(k, clamp(v, -5, 105) + '%'));
    gsap.set(text, { autoAlpha: 1 - ss(0.55, 0.68, g) }); gate.style.visibility = u >= 0 ? 'hidden' : '';
    const now = clamp(Math.floor(u + 0.08), 0, 5); setTone(world, u < -0.45 ? 'grey' : tones[now]);
    panels.forEach((p, i) => { const f = u - i, a = i === 5 ? ss(0, 0.08, f) : ss(0, 0.08, f) * (1 - ss(HOLD - 0.05, HOLD + 0.03, f)); gsap.set(p, { autoAlpha: a, y: (1 - a) * (f < 0.4 ? 28 : -28) }); });
  };
  const tl = gsap.to(state, { u: 6, ease: 'none', onUpdate: update, scrollTrigger: { trigger: world, start: 'top top', end: 'bottom bottom', scrub: 0.5 } });
  update();
  st.ready.then((ok) => { if (ok) return; // 3D failed late: fall back to the drawn version
    tl.scrollTrigger.kill(); tl.kill(); world.classList.remove('is-live'); world.dataset.tone = 'grey'; gate.style.visibility = ''; gsap.set([text, ...panels], { clearProps: 'all' }); panels.forEach((p, i) => { p.dataset.tone = tones[i]; }); ScrollTrigger.refresh();
  });
}
