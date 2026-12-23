#!/usr/bin/env node
// Whole-site check: node v6/lab/e2e.cjs [--base http://localhost:5000/] [--look campus] [--only pages,links,calm,no3d,keys,look,forms,tamil]
// Pages run a few at a time in one browser; everything is reported, exit 1 on any failure.
const { chromium } = require('D:/RW/node_modules/playwright-core'), fs = require('fs'), path = require('path');
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A[i + 1]; };
const BASE = opt('base', 'http://localhost:5000/'), only = opt('only'), ROOT = path.resolve(__dirname, '..');
const NINE = ['index', 'about', 'academics', 'islamic-education', 'extracurricular', 'life-skills', 'admissions', 'album', 'campus-tour'], ALL = [...NINE, 'privacy', '404'];
let pass = 0; const bad = []; const ok = (c, m) => { if (c) pass++; else { bad.push(m); console.log('  ✗ ' + m); } };
const run = async (jobs, n) => { const q = [...jobs]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) { const j = q.shift(); try { await j(); } catch (e) { ok(false, 'crashed: ' + e.message.split('\n')[0]); } } })); };

(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const open = async (page, { w = 1366, h = 640, calm = false, q = '', phone = false } = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: calm ? 'reduce' : 'no-preference', isMobile: phone, hasTouch: phone });
    if (opt('look')) await c.addInitScript((l) => { try { localStorage.setItem('rw5-look', l); } catch {} }, opt('look'));
    await c.addInitScript(() => { try { sessionStorage.setItem('rw5-intro', '1'); } catch {} });
    const p = await c.newPage(), errs = [];
    p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 160))); p.on('pageerror', (e) => errs.push(e.message)); p.on('response', (r) => r.status() >= 400 && errs.push(r.status() + ' ' + r.url()));
    p.on('requestfailed', (r) => !/ERR_ABORTED/.test(r.failure()?.errorText) && errs.push('failed ' + r.url()));
    await p.goto(`${BASE}${page}.html${q}`, { waitUntil: 'load' }); await p.waitForTimeout(500); return { p, errs, end: () => c.close() };
  };
  const through = (p, step = 0.8) => p.evaluate(async (k) => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * k) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } await new Promise((r) => setTimeout(r, 500)); }, step);
  const T = {
    pages: () => ALL.flatMap((pg) => [['desktop', 1366, 640], ['laptop', 1280, 720], ['tablet', 820, 1180, true], ['phone', 390, 760, true], ['small phone', 320, 640, true]].map(([n, w, h, phone]) => async () => {
      const { p, errs, end } = await open(pg, { w, h, phone }); await through(p, w > 1300 || w === 390 ? 0.8 : 2.5);
      const r = await p.evaluate(() => {
        const ids = [...document.querySelectorAll('[id]')].map((e) => e.id), hs = [...document.querySelectorAll('main :is(h1,h2,h3,h4)')].filter((e) => e.checkVisibility()).map((e) => +e.tagName[1]);
        const vis = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
        return { over: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth, h1: hs.filter((x) => x === 1).length, skip: hs.some((x, i) => i && x > hs[i - 1] + 1), dup: ids.filter((x, i) => ids.indexOf(x) !== i),
          broken: [...document.images].filter((i) => i.complete && !i.naturalWidth && i.checkVisibility()).map((i) => i.src), noalt: [...document.images].filter((i) => !i.hasAttribute('alt')).length,
          names: [...document.querySelectorAll('a,button')].filter((e) => vis(e) && !(e.innerText.trim() || e.getAttribute('aria-label') || e.querySelector('img[alt]:not([alt=""])'))).length,
          small: [...document.querySelectorAll('main button, main input, main select, .site-head a, .site-head button, .apply')].filter((e) => vis(e) && !e.closest('[aria-hidden=true]')).map((e) => [e, e.getBoundingClientRect()]).filter(([, q]) => q.width && (q.height < 43.5 || q.width < 43.5)).map(([e]) => e.className || e.textContent.trim() || e.tagName),
          tiny: [...document.querySelectorAll('main *, footer *')].filter((e) => [...e.childNodes].some((x) => x.nodeType === 3 && x.data.trim()) && vis(e) && !e.closest('svg,[aria-hidden=true]') && parseFloat(getComputedStyle(e).fontSize) < 13.9).length,
          apply: !!document.querySelector('[data-apply]'), leftover: /<x-|\{\{|undefined|NaN|lorem/i.test(document.querySelector('main').innerText) };
      });
      const L = `${pg} (${n})`; ok(!errs.length, `${L}: console/network: ${[...new Set(errs)].slice(0, 3).join(' | ')}`); ok(r.over <= 0, `${L}: sideways overflow ${r.over}px`); ok(r.h1 === 1, `${L}: ${r.h1} h1`); ok(!r.skip, `${L}: heading level skipped`);
      ok(!r.dup.length, `${L}: duplicate ids ${r.dup}`); ok(!r.broken.length, `${L}: broken images ${r.broken}`); ok(!r.noalt, `${L}: images without alt`); ok(!r.names, `${L}: ${r.names} unnamed controls`); ok(!r.small.length, `${L}: small targets ${[...new Set(r.small)].slice(0, 4)}`); ok(!r.tiny, `${L}: ${r.tiny} texts under 14px`); ok(r.apply, `${L}: no admission control`); ok(!r.leftover, `${L}: unfinished text on the page`);
      await end();
    })),
    links: () => [async () => { // every href and asset in the built files resolves
      const htm = Object.fromEntries(ALL.map((x) => [x + '.html', fs.readFileSync(path.join(ROOT, x + '.html'), 'utf8')])); let n = 0;
      for (const [f, s] of Object.entries(htm)) for (const [, h] of s.matchAll(/(?<![\w-])(?:href|src)="([^"]*)"/g)) {
        n++; if (/^(https?:|tel:|mailto:)/.test(h)) continue; ok(h && h !== '#', `${f}: dead link "${h}"`); const [file, id] = h.split('?')[0].split('#'), t = file || f;
        ok(fs.existsSync(path.join(ROOT, t)), `${f}: missing ${h}`); if (id && htm[t]) ok(htm[t].includes(`id="${id}"`), `${f}: no #${id} in ${t}`);
      }
      for (const [f, s] of Object.entries(htm)) for (const [, set] of s.matchAll(/srcset="([^"]*)"/g)) for (const x of set.split(',')) ok(fs.existsSync(path.join(ROOT, x.trim().split(' ')[0])), `${f}: missing ${x}`);
      const nav = htm['index.html'].match(/<nav class="menu__nav"[\s\S]*?<\/nav>/)[0]; NINE.forEach((x) => ok(nav.includes(`href="${x}.html"`), `menu lacks ${x}`)); console.log(`  ${n} links and assets`);
    }],
    calm: () => ALL.map((pg) => async () => { // reduced motion: nothing hidden, nothing keeps moving
      const { p, errs, end } = await open(pg, { calm: true }); await through(p, 1.5);
      if (pg === 'index') ok(await p.evaluate(() => !document.documentElement.classList.contains('is-live') && !document.querySelector('canvas:not(#film)')), 'index (calm): shows stills, starts no 3D');
      else for (const h of await p.locator('.stage').all()) { // a scene draws, and places its labels, only while it is on screen
        await h.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })); const up = await h.evaluate((e) => new Promise((r) => { const t0 = Date.now(), f = () => ('ready' in e.dataset || Date.now() - t0 > 8000 ? r('ready' in e.dataset) : setTimeout(f, 50)); f(); }));
        ok(up, `${pg} (calm): a 3D scene never appeared`); await p.waitForTimeout(200);
      }
      const r = await p.evaluate(async () => ({ hid: [...document.querySelectorAll('main :is(h1,h2,h3,p,li,a,figure)')].filter((e) => e.checkVisibility() && !e.closest('[aria-hidden=true],dialog,details') && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map((e) => e.tagName + ':' + e.textContent.trim().slice(0, 30)), run: await (async () => { const on = (l) => l.filter((a) => a.playState === 'running'), l = on(document.getAnimations()); await new Promise((r) => setTimeout(r, 300)); return on(l).length; })() })); // the instant colour changes of the header last one frame; only what keeps going counts
      ok(!r.hid.length, `${pg} (calm): hidden content ${r.hid.slice(0, 3)}`); ok(!r.run, `${pg} (calm): ${r.run} animations still running`); ok(!errs.length, `${pg} (calm): ${errs[0]}`); await end();
    }),
    no3d: () => NINE.map((pg) => async () => { const { p, errs, end } = await open(pg, { q: '?no3d=1' }); await through(p, 1.5); const n = await p.evaluate(() => [...document.querySelectorAll('.stage')].filter((s) => !s.querySelector('.stage__poster')).length); ok(!n, `${pg}: a stage has no poster`); ok(!errs.length, `${pg} (no3d): ${errs[0]}`); await end(); }),
    keys: () => [async () => {
      const { p, end } = await open('about'); await p.keyboard.press('Tab'); ok(await p.evaluate(() => document.activeElement.className) === 'skip', 'first Tab is the skip link');
      for (let i = 0; i < 25; i++) { await p.keyboard.press('Tab'); const r = await p.evaluate(() => { const e = document.activeElement, q = e.getBoundingClientRect(), s = getComputedStyle(e); return { n: e.className || e.tagName, on: q.bottom > 0 && q.top < innerHeight, ring: s.outlineStyle !== 'none' || s.boxShadow !== 'none' }; }); ok(r.on && r.ring, `focus not visible on ${r.n}`); } await end();
      const m = await open('about', { w: 390, h: 760, phone: true }); await m.p.click('[data-menu-open]'); ok(await m.p.evaluate(() => document.getElementById('menu').open && getComputedStyle(document.documentElement).overflowY === 'hidden'), 'menu opens and holds the page still'); await m.p.keyboard.press('Escape'); ok(await m.p.evaluate(() => !document.getElementById('menu').open && getComputedStyle(document.documentElement).overflowY !== 'hidden'), 'menu closes on Escape and scrolling returns'); await m.p.click('[data-menu-open]'); await Promise.all([m.p.waitForURL(/album/), m.p.click('.menu__nav a[href="album.html"]')]); ok(true, ''); await m.end();
    }],
    look: () => opt('look') ? [] : [async () => { // the switch, wide and on a phone; the classic look must not download the Campus pictures
      for (const v of [{}, { w: 390, h: 760, phone: true }]) {
        const { p, end } = await open('index', { ...v, q: '?look=classic' }), got = []; p.on('request', (q) => got.push(q.url()));
        const look = () => p.evaluate(() => document.documentElement.dataset.theme || 'classic'), flip = async () => { if (v.phone) await p.click('[data-menu-open]'); await Promise.all([p.waitForEvent('load'), p.click(v.phone ? '.look--menu' : '.site-head .look')]); };
        ok(await look() === 'classic', 'look: starts classic'); await flip(); ok(await look() === 'campus', 'look: the switch gives Campus');
        await p.goto(new URL('about.html', BASE).href); ok(await look() === 'campus', 'look: Campus is kept on the next page');
        await flip(); ok(await look() === 'classic', 'look: the switch goes back'); got.length = 0; await p.goto(BASE + 'index.html'); await through(p, 1.5);
        ok(!got.some((u) => /assembly-topdown|gate-open-to|campus-(env|sand)|theme-campus\.js/.test(u)), 'look: classic downloads no Campus pictures or script'); await end();
      }
    }],
    tamil: () => ALL.map((pg) => async () => { const { p, errs, end } = await open(pg, { w: 390, h: 760, phone: true, q: '?lang=ta' }); await through(p, 2);
      const r = await p.evaluate(() => ({ l: document.documentElement.lang, over: document.documentElement.scrollWidth - innerWidth, en: [...document.querySelectorAll('main :is(h1,h2,h3,p,button,label)')].filter((e) => e.checkVisibility() && /[a-z]{4,} [a-z]{3,} [a-z]{3,}/i.test(e.innerText) && !/[\u0B80-\u0BFF]/.test(e.innerText) && !e.closest('address,[lang=en]')).map((e) => e.innerText.slice(0, 40)) }));
      ok(r.l === 'ta', `${pg}: lang not ta`); ok(r.over <= 0, `${pg} (ta): overflow ${r.over}px`); ok(!r.en.length, `${pg} (ta): ${r.en.length} English texts, e.g. ${r.en.slice(0, 2).join(' / ')}`); ok(!errs.length, `${pg} (ta): ${errs[0]}`); await end(); }),
    forms: () => [async () => {
      const { p, errs, end } = await open('admissions'); const f = p.locator('#enquiry form'); await f.locator('[type=submit]').click(); const inv = await f.locator('[aria-invalid=true]').count(); ok(inv >= 3, `empty form flags required fields (${inv})`); ok(await p.evaluate(() => !!document.activeElement.closest('#enquiry')), 'focus moves to the error'); ok(!errs.length, 'form errors in console: ' + errs[0]); await end();
    }]
  };
  const names = only ? only.split(',') : Object.keys(T);
  for (const n of names) { const t0 = Date.now(), before = bad.length; await run(T[n](), 2); console.log(`${bad.length === before ? '✓' : '✗'} ${n} ${((Date.now() - t0) / 1000).toFixed(0)}s`); }
  await b.close(); console.log(`\n${pass} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
})();
