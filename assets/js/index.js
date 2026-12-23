// Home: brand introduction, then one scroll story on one canvas (hero → school film → four pillars → the whole).
import { gsap, film } from './motion.js';
import { reduced, saveData } from './site.js';
import { stage, enamel } from './stage3d.js';
import { STROKES, strokeGeometry } from './mark.js';
import { makeForms, N, clamp, lerp, ease } from './index-forms.js';

const root = document.documentElement, $ = (s) => document.querySelector(s);

/* the star poster is computed, like its 3D twin */
const star = (x, y, r = 72) => `<path${x || y ? '' : ' class="mid"'} d="M` + Array.from({ length: 16 }, (_, i) => { const q = i % 2 ? r * 0.7654 : r, a = i * Math.PI / 8; return `${(x * 2 * r + q * Math.cos(a)).toFixed(1)} ${(y * 2 * r + q * Math.sin(a)).toFixed(1)}`; }).join('L') + 'Z"/>';
$('#art-star').innerHTML = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => star(x, y))).join('');

const live = !reduced && !saveData && !/[?&]no3d/.test(location.search);
let arrived = 0; // 0–1: the strokes gain their depth once the 3D stands where the poster was
if (live) { // the layout and the download come first; building the scene waits, because it would stall the introduction
  root.classList.add('is-live');
  document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href: new URL('../vendor/three.min.js', import.meta.url).href }));
}
if (root.classList.contains('intro-wait')) {
  import('./index-intro.js').then((m) => m.intro()).catch((e) => console.warn('intro skipped:', e.message)).finally(() => { root.classList.remove('intro-wait'); if (live) story(); });
} else if (live) story();
function arrive() { const o = { v: 0 }; gsap.to(o, { v: 1, duration: 1.5, onUpdate() { arrived = o.v; } }); }

