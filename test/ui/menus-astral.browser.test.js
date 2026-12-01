// test/ui/menus-astral.browser.test.js — the Astral menus layer (public/css/screens/menus-astral.css) as Chrome renders the
// real app's lobby menus — 设置, 游戏版本, 大厅背景与音乐, 成就统计, 玩法说明, S.W.E.E.P., 选择模拟协议, 选择同盟方式 — on a
// desktop and a phone, in both seasons:
// - with the layer switched off and on, every control keeps its place and size (Stronghold Protocol's layout: only the
//   protocol title's own width may change, its English caption gone);
// - in English, Japanese and Korean at 中 and 特大, the labels stay inside their controls and clear of the diamonds;
// - the built-in look draws the rank emblem and the sky where the official-art look keeps the event's ship, radar and
//   ground (a flip of html[data-sp-official] brings them back);
// - 设置 opened from the lobby has real button faces (the top bar's bare-icon rule once reached its footer);
// - 开始独立模拟's whole box takes taps (its cut face is a pseudo-element); a red leave dialog keeps its red line;
// - 成就统计 with records: no official plate drawn, each alliance's diamond above its count.
//
// Opt-in (starts Chrome): RENDER_E2E=1 node --test test/ui/menus-astral.browser.test.js

import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const enabled = process.env.RENDER_E2E === '1' && existsSync(CHROME);
const skip = enabled ? false : 'set RENDER_E2E=1 (needs Chrome)';
const REG = 'act3autochess@V3_1';
const COV = 'act2autochess';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Each menu: how the lobby opens it (the first shown of `|`), and the boxes that must not move. */
const MENUS = {
  settings: { open: '[data-testid=settings-btn]', box: '.modal__box.setdlg', sels: ['.modal__box.setdlg', '.set-row', '.set-seg', '.set-seg button', '.set-toggle', '.set-range', '.sw-sec__head', '.sw-sec__name', '.set-hint', '.modal__actions .btn'] },
  version: { open: '[data-testid=version-switch]', box: '.modal__box.verpick', sels: ['.modal__box.verpick', '.verpick__row', '.verpick__name', '.verpick__badge', '.modal__actions .btn'] },
  media: { open: '[data-testid=lobby-media]', box: '.modal__box.lmedia', sels: ['.modal__box.lmedia', '.lmedia__part', '.lmedia__head', '.bgset__theme', '.lmedia__btns .btn', '.modal__actions .btn'] },
  achievements: { open: '.hub-ach|.hub-plate--ach', box: '.modal__box.achv', sels: ['.modal__box.achv', '.achv__banner', '.achv__close', '.st-modegrid', '.st-titlehex', '.st-record-heading', '.st-record', '.achv__more'] },
  guide: { open: '.guide-btn', box: '.guide__box', sels: ['.guide__box', '.guide__chapter', '.guide__close', '.guide__page', '.guide__dot', '.guide__nav', '.guide__foot'] },
  sweep: { open: '.lobby-sweep', box: '.modal__box.sw', sels: ['.sw-back', '.sw-info', '.sw-tab', '.sw-hero__box', '.sw-pill', '.sw-box', '.sw-sec', '.sw-tile'] },
  solo: { open: '.hub-entry--solo', box: '.modal__box.proto', sels: ['.proto-back', '.pcard', '.ladder__grid', '.ladder__cell', '.proto-brief', '.proto-list', '.proto-start', '.proto-start__mark', '.proto-start__label'] },
  team: { open: '.hub-entry--coop', box: '.modal__box.ally', sels: ['.proto-back', '.ally-card', '.ally-card__bar', '.ally-key', '.ally-key__spec', '.ally-guide'] },
};

