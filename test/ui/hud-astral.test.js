// The Astral match HUD layer (public/css/screens/game-astral.css, docs/UI-STYLE.md §4): it steps aside for an
// official-art theme, for every control a theme pack paints and for the official prefab controls, and every HUD
// control keeps its ink readable on each stop of its face, under Astral, Classic and a light custom commit colour.
// Review of #12: the Ready mask had leaked into .readybtn--pf, the top bar changed globally, white ink sat on a light
// orange, and a regulation card's name strip shared its spot with the frozen mark.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { colourChannels } from '../../shared/plugins/theme.js';
import { CLASSIC_TOKENS } from '../../shared/uiThemePresets.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '');
const CSS = strip(read('public/css/screens/game-astral.css'));
/** @type {{ sel: string, decls: Record<string, string> }[]} */
const RULES = [];
for (const m of CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const decls = Object.fromEntries([...m[2].matchAll(/([\w-]+)\s*:\s*([^;]+)/g)].map(([, p, v]) => [p.trim(), v.trim()]));
  for (const sel of m[1].split(/,(?![^(]*\))/).map((s) => s.trim()).filter(Boolean)) RULES.push({ sel, decls });
}
const ROOTV = {};
for (const block of strip(read('public/css/theme.css')).matchAll(/:root\s*\{([^}]+)\}/g)) {
  for (const [, n, v] of block[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) ROOTV[n] = v.trim();
}

test('every page that draws the match HUD loads the layer after the screen sheets and before the interface theme', () => {
  // prefab-lab.html draws the official prefabs on purpose (the official look), so it stays without the layer
  for (const page of ['public/index.html', 'public/dev/game-mock.html']) {
    const html = read(page);
    const at = (p) => html.indexOf(`href="${p}"`);
    assert.ok(at('/css/screens/game-astral.css') > 0, `${page} loads the layer`);
    assert.ok(at('/css/screens/game-astral.css') > at('/css/screens/game-reghud.css'), page);
    // devices.css stays the last layout sheet (test/client-static.test.js); the layer's gated selectors outrank it anyway
    assert.ok(at('/css/screens/game-astral.css') < at('/css/devices.css'), page);
    assert.ok(at('/css/screens/game-astral.css') < at('/css/ui-theme.css'), page);
  }
  assert.ok(RULES.length > 60);
});

test('every rule steps aside for an official-art theme (html[data-sp-official])', () => {
  assert.deepEqual(RULES.filter((r) => !r.sel.startsWith('html:not([data-sp-official])')).map((r) => r.sel), []);
});

// a control a theme pack paints → the slots that paint it (css/ui-theme.css, docs/THEMES.md)
const SLOTS = [
  [/\.readybtn(?![\w-])/, ['~="prep_ready"']],
  [/\.gtop__iconbtn(?![\w-])/, ['~="img_check_player"', '~="img_check_enemy"']],
  [/\.gtop__(half|cap)(?![\w-])/, ['~="hud_player_info"']],
  [/\.toolbtn--amber(?![\w-])/, ['~="shop_refresh"']],
  [/\.toolbtn--ice(?![\w-])/, ['~="shop_frozen"', '~="shop_frozen_on"', '~="shop_frozen_lock"']],
  [/\.lvcard(?![\w-])/, ['*="shop_level_"']],
  [/\.funds(?![\w-])/, ['~="shop_money"', '~="shop_char_card"']],
  [/\.shopbar__row(?![\w-])/, ['~="shop_main"']],
  [/\.scard--(sold|vacant)(?![\w-])/, ['~="shop_card_empty"']],
];
test('a control a theme pack paints is left to the pack: each rule on it is gated by that slot', () => {
  const missing = [];
  for (const { sel, decls } of RULES) {
    // the element a rule styles is its last compound (a child rule of a gated control carries the gate too)
    // classes inside :not(…) are exclusions, not the styled control
    const bare = sel.replace(/:not\((?:[^()]|\([^()]*\))*\)/g, '');
    const subject = bare.split(/\s+/).filter((p) => !/^[>+~]$/.test(p)).pop() || '';
    const paints = Object.keys(decls).some((p) => /^(background|border|clip-path|box-shadow|--reg-|color|filter)/.test(p));
    for (const [cls, slots] of SLOTS) {
      if (!paints || !(cls.test(subject) || cls.test(bare.split(' ').slice(-2).join(' ')))) continue;
      for (const slot of slots) if (!sel.includes(`:not([data-sp-slot${slot}])`)) missing.push(`${sel} — ${slot}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('the official prefab controls are never matched, and the regulation shop only without an official pack\'s chrome', () => {
  for (const { sel } of RULES) {
    const bare = sel.replace(/:not\((?:[^()]|\([^()]*\))*\)/g, '');
    if (!/\.(readybtn|gtop__half|gtop__cap|gtop__iconbtn|shopbar--reg)(?![\w-])/.test(bare)) continue;
    if (/\.readybtn(?![\w-])/.test(sel)) assert.match(sel, /\.readybtn:not\(\.readybtn--pf\)/, sel);
    if (/\.gtop__(half|cap)(?![\w-])/.test(sel)) assert.match(sel, /\.gtop__band:not\(\.gtop__band--pf\)/, sel);
    if (/\.gtop__iconbtn(?![\w-])/.test(sel)) assert.match(sel, /\.gtop__iconbtn:not\(\.has-sprite\)/, sel);
    if (/\.shopbar--reg(?![\w-])/.test(bare)) assert.match(sel, /\.shopbar--reg:not\(\[data-reg-theme\]\)/, sel);
  }
});

test('the notched Ready has an inset keyboard focus ring (a clip-path would cut an outline)', () => {
  const focus = RULES.find((r) => /\.readybtn:not\(\.readybtn--pf\):focus-visible$/.test(r.sel));
  assert.ok(focus, 'a focus rule');
  assert.equal(focus.decls.outline, 'none');
  assert.match(focus.decls['box-shadow'], /^inset /);
  for (const cls of ['.lvcard', '.scard.scard--reg', '.toolbtn']) {
    assert.ok(RULES.some((r) => r.sel.includes(cls) && r.sel.endsWith(':focus-visible') && (r.decls.outline || r.decls['box-shadow'])), `${cls} focus`);
  }
});

// ---- contrast of the HUD controls -------------------------------------------------------------------------------------
const TIERS = ['--tier-1', '--tier-2', '--tier-3', '--tier-4', '--tier-5', '--tier-6'];
const THEMES = {
  astral: { ...ROOTV },
  classic: { ...ROOTV, ...CLASSIC_TOKENS },
  // a valid custom theme with a light commit face: its ink must follow (dark), not stay white
  'light-commit': { ...ROOTV, '--commit': '#ffd84a', '--commit-hi': '#ffe680', '--text-on-commit': '#1a1400' },
};
const rgbOf = (v) => (colourChannels(v) || '0 0 0').split(' ').map(Number);
/** One colour value → [r, g, b, a]; var(), twins and color-mix(in srgb, A p%, B) with --tc. */
function colour(value, theme, tc) {
  const v = value.trim();
  let m = /^var\((--[\w-]+)\)$/.exec(v);
  if (m) return m[1] === '--tc' ? colour(theme[tc], theme) : colour(theme[m[1]], theme, tc);
  m = /^rgb\(var\((--[\w-]+)-rgb\) \/ ([.\d]+)\)$/.exec(v);
  if (m) return [...rgbOf(theme[m[1]]), Number(m[2])];
  m = /^color-mix\(in srgb, (.+?) ([\d.]+)%, (.+)\)$/.exec(v);
  if (m) {
    const a = colour(m[1], theme, tc); const b = colour(m[3], theme, tc); const p = Number(m[2]) / 100;
    return [0, 1, 2].map((i) => a[i] * p + b[i] * (1 - p)).concat(1);
  }
  const alpha = /rgba?\([^)]*[,/]\s*([.\d]+)\s*\)$/.exec(v);
  return [...rgbOf(v), alpha ? Number(alpha[1]) : 1];
}
const over = (top, under) => top.slice(0, 3).map((c, i) => c * top[3] + under[i] * (1 - top[3]));
const lum = ([r, g, b]) => [r, g, b].map((c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; })
  .reduce((acc, x, i) => acc + x * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** The colours of a gradient (or one colour), in order. */
const stops = (bg) => (bg.match(/color-mix\([^()]*(?:\([^()]*\)[^()]*)*\)|rgb\(var\([^)]*\)[^)]*\)|rgba?\([^)]*\)|var\(--[\w-]+\)|#[0-9a-f]{3,8}\b/gi) || []);
const rule = (re) => { const r = RULES.find((x) => re.test(x.sel)); assert.ok(r, `rule ${re}`); return r.decls; };

/** [name, ink value, face value (a colour or gradient), minimum ratio] — every face stop must pass. */
const PAIRS = [
  ['Ready', () => rule(/\.readybtn:not\(\.readybtn--pf\)$/).color, () => rule(/\.readybtn:not\(\.readybtn--pf\)$/).background, 4.5],
  ['Ready (hover)', () => rule(/\.readybtn:not\(\.readybtn--pf\)$/).color, () => rule(/\.readybtn:not\(\.readybtn--pf\):hover:not\(:disabled\)$/).background, 4.5],
  ['Ready (ready)', () => rule(/\.readybtn:not\(\.readybtn--pf\)\.is-on$/).color, () => rule(/\.readybtn:not\(\.readybtn--pf\)\.is-on$/).background, 4.5],
  ['Ready (disabled)', () => rule(/\.readybtn:not\(\.readybtn--pf\):disabled$/).color, () => rule(/\.readybtn:not\(\.readybtn--pf\):disabled$/).background, 3],
  ['Refresh (Covenant)', () => rule(/\.toolbtn--amber:not\(:disabled\)$/).color, () => rule(/\.toolbtn--amber:not\(:disabled\)$/).background, 4.5],
  ['Refresh (regulation)', () => rule(/\.shopbar--reg:not\(\[data-reg-theme\]\) \.toolbtn--amber$/).color, () => rule(/\.shopbar--reg:not\(\[data-reg-theme\]\) \.toolbtn--amber$/)['--reg-refresh-bg'], 4.5],
  ['Freeze', () => rule(/\.toolbtn--ice$/).color, () => rule(/\.toolbtn--ice$/)['--reg-frozen-bg'], 4.5],
  ['Freeze (frozen)', () => rule(/\.toolbtn--ice\.is-on$/).color, () => rule(/\.toolbtn--ice\.is-on$/)['--reg-frozen-bg'], 4.5],
  ['Level card', () => rule(/:not\(\.shopbar--reg\) \.lvcard$/).color, () => rule(/:not\(\.shopbar--reg\) \.lvcard$/).background, 4.5],
  ['Funds (Covenant)', () => rule(/\.funds:not\(\.has-char\) \.funds__num$/).color, () => rule(/:not\(\.shopbar--reg\) \.funds:not\(\.has-char\)$/).background, 4.5],
  ['Funds (regulation)', () => rule(/\.funds__badge \.funds__num$/).color, () => rule(/\.funds\.funds--reg$/)['--reg-char-base'], 4.5],
];

test('every HUD control keeps its ink on each stop of its face (Astral, Classic, a light custom commit)', () => {
  const failures = [];
  for (const [themeName, theme] of Object.entries(THEMES)) {
    const page = colour('var(--bg-0)', theme);
    for (const [name, inkOf, faceOf, need] of PAIRS) {
      const ink = colour(inkOf(), theme);
      for (const s of stops(faceOf())) {
        const face = over(colour(s, theme), page);
        const r = ratio(over(ink, face), face);
        if (r < need) failures.push(`${themeName} · ${name}: ${r.toFixed(2)}:1 on ${s}`);
      }
    }
  }
  assert.deepEqual(failures, []);
});

test('a regulation card\'s name keeps its ink on the name strip in every rarity colour', () => {
  const strip = rule(/\.scard\.scard--reg \.scard__namebar$/).background;
  const ink = rule(/\.scard\.scard--reg \.scard__name$/).color;
  const failures = [];
  for (const [themeName, theme] of Object.entries(THEMES)) {
    for (const tier of TIERS) {
      for (const s of stops(strip)) {
        const r = ratio(colour(ink, theme), colour(s, theme, tier));
        if (r < 4.5) failures.push(`${themeName} · ${tier}: ${r.toFixed(2)}:1 on ${s}`);
      }
    }
  }
  assert.deepEqual(failures, []);
});

test('a regulation card\'s indicators each have their own place: none over the name strip, the price, the tier or the skill', () => {
  const at = (cls) => rule(new RegExp(`\\.scard\\.scard--reg ${cls.replace(/[.()]/g, (c) => `\\${c}`)}$`));
  const strip = Number.parseFloat(at('.scard__namebar').height);
  // the frozen mark and the promotion / stand-in tags sit in the portrait area, above the alliance band
  for (const cls of ['.scard__ice', '.scard__mergetag', '.scard__pips']) {
    const d = at(cls);
    assert.ok(d.top && d.top !== 'auto' && Number.parseFloat(d.top) < 0.8, `${cls} is placed from the top (${d.top})`);
    assert.ok(!d.bottom || d.bottom === 'auto', `${cls} is not pinned to the bottom`);
  }
  const cost = at('.scard__cost');
  assert.ok(Number.parseFloat(cost.bottom) < strip, 'the price sits inside the name strip');
  assert.match(at('.scard__namebar').padding, /^0 \.4rem/, 'the name leaves the price its room');
  assert.equal(at('.scard__name')['text-overflow'], 'ellipsis', 'a long name is cut with an ellipsis, inside the strip');
  const item = rule(/\.scard--reg\.scard--item \.scard__itemart$/);
  for (const k of ['left', 'top', 'width', 'height']) assert.ok(item[k] && item[k] !== 'auto', `equipment art ${k}: ${item[k]}`);
});

test('a frozen card keeps its ice frame in both shops (a rarity frame never hides the frozen state)', () => {
  for (const shop of [/\.scard\.scard--reg\.is-frozen$/, /\.scard:not\(\.scard--reg\):not\(\.has-backing\)\.is-frozen$/]) {
    const d = rule(shop);
    assert.equal(d['border-color'], 'var(--info)');
    assert.match(d['box-shadow'], /var\(--info\)/);
  }
  assert.match(rule(/\.scard\.scard--reg\.is-frozen::after$/).background, /--info-rgb/);
});
