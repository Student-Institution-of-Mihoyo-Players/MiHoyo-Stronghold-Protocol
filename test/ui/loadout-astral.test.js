// The Astral data screens (docs/UI-STYLE.md §4): 干员调配 (public/css/screens/loadout-astral.css — the list, the detail,
// 干员持有, 自选编队 and the card view) and 统计数据 (public/css/screens/stats-astral.css — the full statistics screen), in
// Currency Wars' data screens on Stronghold Protocol's layout. Each layer loads in page order, steps aside for an
// official-art theme, hides only decoration and official art, keeps every color-mix() behind @supports, keeps the states
// the base sheets tell apart (the cascade check of #27's audit), and keeps its inks readable in the built-in look and in
// Classic; the statistics screen's records are 成就统计's rules (#27), generated and kept equal. The boxes are measured in
// Chrome: test/ui/loadout-astral.browser.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G, read, strip, rulesOf, THEMES, colour, contrast, variantCollisions, ungatedColorMix } from '../helpers/astralLayer.js';

const LO = 'public/css/screens/loadout-astral.css';
const ST = 'public/css/screens/stats-astral.css';
const LO_RULES = rulesOf(LO);
const ST_RULES = rulesOf(ST);
const rule = (rules, sel) => { const r = rules.find((x) => x.sel === G + sel); assert.ok(r, `rule ${sel}`); return r.decls; };

test('the page loads both layers after the menus layer (its shapes) and the screen sheets, before devices.css and the theme', () => {
  const html = read('public/index.html');
  const at = (p) => html.indexOf(`href="${p}"`);
  for (const layer of ['/css/screens/loadout-astral.css', '/css/screens/stats-astral.css']) {
    assert.ok(at(layer) > 0, layer);
    for (const s of ['/css/screens/loadout.css', '/css/screens/stats.css', '/css/screens/lobby-astral.css', '/css/screens/menus-astral.css']) assert.ok(at(layer) > at(s), `${layer} after ${s}`);
    assert.ok(at(layer) < at('/css/devices.css') && at(layer) < at('/css/ui-theme.css'), `${layer} before devices.css and ui-theme.css`);
  }
});

test('every rule steps aside for an official-art theme; no keyframes of their own', () => {
  for (const [file, rules] of [[LO, LO_RULES], [ST, ST_RULES]]) {
    assert.ok(rules.length > 60, `reads ${file} (${rules.length})`);
    assert.deepEqual(rules.filter((r) => !r.sel.startsWith(G)).map((r) => r.sel), [], file);
    assert.doesNotMatch(strip(read(file)), /@keyframes/, `${file}: a keyframes name is global (#27's audit)`);
  }
});

