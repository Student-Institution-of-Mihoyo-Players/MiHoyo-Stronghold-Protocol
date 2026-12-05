import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import { ROOT } from '../../server/data.js';
import { createPluginRegistry } from '../../server/plugins/registry.js';
import { packPlugin } from '../../server/plugins/pack.js';
import { nodeSha256 } from '../../server/plugins/identity.js';
import { buildContentSet, contentSetFiles } from '../../server/plugins/contentSet.js';
import { DataSource } from '../../server/sim/simdata.js';
import { resetExtensions } from '../../server/sim/content/extensions.js';
import { loadScripts } from '../../shared/plugins/scriptLoad.js';
import { installOfficialBounds } from '../../shared/plugins/officialBounds.js';
import { loadContentSet } from '../../public/js/content.js';
import { WorkerSimHost } from '../../public/js/battle/simHost.js';
import { enemyRec, makeBattle } from '../helpers/battleHarness.js';
import { WORKER_LOAD_MS } from '../helpers/simHostFixture.js';

const chess = 'chess_x_hsr_aglaea_one_';
const dummy = 'enemy_thread_dummy';

after(() => resetExtensions());

function copyMediaFree(t, scriptMode = 'trusted') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-aglaea-ci-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const pluginsDir = path.join(dir, 'plugins');
  fs.mkdirSync(pluginsDir, { recursive: true });
  const pins = {};

  for (const id of ['currency-protocol', 'hsr-aglaea']) {
    const src = path.join(ROOT, 'plugins', id);
    const dst = path.join(pluginsDir, id);
    fs.mkdirSync(dst, { recursive: true });
    const manifest = JSON.parse(fs.readFileSync(path.join(src, 'plugin.json'), 'utf8'));
    delete manifest.assets;
    manifest.permissions = (manifest.permissions || []).filter(p => p !== 'assets.add');
    const files = new Set([
      ...(manifest.data ?? []),
      ...(manifest.operators ?? []),
      ...Object.values(manifest.i18n ?? {}),
      ...Object.values(manifest.entry ?? {}),
    ]);
    for (const rel of files) {
      fs.mkdirSync(path.dirname(path.join(dst, rel)), { recursive: true });
      fs.copyFileSync(path.join(src, rel), path.join(dst, rel));
    }
    fs.writeFileSync(path.join(dst, 'plugin.json'), JSON.stringify(manifest, null, 2));
    assert.equal(fs.existsSync(path.join(dst, 'assets')), false);
    if (manifest.class === 'script') {
      const packed = packPlugin(dst);
      assert.ok(packed.wrote, JSON.stringify(packed.build));
      pins[id] = nodeSha256(fs.readFileSync(path.join(dst, 'plugin.lock.json')));
    }
  }
  if (scriptMode === 'trusted') {
    fs.writeFileSync(path.join(pluginsDir, 'config.json'), JSON.stringify({ trusted: pins, classes: { script: true } }));
  }
  const registry = createPluginRegistry({
    publicDir: path.join(ROOT, 'public'),
    dataDir: path.join(ROOT, 'data'),
    packsDir: path.join(dir, 'packs'),
    pluginsDir,
  }, { scriptMode, scriptHost: '127.0.0.1' });
  const built = buildContentSet({ registry, ids: ['currency-protocol', 'hsr-aglaea'] });
  assert.deepEqual(built.problems, []);
  return built;
}

