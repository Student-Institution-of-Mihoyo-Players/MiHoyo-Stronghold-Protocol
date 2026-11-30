// test/ui/hud-layout.browser.test.js — the built-in HUD layout (Currency Wars' places: css/screens/game-astral.css
// "the HUD layout") as Chrome renders the dev mock's prep, both versions, desktop to phone:
// - every own field tile, hand (bench) pad and temp pad takes taps: the element at its centre is the board, not a HUD
//   control (a HUD box with pointer-events: none is transparent to taps and to elementFromPoint alike);
// - the alliances column, the squad column, the timeline strip, Ready and the shop's tools never overlap each other;
// - the camera's top band is the timeline strip's (ui/fieldHost.js hudBands), not the old bond strip's.
//
// Opt-in (starts Chrome): RENDER_E2E=1 node --test test/ui/hud-layout.browser.test.js
// Chrome path: $CHROME_PATH or the macOS default.

import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { GEO } from '../../shared/constants.js';

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const enabled = process.env.RENDER_E2E === '1' && existsSync(CHROME);
const skip = enabled ? false : 'set RENDER_E2E=1 (needs Chrome)';

const SIZES = [[1920, 1080, false], [1600, 900, false], [1280, 720, false], [844, 390, true], [756, 366, true]];
const VERSIONS = [['regulation', 'version=regulation&phase=PREP'], ['covenant', 'phase=PREP']];
// the own pads: the field, the hand (bench) row, the temp row
const PADS = [];
for (let r = GEO.FIELD.r0; r <= GEO.FIELD.r1; r++) for (let c = GEO.FIELD.c0; c <= GEO.FIELD.c1; c++) PADS.push(['field', r, c]);
for (let c = 0; c < GEO.HAND_SIZE; c++) PADS.push(['hand', GEO.HAND_ROW, c]);
for (let i = 0; i < GEO.TEMP_SIZE; i++) PADS.push(['temp', GEO.TEMP_ROW, GEO.TEMP_C0 + i]);

describe('the built-in HUD layout in headless Chrome', { skip }, () => {
  let srv, browser;
  before(async () => {
    const puppeteer = (await import('puppeteer-core')).default;
    const { startServer } = await import('../../server/index.js');
    srv = await startServer({ port: 0, host: '127.0.0.1', quiet: true });
    browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-first-run'] });
  });
  after(async () => {
    await browser?.close();
    await srv?.close();
  });

  async function open(query, w, h, mobile) {
    const page = await (await browser.createBrowserContext()).newPage();
    await page.setViewport({ width: w, height: h, isMobile: mobile, hasTouch: mobile });
    await page.goto(`http://127.0.0.1:${srv.port}/dev/game-mock.html?shot=1&${query}`, { waitUntil: 'load' });
    await page.waitForFunction(() => globalThis.__SP_VIEW__ && document.querySelector('.shopbar'), { timeout: 30000 });
    await page.evaluate(() => { const s = document.createElement('style'); s.textContent = '*, *::before, *::after { animation: none !important; transition: none !important; }'; document.head.append(s); });
    // the prep camera settles (it eases in), then stays put
    await page.waitForFunction(() => new Promise((res) => {
      const v = globalThis.__SP_VIEW__; const a = JSON.stringify(v.tileScreen(9, 5));
      setTimeout(() => res(a === JSON.stringify(v.tileScreen(9, 5))), 400);
    }), { timeout: 20000, polling: 500 });
    return page;
  }

  for (const [version, query] of VERSIONS) {
    for (const [w, h, mobile] of SIZES) {
      test(`${version} ${w}×${h}: the layout is on, every own pad takes taps, the HUD blocks do not overlap`, async () => {
        const page = await open(query, w, h, mobile);
        const out = await page.evaluate((pads) => {
          const v = globalThis.__SP_VIEW__;
          const field = document.querySelector('.gm__field');
          const layout = getComputedStyle(document.querySelector('.gm__hud')).getPropertyValue('--hud-layout').trim();
          const covered = [];
          for (const [area, r, c] of pads) {
            const t = v.tileScreen(r, c);
            if (!t || !(t.x >= 0 && t.x <= innerWidth && t.y >= 0 && t.y <= innerHeight)) { covered.push(`${area} ${r},${c}: off screen`); continue; }
            // the pad's centre (tile-top centre, half a tile down the screen: the poly's mean)
            const cx = t.poly.reduce((a, p) => a + p[0], 0) / 4; const cy = t.poly.reduce((a, p) => a + p[1], 0) / 4;
            const el = document.elementFromPoint(cx, cy);
            if (!el || !(field.contains(el) || el === field)) covered.push(`${area} ${r},${c} under ${el?.className?.baseVal ?? el?.className ?? el?.tagName}`);
          }
          const box = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return r.width && r.height ? { s, l: r.left, r: r.right, t: r.top, b: r.bottom } : null; };
          const blocks = ['.gm__bonds .bstrip', '.team', '.gtop__center', '.readywrap', '.shopbar__tools', '.gm__effects .effects', '.gm__corner'].map(box).filter(Boolean);
          const overlaps = [];
          for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < blocks.length; j++) {
            const a = blocks[i], b = blocks[j];
            if (a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1) overlaps.push(`${a.s} × ${b.s}`);
          }
          return { layout, covered, overlaps };
        }, PADS);
        assert.equal(out.layout, 'side', 'the built-in layout is on');
        assert.deepEqual(out.covered, [], 'every own pad takes taps');
        assert.deepEqual(out.overlaps, [], 'no HUD block overlaps another');
        await page.close();
      });
    }
  }

  test('the camera\'s top band is the timeline strip\'s bottom, not the old bond strip\'s', async () => {
    const page = await open('version=regulation&phase=PREP', 1600, 900, false);
    const r = await page.evaluate(async () => {
      const { hudBands } = await import('/js/ui/fieldHost.js');
      const band = hudBands('prep', { width: innerWidth, height: innerHeight }, { shop: true });
      const strip = document.querySelector('.gtop__center').getBoundingClientRect().bottom - document.querySelector('.gm__field').getBoundingClientRect().top;
      return { top: band.top, strip, rem: parseFloat(getComputedStyle(document.documentElement).fontSize) };
    });
    // the strip's bottom, or the layout's floor (HUD_SIDE.top) when the strip sits higher
    assert.ok(Math.abs(r.top - Math.max(r.strip, r.rem * 0.9)) < 1, `band ${r.top} = max(strip ${r.strip}, ${r.rem * 0.9})`);
    assert.ok(r.top < r.rem * 2.16 - 1, `above the old bond strip band (${r.rem * 2.16})`);
    await page.close();
  });
});
