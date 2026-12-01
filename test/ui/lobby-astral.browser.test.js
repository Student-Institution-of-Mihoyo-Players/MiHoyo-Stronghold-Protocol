// test/ui/lobby-astral.browser.test.js — the Astral title and lobby layer (public/css/screens/lobby-astral.css) as Chrome
// renders the real app (title, then a callsign, then the lobby), desktop and phone: with the layer switched off and on,
// every control keeps its place and size (only the season's decorative lettering in the centre stack may go); the season's
// red accent is gone from the lobby; the labels the layer keeps stay drawn; a mode slab's label sits on its centre line,
// level with the diamonds, clear of them. Run in English (the longest labels; the maintainer's review language).
//
// Opt-in (starts Chrome): RENDER_E2E=1 node --test test/ui/lobby-astral.browser.test.js

import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const enabled = process.env.RENDER_E2E === '1' && existsSync(CHROME);
const skip = enabled ? false : 'set RENDER_E2E=1 (needs Chrome)';

const TITLE = ['.title-login', '.title-login input', '.title-login .btn', '.title-lang', '.title-stats', '.title-settings', '.title-guide'];
// (the mode slabs are resized on purpose: they span the right column, below)
const LOBBY = ['.lobby-hub .topbar', '.lobby-hub .topbar .btn', '.hub-plate', '.hub-tile', '.tips', '.hub-ach', '.tips__nav'];

