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
  [/\.dpanel(?![\w-])/, ['~="detail_panel"']],
  [/\.edrawer(?![\w-])|\.edrawer__top(?![\w-])/, ['~="help_battle"']],
  [/\.rdialog(__box|__title|__sub)?(?![\w-])/, ['~="round_result"']],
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
  ['Level card', () => rule(/:not\(\.shopbar--reg\) \.lvcard:not\(\.is-armed\)$/).color, () => rule(/:not\(\.shopbar--reg\) \.lvcard:not\(\.is-armed\)$/).background, 4.5],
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

// ---- combined card states (review of #12): resolved through the real cascade -------------------------------------------
// The three sheets that style a shop card, in page order, read for the selectors they use: descendant compounds of
// tags, classes, attributes, :not(simple), :hover, :disabled and ::after; !important beats specificity, then order.
const SHEETS = ['public/css/screens/game-shop.css', 'public/css/screens/game-reghud.css', 'public/css/screens/game-astral.css'];
const CASCADE = [];
for (const file of SHEETS) {
  const text = strip(read(file)).replace(/@media[^{]*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g, '').replace(/@keyframes[^{]*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g, '');
  for (const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const decls = [...m[2].matchAll(/([\w-]+)\s*:\s*([^;]+)/g)].map(([, p, v]) => ({ prop: p.trim(), value: v.replace(/\s*!important\s*$/, '').trim(), important: /!important\s*$/.test(v) }));
    for (const sel of m[1].split(/,(?![^(]*\))/).map((s) => s.trim()).filter(Boolean)) CASCADE.push({ sel, decls, order: CASCADE.length });
  }
}
/** One simple selector against a node: { tag, classes:Set, attrs:{}, hover, disabled }. */
function simple(part, node) {
  if (part.startsWith('.')) return node.classes.has(part.slice(1));
  if (part.startsWith('[')) {
    const m = /^\[([\w-]+)(?:([~*]?=)"([^"]*)")?\]$/.exec(part); if (!m) return false;
    const v = node.attrs[m[1]];
    if (!m[2]) return v != null;
    if (v == null) return false;
    return m[2] === '=' ? v === m[3] : m[2] === '~=' ? v.split(/\s+/).includes(m[3]) : v.includes(m[3]);
  }
  if (part === ':hover') return !!node.hover;
  if (part === ':disabled') return !!node.disabled;
  if (part.startsWith(':not(')) return !simple(part.slice(5, -1), node);
  return part === node.tag;
}
const PARTS = /\.[\w-]+|\[[^\]]+\]|:not\((?:[^()]|\([^()]*\))*\)|:hover|:disabled|::after|^[a-z]+/g;
function compound(c, node, pseudo) {
  const parts = c.match(PARTS) || [];
  if (parts.join('') !== c) return false; // a selector form this resolver does not read
  const wantsAfter = parts.includes('::after');
  if (wantsAfter !== (pseudo === '::after')) return false;
  return parts.filter((p) => p !== '::after').every((p) => simple(p, node));
}
/** The selector matches the last node of `chain` (and its pseudo), its earlier compounds the ancestors in order. */
function matches(sel, chain, pseudo) {
  const comps = sel.split(/\s*>\s*|\s+/).filter(Boolean);
  if (!compound(comps[comps.length - 1], chain[chain.length - 1], pseudo)) return false;
  let i = chain.length - 2;
  for (let c = comps.length - 2; c >= 0; c--) {
    while (i >= 0 && !compound(comps[c], chain[i], null)) i--;
    if (i < 0) return false;
    i--;
  }
  return true;
}
function specificity(sel) {
  let a = 0; let b = 0;
  for (const part of sel.match(/\.[\w-]+|\[[^\]]+\]|:not\((?:[^()]|\([^()]*\))*\)|:hover|:disabled|::after|(?:^|\s)[a-z]+/g) || []) {
    if (part.startsWith(':not(')) b += 1; // its argument: one class, attribute or pseudo-class here
    else if (part === '::after' || /^\s?[a-z]+$/.test(part)) a += 1;
    else b += 1;
  }
  return b * 100 + a;
}
function resolve(chain, prop, pseudo = null) {
  let best = null;
  for (const r of CASCADE) {
    for (const d of r.decls) {
      if (d.prop !== prop && !(prop === 'border-color' && d.prop === 'border')) continue;
      if (!matches(r.sel, chain, pseudo)) continue;
      const value = d.prop === 'border' ? (d.value.match(/(var\([^)]+\)|rgba?\([^)]*\)|#[0-9a-f]{3,8})\s*$/i) || [])[1] : d.value;
      if (value == null) continue;
      const rank = [d.important ? 1 : 0, specificity(r.sel), r.order];
      if (!best || rank[0] > best.rank[0] || (rank[0] === best.rank[0] && (rank[1] > best.rank[1] || (rank[1] === best.rank[1] && rank[2] >= best.rank[2])))) best = { rank, value, sel: r.sel };
    }
  }
  return best;
}
const node = (classes, extra = {}) => ({ tag: '', classes: new Set(classes), attrs: {}, ...extra });
const HTML = { tag: 'html', classes: new Set(), attrs: {} };
const SHOPS = {
  regulation: (cardClasses, card = {}) => [HTML, node(['gm']), node(['shopbar', 'shopbar--reg', ...(cardClasses.includes('is-armed') ? ['has-armed'] : [])]), node(['shopbar__row']), node(['scard', 'scard--reg', ...cardClasses], { tag: 'button', ...card })],
  covenant: (cardClasses, card = {}) => [HTML, node(['gm']), node(['shopbar', ...(cardClasses.includes('is-armed') ? ['has-armed'] : [])]), node(['shopbar__row']), node(['scard', ...cardClasses], { tag: 'button', ...card })],
};
const STATES = {
  frozen: [['scard--t3', 'is-frozen'], {}],
  'frozen + hovered': [['scard--t3', 'is-frozen'], { hover: true }],
  'frozen + armed': [['scard--t3', 'is-frozen', 'is-armed'], {}],
  'tier VI frozen': [['scard--t6', 'is-frozen'], {}],
  'tier VI frozen + hovered': [['scard--t6', 'is-frozen'], { hover: true }],
  'tier VI frozen + armed + hovered': [['scard--t6', 'is-frozen', 'is-armed'], { hover: true }],
};

/**
 * Every interaction state a shop card can combine, and what it must say. Insufficient funds and a full bench / field
 * both arrive as .is-disabled (ui/shopBar.js: the card cannot be bought); armed is the first tap of the two-tap buy.
 * [name, card classes, node extras, ancestors, { border, has: [...in box-shadow], not: [...never anywhere] }]
 */
const CASES = [
  ['frozen', ['scard--t3', 'is-frozen'], {}, [], { border: 'var(--info)', has: ['var(--info)'], not: ['var(--gold)', 'var(--red-premium)'] }],
  ['frozen + hovered', ['scard--t3', 'is-frozen'], { hover: true }, [], { border: 'var(--info)', has: ['var(--info)'], not: ['var(--gold)'] }],
  ['tier VI frozen + hovered', ['scard--t6', 'is-frozen'], { hover: true }, [], { border: 'var(--info)', has: ['var(--info)'] }],
  ['armed, purchasable', ['scard--t3', 'is-armed'], {}, [], { border: 'var(--gold)', has: ['var(--gold)'], not: ['var(--red-premium)'] }],
  ['armed, purchasable + hovered', ['scard--t3', 'is-armed'], { hover: true }, [], { border: 'var(--gold)', has: ['var(--gold)'] }],
  ['armed, refused (funds / no room)', ['scard--t3', 'is-armed', 'is-disabled'], {}, [], { border: 'var(--red-premium)', has: ['var(--red-premium)'], not: ['var(--gold)'] }],
  ['frozen + armed, purchasable', ['scard--t3', 'is-frozen', 'is-armed'], {}, [], { border: 'var(--gold)', has: ['inset 0 0 0 2px var(--info)', 'var(--gold)'], not: ['var(--red-premium)'] }],
  ['frozen + armed, refused', ['scard--t3', 'is-frozen', 'is-armed', 'is-disabled'], {}, [], { border: 'var(--red-premium)', has: ['inset 0 0 0 2px var(--info)', 'var(--red-premium)'], not: ['var(--gold)'] }],
  ['tier VI frozen + armed, refused + hovered', ['scard--t6', 'is-frozen', 'is-armed', 'is-disabled'], { hover: true }, [], { border: 'var(--red-premium)', has: ['var(--info)', 'var(--red-premium)'], not: ['var(--gold)'] }],
  ['promotion, refused + armed', ['scard--t6', 'is-merge', 'is-armed', 'is-disabled'], {}, [], { border: 'var(--red-premium)', has: ['var(--red-premium)'], not: ['var(--gold)'] }],
  ['disabled + hovered (no purchase cue)', ['scard--t3', 'is-disabled'], { hover: true }, [], { notBorder: ['#fff', 'var(--gold)'], not: ['var(--gold)', '0 0 0 1px #fff'] }],
  ['promotion (可晋升)', ['scard--t3', 'is-merge'], {}, [], { border: 'var(--gold)', has: ['var(--gold-rgb)'] }],
  ['tier VI promotion', ['scard--t6', 'is-merge'], {}, [], { border: 'var(--gold)', has: ['var(--gold-rgb)'] }],
  ['promotion + frozen', ['scard--t3', 'is-merge', 'is-frozen'], {}, [], { border: 'var(--info)', has: ['var(--info)'] }],
  ['reward card', ['scard--t4'], {}, ['shopbar__rwcards'], { border: 'rgb(var(--gold-rgb) / .6)', has: ['var(--gold-rgb)'] }],
  ['tier VI reward card + hovered', ['scard--t6'], { hover: true }, ['shopbar__rwcards'], { border: '#fff' }],
];
const withAncestors = (shop, classes, extra, ancestors) => {
  const chain = SHOPS[shop](classes, extra);
  return ancestors.length ? [...chain.slice(0, -1), node(ancestors), chain[chain.length - 1]] : chain;
};

test('the cascade resolver reads the shop rules (a sanity check of the resolver itself)', () => {
  const plain = resolve(SHOPS.regulation(['scard--t3']), 'border-color');
  assert.equal(plain.value, 'rgba(255, 255, 255, .16)', 'a plain regulation card has the Astral rim');
  const six = resolve(SHOPS.regulation(['scard--t6']), 'border-color');
  assert.equal(six.value, 'var(--tc)', 'a tier VI card has its rarity frame');
  const hover = resolve(SHOPS.regulation(['scard--t3'], { hover: true }), 'border-color');
  assert.equal(hover.value, '#fff', 'a hovered card has the white outline');
  assert.match(resolve(SHOPS.covenant(['scard--t3', 'is-armed']), 'box-shadow').value, /var\(--gold\)/, 'armed is the gold ring');
});

test('every combined card state says what it means, in both shops: refusal is never gold, frozen is never lost', () => {
  const failures = [];
  for (const shop of Object.keys(SHOPS)) {
    for (const [name, classes, extra, ancestors, want] of CASES) {
      const chain = withAncestors(shop, classes, extra, ancestors);
      const border = resolve(chain, 'border-color')?.value || '';
      const shadow = resolve(chain, 'box-shadow')?.value || '';
      if (want.border && border !== want.border) failures.push(`${shop} · ${name}: border ${border}, want ${want.border}`);
      for (const bad of want.notBorder || []) if (border === bad) failures.push(`${shop} · ${name}: border ${border}`);
      for (const h of want.has || []) if (!shadow.includes(h)) failures.push(`${shop} · ${name}: shadow lacks ${h} (${shadow})`);
      for (const n of want.not || []) if (shadow.includes(n) || border === n) failures.push(`${shop} · ${name}: shows ${n}`);
    }
  }
  assert.deepEqual(failures, []);
});

test('the Covenant level card keeps its gold confirm face while armed, and its own faces when disabled or at max', () => {
  const lv = (classes) => [HTML, node(['gm']), node(['shopbar']), node(['shopbar__row']), node(['lvcard', ...classes], { tag: 'button' })];
  assert.match(resolve(lv(['is-armed']), 'background').value, /#ffd65a/, 'armed: the gold confirm face (game-shop.css)');
  assert.match(resolve(lv([]), 'background').value, /var\(--accent-700\)/, 'idle: the violet purchase-EXP card');
  assert.match(resolve(lv(['is-disabled']), 'background').value, /var\(--bg-4\)/, 'disabled: a muted face');
});

test('the frozen tint lies under every text layer of the card (it never paints over a name, alliance, price, tier or skill)', () => {
  const failures = [];
  const z = (v) => (v == null || v === 'auto' ? 0 : Number(v));
  const layers = {
    regulation: ['scard__namebar', 'scard__bonds', 'scard__cost', 'scard__tierbox', 'scard__skill', 'scard__pips'],
    covenant: ['scard__body', 'scard__top'],
  };
  for (const [shop, chainOf] of Object.entries(SHOPS)) {
    for (const [state, [classes, extra]] of Object.entries(STATES)) {
      const chain = chainOf(classes, extra);
      const tint = z(resolve(chain, 'z-index', '::after')?.value);
      for (const child of layers[shop]) {
        const layer = z(resolve([...chain, node([child], { tag: 'span' })], 'z-index')?.value);
        if (!(tint < layer)) failures.push(`${shop} · ${state}: tint ${tint} ≥ .${child} ${layer}`);
      }
    }
  }
  assert.deepEqual(failures, []);
});

// ---- match panels, banners, the round result (Currency Wars' info popups and announcement washes) --------------------
test('a theme\'s banner plate and round result plate are left to the theme (data-sp-banner, battleEnd, round_result)', () => {
  const missing = [];
  for (const { sel } of RULES) {
    const bare = sel.replace(/:not\((?:[^()]|\([^()]*\))*\)/g, '');
    if (/\.pbanner/.test(bare) && !sel.includes(':not([data-sp-banner])')) missing.push(sel);
    if (/\.rdialog/.test(bare)) {
      for (const g of [':not([data-sp-banner~="battleEnd"])', ':not([data-sp-slot~="round_result"])', ':not([data-sp-slice~="round_result"])']) {
        if (!sel.includes(g)) missing.push(`${sel} — ${g}`);
      }
    }
  }
  assert.deepEqual(missing, []);
});

test('the panels\' section tags, name band and result plate keep their ink (Astral, Classic)', () => {
  const failures = [];
  const slab = (theme) => over(colour('rgb(14 14 20 / .95)', theme), colour('var(--bg-0)', theme));
  const check = (label, theme, ink, face, need) => {
    const f = over(colour(face, theme), slab(theme));
    const r = ratio(over(colour(ink, theme), f), f);
    if (r < need) failures.push(`${label}: ${r.toFixed(2)}:1`);
  };
  const tagInk = rule(/\.dsec__title \.sw-sec__name$/).color;
  for (const [themeName, theme] of Object.entries({ astral: THEMES.astral, classic: THEMES.classic })) {
    for (const sec of ['skill', 'talent', 'module']) check(`${themeName} · ${sec} tag`, theme, tagInk, rule(new RegExp(`\\.dsec--${sec} \\.dsec__title$`))['--sec'], 4.5);
    const gold = rule(/\.dsec--equip \.dsec__title \.sw-sec__name$/);
    check(`${themeName} · equipment tag`, theme, gold.color, gold.background, 4.5);
    const now = rule(/\.bpop__sec--now h4 \.sw-sec__name$/);
    check(`${themeName} · current effect tag`, theme, now.color, now.background, 4.5);
    // the name over its cost band: the band's strongest stop, in every cost colour
    const name = rule(/\.dhead__name$/);
    for (const tier of TIERS) {
      const band = stops(name.background.replace(/var\(--dtc\)/g, `var(${tier})`))[0];
      check(`${themeName} · name on ${tier}`, theme, name.color, band, 4.5);
    }
    const sub = rule(/\.rdialog__sub$/);
    for (const rd of ['var(--gold)', 'var(--orange-hi)', 'var(--red-premium)']) {
      const wash = over(colour(`color-mix(in srgb, ${rd} 72%, rgb(var(--bg-0-rgb) / .88))`, theme), colour('var(--bg-0)', theme));
      const plate = over(colour(sub.background, theme), wash);
      const r = ratio(colour(sub.color, theme), plate);
      if (r < 4.5) failures.push(`${themeName} · result sub on ${rd}: ${r.toFixed(2)}:1`);
    }
  }
  assert.deepEqual(failures, []);
});

test('the detail card and its popups keep their boxes: the layer only repaints them', () => {
  const moved = [];
  for (const { sel, decls } of RULES) {
    // the styled element is the last compound: the panel itself, not a tag inside it
    const subject = sel.replace(/:not\((?:[^()]|\([^()]*\))*\)/g, '').split(/\s+/).pop() || '';
    if (!/\.(dpanel|bpop|edrawer)(?![\w-])/.test(subject)) continue;
    for (const p of Object.keys(decls)) if (/^(position|left|right|top|bottom|inset|width|height|max-height|margin|padding|transform)/.test(p)) moved.push(`${sel} — ${p}`);
  }
  assert.deepEqual(moved, []);
});
