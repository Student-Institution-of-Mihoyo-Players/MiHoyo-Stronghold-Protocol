import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { enemyRec, makeBattle } from '../../../test/helpers/battleHarness.js';

const options = { skip: !process.env.SP_PLUGIN_TEST_SET && 'use tools/plugin.mjs test hsr-aglaea' };
const chess = 'chess_x_hsr_aglaea_one_';
const dummy = 'enemy_thread_dummy';

function arena(second = false) {
  const units = [{ uid: 'normal', chessId: chess + 'a', row: 10, col: 5 }];
  if (second) units.push({ uid: 'elite', chessId: chess + 'b', row: 11, col: 5 });
  const h = makeBattle({ units, defs: { enemies: {
    [dummy]: enemyRec({ key: dummy, hp: 200000, def: 0, res: 20, speed: 0, atk: 0 }),
  } } });
  h.step();
  return h;
}

test('both shop forms use the approved stats, ground attacks, bonds and default skill', options, () => {
  const h = arena(true);
  for (const [u, hp, atk, def] of [[h.unit('normal'), 1820, 465, 295], [h.unit('elite'), 2250, 565, 345]]) {
    assert.deepEqual([u.def.tier, u.def.profession, u.def.subProf], [5, 'PIONEER', 'charger']);
    assert.deepEqual(u.def.bonds, ['bond_x_currency_protocol_chimera_garden', 'bond_x_currency_protocol_combo']);
    assert.deepEqual([u.base.maxHp, u.base.atk, u.base.def, u.base.cost, u.base.blockCnt, u.s.interval],
      [hp, atk, def, 11, 1, 0.9]);
    assert.deepEqual([u.profile.attack, u.profile.canHitFly, u.skill.kind, u.skill.duration], ['melee', false, 'duration', 8]);
    assert.equal(u.skill.spCost, 16);
  }
  const set = JSON.parse(readFileSync(process.env.SP_PLUGIN_TEST_SET, 'utf8'));
  assert.deepEqual(set.data.bonds.bond_x_currency_protocol_chimera_garden.thresholds, [3, 6]);
  assert.deepEqual(set.data.bonds.bond_x_currency_protocol_combo.thresholds, [1]);
});

test('only effective primary attacks advance once, cap at six, and switching or timing out resets', options, () => {
  const h = arena(true), u = h.unit('normal'), partner = h.unit('elite');
  const a = h.spawn(dummy, { pos: [10, 9] }), b = h.spawn(dummy, { pos: [11, 9] });
  u.profile.hits = 2;
  h.b.addBuff(a, { key: 'shield', shield: 10000 });
  h.b.forceAttack(u, [a, b]);
  assert.equal(u.mem.aglaea.target, null);
  h.b.removeBuff(a, 'shield');
  for (let i = 0; i < 9; i++) {
    h.b.forceAttack(u, [a, b]);
    assert.equal(u.s.aspd, 100 + 6 * Math.min(i, 6));
    assert.equal(partner.s.aspd, 100);
  }
  h.b.forceAttack(u, [b]);
  assert.equal(u.s.aspd, 100);
  h.b.forceAttack(u, [b]);
  h.run(2.9);
  assert.equal(u.s.aspd, 106);
  h.run(0.1);
  assert.equal(u.s.aspd, 100);
  assert.equal(u.mem.aglaea.target, null);
});

test('in-range skill opens on SP, pairs persist only during the cast, extra damage applies RES once', options, () => {
  const h = arena(), u = h.unit('normal');
  h.run(9);
  assert.equal(u.skill.active, false);
  const e = h.spawn(dummy, { pos: [10, 6] });
  h.runUntil(() => u.skill.active, 2);
  assert.ok(u.skill.active);
  h.runUntil(() => u.mem.aglaea.target === e, 2);
  assert.equal(u.mem.aglaea.target, e);
  const hits = [];
  h.b.on('damageApplied', (c) => hits.push([c.dmg.type, c.hpRemoved]));
  h.b.forceAttack(u, [e]);
  h.b.forceAttack(u, [e]);
  assert.deepEqual(hits, [['phys', 465], ['phys', 465], ['arts', 186]]);
  assert.equal(u.s.aspd, 112);
  assert.equal(u.mem.aglaea.pair, 0);
  h.b.forceAttack(u, [e]);
  assert.equal(u.mem.aglaea.pair, 1);
  h.runUntil(() => !u.skill.active, 9);
  assert.equal(u.mem.aglaea.pair, 0);
  assert.ok(h.eventsOf('fx').some(ev => ev.includes('plugin')));
});

test('killing the marked enemy grants charger DP, and withdrawal clears speed on redeployment', options, () => {
  const h = arena(), u = h.unit('normal'), e = h.spawn(dummy, { pos: [10, 9] });
  h.b.forceAttack(u, [e]);
  h.b.forceAttack(u, [e]);
  assert.equal(u.s.aspd, 106);
  e.hp = 1;
  const dp = u.player.dp;
  h.b.forceAttack(u, [e]);
  assert.equal(u.player.dp, dp + 1);
  assert.equal(u.mem.aglaea.target, null);
  const next = h.spawn(dummy, { pos: [10, 9] });
  h.b.forceAttack(u, [next]);
  h.b.forceAttack(u, [next]);
  h.b.retreat(u);
  assert.ok(h.b.redeploy(u, { free: true }));
  h.b.forceAttack(u, [next]);
  assert.equal(u.s.aspd, 100);
});

test('locked model, artwork, skill effect and four voice banks resolve', options, () => {
  const file = name => readFileSync(new URL('../' + name, import.meta.url));
  const { assets } = JSON.parse(file('plugin.json'));
  const lock = JSON.parse(file('plugin.lock.json'));
  const char = 'char_x_hsr_aglaea_one';
  const { spine, avatar, portrait, illust } = assets.chars[char];
  for (const path of [avatar, portrait, illust, ...Object.values(assets.skills),
    assets.fx.flipbooks.garmentmaker.image, ...spine.front.textures]) {
    assert.equal(file(path).readUInt32BE(0), 0x89504e47);
  }
  const model = lock.spine[spine.front.skel];
  assert.deepEqual(model.hits.Attack, [0.2]);
  assert.ok(model.anims.idle && model.anims.skill.loop && model.anims.die && model.bounds.height > 0);
  for (const bank of ['voice', 'voiceJp', 'voiceEn', 'voiceKr']) {
    for (const slot of ['select', 'place', 'start', 'attack', 'skill1', 'die', 'resultThree', 'resultFour']) {
      const path = assets.audio[bank][char][slot];
      assert.equal(file(path).length, lock.files[path].bytes);
    }
  }
});
