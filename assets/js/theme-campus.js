// The Campus look, script side. Two jobs: light and colour the 3D from the school's own photographs, and bring the wide pictures to life.
const SWAP = { 0x0000ff: 0xffb52e, 0xff0000: 0xe23d28, 0xffffff: 0xfff3dc, 0x04041c: 0x0d1a17, 0xf4f4f6: 0xf6eedf, 0xe6e6e9: 0xe9d9bc, 0xd4d4e2: 0xe9d9bc, 0xb9b9ff: 0xe9c79a, 0xf2f2f7: 0xf6eedf,
  0x0000c8: 0xffffff, 0xa6a6ff: 0xfff3dc, 0x00005a: 0x2a1206, 0x2a2aff: 0x8a3e6e, 0x3a3a8c: 0x2a2420, 0x3434e0: 0x8a5a32, 0x8c8cff: 0xd9a066, 0x3a3aff: 0xb5613a, 0x0a0a3a: 0x3a2114, 0x6a6ad8: 0xb98a5e, 0xe8e8ff: 0xffdfae };
const BRASS = 0x06062b; // near-black parts would vanish on a dark ground: they become polished brass
export const swap = (hex) => SWAP[hex] ?? (hex === BRASS ? 0xc9973f : hex);

const load = (THREE, name) => new THREE.TextureLoader().loadAsync(new URL('../img/' + name, import.meta.url).href).then((t) => { t.colorSpace = THREE.SRGBColorSpace; return t; });
/** Reflections of the real school gate, sky and trees, in place of the neutral studio. */
export async function surroundings(THREE, pmrem) { const t = await load(THREE, 'campus-env.webp'), r = pmrem.fromEquirectangular(t).texture; t.dispose(); return r; }

/** Recolour a finished scene. A material with userData.keep (the logo) keeps its colour. */
export async function dress(THREE, scene) {
  const seen = new Set(); let sand; const c = new THREE.Color();
  if (scene.environment) scene.environmentIntensity = Math.min(1.7, scene.environmentIntensity * 2.4);
  scene.traverse((o) => {
    if (o.isLight) { o.color.setHex(0xffe8c8); o.intensity *= 1.45; return; } // late sun
    if (o.instanceColor && !o.userData.keep) { const a = o.instanceColor; for (let i = 0; i < a.count; i++) { c.fromArray(a.array, i * 3); c.setHex(swap(c.getHex())); c.toArray(a.array, i * 3); } a.needsUpdate = true; }
    const m = o.material; if (!m?.color || seen.has(m)) return; seen.add(m);
    const was = m.color.getHex(); if (!m.userData.keep) m.color.setHex(swap(was));
    if (m.isMeshPhysicalMaterial && !m.transparent) { m.roughness = Math.min(m.roughness, 0.28); m.clearcoat = 1; m.clearcoatRoughness = 0.12; m.envMapIntensity = Math.max(m.envMapIntensity, 1); }
    if (was === BRASS && m.isMeshStandardMaterial) { m.metalness = 1; m.roughness = 0.3; m.envMapIntensity = 1.4; }
    if (was === 0x0000c8) sand = m;
  });
  if (sand) { // the real court is red earth
    const t = await load(THREE, 'campus-sand.webp'); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    scene.traverse((o) => { if (o.material !== sand) return; const { width, height } = o.geometry.parameters, k = t.clone(); k.repeat.set(width / 5, height / 5); o.material = sand.clone(); o.material.map = k; });
  }
}

/** Vistas: the picture moves slowly closer as you scroll past. */
export async function vistas() {
  const all = [...document.querySelectorAll('.vista')]; if (!all.length) return;
  const { gsap, MQ } = await import('./motion.js');
  gsap.matchMedia().add(MQ.motion, () => all.forEach((v) => {
    gsap.fromTo(v.querySelector('img'), { scale: 1 }, { scale: 1.14, ease: 'none', scrollTrigger: { trigger: v, start: 'top bottom', end: 'bottom top', scrub: 0.5 } });
  }));
}