test('only decoration and official art are hidden: English captions, the old backdrop and seams, the event\'s sprites and frames', () => {
  const allowed = [
    /^\.(lo|st)-top::after$/, /^\.(lo|st)-top__center > \.micro$/, /^\.lo-sec__head h3 > \.micro$/, /^\.st-card > \.micro$/,
    /^\.lo-quickbtn__txt small$/, /^\.lo-tmark__no$/,
    // official sprites (the built-in look draws its own): the selected skill's frame and pointer, the statistics plates
    /^\.lo-sicon \.lo-sicon__outline$/, /^\.lo-skill__deco img$/,
    /^\.st \.st-(titlehex__decoration|record-heading__icon|record__decoration|record__icon|bond-frame|strategy-frame|strategy-badge__mark)$/,
  ];
  for (const [file, rules] of [[LO, LO_RULES], [ST, ST_RULES]]) {
    const hidden = rules.filter((r) => r.decls.display === 'none' || r.decls.visibility === 'hidden').map((r) => r.sel.slice(G.length));
    for (const s of hidden) assert.ok(allowed.some((re) => re.test(s)), `${file}: ${s} is not a known decoration`);
  }
  // the captions are literal English (MicroLabel), the backdrops aria-hidden
  assert.match(read('public/js/screens/loadout.js'), /<\$\{MicroLabel\} tone="mint">\$\{tab === 'ownership' \? 'OPERATOR ROSTER'/);
  assert.match(read('public/js/screens/stats.js'), /<\$\{MicroLabel\} tone="mint">STATISTICS \/\/ \$\{tabInfo\.micro\}<\/\/>/);
  assert.match(read('public/js/screens/loadoutSections.js'), /<h3>\$\{t\('技能'\)\}<\$\{MicroLabel\}>SKILL<\/\/><\/h3>/);
});

test('`!important` only in the statistics records, only on the event\'s inline pictures (as 成就统计\'s)', () => {
  assert.doesNotMatch(strip(read(LO)), /!important/);
  for (const r of ST_RULES.filter((x) => /!important/.test(x.body))) {
    assert.match(r.sel, /^html:not\(\[data-sp-official\]\) \.st \./, r.sel);
    for (const [, p, v] of r.body.matchAll(/([\w-]+)\s*:\s*([^;]+)/g)) if (/!important/.test(v)) assert.equal(p.trim(), 'background-image', `${r.sel} { ${p} }`);
  }
});

test('the statistics records are 成就统计\'s rules (menus-astral.css): every `.achv .x` rule has its `.st .x` twin, equal', () => {
  // (a selector's rules merged in order, as the cascade does: the dialog states some selectors twice)
  const merged = (rules, prefix) => {
    const out = new Map();
    for (const r of rules.filter((x) => x.sel.startsWith(prefix))) out.set(r.sel.slice(prefix.length), { ...(out.get(r.sel.slice(prefix.length)) || {}), ...r.decls });
    return out;
  };
  const achv = merged(rulesOf('public/css/screens/menus-astral.css'), `${G}.achv .`);
  const st = merged(ST_RULES, `${G}.st .`);
  assert.ok(achv.size > 40, `reads the dialog's records (${achv.size})`);
  const missing = [];
  for (const [sel, decls] of achv) {
    if (!st.has(sel)) missing.push(sel);
    else assert.deepEqual(st.get(sel), decls, sel);
  }
  assert.deepEqual(missing, [], 'regenerate the records block of stats-astral.css from menus-astral.css');
});

test('every color-mix() is behind @supports', () => {
  for (const file of [LO, ST]) assert.deepEqual(ungatedColorMix(file), [], file);
});

test('the states the base sheets tell apart stay apart (the gate outranks them: #27\'s audit)', () => {
  assert.deepEqual(variantCollisions(LO_RULES), [], 'loadout-astral.css');
  assert.deepEqual(variantCollisions(ST_RULES), [], 'stats-astral.css');
  // (a generic cell rule outranks a variant stated on the element: #29's audit — the check reads element-final rules too)
  const probe = [...ST_RULES.filter((r) => r.sel !== `${G}.st-table td.st-diff`)];
  assert.ok(variantCollisions(probe).some((x) => /\.st-table td\.st-diff \{ color \}/.test(x)), 'the check sees a variant on an element');
  // the statistics cells the base sheet tells apart: a difficulty in its colour, the time and the chevron secondary (the grey the base draws them in)
  assert.equal(rule(ST_RULES, '.st-table td.st-diff').color, 'var(--d-color, var(--text-md))');
  assert.equal(rule(ST_RULES, '.st-table td.st-t').color, 'var(--text-md)');
  assert.equal(rule(ST_RULES, '.st-table td.st-go').color, 'var(--text-md)');
});

test('the name\'s tier band keeps the white name readable for every tier, built-in look and Classic, along the whole band', () => {
  // the band: the tier's colour darkened on the panel's ink at the leading edge (opaque), fading to a thin tint at 70%, then
  // nothing; composited over the detail panel (bg-0 at .86) over the brightest underlay possible (white). The name is
  // 17 px at the least (not large text): 4.5:1.
  const bg = rule(LO_RULES, '.lo-dhead__name').background;
  const m = /^linear-gradient\(90deg, color-mix\(in srgb, var\(--tc, var\(--tier-1\)\) ([\d.]+)%, var\(--bg-0\)\), color-mix\(in srgb, var\(--tc, var\(--tier-1\)\) ([\d.]+)%, transparent\) 70%, transparent\)$/.exec(bg);
  assert.ok(m, `the band's shape: ${bg}`);
  const [lead, tint] = [Number(m[1]) / 100, Number(m[2]) / 100];
  assert.match(rule(LO_RULES, '.lo-detail').background, /^rgb\(var\(--bg-0-rgb\) \/ \.86\)$/);
  const rgb = (c) => `rgb(${c.map((x) => Math.round(x)).join(', ')})`;
  const failures = [];
  for (const [name, th] of Object.entries(THEMES)) {
    const ink = 'var(--text-hi)';
    const panel = colour('var(--bg-0)', th).map((c) => c * .86 + 255 * .14);
    for (let t = 1; t <= 6; t++) {
      const tier = colour(`var(--tier-${t})`, th);
      const a = colour(`color-mix(in srgb, var(--tier-${t}) ${lead * 100}%, var(--bg-0))`, th);
      // premultiplied steps from the opaque edge (alpha 1) to the tint (alpha `tint`) at 70%, then to nothing at 100%
      for (let x = 0; x <= 1.0001; x += .05) {
        const f = Math.min(x / .7, 1); const g = x > .7 ? (x - .7) / .3 : 0;
        const alpha = x <= .7 ? 1 - f * (1 - tint) : tint * (1 - g);
        const pre = x <= .7 ? a.map((c, i) => c * (1 - f) + tier[i] * tint * f) : tier.map((c) => c * tint * (1 - g));
        const shown = pre.map((c, i) => c + panel[i] * (1 - alpha));
        const r = contrast(ink, rgb(shown), th);
        if (r < 4.5) failures.push(`${name} tier ${t} at ${(x * 100).toFixed(0)}%: ${r.toFixed(2)}:1`);
      }
    }
  }
  assert.deepEqual(failures, []);
});

test('the round portrait clips only its picture: the tier chip in its corner is never cut by the ring', () => {
  const art = rule(LO_RULES, '.lo-card__art');
  assert.equal(art['border-radius'], '50%');
  assert.equal(art.overflow, 'visible', 'the frame lets its corner chip out');
  assert.equal(rule(LO_RULES, '.lo-card__art > img')['border-radius'], '50%', 'the picture is round');
  // the chip lives in the frame; the customized flag is the row's own (not clipped by the frame)
  const src = read('public/js/screens/loadout.js');
  assert.match(src, /<span class="lo-card__art">\s*<\$\{OperatorImage\}[^\n]*\n\s*<\$\{TierChip\}[^\n]*class="lo-card__tier" \/>\s*<\/span>/);
});

test('the light faces keep ink on them, the dark slabs white type, the states their colour (built-in look and Classic)', () => {
  const failures = [];
  for (const [name, th] of Object.entries(THEMES)) {
    const check = (label, ink, face, need = 4.5) => { const r = contrast(ink, face, th); if (r < need) failures.push(`${name} · ${label}: ${r.toFixed(2)}:1`); };
    check('the chosen tab', rule(LO_RULES, '.lo-tab.is-on').color, 'var(--paper)');
    check('the chosen statistics tab', rule(ST_RULES, '.st-tab.is-on').color, 'var(--paper)');
    check('a chosen segment', rule(LO_RULES, '.lo-seg button.is-on').color, 'var(--paper)');
    check('the chosen skill\'s slot', rule(LO_RULES, '.lo-skill.is-on .lo-skill__slot').color, 'var(--paper)');
    check('the chosen tier in the card view', rule(LO_RULES, '.lo-bbar__tier.is-on').color, 'var(--paper)');
    check('已装备', rule(LO_RULES, '.lo-badge--on').color, 'var(--paper)');
    check('a tab on the dark track', rule(LO_RULES, '.lo-tab').color, 'var(--bg-0)');
    check('a chip on the sky\'s fallback', rule(LO_RULES, '.lo-chip').color, 'var(--accent-800)');
    check('an alliance chip', rule(LO_RULES, '.lo-bond').color, 'var(--bg-0)');
    check('a table cell', rule(ST_RULES, '.st-table td').color, 'var(--bg-0)');
    check('a win', rule(ST_RULES, '.st .t-win').color, 'var(--bg-0)');
    check('the win rate (gold)', rule(ST_RULES, '.st-card--gold .st-card__num').color, 'var(--bg-0)');
    check('a sync warning', rule(LO_RULES, '.lo-sync.is-warn').color, 'var(--bg-0)');
    check('a locked note', rule(LO_RULES, '.lo-note.is-locked').color, 'var(--bg-0)');
    check('未持有', rule(LO_RULES, '.own-card.is-off .own-card__state').color, 'var(--bg-0)');
  }
  assert.deepEqual(failures, []);
});

test('the card view\'s tier marker: the event\'s sprite only under an official-art theme, the drawn marker in the built-in look', () => {
  const src = read('public/js/screens/loadout.js');
  assert.match(src, /function OfficialImg\(\{ src, \.\.\.props \}\) \{\n\s*const official = useOfficialLook\(\);\n\s*return html`<\$\{Img\} src=\$\{official \? src : null\} \.\.\.\$\{props\} \/>`;/);
  assert.match(src, /<\$\{OfficialImg\} src=\$\{uiUrl\(m, `shopLevelSprite\/shop_level_tag_\$\{tier\}`\)\} class="lo-tmark__art"/);
});
