// test/ui/loadout-astral.browser.test.js — the Astral data screens (public/css/screens/loadout-astral.css and
// stats-astral.css) as Chrome renders the real app: 干员调配 (the list, 干员持有, 自选编队, the card view and its drawer) and
// 统计数据 (its four tabs, with a played history), on a desktop and a phone:
// - with the two layers switched off and on, every control keeps its layout box (offset boxes: a transform only paints)
//   — the header's tabs excepted, whose lighter type is narrower (they are centred: nothing beside them moves);
// - in English, Japanese and Korean at 中 and 特大, a tab's label stays inside its tab and clear of the chosen one's diamonds,
//   a chip's and a tile's text inside its box;
// - the built-in look draws the sky, round tier-ringed portraits and the drawn tier marker; an official-art theme (a flip of
//   html[data-sp-official]) brings back the old look and the event's tier sprite.
//
// Opt-in (starts Chrome): RENDER_E2E=1 node --test test/ui/loadout-astral.browser.test.js

import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const enabled = process.env.RENDER_E2E === '1' && existsSync(CHROME);
const skip = enabled ? false : 'set RENDER_E2E=1 (needs Chrome)';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const LO = ['.lo-top', '.lo-top__right .btn', '.lo-chip', '.lo-select', '.lo-search', '.lo-toggle', '.lo-card', '.lo-card__art', '.lo-q', '.lo-cult .lo-select',
  '.lo-detail', '.lo-dhead', '.lo-dhead__name', '.lo-bond', '.lo-sec__head', '.lo-seg button', '.lo-skill', '.lo-mod', '.lo-minfo', '.lo-note',
  '.own-tier__head', '.own-card', '.own-card__ava', '.diy-slot', '.diy-slot__plus',
  '.lo-op__card', '.lo-op__pick', '.lo-op__bond', '.lo-bbar__tier', '.lo-assist', '.lo-quickbtn', '.lo-tbtn', '.lo-info', '.lo-drawer__close'];
const ST = ['.st-top', '.st-top__right .btn', '.st-note', '.dpick__opt', '.st-card', '.st-modegrid', '.st-titlehex', '.st-record-heading', '.st-record',
  '.st-top-bond', '.st-top-strategy', '.st-table', '.st-table tr', '.st-sum', '.st-achievement'];
const openLoadout = (p) => p.click('[data-testid=loadout-open]');
const openStats = async (p) => {
  await p.evaluate(() => [...document.querySelectorAll('.hub-ach, .hub-plate--ach')].find((e) => e.getBoundingClientRect().width).click());
  await p.waitForSelector('.achv__more', { visible: true }); await wait(400); await p.click('.achv__more');
  await p.waitForSelector('.st-tab', { visible: true });
};
const VIEWS = {
  list: async (p) => { await openLoadout(p); await p.waitForSelector('.lo-card', { visible: true }); },
  roster: async (p) => { await openLoadout(p); await p.waitForSelector('.lo-tab[data-tab=ownership]'); await p.click('.lo-tab[data-tab=ownership]'); await p.waitForSelector('.own-card', { visible: true }); },
  diy: async (p) => { await openLoadout(p); await p.waitForSelector('.lo-tab[data-tab=diy]'); await p.click('.lo-tab[data-tab=diy]'); await p.waitForSelector('.diy-slot', { visible: true }); },
  deck: async (p) => { await openLoadout(p); await p.waitForSelector('[data-testid=loadout-view-deck]', { visible: true }); await p.click('[data-testid=loadout-view-deck]'); await p.waitForSelector('.lo-op__pick', { visible: true }); },
  drawer: async (p) => { await VIEWS.deck(p); await wait(300); await p.click('.lo-op__pick'); await p.waitForSelector('.lo-drawer', { visible: true }); },
  ...Object.fromEntries([0, 1, 2, 3].map((i) => [`stats-${i}`, async (p) => { await openStats(p); if (i) await (await p.$$('.st-tab'))[i].click(); }])),
};

