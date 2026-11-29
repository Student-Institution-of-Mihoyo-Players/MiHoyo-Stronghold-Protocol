// The colour roles of the interface (docs/UI-STYLE.md): every screen paints through them, the Classic preset fills
// every one, and no stylesheet repeats a role's colour as a literal (it would not follow a preset, a pack or a plugin).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHANNEL_TOKENS, LEGACY_TOKEN_NAMES, THEME_TOKENS, colourChannels } from '../../shared/plugins/theme.js';
import { CLASSIC_ID, CLASSIC_PACK, CLASSIC_TOKENS, withPresetBase } from '../../shared/uiThemePresets.js';
import { themeDeclarations } from '../../shared/uiTheme.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const CSS_DIRS = ['public/css', 'public/css/screens', 'public/studio'];
const sheets = CSS_DIRS.flatMap((d) => readdirSync(join(ROOT, d)).filter((f) => f.endsWith('.css')).map((f) => join(d, f)));
const themeCss = readFileSync(join(ROOT, 'public/css/theme.css'), 'utf8');
/** @type {Record<string, string>} */
const root = {};
for (const block of themeCss.matchAll(/:root\s*\{([^}]+)\}/g)) {
  for (const [, name, value] of block[1].replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) root[name] = value.trim();
}
/** The colour roles: settable, current names, a literal value on :root (not a wash, not --bk-c). */
const roles = Object.keys(THEME_TOKENS).filter((n) => THEME_TOKENS[n] === 'colour' && !Object.hasOwn(LEGACY_TOKEN_NAMES, n)
  && colourChannels(root[n] ?? '') != null);

test('the Classic preset paints exactly the colour roles of the built-in look', () => {
  assert.ok(roles.length > 40);
  assert.deepEqual(Object.keys(CLASSIC_TOKENS).sort(), roles.sort());
  for (const [name, value] of Object.entries(CLASSIC_TOKENS)) assert.ok(colourChannels(value), `${name} is a colour literal`);
});

test('every see-through role has a twin on :root, in the preset too', () => {
  for (const name of CHANNEL_TOKENS) {
    assert.ok(roles.includes(name), `${name} is a role`);
    assert.equal(root[`${name}-rgb`], colourChannels(root[name]));
  }
  const decl = themeDeclarations(CLASSIC_PACK);
  assert.equal(decl.id, CLASSIC_ID);
  assert.equal(decl.props['--accent-500'], '#4ed8af');
  assert.equal(decl.props['--accent-500-rgb'], '78 216 175');
  assert.equal(decl.props['--bg-0-rgb'], '12 15 14');
});

test('every twin a stylesheet reads is defined, and no stylesheet repeats a surface, accent or text colour as a literal', () => {
  const values = new Map();
  // the identity families; a status or tier hue may also be a plain warning or medal colour
  for (const name of roles.filter((n) => /^--(bg|line|paper|accent|text|info)/.test(n))) {
    for (const v of [root[name], CLASSIC_TOKENS[name]]) {
      const ch = colourChannels(v);
      if (ch && ch !== '255 255 255' && ch !== '0 0 0') values.set(ch, name);
    }
  }
  for (const file of sheets) {
    const text = readFileSync(join(ROOT, file), 'utf8').replace(/:root\s*\{[^}]*\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [, twin] of text.matchAll(/var\((--[\w-]+-rgb)\)/g)) assert.ok(root[twin], `${file}: ${twin} is defined`);
    for (const m of text.matchAll(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)v]*\)/g)) {
      const ch = colourChannels(m[0]);
      assert.equal(ch && values.has(ch) ? `${m[0]} is ${values.get(ch)}` : '', '', `${file}: use var(${values.get(ch)})`);
    }
  }
});

test('an official-art pack paints over the Classic palette; other packs and the built-in look do not', () => {
  const official = withPresetBase({ id: 'x', official: true, tokens: { '--gold': '#123456' } });
  assert.equal(official.tokens['--accent-500'], '#4ed8af');
  assert.equal(official.tokens['--gold'], '#123456', 'the pack\'s own token wins');
  const imported = { id: 'y', tokens: { '--gold': '#123456' } };
  assert.equal(withPresetBase(imported), imported);
  assert.equal(withPresetBase(null), null);
});

/** Every page source under public/ (not vendored code, not local art). */
function pageSources() {
  const out = [];
  const walk = (dir) => {
    for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
      const rel = `${dir}/${e.name}`;
      if (e.isDirectory()) { if (!['public/assets', 'public/vendor', 'public/i18n'].includes(rel)) walk(rel); continue; }
      if (/\.(css|html|js|mjs)$/.test(e.name)) out.push(rel);
    }
  };
  walk('public');
  return out;
}