function makeFetch(built) {
  const served = contentSetFiles(built);
  return async url => {
    const body = url.startsWith('/cs/')
      ? served.get(url.split('/').slice(3).join('/'))?.body
      : fs.readFileSync(path.join(ROOT, url.split('?')[0].replace(/^\//, '')));
    return { ok: !!body, arrayBuffer: async () => new Uint8Array(body).buffer };
  };
}

function arena(baseData, second = false) {
  const units = [{ uid: 'normal', chessId: chess + 'a', row: 10, col: 5 }];
  if (second) units.push({ uid: 'elite', chessId: chess + 'b', row: 11, col: 5 });
  const data = new DataSource({
    enemies: { [dummy]: enemyRec({ key: dummy, hp: 200000, def: 0, res: 20, speed: 0, atk: 0 }) },
  }, baseData);
  const h = makeBattle({ data, units });
  h.step();
  return h;
}

test('Aglaea plugin composes media-free, translates stack labels, and executes in sandbox Worker', async t => {
  const sandboxSet = copyMediaFree(t, 'sandbox');
  const enOverlay = JSON.parse(contentSetFiles(sandboxSet).get('i18n/en.json').body.toString('utf8'));
  for (const suffix of ['a', 'b']) {
    assert.equal(
      enOverlay.files.chess[chess + suffix]?.trait?.stacks?.['garmentmaker-speed'],
      'Garmentmaker ASPD: {count}/{max} stacks',
    );
  }
  const loaded = await loadContentSet(sandboxSet.cs, { fetch: makeFetch(sandboxSet), retryDelays: [] });
  assert.equal(loaded.canSim, true);
  assert.equal(loaded.scripts.length, 1);

  const host = new WorkerSimHost({
    loadTimeoutMs: WORKER_LOAD_MS,
    workerFactory: () => {
      const worker = new Worker(new URL('../helpers/simWorkerNode.mjs', import.meta.url));
      const port = { postMessage: m => worker.postMessage(m), terminate: () => worker.terminate() };
      worker.on('message', data => port.onmessage?.({ data }));
      worker.on('error', e => port.onerror?.(e));
      return port;
    },
  });
  t.after(() => host.stop());
  await host.load(sandboxSet.cs, {
    cs: sandboxSet.cs,
    data: Object.fromEntries(loaded.values),
    bounds: loaded.bounds,
    scripts: loaded.scripts,
    hashInput: sandboxSet.index,
  });
  const spec = {
    v: 1, seed: 1, kind: 'normal', fieldId: 'n:p1', battleId: 'aglaea-sandbox',
    stageId: 'act1autochess_m01', rect: { r0: 9, r1: 12, c0: 0, c1: 10 }, timeLimit: 8,
    players: [{ playerId: 'p1', seat: 0, units: [{ kind: 'chess', uid: 1, chessId: chess + 'a', row: 9, col: 5 }], bonds: {} }],
    routes: [{ start: [9, 8], end: [9, 0], motion: 'WALK' }],
    spawns: [{ time: 0, enemyKey: 'enemy_1001_bigbo', count: 1, routeIndex: 0 }],
  };
  await host.start(spec);
  const { snap } = await host.step(30);
  assert.equal(snap.traitStacks?.length, 1);
  assert.deepEqual(snap.traitStacks[0].slice(1), ['garmentmaker-speed', 0, 4]);
});

test('Aglaea and Garmentmaker mechanics run in CI without local media', async t => {
  const built = copyMediaFree(t, 'trusted');
  installOfficialBounds(built.bounds);
  await loadScripts(built.scripts, {
    hashInput: built.index,
    sdkUrl: pathToFileURL(path.join(ROOT, 'shared/plugins/sdk.js')).href,
  });
  const data = new DataSource(built.data);

  const h = arena(data, true);
  const normal = h.unit('normal'), elite = h.unit('elite'), g = normal.mem.aglaea.sprite;
  assert.ok(g?.alive && g.kind === 'token');
  assert.deepEqual([g.tileR, g.tileC, g.base.blockCnt, g.base.maxHp, g.base.def], [10, 6, 0, 819, 177]);
  assert.equal(normal.def.raw.trait.stacks['garmentmaker-speed'], '衣匠攻速：{count}/{max} 层');
  assert.equal(elite.base.atk, 565);

  const e = h.spawn(dummy, { pos: [10, 6] });
  h.runUntil(() => g.stats.attacks > 0 && normal.stats.attacks > 0, 3);
  h.b.addBuff(g, { key: 'atk-zero', mods: { atkMul: 0 } });
  const hp0 = e.hp;
  h.b.forceAttack(g, [e]);
  assert.ok(Math.abs((hp0 - e.hp) - 465 * 0.35) < 1, 'owner ATK scales normal strike even at zero summon ATK');
  h.b.removeBuff(g, 'atk-zero');

  for (let i = 0; i < 4; i++) h.b.forceAttack(g, [e]);
  assert.deepEqual([g.s.aspd, normal.s.aspd], [124, 100]);
  assert.deepEqual(h.b.snapshot().traitStacks, [
    [normal.id, 'garmentmaker-speed', 4, 4],
    [elite.id, 'garmentmaker-speed', 0, 4],
  ]);

  h.runUntil(() => normal.skill.active, 12);
  assert.equal(normal.s.aspd, 124);
  h.b.forceAttack(normal, [e]);
  h.b.forceAttack(normal, [e]);
  assert.ok(normal.mem.aglaea.ready);
  h.b.drainEvents();
  const hits = [];
  h.b.on('damageApplied', c => { if (c.source === g) hits.push([c.dmg.type, c.hpRemoved]); });
  h.b.forceAttack(g, [e]);
  const evs = h.b.drainEvents();
  const castIdx = evs.findIndex(ev => ev[0] === 'cast' && ev[1] === g.id && ev[2] === 0 && ev[3] === 'strike');
  const atkIdx = evs.findIndex(ev => ev[0] === 'atk' && ev[1] === g.id);
  assert.ok(castIdx >= 0 && atkIdx > castIdx);
  assert.equal(hits[0][0], 'arts');
  assert.ok(Math.abs(hits[0][1] - 465 * 0.6 * 0.8) < 1);

  h.b.retreat(g, { permanent: true });
  h.b.retreat(normal);
  assert.ok(h.b.redeploy(normal, { free: true }));
  const re = normal.mem.aglaea.sprite;
  assert.ok(re?.alive);
  h.b.retreat(re, { permanent: true });
  h.spawn(dummy, { pos: [11, 5] });
  h.runUntil(() => normal.skill.active, 16);
  assert.ok(normal.mem.aglaea.sprite?.alive, 'resummons when enemy threatens adjacent summon cross');
  assert.deepEqual(h.b.errors, []);
});