describe('the title and lobby layer in headless Chrome', { skip }, () => {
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

  const settle = async (page) => {
    await page.evaluate(() => { const s = document.createElement('style'); s.textContent = '*, *::before, *::after { animation: none !important; transition: none !important; }'; document.head.append(s); });
    for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await new Promise((r) => setTimeout(r, 300)); }
    // the web fonts in: a fallback face sets every label at another width
    await page.evaluate(() => document.fonts.ready);
    await new Promise((r) => setTimeout(r, 800));
  };
  const boxes = (page, sels) => page.evaluate((sels) => sels.flatMap((s) => [...document.querySelectorAll(s)].map((e, i) => {
    const r = e.getBoundingClientRect(); return `${s}#${i} ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)}`;
  })), sels);
  const layer = (page, on) => page.evaluate((on) => { [...document.styleSheets].find((s) => (s.href || '').includes('lobby-astral.css')).disabled = !on; }, on);
  const same = async (page, sels) => {
    await layer(page, false); await new Promise((r) => setTimeout(r, 200)); const off = await boxes(page, sels);
    await layer(page, true); await new Promise((r) => setTimeout(r, 200)); const on = await boxes(page, sels);
    assert.ok(off.length >= 4, `reads the screen (${off.length})`);
    return off.map((b, i) => (b === on[i] ? null : `${b} → ${on[i]}`)).filter(Boolean);
  };

  for (const [w, h, mobile] of [[1600, 900, false], [844, 390, true]]) {
    test(`${w}×${h}: the title and the lobby keep every control's box; the season's red is gone`, async () => {
      const page = await (await browser.createBrowserContext()).newPage();
      await page.setViewport({ width: w, height: h, isMobile: mobile, hasTouch: mobile });
      await page.goto(`http://127.0.0.1:${srv.port}/?lang=en`, { waitUntil: 'load' });
      await page.waitForSelector('.title-login input', { timeout: 30000 });
      await settle(page);
      assert.deepEqual(await same(page, TITLE), [], 'title');
      await page.click('.title-login input'); await page.keyboard.type('Doctor'); await page.keyboard.press('Enter');
      await page.waitForSelector('.lobby-hub', { timeout: 30000 });
      await settle(page);
      assert.deepEqual(await same(page, LOBBY), [], 'lobby');
      const r = await page.evaluate(() => {
        const hub = document.querySelector('.lobby-hub'); const v = getComputedStyle(hub).getPropertyValue('--accent-500').trim();
        const root = getComputedStyle(document.documentElement).getPropertyValue('--accent-500').trim();
        const shown = (s) => [...document.querySelectorAll(s)].every((e) => getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none');
        return { v, root, season: hub.dataset.season, labels: shown('.hub-tile__label') && shown('.hub-entry__name') && shown('.hub-plate__label, .hub-plate .btn__label') };
      });
      assert.equal(r.v, r.root, `the lobby's accent is the theme's (season ${r.season})`);
      assert.equal(r.labels, true, 'the labels stay');
      // the visual pass (review of #20): every plate label ends flush at the plate's right padding (a hidden tag took room
      // in one of them), every plate icon sits on the plate's centre line, Join with Key's label is centred on its icon,
      // the top bar's icons are white
      const al = await page.evaluate(() => {
        const out = [];
        const textBox = (el) => { const r = document.createRange(); r.selectNodeContents(el); const q = [...r.getClientRects()]; return { l: Math.min(...q.map((x) => x.left)), r: Math.max(...q.map((x) => x.right)), t: Math.min(...q.map((x) => x.top)), b: Math.max(...q.map((x) => x.bottom)) }; };
        for (const p of document.querySelectorAll('.hub-plate')) {
          const pr = p.getBoundingClientRect(); if (!pr.width) continue;
          const lab = p.querySelector('.hub-plate__label, .btn__label'); const t = textBox(lab);
          const edge = pr.right - parseFloat(getComputedStyle(p).paddingRight);
          if (Math.abs(t.r - edge) > 1.5) out.push(`${lab.textContent}: label ends ${t.r.toFixed(1)}, the plate's padding ${edge.toFixed(1)}`);
          const g = p.querySelector('.hub-plate__glyph, .lo-entry__icon, .btn__icon').getBoundingClientRect();
          if (Math.abs((g.top + g.bottom) / 2 - (pr.top + pr.bottom) / 2) > 1.5) out.push(`${lab.textContent}: icon off the centre line`);
        }
        const tile = document.querySelector('.hub-tile');
        if (tile && tile.getBoundingClientRect().width) {
          const i = tile.querySelector('.hub-tile__icon').getBoundingClientRect(); const t = textBox(tile.querySelector('.hub-tile__label'));
          if (Math.abs((i.top + i.bottom) / 2 - (t.t + t.b) / 2) > 1.5) out.push(`Join with Key: label ${((t.t + t.b) / 2).toFixed(1)} vs icon ${((i.top + i.bottom) / 2).toFixed(1)}`);
        }
        const hi = getComputedStyle(document.documentElement).getPropertyValue('--text-hi').trim();
        const probe = document.createElement('i'); probe.style.color = hi; document.body.append(probe); const white = getComputedStyle(probe).color; probe.remove();
        for (const ic of document.querySelectorAll('.lobby-hub .topbar .btn:not(:disabled) .btn__icon')) if (getComputedStyle(ic).color !== white) out.push(`a top-bar icon is ${getComputedStyle(ic).color}`);
        return out;
      });
      assert.deepEqual(al, []);
      // the mode slabs span the right column edge to edge, as on a phone: the plates' left edge to their right edge, the
      // column's gap between them, no gap beside either (the maintainer's review of #20)
      const span = await page.evaluate(() => {
        const e = [...document.querySelectorAll('.hub-entry')].map((x) => x.getBoundingClientRect());
        const p = [...document.querySelectorAll('.hub-plate')].map((x) => x.getBoundingClientRect()).find((r) => r.width > 0);
        const g = parseFloat(getComputedStyle(document.querySelector('.hub-entries')).columnGap) || 0;
        return { l: e[0].left - p.left, r: e[1].right - p.right, between: e[1].left - e[0].right, g };
      });
      assert.ok(Math.abs(span.l) <= 1 && Math.abs(span.r) <= 1, `the slabs meet the plates' edges (${span.l.toFixed(1)}, ${span.r.toFixed(1)})`);
      assert.ok(Math.abs(span.between - span.g) <= 1, `only the column's gap between them (${span.between.toFixed(1)} vs ${span.g.toFixed(1)})`);
      // the mode slabs: the label centred both ways, inside the room left between the end diamonds
      const off = await page.evaluate(() => [...document.querySelectorAll('.hub-entry')].map((e) => {
        const b = e.getBoundingClientRect(); const el = e.querySelector('.hub-entry__name'); const n = el.getBoundingClientRect();
        // the text as drawn (its line boxes): a word too long for the room overflows the element's box
        const range = document.createRange(); range.selectNodeContents(el); const lines = [...range.getClientRects()];
        const tl = Math.min(...lines.map((r) => r.left)), tr = Math.max(...lines.map((r) => r.right));
        const pad = parseFloat(getComputedStyle(e).paddingLeft);
        return { name: e.querySelector('.hub-entry__name').textContent, dy: (n.top + n.bottom) / 2 - (b.top + b.bottom) / 2, dx: (n.left + n.right) / 2 - (b.left + b.right) / 2,
          clear: tl >= b.left + pad - 1 && tr <= b.right - pad + 1, text: `${tl.toFixed(0)}–${tr.toFixed(0)} in ${(b.left + pad).toFixed(0)}–${(b.right - pad).toFixed(0)}` };
      }));
      for (const o of off) {
        assert.ok(Math.abs(o.dy) <= 1 && Math.abs(o.dx) <= 1, `${o.name}: label centred (dx ${o.dx.toFixed(1)}, dy ${o.dy.toFixed(1)})`);
        assert.equal(o.clear, true, `${o.name}: label clear of the diamonds (${o.text})`);
      }
      await page.close();
    });
  }

  test('a chosen lobby scene and the player\'s own backdrop stay visible over the sky; the title heading is drawn', async () => {
    const page = await (await browser.createBrowserContext()).newPage();
    await page.setViewport({ width: 1600, height: 900 });
    // the 夜巡 scene, as the lobby media settings store it (ui/lobbyMedia.js 'lobby.media')
    await page.evaluateOnNewDocument(() => { try { localStorage.setItem('sp.pref.lobby.media', JSON.stringify({ scene: 'night' })); } catch { /* none */ } });
    await page.goto(`http://127.0.0.1:${srv.port}/?lang=en`, { waitUntil: 'load' });
    await page.waitForSelector('.title-login input', { timeout: 30000 });
    await settle(page);
    const heading = await page.$eval('.title-cn', (e) => ({ sr: e.classList.contains('sr-only'), h: e.getBoundingClientRect().height, vis: getComputedStyle(e).visibility }));
    assert.equal(heading.sr, false, 'the heading is not screen-reader-only in the built-in look');
    assert.ok(heading.h > 20 && heading.vis === 'visible', 'the heading is drawn');
    await page.click('.title-login input'); await page.keyboard.type('Doctor'); await page.keyboard.press('Enter');
    await page.waitForSelector('.lobby-hub', { timeout: 30000 });
    await settle(page);
    const shown = (sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return 'missing'; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0 ? 'shown' : 'hidden'; }, sel);
    assert.equal(await shown('.hub-scene'), 'shown', 'the chosen scene');
    assert.equal(await shown('.hub-scene .hub-bg__sky'), 'shown', "the scene's sky");
    // an own picture (ui/lobbyMedia.js OwnBackdrop, kept in IndexedDB): its element, as OwnBackdrop renders it
    await page.evaluate(() => { const el = document.createElement('div'); el.className = 'hub-bg__own hub-bg__own--image'; el.dataset.testid = 'own-backdrop'; document.querySelector('.hub-bg').append(el); });
    assert.equal(await shown('.hub-bg > .hub-bg__own'), 'shown', 'the own backdrop');
    await page.close();
  });

  // the composition pass (review of #20): the states and lengths the default capture does not show
  for (const [lang, w, h, mobile, textSize] of [['ko', 1280, 720, false, 'lg'], ['ja', 844, 390, true, 'lg']]) {
    test(`${lang} ${w}×${h} at ${textSize}: an unpressable Start is the square slab too; the loadout counts are square chips; the mode slabs share one height and top edge, inside the plates' column`, async () => {
      const page = await (await browser.createBrowserContext()).newPage();
      await page.setViewport({ width: w, height: h, isMobile: mobile, hasTouch: mobile });
      await page.evaluateOnNewDocument((v) => { try { localStorage.setItem('sp.pref.settings', JSON.stringify({ textSize: v })); } catch { /* none */ } }, textSize);
      await page.goto(`http://127.0.0.1:${srv.port}/?lang=${lang}`, { waitUntil: 'load' });
      await page.waitForSelector('.title-login input', { timeout: 30000 });
      await settle(page);
      // no callsign yet: Start is disabled — square, its face the cut slab on ::after (not the base's rounded pill)
      const start = await page.$eval('.title-login .btn--xl', (b) => ({ dis: b.disabled, r: getComputedStyle(b).borderTopLeftRadius, clip: getComputedStyle(b, '::after').clipPath, own: getComputedStyle(b).clipPath }));
      assert.equal(start.dis, true, 'Start waits for a callsign');
      assert.equal(start.r, '0px', 'the disabled Start is square');
      assert.match(start.clip, /polygon/, 'its face is the cut slab');
      assert.equal(start.own, 'none', 'the button itself clips nothing (its touch area)');
      await page.click('.title-login input'); await page.keyboard.type('Doctor'); await page.keyboard.press('Enter');
      await page.waitForSelector('.lobby-hub', { timeout: 30000 });
      await settle(page);
      // the loadout counts, as LoadoutButton renders them with a saved loadout
      await page.evaluate(() => { document.querySelector('[data-testid="loadout-open"]').insertAdjacentHTML('beforeend', '<span class="lo-entry__n num">12</span><span class="lo-entry__own">Sub <b class="num">3</b></span><span class="lo-entry__own lo-entry__diy">DIY <b class="num">2</b></span>'); });
      await new Promise((r) => setTimeout(r, 200));
      const chips = await page.$$eval('.hub-plate .lo-entry__n, .hub-plate .lo-entry__own', (els) => [...els].map((e) => {
        const p = e.closest('.hub-plate').getBoundingClientRect(); const q = e.getBoundingClientRect();
        return { r: getComputedStyle(e).borderTopLeftRadius, dy: (q.top + q.bottom) / 2 - (p.top + p.bottom) / 2, inside: q.right <= p.right - parseFloat(getComputedStyle(e.closest('.hub-plate')).paddingRight) + 1 };
      }));
      assert.equal(chips.length, 3);
      for (const c of chips) {
        assert.equal(c.r, '0px', 'a square chip');
        assert.ok(Math.abs(c.dy) <= 1.5, `a chip on the plate's centre line (${c.dy.toFixed(1)})`);
        assert.equal(c.inside, true, 'a chip inside the plate\'s padding');
      }
      const e = await page.evaluate(() => {
        const s = [...document.querySelectorAll('.hub-entry')].map((x) => x.getBoundingClientRect());
        const p = [...document.querySelectorAll('.hub-plate')].map((x) => x.getBoundingClientRect()).find((r) => r.width > 0);
        return { top: s[1].top - s[0].top, h: s[1].height - s[0].height, l: s[0].left - p.left, r: s[1].right - p.right };
      });
      assert.ok(Math.abs(e.top) <= 1 && Math.abs(e.h) <= 1, `the slabs share a top edge and a height (${e.top.toFixed(1)}, ${e.h.toFixed(1)})`);
      assert.ok(Math.abs(e.l) <= 1 && Math.abs(e.r) <= 1, `the slabs stay inside the plates' column (${e.l.toFixed(1)}, ${e.r.toFixed(1)})`);
      await page.close();
    });
  }

  test('844×390 touch: Start keeps its whole touch area (the cut face is paint only); the mode slabs stay ≥ 44 px', async () => {
    const page = await (await browser.createBrowserContext()).newPage();
    await page.setViewport({ width: 844, height: 390, isMobile: true, hasTouch: true });
    await page.goto(`http://127.0.0.1:${srv.port}/?lang=en`, { waitUntil: 'load' });
    await page.waitForSelector('.title-login input', { timeout: 30000 });
    await settle(page);
    // what ui/device.js installDeviceSupport sets on a touch screen
    await page.evaluate(() => document.documentElement.classList.add('sp-coarse'));
    await page.click('.title-login input'); await page.keyboard.type('Doctor');
    await new Promise((r) => setTimeout(r, 300));
    const r = await page.evaluate(() => {
      const b = document.querySelector('.title-login .btn--xl'); const rr = b.getBoundingClientRect();
      const tap = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tap-min')) || 44;
      const hits = (x, y) => { const e = document.elementFromPoint(x, y); return !!e && (e === b || b.contains(e)); };
      const ext = Math.max(0, (tap - rr.height) / 2);
      return { h: rr.height, ext, clip: getComputedStyle(b).clipPath, mask: getComputedStyle(b).maskImage, face: getComputedStyle(b, '::after').clipPath,
        corner: hits(rr.left + 2, rr.top + 2), above: hits(rr.left + rr.width / 2, rr.top - ext + 1),
        // just below sits the guide button's own touch area (as on main, with this layer off): a control, never nothing
        below: hits(rr.left + rr.width / 2, rr.bottom + ext - 1) || !!document.elementFromPoint(rr.left + rr.width / 2, rr.bottom + ext - 1)?.closest('button') };
    });
    assert.equal(r.clip, 'none', 'no clip-path on the button');
    assert.equal(r.mask, 'none', 'no mask on the button');
    assert.match(r.face, /polygon/, 'the cut corners live on the face (::after)');
    assert.equal(r.corner, true, 'the cut corner takes the tap');
    if (r.ext > 0) {
      assert.equal(r.above, true, `the expanded touch area above (${r.h.toFixed(1)} px button)`);
      assert.equal(r.below, true, 'below: Start, or the neighbouring control\'s own touch area');
    }
    await page.keyboard.press('Enter');
    await page.waitForSelector('.lobby-hub', { timeout: 30000 });
    await settle(page);
    const slabs = await page.$$eval('.hub-entry', (els) => els.map((e) => { const b = e.getBoundingClientRect(); return [b.width, b.height]; }));
    for (const [w, h] of slabs) assert.ok(w >= 44 && h >= 44, `a mode slab is a large target (${w}×${h}): its cut corners cost no tap`);
    await page.close();
  });
});
