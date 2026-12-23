// One way to put real-time 3D on a page. Loads Three.js only when the stage is near, pauses off screen,
// lowers its resolution on slow machines, and leaves the HTML poster in place if WebGL is missing or fails.
import { gsap } from './motion.js';
import { reduced, saveData, campus } from './site.js';

export const BRAND = { blue: 0x0000ff, red: 0xff0000, ink: 0x06062b, night: 0x04041c, paper: 0xf4f4f6, grey: 0xe6e6e9, white: 0xffffff };

const loaded = new Promise((go) => { if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true }); });
let line = loaded;

/**
 * stage(hostEl, setup, options) → { invalidate(), destroy(), ready }
 * setup({ THREE, scene, camera, renderer, host, reduced, phone, invalidate }) returns
 *   { frame(time, dt), resize(width, height, aspect), dispose() }   (all optional; may be async)
 * With reduced motion nothing runs on a clock: a frame is drawn on load, on resize and when you call invalidate().
 */
export function stage(host, setup, { fov = 32, maxDpr = 1.5, shadows = false, env = 0.7, near = '100%' } = {}) {
  let api = {}, renderer, scene, camera, visible = false, dead = false, dirty = true, dpr, slow = 0, frames = 0, time = 0;
  let resolve; const ready = new Promise((r) => { resolve = r; });
  const fail = (why) => { dead = true; gsap.ticker.remove(tick); host.removeAttribute('data-ready'); host.dataset.fallback = why; resolve(false); };
  const invalidate = () => { dirty = true; };

  function size() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h || !renderer) return;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix(); api.resize?.(w, h, w / h); dirty = true;
  }
  function tick(_, ms) {
    if (dead || !visible || document.hidden) return;
    if (reduced && !dirty) return;
    dirty = false;
    const dt = Math.min(ms, 50) / 1000; if (!reduced) time += dt;
    api.frame?.(time, dt); renderer.render(scene, camera);
    if (!host.dataset.ready) { host.dataset.ready = ''; resolve(true); }
    // Too slow for too long: draw fewer pixels rather than drop frames.
    if (++frames > 30) { slow = ms > 26 ? slow + 1 : Math.max(0, slow - 1); if (slow > 24 && dpr > 0.7) { dpr = Math.max(0.7, dpr * 0.8); slow = 0; size(); } }
  }
  async function boot() {
    try {
      const THREE = await import('../vendor/three.min.js');
      const look = campus && await import('./theme-campus.js');
      if (dead) return;
      dpr = Math.min(devicePixelRatio || 1, maxDpr);
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.debug.checkShaderErrors = false; // the check blocks the page once per shader; set true when writing one
      renderer.toneMapping = THREE.NeutralToneMapping; // keeps the logo's blue and red true
      if (shadows) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; }
      scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100); camera.position.z = 10;
      if (env) { // soft studio light. Its shaders build in the background first, against the same kind of target they will draw to
        const g = new THREE.PMREMGenerator(renderer), room = new THREE.RoomEnvironment(); g._setSize(256); // private calls: recheck when the vendored three changes
        renderer.setRenderTarget(g._getSourceTarget(true)); const built = renderer.compileAsync(room, camera); renderer.setRenderTarget(null); await built; if (dead) return;
        const filters = new THREE.Scene(), draw = g._cubeMapGenerator, target = g._allocateTarget(); // the two lighting filters too: built on first use, they froze the page for a third of a second
        g._cubeMapGenerator = { render: (t, level, m) => { if (!filters.children.some((c) => c.material === m)) filters.add(new THREE.Mesh(new THREE.BoxGeometry(), m)); } };
        g._applyPMREM(target); g._cubeMapGenerator = draw;
        renderer.setRenderTarget(target); const filtersBuilt = renderer.compileAsync(filters, camera); renderer.setRenderTarget(null); await filtersBuilt; target.dispose(); if (dead) return;
        scene.environment = look ? await look.surroundings(THREE, g) : g.fromScene(room).texture; scene.environmentIntensity = env; g.dispose();
      }
      const c = renderer.domElement; c.setAttribute('aria-hidden', 'true');
      c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail('context-lost'); });
      host.append(c);
      api = (await setup({ THREE, scene, camera, renderer, host, reduced, phone: innerWidth < 900, invalidate })) || {};
      if (look) await look.dress(THREE, scene);
      size(); await renderer.compileAsync(scene, camera); if (dead) return; // shaders build in the background, so the page never freezes
      new ResizeObserver(size).observe(host);
      if (!visible) { api.frame?.(0, 0); renderer.render(scene, camera); } // the first drawing is the slow one: do it before anyone is looking
      gsap.ticker.add(tick);
    } catch (e) { console.warn('3D unavailable, showing the poster:', e.message); fail('error'); }
  }
  const off = new URLSearchParams(location.search).has('no3d');
  if (saveData || off) { fail(off ? 'off' : 'save-data'); }
  else {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; dirty = true; }, { rootMargin: '10%' }).observe(host);
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) start(); }, { rootMargin: near }); io.observe(host);
    let begun; const start = () => { io.disconnect(); return (begun ??= boot()); };
    // With memory to spare, get ready while the visitor reads the top of the page: one scene at a time, only when the browser has nothing else to do
    if (navigator.deviceMemory >= 4) { const idle = () => new Promise((go) => requestIdleCallback(go)); line = Promise.all([line, loaded]).then(idle).then(() => dead || start()); }
  }
  return { ready, invalidate, destroy() { dead = true; gsap.ticker.remove(tick); api.dispose?.(); renderer?.dispose(); renderer?.domElement.remove(); } };
}

/** Painted-enamel material in the logo's colours. Pair with one DirectionalLight of 1–1.6: more washes the colour out. */
export const enamel = (THREE, color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.35, envMapIntensity: 0.55, ...o });
