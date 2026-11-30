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

  /** The HUD blocks on the page that overlap each other, and those not wholly inside the viewport. */
  const blockIssues = (page, extra = []) => page.evaluate((extra) => {
    const sels = ['.gm__bonds .bstrip', '.team', '.gtop__center', '.gtop__right .countdown', '.gtop__right > .readywrap', '.shopbar__tools', '.shopbar-tab',
      '.gm__effects .effects', '.gm__corner', '.dpbox', '.ldmg', '.chud__bottom', ...extra];
    const box = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return r.width && r.height ? { s, e, l: r.left, r: r.right, t: r.top, b: r.bottom } : null; };
    const blocks = sels.map(box).filter(Boolean);
    const out = [];
    // a block inside another (the refusal reason inside Ready's wrapper) is part of it, not an overlap
    const nested = (a, b) => a.e.contains(b.e) || b.e.contains(a.e);
    for (const a of blocks) if (a.l < -1 || a.t < -1 || a.r > innerWidth + 1 || a.b > innerHeight + 1) out.push(`${a.s} off screen`);
    for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < blocks.length; j++) {
      const a = blocks[i], b = blocks[j];
      if (!nested(a, b) && a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1) out.push(`${a.s} × ${b.s}`);
    }
    return out;
  }, extra);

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

  // ---- interactions, combat, boss, refused Ready, folded shop, theme flip (review of #17) ---------------------------
  for (const [w, h, mobile] of [[1600, 900, false], [844, 390, true]]) {
    test(`${w}×${h}: collapsing the alliances hides the column and the arrow brings it back`, async () => {
      const page = await open('version=regulation&phase=PREP', w, h, mobile);
      const shown = () => page.$eval('#match-bond-strip', (e) => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0);
      assert.equal(await shown(), true);
      await page.click('.bonds-toggle');
      await page.waitForFunction(() => document.querySelector('#match-bond-strip').hidden);
      assert.equal(await shown(), false, 'collapsed: the list takes no space and no taps');
      await page.click('.bonds-toggle');
      await page.waitForFunction(() => !document.querySelector('#match-bond-strip').hidden);
      assert.equal(await shown(), true);
      await page.close();
    });

    test(`${w}×${h}: a squad member's emote bubble opens toward the board, inside the screen`, async () => {
      const page = await open('version=regulation&phase=PREP', w, h, mobile);
      const r = await page.evaluate(() => {
        const row = document.querySelector('.team__row'); const b = document.createElement('div');
        b.className = 'team__bubble'; b.innerHTML = '<span class="bubble">晚上好，博士们！</span>'; row.append(b);
        const rr = b.getBoundingClientRect(); const team = document.querySelector('.team').getBoundingClientRect();
        return { l: rr.left, r: rr.right, teamL: team.left, w: innerWidth };
      });
      assert.ok(r.l >= 0 && r.r <= r.w, `inside the screen (${r.l}–${r.r})`);
      assert.ok(r.r <= r.teamL + 1, 'left of the squad column');
      await page.close();
    });

    for (const [name, query] of [['combat', 'version=regulation&phase=COMBAT'], ['covenant combat', 'phase=COMBAT'], ['joint defense', 'version=regulation&phase=UNITE']]) {
      test(`${w}×${h} ${name}: the DP tile, the squad, the alliances and the camera switch keep apart, on screen`, async () => {
        const page = await (await browser.createBrowserContext()).newPage();
        await page.setViewport({ width: w, height: h, isMobile: mobile, hasTouch: mobile });
        await page.goto(`http://127.0.0.1:${srv.port}/dev/game-mock.html?shot=1&${query}`, { waitUntil: 'load' });
        await page.waitForSelector('.chud', { timeout: 30000 });
        await new Promise((r) => setTimeout(r, 1500));
        assert.deepEqual(await blockIssues(page), []);
        await page.close();
      });
    }

    test(`${w}×${h} Final Assault: the leader ranking keeps clear of the squad, the countdown and the DP tile`, async () => {
      const page = await (await browser.createBrowserContext()).newPage();
      await page.setViewport({ width: w, height: h, isMobile: mobile, hasTouch: mobile });
      await page.goto(`http://127.0.0.1:${srv.port}/dev/game-mock.html?shot=1&version=regulation&phase=FINAL_ASSAULT`, { waitUntil: 'load' });
      await page.waitForSelector('.chud', { timeout: 30000 });
      await page.evaluate(() => {
        const S = globalThis.__MOCK__.S(); const ids = S.pub.players.map((p) => p.playerId);
        S.pub.leaderTop = ids.slice(0, 3).map((pid, i) => ({ pid, uid: 100 + i, chess: S.pool?.[i]?.chessId, tier: 3, dmg: 9000 - i * 2000 }));
        globalThis.__MOCK__.pushPublic();
      });
      await page.waitForSelector('.ldmg', { timeout: 10000 });
      await new Promise((r) => setTimeout(r, 800));
      assert.deepEqual(await blockIssues(page), []);
      await page.close();
    });

    test(`${w}×${h}: a refused Ready (its reason under it) and a folded shop keep the action stack clear`, async () => {
      // (Covenant: with temp pieces Ready is refused with its reason under it; regulation disables it without a reason line)
      const page = await open('phase=PREP&variant=temp', w, h, mobile);
      assert.ok(await page.$('.readywrap__why'), 'the refusal reason shows');
      assert.deepEqual(await blockIssues(page, ['.readywrap__why']), [], 'refused');
      await page.click('.funds__collapse');
      await page.waitForSelector('.shopbar-tab', { timeout: 10000 });
      await new Promise((r) => setTimeout(r, 800));
      assert.deepEqual(await blockIssues(page, ['.readywrap__why']), [], 'folded');
      await page.close();
    });
  }

  test('flipping to an official-art layout and back re-frames the camera and re-docks the panels without a resize', async () => {
    const page = await open('version=regulation&phase=PREP', 1600, 900, false);
    const read = () => page.evaluate(async () => {
      const { hudBands } = await import('/js/ui/fieldHost.js');
      const { sideLayout } = await import('/js/ui/hudLayout.js');
      return { side: sideLayout(), band: hudBands('prep', { width: innerWidth, height: innerHeight }, { shop: true }).top, resizes: globalThis.__resizes || 0,
        team: document.querySelector('.team').getBoundingClientRect().left };
    });
    await page.evaluate(() => { const v = globalThis.__SP_VIEW__; const r = v.resize.bind(v); globalThis.__resizes = 0; v.resize = (...a) => { globalThis.__resizes += 1; return r(...a); }; });
    const before = await read();
    assert.equal(before.side, true);
    // what shared/uiTheme.js applyThemeTo does for an official-art pack (no pack is needed to flip the layout)
    await page.evaluate(() => document.documentElement.setAttribute('data-sp-official', ''));
    await page.waitForFunction(() => globalThis.__resizes > 0, { timeout: 5000 });
    const official = await read();
    assert.equal(official.side, false, 'the original layout');
    assert.ok(official.band > before.band, `the old bond strip band again (${official.band} > ${before.band})`);
    assert.ok(official.team < 400, 'the squad back on the left');
    await page.evaluate(() => document.documentElement.removeAttribute('data-sp-official'));
    await page.waitForFunction((n) => globalThis.__resizes > n, { timeout: 5000 }, official.resizes);
    const back = await read();
    assert.equal(back.side, true);
    assert.equal(back.band, before.band);
    await page.close();
  });
});
