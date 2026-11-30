// test/ui/prematch.browser.test.js — the Astral pre-match layer (public/css/screens/prematch-astral.css) as Chrome renders
// the dev mock's briefing (INFO_CHECK) and strategy draft (BAND_DRAFT), in both versions and on a phone:
// - with the layer switched off and on, every layout box keeps its place and size (containers, panels, cards, buttons,
//   bond targets: the layer only repaints);
// - the captions that carry something stay drawn (the bond status chip, the ready count, the draft tip); the decorative
//   ones are gone; Ready wears the light action face only while it can be pressed.
//
// Opt-in (starts Chrome): RENDER_E2E=1 node --test test/ui/prematch.browser.test.js
// Chrome path: $CHROME_PATH or the macOS default.

import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const enabled = process.env.RENDER_E2E === '1' && existsSync(CHROME);
const skip = enabled ? false : 'set RENDER_E2E=1 (needs Chrome)';

const SCREENS = [
  ['briefing (regulation)', 'version=regulation&phase=INFO_CHECK', '.brief', 1600, 900],
  ['briefing (covenant)', 'phase=INFO_CHECK', '.brief', 1600, 900],
  ['draft (regulation)', 'version=regulation&phase=BAND_DRAFT', '.draft__main', 1600, 900],
  ['briefing (phone)', 'version=regulation&phase=INFO_CHECK', '.brief', 844, 390],
  ['draft (phone)', 'version=regulation&phase=BAND_DRAFT', '.draft__main', 844, 390],
];

describe('the pre-match layer in headless Chrome', { skip }, () => {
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

  async function open(query, w, h, root) {
    const page = await browser.newPage();
    await page.setViewport({ width: w, height: h });
    await page.goto(`http://127.0.0.1:${srv.port}/dev/game-mock.html?shot=1&${query}`, { waitUntil: 'load' });
    await page.waitForSelector(root, { timeout: 30000 });
    // the screen's entry animations settle (they transform boxes while they run)
    await page.evaluate(() => { const s = document.createElement('style'); s.textContent = '*, *::before, *::after { animation: none !important; transition: none !important; }'; document.head.append(s); });
    await new Promise((r) => setTimeout(r, 1500));
    return page;
  }
  // the layout boxes that place the screen and its tap targets: containers, panels, cards, buttons, bond targets
  // (offsetLeft/Top/Width/Height: the layout box, which a paint-only transform does not change; text runs inside may
  // change width with a lighter weight, and the bond status chip fills what its head leaves, so neither is listed; nor
  // is .stephead__left, the header's content-sized title row: it narrows with the lighter title, and nothing follows it)
  const LAYOUT = ['.stephead', '.stephead__right', '.stephead__exit', '.stephead__exit .btn', '.brief__split', '.brief__scroll',
    '.brief__side', '.brief-sec', '.brief-h', '.brief-go', '.reg-loadout', '.brief-loadout', '.brief-reroll', '.brief-ready', '.bond', '.brief-bond',
    '.draft__main', '.draft-order', '.draft-order__rows', '.dorder', '.dorder__box', '.draft-grid', '.draft-grid__sec', '.dband', '.countdown'];
  const boxes = (page, root) => page.evaluate((root, sels) => sels.flatMap((s) => [...document.querySelectorAll(`${root} ${s}, ${root}${s}`)].map((e, i) => {
    let x = 0, y = 0; for (let n = e; n; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
    return `${s}#${i} ${x},${y} ${e.offsetWidth}×${e.offsetHeight}`;
  })), root, LAYOUT);
  const layer = (page, on) => page.evaluate((on) => { const l = [...document.styleSheets].find((s) => (s.href || '').includes('prematch-astral.css')); l.disabled = !on; }, on);

  for (const [name, query, root, w, h] of SCREENS) {
    test(`${name}: every element keeps its box with the layer on`, async () => {
      const page = await open(query, w, h, root);
      await layer(page, false);
      const off = await boxes(page, root);
      await layer(page, true);
      const on = await boxes(page, root);
      assert.ok(off.length > 20, `reads the screen (${off.length} layout boxes)`);
      const moved = off.map((b, i) => (b === on[i] ? null : `${b}  →  ${on[i]}`)).filter(Boolean);
      assert.deepEqual(moved, []);
      await page.close();
    });
  }

  test('the captions that say something stay drawn; Ready wears the action face while it can be pressed', async () => {
    const page = await open('version=regulation&phase=INFO_CHECK', 1600, 900, '.brief');
    const shown = (sel) => page.$$eval(sel, (els) => els.length > 0 && els.every((e) => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0; }));
    assert.equal(await shown('.reg-chip'), true, 'the bond status chip');
    assert.equal(await shown('.brief-ready__txt'), true, 'the ready count');
    assert.equal(await page.$eval('.stephead__micro', (e) => getComputedStyle(e).visibility), 'hidden');
    const go = await page.$eval('.brief-go', (e) => ({ bg: getComputedStyle(e).backgroundColor, action: getComputedStyle(document.documentElement).getPropertyValue('--action').trim() }));
    assert.match(go.bg, /rgb\(243, 245, 255\)|rgba\(243, 245, 255/, `Ready on the action face (${go.bg}; --action ${go.action})`);
    // pressed: the ready face (game state) stays its own grey
    await page.$eval('.brief-go', (e) => e.classList.add('is-active'));
    const done = await page.$eval('.brief-go', (e) => getComputedStyle(e).backgroundColor);
    assert.notEqual(done, go.bg, 'the ready (pressed) face is not the action face');
    await page.close();
    const draft = await open('version=regulation&phase=BAND_DRAFT', 1600, 900, '.draft__main');
    assert.equal(await draft.$$eval('.draft-order__tip', (els) => els.every((e) => getComputedStyle(e).display !== 'none')), true, 'the draft tip');
    await draft.close();
  });
});