function story() {
  const panels = [$('#hero'), ...document.querySelectorAll('.pillar'), $('#whole')];
  let tops = [], sizes = [], vh = innerHeight;
  const measure = () => { vh = $('#stage').clientHeight || innerHeight; tops = panels.map((p) => p.getBoundingClientRect().top + scrollY); sizes = panels.map((p) => p.offsetHeight); };
  measure(); new ResizeObserver(measure).observe($('#story')); addEventListener('resize', measure);
  const pointer = { x: 0, y: 0 };
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', (e) => { pointer.x = e.clientX / innerWidth - 0.5; pointer.y = e.clientY / innerHeight - 0.5; }, { passive: true });

  const st = stage($('#stage'), async ({ THREE, scene, camera, renderer, host }) => {
    const V = THREE.Vector3, FOV = Math.tan(camera.fov * Math.PI / 360), phone = host.clientWidth < host.clientHeight;

    const sun = new THREE.DirectionalLight(0xffffff, 1.9); sun.position.set(-3.6, 5.2, 6.5); sun.castShadow = true;
    sun.shadow.mapSize.setScalar(phone ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 5, bottom: -5, near: 1, far: 20 });
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 5; scene.add(sun);

    /* hero: the mark in front of a wall, and the school seen through it */
    const strokes = Object.keys(STROKES).map((k) => {
      const g = strokeGeometry(THREE, k, { depth: 0.75, bevel: 0.05 }), m = new THREE.Mesh(g, enamel(THREE, STROKES[k].color, { clearcoat: 0.12, specularIntensity: 0.35, envMapIntensity: 0.4, toneMapped: false }));
      m.material.userData.keep = true; m.position.copy(g.userData.home); m.castShadow = m.receiveShadow = true; return m;
    });
    const mark = new THREE.Group(); mark.add(...strokes); scene.add(mark);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), new THREE.ShadowMaterial({ color: 0x04041c, opacity: 0.3 })); wall.position.z = -1.1; wall.receiveShadow = true; scene.add(wall);

    const cine = $('#film'), clip = await film(cine, 'walk-opening-drone'); await clip.ready;
    const map = new THREE.CanvasTexture(cine); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
    const view = { w: 1.5 * host.clientWidth / host.clientHeight, h: 1.5, x: phone ? 0.75 : 1.02, y: phone ? 1.42 : 1.24, z: -1.12 };
    const picture = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map })); picture.position.set(view.x, view.y, view.z); scene.add(picture);

    /* the travelling connection */
    const forms = makeForms(THREE, { film: view, phone }), uFilm = { value: 1 };
    const box = new THREE.BoxGeometry(1, 1, 1); box.setAttribute('aTile', new THREE.InstancedBufferAttribute(forms.tiles, 4));
    const paint = new THREE.MeshStandardMaterial({ roughness: 0.55, envMapIntensity: 0.75 });
    paint.onBeforeCompile = (s) => { // the front of each slat carries its own piece of the film until it leaves
      s.uniforms.uFilm = uFilm; s.uniforms.uMap = { value: map };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aTile; varying vec2 vTile; varying float vFront;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTile = aTile.xy + uv * aTile.zw; vFront = step(.5, normal.z);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFilm; uniform sampler2D uMap; varying vec2 vTile; varying float vFront;').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, texture2D(uMap, vTile).rgb, uFilm * vFront);\n#include <opaque_fragment>');
    };
    const slats = new THREE.InstancedMesh(box, paint, N); slats.userData.keep = true; slats.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
    slats.instanceMatrix.setUsage(THREE.DynamicDrawUsage); slats.instanceColor.setUsage(THREE.DynamicDrawUsage);
    slats.frustumCulled = false; slats.castShadow = slats.receiveShadow = true; scene.add(slats);

    forms.place(slats, 1, 1, [0, 0], 0);

    /* cameras: one treatment per chapter. sx, sy move the subject across the frame, in half-screens */
    const ball = new V(), cam = () => ({ p: new V(), t: new V(), sx: 0, sy: 0 }), c0 = cam(), c1 = cam();
    const far = () => (phone ? clamp(1.05 / camera.aspect, 1, 2.4) * fit.z : clamp(1.95 / camera.aspect, 1, 1.35));
    const aim = (c, sx, sy, px, py) => { c.sx = phone ? px : sx; c.sy = phone ? py * fit.y : sy; };
    /* phones: the scene takes whatever room the text leaves, in either language: middle of the gap (y) and how far to step back (z) */
    let fits = [], fit = { y: 0, z: 1 }, was = -1;
    const measure = () => [...document.querySelectorAll('.hero__text, .pillar__text, .whole h2')].map((e, i) => {
      const a = e.getBoundingClientRect(), b = e.parentElement.getBoundingClientRect().top, hh = host.clientHeight;
      if (!i) return { y: 0.04 - (a.bottom - b) / hh, z: clamp(0.52 * hh / (hh - a.bottom + b), 1, 2) };
      const free = (a.top - b) / hh; return { y: 1 - free, z: clamp(0.56 / free, 1, 2) };
    });
    const shoot = (i, h, c, q) => { fit = fits[i]; CAMS[i](h, c, q); };
    const CAMS = [
      (h, c, q) => { // hero: from low on the left, forward through the mark, square on to the film
        const f = ease(q / 1.55), k = far();
        c.p.set(lerp(phone ? -1.4 : -3.4, view.x, f), lerp(phone ? -0.6 : -1.5, view.y, f), lerp((phone ? 8.2 : 6.7) * k, view.z + view.h / 2 / FOV * 0.96, f)); c.t.set(view.x * f, lerp(0.02, view.y, f), view.z * f);
        c.p.x += pointer.x * 0.9 * (1 - f); c.p.y -= pointer.y * 0.5 * (1 - f); aim(c, 0.47 * (1 - f), -0.09 * (1 - f), -0.4 * (fit.z - 1) * (1 - f), 1 - f);
      },
      (h, c) => { c.p.set(lerp(-1.6, 1.5, h), lerp(1.5, 0.9, h), lerp(9.6, 7.6, h) * far()); c.t.set(0, 0.25, 0); aim(c, 0.42, -0.06, 0, 1); }, // slow dolly in
      (h, c) => { const e = ease(h * 1.15), a = lerp(-1.05, 0.18, e), b = lerp(-0.95, -0.16, e), d = lerp(8.4, 9.6, h) * far(); c.p.set(Math.sin(a) * Math.cos(b) * d, Math.sin(b) * d, Math.cos(a) * Math.cos(b) * d); c.t.set(0, 0, 0); aim(c, -0.36, -0.04, 0, 1); }, // orbit to square-on
      (h, c) => { forms.ball(h, ball); c.p.set(ball.x * 0.72 - 2.6 + h * 3.4, -0.7 + h * 0.8, lerp(8.2, 9.4, h) * (phone ? far() * 0.8 : 1)); c.t.set(ball.x * 0.8 - 0.6, ball.y * 0.35 + 0.2, 0); aim(c, 0.34, -0.4, -0.04, 1); }, // tracking shot
      (h, c) => { c.p.set(lerp(1.2, -0.6, h), lerp(-0.4, 0.9, h), lerp(7.4, 10, ease(h * 1.1)) * far()); c.t.set(0, 0, 0); aim(c, 0.36, 0, 0, 1); }, // pull back
      (h, c) => { const f = ease((h - 0.3) / 0.45); c.p.set(lerp(2.2, -2.3, f), lerp(1.8, -0.9, f), 8.8 * far()); c.t.set(0, 0, 0); aim(c, 0.44, 0, 0, 1); }
    ];

    let s = scrollY, shown = -1; const h = new Array(6).fill(0);
    return {
      resize(w, hh) { view.w = view.h * w / hh; },
      frame(t, dt) {
        s += (scrollY - s) * (1 - Math.exp(-dt * 13)); if (Math.abs(scrollY - s) > vh * 3) s = scrollY;
        for (let i = 0; i < 6; i++) h[i] = clamp((s - tops[i]) / (sizes[i] - vh));
        let k = 0; while (k < 5 && s > tops[k + 1] - vh) k++;
        const m = k ? clamp((s - (tops[k] - vh)) / vh) : 1, q = s / vh, first = k === 0, last = k === 5;

        if (k < 2) { const f = clamp((q - 0.4) / 2.2); clip.set(f); if (clip.drawn !== shown) { shown = clip.drawn; map.needsUpdate = true; } } // sending a picture to the GPU is slow: only when it changes
        const open = phone ? ease(q / 0.6) : 1; picture.visible = first && open > 0; picture.scale.set(view.w * open, view.h * open, 1); // on a narrow screen the waiting film is only a stray sliver, so it opens with the scroll
        slats.visible = !first; uFilm.value = k === 1 ? 1 - ease((m - 0.3) / 0.45) : 0;
        if (!first) forms.place(slats, k, m, h, t);

        const born = last ? ease((h[5] - 0.68) / 0.2) : 1; mark.visible = first || (last && born > 0); mark.position.x = first ? -1.1 * ease((q - 0.7) / 0.8) : 0; // the tick leaves the frame as we pass
        wall.visible = first || last; wall.material.opacity = last ? 0.22 * ease((h[5] - 0.3) / 0.3) : 0.3;
        strokes.forEach((x, i) => {
          const a = first ? ease(arrived * 1.6 - i * 0.18) : 1; x.scale.z = lerp(0.03, 1, a);
          x.position.z = last ? lerp(-0.62, 0, clamp(born * 1.3 - i * 0.1)) : -0.36 * (1 - a) + Math.sin(t * 0.5 + i) * 0.02;
        });

        if (phone && k !== was) { was = k; fits = measure(); } else if (!phone) fits.length || (fits = Array(6).fill(fit));
        shoot(k, h[k], c1, q);
        if (m < 1) { const e = ease(m); shoot(k - 1, h[k - 1], c0, q); c1.p.lerpVectors(c0.p, c1.p, e); c1.t.lerpVectors(c0.t, c1.t, e); c1.sx = lerp(c0.sx, c1.sx, e); c1.sy = lerp(c0.sy, c1.sy, e); }
        if (!first) { c1.p.x += pointer.x * 0.35 * m; c1.p.y -= pointer.y * 0.2 * m; }
        camera.position.copy(c1.p); camera.lookAt(c1.t);
        const w = host.clientWidth, hh = host.clientHeight; camera.setViewOffset(w, hh, -c1.sx * w / 2, c1.sy * hh / 2, w, hh);
      }
    };
  }, { shadows: true, env: 0.65 });
  const poster = $('.hero__poster'), lift = () => { poster.style.translate = `0 ${-scrollY}px`; }; lift(); addEventListener('scroll', lift, { passive: true }); // until the 3D is up, the poster stays with its headline
  st.ready.then((ok) => { removeEventListener('scroll', lift); if (ok) return arrive(); poster.style.translate = ''; root.classList.remove('is-live'); });

  /* the four words arrive with the four rings */
  gsap.from('.whole__list li', { opacity: 0.15, x: -24, stagger: 1, duration: 1, ease: 'none', scrollTrigger: { trigger: '#whole', start: 'top 20%', end: '+=130%', scrub: 0.5 } });
}

/* the school in brief: pictures uncover, then the facts are ruled in one by one */
if (!reduced) {
  gsap.utils.toArray('.brief__pics img').forEach((im, i) => gsap.fromTo(im, { clipPath: i === 1 ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.out', scrollTrigger: { trigger: im.closest('.photo'), start: 'top 95%', end: 'top 50%', scrub: 0.5 } }));
  gsap.utils.toArray('.brief__list > div').forEach((d) => gsap.fromTo(d, { '--on': 0 }, { '--on': 1, ease: 'none', scrollTrigger: { trigger: d, start: 'top 95%', end: 'top 65%', scrub: 0.5 } }));
}
