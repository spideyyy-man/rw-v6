#!/usr/bin/env node
// Builds v6/*.html from src/layout.html + src/pages/*.html.   node lab/build.mjs [page ...]
// Macros: <x-photo id>, <x-fact k>, <x-stroke k>, <x-icon n>, {{school.path}}. See CONTRACT.md.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const school = JSON.parse(read('school.json'));
const photos = JSON.parse(read('lab/photos.json'));
const mark = JSON.parse(read('lab/mark.json'));
const STROKES = { tick: mark.p0, w: mark.p1, a: mark.p2, y: mark.p3 };
const BOX = { tick: '68 72 202 238', w: '158 192 119 118', a: '240 192 119 118', y: '220 195 227 226' };
const ICONS = {
  arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>', down: '<path d="M12 4v15M6 13l6 6 6-6"/>', close: '<path d="M5 5l14 14M19 5L5 19"/>',
  menu: '<path d="M3 8h18M3 16h18"/>', prev: '<path d="M20 12H5M11 6l-6 6 6 6"/>',
  apply: '<path d="M6 3h9l4 4v14H6z"/><path d="M9.5 13.5l2.2 2.3 4-5"/>',
  look: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.8a12 12 0 0 0 4.7 4.7L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1z"/>',
  chat: '<path d="M4 20l1.3-4A8 8 0 1 1 8.400 19z"/>', mail: '<path d="M3 6h18v12H3zM3 7l9 6 9-6"/>', pin: '<path d="M12 21s7-6.300 7-11a7 7 0 0 0-14 0c0 4.700 7 11 7 11z"/><circle cx="12" cy="10" r="2.500"/>'
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const get = (k) => k.split('.').reduce((o, p) => (o == null ? undefined : o[p]), school);
const attrs = (s) => Object.fromEntries([...s.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)].map((m) => [m[1], m[2] ?? '']));
// "What · 2022–23 · filmed when the school followed CBSE": the CBSE note is given once, in the footer.
const shortPlate = (s) => (s || '').split(' · ').filter((x) => !/CBSE/.test(x)).join(' · ');

function photo(a, page) {
  const p = photos[a.id];
  if (!p) throw new Error(`${page}: unknown or review-only photo "${a.id}"`);
  const big = p.webp[p.webp.length - 1];
  const srcset = p.webp.map(([w, , f]) => `assets/img/${f} ${w}w`).join(', ');
  const alt = a.alt ?? p.alt;
  const pos = a.pos ?? `${p.focal?.x ?? 50}% ${p.focal?.y ?? 50}%`;
  const cap = a.caption === 'none' ? '' :
    `<figcaption data-ta="${esc(a['caption-ta'] || shortPlate(p.plateTa))}">${esc(a.caption || shortPlate(p.plate))}</figcaption>`;
  const load = 'eager' in a ? 'fetchpriority="high"' : 'loading="lazy"';
  return `<figure class="photo ${a.class || ''}"><img src="assets/img/${a.id}-1280.jpg" srcset="${srcset}" sizes="${a.sizes || '100vw'}" width="${big[0]}" height="${big[1]}" alt="${esc(alt)}" data-ta-alt="${esc(p.altTa || '')}" ${load} decoding="async" style="object-position:${pos}">${cap}</figure>`;
}
function fact(a, page) {
  const v = get(a.k);
  if (v === undefined) throw new Error(`${page}: unknown fact "${a.k}"`);
  if (v === null) return `<span class="tbc" data-fact="${a.k}"><span class="tbc__tag" data-ta="பள்ளி உறுதி செய்ய வேண்டும்">To be confirmed</span> <span${a.ta ? ` data-ta="${esc(a.ta)}"` : ''}>${esc(a.label || '')}</span></span>`;
  if (typeof v === 'object') return `<span data-fact="${a.k}"${v.ta ? ` data-ta="${esc(v.ta)}"` : ''}>${esc(v.value)}</span>${v.provisional ? ' <span class="tbc__tag" data-ta="தற்காலிகம்">Provisional</span>' : ''}`;
  return `<span data-fact="${a.k}">${esc(v)}</span>`;
}
/** Fee table. Real figures come from school.json; made-up ones only ever reach admissions.sample.html, which git ignores. */
function fees(f, sample) {
  if (!f) return '';
  const rs = (n) => '₹' + n.toLocaleString('en-IN');
  return `<section class="section" id="fees" data-tone="grey" aria-labelledby="fee-h"><div class="wrap"><h2 id="fee-h" data-ta="கட்டணம்">Fees</h2>${sample ? '<p class="fees__sample" data-ta="மாதிரி எண்கள் மட்டும். இவை ரைட்வே பள்ளியின் கட்டணம் அல்ல.">Sample figures only. These are not Rightway\'s fees.</p>' : ''}<table class="fees"><thead><tr><th scope="col" data-ta="நிலை">Stage</th><th scope="col" data-ta="சேர்க்கை (ஒரு முறை)">Admission, once</th><th scope="col" data-ta="ஒரு பருவம்">Each term</th><th scope="col" data-ta="முதல் ஆண்டு">First year, ${f.terms} terms</th></tr></thead><tbody>${f.rows.map((r) => `<tr><th scope="row" data-ta="${esc(r.ta)}">${esc(r.stage)}</th><td>${rs(r.admission)}</td><td>${rs(r.term)}</td><td>${rs(r.admission + f.terms * r.term)}</td></tr>`).join('')}</tbody></table></div></section>`;
}
const stroke = (a) => `<svg class="stroke stroke--${a.k} ${a.class || ''}" viewBox="${BOX[a.k]}" aria-hidden="true" focusable="false"><path d="${STROKES[a.k]}"/></svg>`;
const icon = (a) => `<svg class="icon ${a.class || ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[a.n]}</svg>`;