describe('the menus layer in headless Chrome', { skip }, () => {
  let srv, browser, records;
  before(async () => {
    const puppeteer = (await import('puppeteer-core')).default;
    const { startServer } = await import('../../server/index.js');
    srv = await startServer({ port: 0, host: '127.0.0.1', quiet: true });
    browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-first-run'] });
    // a played history (as test/ui/stats.e2e.test.js seeds it): 成就统计 with its records, lineups and alliances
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

  /** The lobby in a fresh context: viewport, language, 文字大小, season; optionally a played history. */
  const lobby = async ({ w = 1600, h = 900, mobile = false, lang = 'en', size = null, version = COV, stats = false } = {}) => {
    const page = await (await browser.createBrowserContext()).newPage();
    await page.setViewport({ width: w, height: h, isMobile: mobile, hasTouch: mobile });
    await page.evaluateOnNewDocument((size, version, stats) => {
      try {
        if (size) localStorage.setItem('sp.pref.settings', JSON.stringify({ textSize: size }));
        localStorage.setItem('sp.pref.lobby.version', JSON.stringify(version));
        if (stats) localStorage.setItem('sp.pref.stats', stats);
      } catch { /* none */ }
    }, size, version, stats ? records : null);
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
  const open = async (page, name) => {
    const sel = await page.evaluate((q) => q.split('|').find((x) => { const e = document.querySelector(x); return e && e.getBoundingClientRect().width > 0; }), MENUS[name].open);
    assert.ok(sel, `${name}: an entry on screen`);
    await page.click(sel);
    await page.waitForSelector(MENUS[name].box, { visible: true, timeout: 10000 });
    await page.evaluate(() => document.fonts.ready);
    await wait(700);
  };
  const boxes = (page, sels) => page.evaluate((sels) => sels.flatMap((s) => [...document.querySelectorAll(s)].filter((e) => e.getBoundingClientRect().width > 0).map((e, i) => {
    const r = e.getBoundingClientRect(); return `${s}#${i} ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)}`;
  })), sels);
  const layer = (page, on) => page.evaluate((on) => { [...document.styleSheets].find((s) => (s.href || '').includes('menus-astral.css')).disabled = !on; }, on);
  const moved = async (page, sels) => {
    await layer(page, false); await wait(250); const off = await boxes(page, sels);
    await layer(page, true); await wait(250); const on = await boxes(page, sels);
    assert.ok(off.length >= 4 && off.length === on.length, `reads the menu (${off.length} / ${on.length})`);
    return off.map((b, i) => (b === on[i] ? null : `${b} → ${on[i]}`)).filter(Boolean);
  };

  for (const [w, h, mobile] of [[1600, 900, false], [844, 390, true]]) {
    for (const version of [REG, COV]) {
      test(`${w}×${h}, ${version}: every menu keeps its controls' boxes with the layer on`, async () => {
        const problems = [];
        for (const name of Object.keys(MENUS)) {
          const page = await lobby({ w, h, mobile, version });
          await open(page, name);
          for (const m of await moved(page, MENUS[name].sels)) problems.push(`${name}: ${m}`);
          await page.close();
        }
        assert.deepEqual(problems, []);
      });
    }
  }

  /** Text as drawn (its line boxes) against a box: inside it, inset by `l` / `r`. */
  const FIT = () => {
    const out = [];
    const text = (el) => { const r = document.createRange(); r.selectNodeContents(el); const q = [...r.getClientRects()].filter((x) => x.width > 0); return q.length ? { l: Math.min(...q.map((x) => x.left)), r: Math.max(...q.map((x) => x.right)), t: Math.min(...q.map((x) => x.top)), b: Math.max(...q.map((x) => x.bottom)) } : null; };
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const inside = (label, el, box, l = 0, r = 0) => { const t = text(el); if (!t) return; const b = box.getBoundingClientRect(); if (t.l < b.left + l - 1 || t.r > b.right - r + 1) out.push(`${label} ${el.textContent.trim()}: text ${t.l.toFixed(0)}–${t.r.toFixed(0)} in ${(b.left + l).toFixed(0)}–${(b.right - r).toFixed(0)}`); };
    // 设置: the chosen language clear of its diamonds (at .08rem from each edge, .1rem wide; none on a short screen)
    for (const btn of document.querySelectorAll('.set-row--lang .set-seg button.is-on')) {
      const d = /url\(/.test(getComputedStyle(btn).backgroundImage) ? .18 * rem : 0;
      if (innerHeight > 520 && !d) out.push('language: the diamonds are gone above 520 px tall');
      inside('language', btn, btn, d, d);
    }
    // 玩法说明: the chosen chapter's name clear of its diamonds (.06rem out, .09rem wide); every chapter's name inside its tab
    for (const ch of document.querySelectorAll('.guide__chapter')) inside('chapter', ch.querySelector('.guide__chname'), ch, ch.classList.contains('is-on') ? .15 * rem : 0, ch.classList.contains('is-on') ? .15 * rem : 0);
    // S.W.E.E.P.: a tab's label inside the tab
    for (const tab of document.querySelectorAll('.sw-tab')) inside('tab', tab, tab);
    // 开始独立模拟: the label right of the mark's box and clear of the right end's diamond (.2rem out, .18rem wide)
    const go = document.querySelector('.proto-foot .proto-start');
    if (go) {
      const lab = text(go.querySelector('.proto-start__label')); const mark = go.querySelector('.proto-start__mark').getBoundingClientRect(); const b = go.getBoundingClientRect();
      if (lab && (lab.l < mark.right - 1 || lab.r > b.right - .38 * rem + 1 || lab.t < b.top - 1 || lab.b > b.bottom + 1)) out.push(`Start: label ${lab.l.toFixed(0)}–${lab.r.toFixed(0)} × ${lab.t.toFixed(0)}–${lab.b.toFixed(0)}, mark ends ${mark.right.toFixed(0)}, diamond from ${(b.right - .38 * rem).toFixed(0)}, button ${b.top.toFixed(0)}–${b.bottom.toFixed(0)}`);
    }
    // 选择同盟方式: the names inside their bars
    for (const bar of document.querySelectorAll('.ally-card__bar')) { const n = bar.querySelector('.ally-card__name') || bar; inside('bar', n, bar); }
    return out;
  };
  for (const [w, h, mobile] of [[1600, 900, false], [1280, 720, false], [844, 390, true]]) {
    test(`${w}×${h}: in English, Japanese and Korean at 中 and 特大 the labels stay in their controls and clear of the diamonds`, async () => {
      const problems = [];
      for (const lang of ['en', 'ja', 'ko']) {
        for (const size of ['md', 'xl']) {
          for (const name of ['settings', 'guide', 'sweep', 'solo', 'team']) {
            for (const version of name === 'solo' ? [REG, COV] : [COV]) {
              const page = await lobby({ w, h, mobile, lang, size, version });
              await open(page, name);
              for (const p of await page.evaluate(FIT)) problems.push(`${lang} ${size} ${name}${name === 'solo' ? ` ${version}` : ''}: ${p}`);
              await page.close();
            }
          }
        }
      }
      assert.deepEqual(problems, []);
    });
  }

  test('the built-in look draws the emblem and the sky; an official-art theme brings back the event\'s ship, radar and ground', async () => {
    const page = await lobby({ version: COV });
    const flip = async (on) => { await page.evaluate((on) => { if (on) document.documentElement.setAttribute('data-sp-official', ''); else document.documentElement.removeAttribute('data-sp-official'); }, on); await wait(400); };
    const solo = () => page.evaluate(() => ({ emblem: !!document.querySelector('.proto__pic .proto-emblem .remb'), scene: !!document.querySelector('.proto__pic .ps'),
      sky: getComputedStyle(document.querySelector('.modal__box.proto')).backgroundImage, radius: getComputedStyle(document.querySelector('.pcard')).borderTopLeftRadius }));
    await open(page, 'solo');
    const built = await solo();
    assert.deepEqual([built.emblem, built.scene], [true, false], 'the rank emblem, not the scene');
    assert.match(built.sky, /gradient/, 'the sky');
    assert.equal(built.radius, '0px', 'square cards');
    await flip(true);
    const off = await solo();
    assert.deepEqual([off.emblem, off.scene], [false, true], 'the event\'s scene under an official-art theme');
    assert.doesNotMatch(off.sky, /gradient/, 'the event\'s own ground');
    assert.notEqual(off.radius, '0px', 'the event\'s rounded cards');
    await flip(false);
    await page.keyboard.press('Escape'); await wait(400);
    await open(page, 'team');
    assert.equal(await page.$('.ally-stage .mf-radar'), null, 'no radar in the built-in look');
    assert.ok(await page.$('.ally-stage .proto-emblem .remb'), 'the emblem');
    await flip(true);
    assert.ok(await page.$('.ally-stage .mf-radar'), 'the radar under an official-art theme');
    await page.close();
  });

  test('设置 from the lobby: the footer\'s buttons have faces (the top bar\'s bare-icon rule stays out of its dialog)', async () => {
    const page = await lobby();
    await open(page, 'settings');
    const r = await page.evaluate(() => {
      const probe = document.createElement('i'); probe.style.color = getComputedStyle(document.documentElement).getPropertyValue('--action'); document.body.append(probe);
      const action = getComputedStyle(probe).color; probe.remove();
      return [...document.querySelectorAll('.modal__box.setdlg .modal__actions .btn')].map((b) => ({ cls: b.className, bg: getComputedStyle(b).backgroundColor, icon: getComputedStyle(b.querySelector('.btn__icon')).color, fg: getComputedStyle(b).color, action }));
    });
    assert.ok(r.length >= 2, 'two buttons');
    for (const b of r) assert.notEqual(b.bg, 'rgba(0, 0, 0, 0)', `${b.cls}: a face`);
    const primary = r.find((b) => /btn--primary/.test(b.cls));
    assert.equal(primary.bg, primary.action, 'the primary is the light action face');
    assert.equal(primary.icon, primary.fg, 'its icon in its ink (not white on white)');
    await page.close();
  });

  test('开始独立模拟 takes taps over its whole box: no clip on the button, its cut face a pseudo-element', async () => {
    for (const [w, h, mobile] of [[1600, 900, false], [844, 390, true]]) {
      const page = await lobby({ w, h, mobile });
      await open(page, 'solo');
      const r = await page.evaluate(() => {
        const b = document.querySelector('.proto-foot .proto-start'); const q = b.getBoundingClientRect();
        const hit = (x, y) => { const e = document.elementFromPoint(x, y); return !!e && (e === b || b.contains(e)); };
        return { clip: getComputedStyle(b).clipPath, face: getComputedStyle(b, '::after').clipPath, h: q.height,
          corners: [hit(q.left + 2, q.top + 2), hit(q.right - 2, q.top + 2), hit(q.left + 2, q.bottom - 2), hit(q.right - 2, q.bottom - 2)] };
      });
      assert.equal(r.clip, 'none', `${w}: no clip on the button`);
      assert.match(r.face, /^polygon/, `${w}: the cut face`);
      assert.deepEqual(r.corners, [true, true, true, true], `${w}: its corners take taps`);
      assert.ok(r.h >= 44, `${w}: at least 44 px tall (${r.h})`);
      await page.close();
    }
  });

  test('成就统计 with records: no official plate drawn, every alliance\'s diamond above its count, the banner without the event\'s orange', async () => {
    for (const [w, h, mobile] of [[1600, 900, false], [844, 390, true]]) {
      const page = await lobby({ w, h, mobile, stats: true });
      await open(page, 'achievements');
      const r = await page.evaluate(() => {
        const out = [];
        for (const e of document.querySelectorAll('.achv *')) {
          const cs = getComputedStyle(e);
          if (/url\(/.test(cs.backgroundImage)) out.push(`${e.className}: ${cs.backgroundImage.slice(0, 60)}`);
        }
        for (const li of document.querySelectorAll('.achv .st-achievement__bonds > li')) {
          const n = li.querySelector('b'); if (!n) continue;
          const t = li.getBoundingClientRect(); const d = (1 - .32) * t.height + t.top; // the diamond's bottom: 32% above the tile's
          if (n.getBoundingClientRect().top < d - 1.5) out.push(`a count over its diamond (${n.getBoundingClientRect().top.toFixed(0)} < ${d.toFixed(0)})`);
        }
        return { out, banner: getComputedStyle(document.querySelector('.achv__banner')).backgroundImage, records: document.querySelectorAll('.achv .st-achievement, .achv .st-top-bond').length };
      });
      assert.ok(r.records > 0, `${w}: the records are on screen`);
      assert.deepEqual(r.out, [], `${w}`);
      assert.doesNotMatch(r.banner, /rgb\(240, 144, 46\)|rgb\(245, 164, 60\)|rgba\(232, 128, 40/, `${w}: no orange in the banner`);
      await page.close();
    }
  });

  test('a red leave dialog keeps its red line along the top (the match mock\'s 离开模拟)', async () => {
    const page = await (await browser.createBrowserContext()).newPage();
    await page.setViewport({ width: 1600, height: 900 });
    await page.goto(`http://127.0.0.1:${srv.port}/dev/game-mock.html?shot=1&phase=PREP`, { waitUntil: 'load' });
    // the match's exit (the top bar's 离开: ui/matchChrome.js ExitModal, tone red) as the HUD opens it
    await page.waitForSelector('.gtop__exit', { visible: true, timeout: 30000 });
    await wait(600);
    await page.click('.gtop__exit');
    await page.waitForSelector('.modal__box--red', { visible: true, timeout: 5000 });
    const r = await page.evaluate(() => {
      const s = document.querySelector('.modal__box--red > .modal__stripe');
      const probe = document.createElement('i'); probe.style.color = getComputedStyle(document.querySelector('.modal__box--red')).getPropertyValue('--mstripe'); document.body.append(probe);
      const red = getComputedStyle(probe).color; probe.remove();
      return { bg: getComputedStyle(s).backgroundColor, vis: getComputedStyle(s).visibility, h: parseFloat(getComputedStyle(s).height), red }; // (its computed height: the box is still scaling in)
    });
    assert.equal(r.vis, 'visible');
    assert.equal(r.bg, r.red, 'the tone colour');
    assert.ok(r.h >= 2);
    await page.close();
  });
});