test('no page source reads a 0.4 token name or an undefined twin, inline styles and dev pages included', () => {
  const files = pageSources();
  assert.ok(files.some((f) => f.startsWith('public/dev/')) && files.some((f) => f.endsWith('.html')));
  for (const file of files) {
    const text = readFileSync(join(ROOT, file), 'utf8');
    for (const [, name] of text.matchAll(/var\(\s*(--[\w-]+)/g)) {
      assert.equal(Object.hasOwn(LEGACY_TOKEN_NAMES, name), false, `${file}: var(${name}) → var(${LEGACY_TOKEN_NAMES[name]})`);
      if (/-rgb$/.test(name)) assert.ok(root[name], `${file}: ${name} is defined on :root`);
    }
  }
});

test('a role name is never a class modifier: the --ice / --mint variants keep the classes the renderers emit', () => {
  const css = sheets.map((f) => readFileSync(join(ROOT, f), 'utf8')).join('\n');
  // role tokens are custom properties only; .x--info / .x--accent would be a selector nothing renders
  assert.deepEqual(css.match(/\.[A-Za-z0-9_]+(?:-[A-Za-z0-9_]+)*(?:__[\w-]+)?--(?:info|accent|paper)\b/g) ?? [], []);
  const shop = readFileSync(join(ROOT, 'public/js/ui/shopBar.js'), 'utf8');
  assert.match(shop, /'toolbtn--ice'/);
  for (const sel of ['.toolbtn--ice', '.shopbar--reg .toolbtn--ice', '.btn--ice']) assert.ok(css.includes(sel), `${sel} is styled`);
  assert.match(readFileSync(join(ROOT, 'public/js/ui/matchChrome.js'), 'utf8'), /variant="ice"/);
});

/** A fake <html>: a style map with setProperty / removeProperty and a dataset. */
function fakeRoot() {
  const props = new Map();
  return { props, dataset: {}, style: { setProperty: (k, v) => props.set(k, v), removeProperty: (k) => props.delete(k) } };
}

test('a cosmetic plugin layers over the selected preset: switching it off shows the preset again, not the built-in look', async () => {
  const { applyThemeTo } = await import('../../shared/uiTheme.js');
  const { applyThemeProperties } = await import('../../public/js/themeVars.js');
  const el = fakeRoot();
  applyThemeTo(el, CLASSIC_PACK);
  let applied = applyThemeProperties(el, [{ name: '--accent-500', value: '#123456' }], new Set());
  assert.equal(el.props.get('--accent-500'), '#123456');
  assert.equal(el.props.get('--accent-500-rgb'), '18 52 86');
  applied = applyThemeProperties(el, [], applied);
  assert.equal(el.props.get('--accent-500'), '#4ed8af', 'the Classic value is back');
  assert.equal(el.props.get('--accent-500-rgb'), '78 216 175');
  // the other order: a plugin set first survives a theme switch, and the theme's own values go with the theme
  applyThemeProperties(el, [{ name: '--mint-500', value: '#abcdef' }], applied);
  applyThemeTo(el, null);
  assert.equal(el.props.get('--accent-500'), '#abcdef');
  assert.equal(el.props.has('--bg-0'), false, 'the built-in look sets nothing of its own');
  applyThemeTo(el, CLASSIC_PACK);
  assert.equal(el.props.get('--accent-500'), '#abcdef', 'a plugin still wins over a preset');
  assert.equal(el.props.get('--bg-0'), '#0c0f0e');
});

test('presets have their own id namespace: a stored pack named classic is not shadowed, and the setting keeps preset ids', async () => {
  const { sanitizeSettings } = await import('../../public/js/ui/gameLogic/settings.js');
  assert.match(CLASSIC_ID, /^preset:/);
  assert.equal(/^[a-z0-9][a-z0-9_-]{0,39}$/.test(CLASSIC_ID), false, 'no imported pack can take a preset id');
  assert.equal(sanitizeSettings({ uiTheme: CLASSIC_ID }).uiTheme, CLASSIC_ID);
  assert.equal(sanitizeSettings({ uiTheme: 'classic' }).uiTheme, 'classic', 'an imported pack id stays itself');
  assert.equal(sanitizeSettings({ uiTheme: 'preset:nope' }).uiTheme, '');
});