function expand(html, page) {
  return html
    .replace(/<x-(photo|fact|stroke|icon)\s([^>]*?)\/?>(?:<\/x-\1>)?/g, (_, t, s) => ({ photo, fact, stroke, icon })[t](attrs(s), page))
    .replace(/\{\{school\.([\w.]+)\}\}/g, (_, k) => {
      const v = get(k); if (v == null) return ''; return esc(typeof v === 'object' ? v.value : v);
    });
}

const layout = read('src/layout.html');
const all = fs.readdirSync(path.join(ROOT, 'src/pages')).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5));
const want = process.argv.slice(2);
for (const page of want.length ? want : all) {
  const src = read(`src/pages/${page}.html`);
  const m = src.match(/^<!--(\{[\s\S]*?\})-->/);
  if (!m) throw new Error(`${page}: first line must be <!--{"title":...}-->`);
  const meta = JSON.parse(m[1]);
  const css = fs.existsSync(path.join(ROOT, `assets/css/${page}.css`)) ? `<link rel="stylesheet" href="assets/css/${page}.css">` : '';
  const js = fs.existsSync(path.join(ROOT, `assets/js/${page}.js`)) ? `<script type="module" src="assets/js/${page}.js"></script>` : '';
  let html = layout
    .replace('<!--MAIN-->', () => src.slice(m[0].length).trim()).replace('<!--CSS-->', css).replace('<!--JS-->', js)
    .replaceAll('{{title}}', esc(meta.title)).replaceAll('{{desc}}', esc(meta.desc)).replaceAll('{{page}}', page).replaceAll('{{tone}}', meta.tone || 'paper');
  html = html.replace(new RegExp(`(<a\\b[^>]*href="${page}\\.html")(?=[^>]*data-nav)`, 'g'), '$1 aria-current="page"');
  const real = school.admissions.feeTable;
  fs.writeFileSync(path.join(ROOT, `${page}.html`), expand(html.replace('<x-fees>', () => fees(real)), page));
  if (page === 'admissions' && !real && fs.existsSync(path.join(ROOT, 'lab/fees.sample.json'))) fs.writeFileSync(path.join(ROOT, 'admissions.sample.html'), expand(html.replace('<x-fees>', () => fees(JSON.parse(read('lab/fees.sample.json')), true)), page));
  console.log('built', page);
}