describe('the data screens\' layers in headless Chrome', { skip }, () => {
  let srv, browser, records;
  before(async () => {
    const puppeteer = (await import('puppeteer-core')).default;
    const { startServer } = await import('../../server/index.js');
    srv = await startServer({ port: 0, host: '127.0.0.1', quiet: true });
    browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-first-run'] });
    // a played history (as test/ui/stats.e2e.test.js seeds it), so every statistics tab has its records
    const { buildRecord, STATS_VERSION } = await import('../../public/js/ui/stats.js');
    const fix = JSON.parse(readFileSync(join(ROOT, 'test/fixtures/stats-results.json'), 'utf8'));
    const bands = Object.keys(JSON.parse(readFileSync(join(ROOT, 'data/bands.json'), 'utf8')));
    const recs = [];
    for (let i = 0; i < 12; i++) {
      const res = JSON.parse(JSON.stringify(fix[['solo-normal', 'coop4-hard', 'coop4-abyss'][i % 3]]));
      const solo = i % 3 === 0; const diff = ['FUNNY', 'NORMAL', 'HARD', 'ABYSS'][i % 4]; const win = i % 5 < 2;
      Object.assign(res, { seed: 1000 + i, difficulty: diff, modeId: `mode_${solo ? 'single' : 'multi'}_${diff.toLowerCase()}`, victory: win, reason: win ? 'victory' : 'defeat', roundsPassed: win ? 14 : 6 });
      Object.assign(res.players.find((p) => p.playerId === 'p_0'), { bandId: bands[i % 7], victory: win, alive: win, roundsPassed: res.roundsPassed });
      recs.unshift(buildRecord(res, { myId: 'p_0', roomMode: solo ? 'solo' : 'coop', now: Date.now() - i * 3600e3 }));
    }
    records = JSON.stringify({ v: STATS_VERSION, records: recs.sort((a, b) => b.t - a.t) });
  });
  after(async () => {
    await browser?.close();
    await srv?.close();
  });

  /** The lobby (盟约, a played history) in a fresh context at a viewport, language and 文字大小. */
  const lobby = async ({ w = 1600, h = 900, mobile = false, lang = 'en', size = null } = {}) => {
    const page = await (await browser.createBrowserContext()).newPage();
    await page.setViewport({ width: w, height: h, isMobile: mobile, hasTouch: mobile });
    await page.evaluateOnNewDocument((size, stats) => {
      try {
        if (size) localStorage.setItem('sp.pref.settings', JSON.stringify({ textSize: size }));
        localStorage.setItem('sp.pref.lobby.version', JSON.stringify('act2autochess'));
        localStorage.setItem('sp.pref.stats', stats);
      } catch { /* none */ }
    }, size, records);
    await page.goto(`http://127.0.0.1:${srv.port}/?lang=${lang}`, { waitUntil: 'load' });
    await page.waitForSelector('.title-login input', { timeout: 30000 });
    await page.evaluate(() => { const s = document.createElement('style'); s.textContent = '*, *::before, *::after { animation: none !important; transition: none !important; }'; document.head.append(s); });
    for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await wait(200); }
    await page.click('.title-login input'); await page.keyboard.type('Doctor'); await page.keyboard.press('Enter');
    await page.waitForSelector('.lobby-hub', { timeout: 30000 });
    await wait(1200);
    for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await wait(200); }
    return page;
  };
  const settle = async (page) => { await page.evaluate(() => document.fonts.ready); await wait(900); };
  /** Layout boxes (offsets: a transform only paints), the first 40 shown of each selector. */
  const boxes = (page, sels) => page.evaluate((sels) => sels.flatMap((s) => [...document.querySelectorAll(s)].filter((e) => e.getBoundingClientRect().width).slice(0, 40).map((e, i) => {
    let x = 0, y = 0; for (let n = e; n; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
    return `${s}#${i} ${x},${y} ${e.offsetWidth}×${e.offsetHeight}`;
  })), sels);
  const layers = (page, on) => page.evaluate((on) => { for (const s of document.styleSheets) if (/\/(loadout|stats)-astral\.css/.test(s.href || '')) s.disabled = !on; }, on);

  for (const [w, h, mobile] of [[1600, 900, false], [844, 390, true]]) {
    test(`${w}×${h}: every view keeps its controls' layout boxes with the layers on`, async () => {
      const problems = [];
      for (const [name, go] of Object.entries(VIEWS)) {
        const page = await lobby({ w, h, mobile });
        await go(page); await settle(page);
        const sels = name.startsWith('stats') ? ST : LO;
        await layers(page, false); await wait(300); const off = await boxes(page, sels);
        await layers(page, true); await wait(300); const on = await boxes(page, sels);
        assert.ok(off.length >= 8 && off.length === on.length, `${name}: reads the view (${off.length} / ${on.length})`);
        off.forEach((b, i) => { if (b !== on[i]) problems.push(`${name}: ${b} → ${on[i]}`); });
        await page.close();
      }
      assert.deepEqual(problems, []);
    });
  }

  /** In the page: labels inside their boxes; the chosen tab's label clear of its diamonds (.02rem out, .07rem wide). */
  const FIT = () => {
    const out = [];
    const text = (el) => { const r = document.createRange(); r.selectNodeContents(el); const q = [...r.getClientRects()].filter((x) => x.width > 0); return q.length ? { l: Math.min(...q.map((x) => x.left)), r: Math.max(...q.map((x) => x.right)) } : null; };
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const inside = (label, el, box, pad = 0) => { const t = text(el); if (!t) return; const b = box.getBoundingClientRect(); if (t.l < b.left + pad - 1 || t.r > b.right - pad + 1) out.push(`${label} ${el.textContent.trim().slice(0, 30)}: text ${t.l.toFixed(0)}–${t.r.toFixed(0)} in ${(b.left + pad).toFixed(0)}–${(b.right - pad).toFixed(0)}`); };
    for (const tab of document.querySelectorAll('.lo-tab, .st-tab')) inside('tab', tab, tab, tab.classList.contains('is-on') ? .09 * rem : 0);
    for (const c of document.querySelectorAll('.lo-chip')) if (c.getBoundingClientRect().width) inside('chip', c, c);
    for (const c of document.querySelectorAll('.st-card')) for (const k of c.querySelectorAll('.st-card__num, .st-card__label')) inside('tile', k, c);
    for (const t of document.querySelectorAll('.lo-bbar__tier')) inside('tier', t, t);
    return out;
  };
  for (const [w, h, mobile] of [[1600, 900, false], [1280, 720, false], [844, 390, true]]) {
    test(`${w}×${h}: in English, Japanese and Korean at 中 and 特大 the labels stay in their tabs, chips and tiles`, async () => {
      const problems = [];
      for (const lang of ['en', 'ja', 'ko']) {
        for (const size of ['md', 'xl']) {
          for (const [name, go] of [['list', VIEWS.list], ['deck', VIEWS.deck], ['stats', VIEWS['stats-0']]]) {
            const page = await lobby({ w, h, mobile, lang, size });
            await go(page); await settle(page);
            // the three loadout tabs all on screen: each one chosen in turn for the diamonds' room
            if (name === 'list') {
              for (const tab of ['ownership', 'diy', 'loadout']) { await page.click(`.lo-tab[data-tab=${tab}]`); await wait(300); for (const p of await page.evaluate(FIT)) problems.push(`${lang} ${size} ${tab}: ${p}`); }
            } else for (const p of await page.evaluate(FIT)) problems.push(`${lang} ${size} ${name}: ${p}`);
            await page.close();
          }
        }
      }
      assert.deepEqual([...new Set(problems)], []);
    });
  }

  test('the built-in look: the sky, round tier-ringed portraits, the drawn tier marker; an official-art theme brings back the old look and the sprite', async () => {
    const page = await lobby();
    await VIEWS.list(page); await settle(page);
    const look = () => page.evaluate(() => ({ sky: getComputedStyle(document.querySelector('.lo__bg')).backgroundImage, ring: getComputedStyle(document.querySelector('.lo-card__art')).borderTopLeftRadius }));
    const built = await look();
    // the sky (polygon lines and specks), not the old survey grid of 1px lines every .6rem
    assert.match(built.sky, /gradient/);
    assert.doesNotMatch(built.sky, /rgba\(124, 196, 255, 0\.035\) 1px/, 'no survey grid');
    assert.equal(built.ring, '50%');
    await page.evaluate(() => document.documentElement.setAttribute('data-sp-official', '')); await wait(400);
    const off = await look();
    assert.notEqual(off.sky, built.sky, 'the original backdrop under an official-art theme');
    assert.notEqual(off.ring, '50%');
    await page.evaluate(() => document.documentElement.removeAttribute('data-sp-official')); await wait(300);
    await page.click('[data-testid=loadout-view-deck]'); await page.waitForSelector('.lo-tmark', { visible: true }); await wait(500);
    const marker = () => page.evaluate(() => ({ sprite: !!document.querySelector('.lo-tmark img.lo-tmark__art'), drawn: !!document.querySelector('.lo-tmark .lo-tmark__css') }));
    assert.deepEqual(await marker(), { sprite: false, drawn: true }, 'the drawn marker in the built-in look');
    await page.evaluate(() => document.documentElement.setAttribute('data-sp-official', '')); await wait(800);
    const official = await marker();
    // (the sprite needs the art pack; without it the drawn marker stays either way)
    const hasArt = await page.evaluate(async () => { const r = await fetch('/assets.json').catch(() => null); const j = r && r.ok ? await r.json() : {}; return !!j.ui?.['shopLevelSprite/shop_level_tag_1']; });
    if (hasArt) assert.equal(official.sprite, true, 'the event\'s sprite under an official-art theme');
    await page.close();
  });
});
