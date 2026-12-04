// setup and doctor must not count directories at manifest URLs as downloaded files. All art here is inert fixture data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readPluginZip, zipFiles } from '../server/plugins/zip.js';
import { MARCH7_LOCK, MARCH7_RELEASE_LOCK, packageMarch7, setupMarch7 } from '../tools/assets/march7.mjs';
import { packageCurrencyProtocol, refreshCurrencyProtocolReleaseLock } from '../tools/assets/currency-protocol.mjs';
import {
  checkPluginAssetsStatus, listLockedMediaPlugins, packagePluginAssets,
  resolvePluginAssetInputs, setupPluginAssets,
} from '../tools/assets/plugin-assets.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const URLS = ['/assets/sample%20art.png', '/fonts/sample.woff2'];

async function fixture(t, kind) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-setup-assets-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const put = (rel, data = '{}') => {
    const dest = path.join(root, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, data);
  };
  for (const dir of ['shared', 'tools/assets']) {
    fs.cpSync(path.join(ROOT, dir), path.join(root, dir), { recursive: true });
  }
  for (const rel of ['tools/setup.mjs', 'tools/doctor.mjs', 'tools/local-extract/expected.mjs',
    'tools/local-extract/client-candidates.json', 'server/update.js',
    'server/plugins/fxReferences.js', 'server/plugins/artReferences.js', 'server/plugins/zip.js']) {
    put(rel, fs.readFileSync(path.join(ROOT, rel)));
  }
  put('package.json', '{"type":"module"}');
  const setup = await import(pathToFileURL(path.join(root, 'tools/setup.mjs')).href);
  for (const name of setup.RUNTIME_PACKAGES) put(`node_modules/${name}/package.json`);
  for (const name of [...setup.VENDOR_REQUIRED, ...setup.VENDOR_OPTIONAL]) put(`public/vendor/${name}`, 'fixture');
  for (const name of setup.DATA_FILES) put(`data/${name}.json`);
  put('data/assets.json', JSON.stringify({ art: { urls: [...URLS, URLS[0]] }, stats: { bytes: 14 } }));
  for (const url of URLS) {
    const rel = `public${decodeURIComponent(url)}`;
    if (kind === 'directory') fs.mkdirSync(path.join(root, rel), { recursive: true });
    else if (kind !== 'missing') put(rel, kind === 'empty' ? '' : 'fixture');
  }
  // The assets directory may exist even when every referenced file is missing.
  fs.mkdirSync(path.join(root, 'public/assets'), { recursive: true });
  return { root, setup, put };
}

for (const kind of ['directory', 'empty', 'missing', 'file']) {
  test(`checkAssets: ${kind} at asset and font URLs`, async (t) => {
    const { setup } = await fixture(t, kind);
    const valid = kind === 'file';
    assert.deepEqual(setup.checkAssets(), {
      ok: valid, present: true, manifest: true, total: 2,
      missing: valid ? 0 : 2, sample: valid ? [] : URLS, bytes: 14,
    });
  });
}

test('default setup check ignores installed plugin media', async (t) => {
  const { root, put } = await fixture(t, 'file');
  put('plugins/hsr-march-test/plugin.lock.json', '{}');
  // A call to the legacy downloader must fail loudly, even if its output changes.
  put('tools/assets/march7.mjs', "throw new Error('unexpected March media check');");
  const result = spawnSync(process.execPath, [path.join(root, 'tools/setup.mjs'), '--check'], {
    cwd: root, encoding: 'utf8', timeout: 30000, env: { ...process.env, NO_COLOR: '1' },
  });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stdout + result.stderr, /三月七插件素材|unexpected March media check/);
  assert.equal(fs.existsSync(path.join(root, 'plugins/hsr-march-test/assets')), false);
});

for (const [script, flags] of [['setup', ['--check', '--no-local', '--no-scenes']], ['doctor', ['--port', '0', '--host', '127.0.0.1']]]) {
  test(`${script} CLI warns when manifest files are directories`, async (t) => {
    const { root, put } = await fixture(t, 'directory');
    const run = () => {
      const r = spawnSync(process.execPath, [path.join(root, 'tools', `${script}.mjs`), ...flags], {
        cwd: root, encoding: 'utf8', timeout: 30000, env: { ...process.env, NO_COLOR: '1' },
      });
      assert.ifError(r.error);
      assert.equal(r.status, 0, r.stderr); // Missing art stays optional.
      return r.stdout.split('\n').find((line) => line.includes('美术/音频 public/assets'));
    };
    assert.match(run(), /^! .*缺 2\/2/);
    for (const url of URLS) {
      fs.rmSync(path.join(root, 'public', decodeURIComponent(url)), { recursive: true });
      put(`public${decodeURIComponent(url)}`, 'fixture');
    }
    assert.match(run(), /^✔ .*2 个文件/);
  });
}

test('March 7th release media pins the FX textures referenced by the plugin manifest', () => {
  const read = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
  const manifest = read(path.join(path.dirname(MARCH7_LOCK), 'plugin.json'));
  const release = read(MARCH7_RELEASE_LOCK);
  const lock = read(MARCH7_LOCK);
  for (const { image } of Object.values(manifest.assets.fx.flipbooks)) {
    assert.ok(release.files[image], `Missing March 7th release texture: ${image}`);
    assert.deepEqual(release.files[image], lock.files[image], image);
  }
  for (const image of ['fx/ice-hit-muted.png', 'fx/ice-hit.png', 'fx/ice-shard.png']) {
    assert.ok(!release.files[image], `Retired March 7th effect is still in the release: ${image}`);
  }
});

test('March 7th release media installs from a matching attachment and repairs from cache', async t => {
  const { root, put } = await fixture(t, 'file');
  const dir = path.join(root, path.dirname(MARCH7_LOCK));
  const name = 'assets/art/march7/avatar.png';
  const voice = 'voice/release.ogg';
  const rel = path.join(path.dirname(MARCH7_LOCK), name);
  const data = Buffer.from('locked media');
  const pin = (bytes) => ({ bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
  const released = { id: 'hsr-march-test', version: '1.0.0', files: { [name]: pin(data), [voice]: pin(data) } };
  put('package.json', '{"type":"module","version":"0.4.0"}');
  put(path.join(path.dirname(MARCH7_LOCK), 'plugin.json'), JSON.stringify({ version: released.version }));
  put(MARCH7_RELEASE_LOCK, JSON.stringify(released));
  put(MARCH7_LOCK, JSON.stringify(released));
  put(rel, data);
  put(path.join(path.dirname(MARCH7_LOCK), voice), data);
  put(path.join(path.dirname(MARCH7_LOCK), 'voice/local.ogg'), 'personal voice');
  const output = packageMarch7(root);
  const zip = fs.readFileSync(output);
  fs.rmSync(output);
  fs.rmSync(path.join(root, rel));
  fs.rmSync(path.join(dir, voice));
  assert.equal(await setupMarch7(root, { check: true }), 'missing');

  const download = async url => {
    assert.match(url, /\/Mihoyo-Stronghold-Protocol\/releases\/download\/v0\.4\.0\/hsr-march-test-1\.0\.0-assets\.zip$/);
    return zip;
  };
  const invalid = zipFiles([{ name, data: Buffer.alloc(data.length) }, { name: voice, data }]);
  await assert.rejects(setupMarch7(root, { download: async () => invalid }), /does not match the March 7th release lock/);
  assert.equal(fs.existsSync(path.join(root, rel)), false);
  assert.equal(fs.existsSync(output), false);

  assert.equal(await setupMarch7(root, { download }), 'installed');
  assert.deepEqual(fs.readFileSync(path.join(root, rel)), data);
  assert.deepEqual(fs.readFileSync(path.join(dir, voice)), data);
  assert.equal(fs.readFileSync(path.join(dir, 'voice/local.ogg'), 'utf8'), 'personal voice');
  const custom = Buffer.from('custom battle voice');
  const localLock = JSON.stringify({ ...released, files: { ...released.files, [voice]: pin(custom) } });
  put(MARCH7_LOCK, localLock);
  put(path.join(path.dirname(MARCH7_LOCK), voice), custom);
  fs.rmSync(path.join(root, rel));
  const noDownload = async () => assert.fail('cache should satisfy the install');
  assert.equal(await setupMarch7(root, { download: noDownload }), 'installed');
  assert.deepEqual(fs.readFileSync(path.join(root, rel)), data);
  assert.deepEqual(fs.readFileSync(path.join(dir, voice)), custom);
  assert.equal(fs.readFileSync(path.join(root, MARCH7_LOCK), 'utf8'), localLock);
  assert.equal(await setupMarch7(root, { download: noDownload }), 'ready');
  assert.equal(packageMarch7(root), output);
});

test('Currency Protocol packages the declared icon even when the old icon is still installed', async t => {
  const { root, put } = await fixture(t, 'file');
  const dir = 'plugins/currency-protocol';
  const previous = 'assets/bonds/chimera-garden.png';
  const current = 'assets/bonds/beast-garden.png';
  const data = Buffer.from('bond icon');
  const pin = { bytes: data.length, sha256: createHash('sha256').update(data).digest('hex') };

  put(`${dir}/plugin.json`, JSON.stringify({ version: '0.1.0', assets: { bonds: { bond_x_currency_protocol_chimera_garden: current } } }));
  put(`${dir}/plugin.lock.json`, JSON.stringify({ id: 'currency-protocol', version: '0.1.0', files: { [previous]: pin, [current]: pin } }));
  put(`${dir}/${previous}`, data);
  put(`${dir}/${current}`, data);

  refreshCurrencyProtocolReleaseLock(root);
  const entries = readPluginZip(fs.readFileSync(packageCurrencyProtocol(root)), { maxBytes: 65536, maxFiles: 2 });
  assert.deepEqual(entries.map(({ name }) => name), [current]);
});

test('unified plugin-assets discovers all first-party locked-media plugins in the repository', () => {
  const ids = listLockedMediaPlugins(ROOT).map((s) => s.id);
  for (const id of ['currency-protocol', 'hsr-anaxa-test', 'hsr-hysilens', 'hsr-march-test', 'hsr-mydei', 'hsr-welt']) {
    assert.ok(ids.includes(id), `missing first-party plugin media spec: ${id}`);
  }
});

test('unified plugin-assets verifies SHA-256, rejects bad archives, supports directory/renamed inputs, and wires setup CLI', async (t) => {
  const { root, put } = await fixture(t, 'file');
  const pin = (buf) => ({ bytes: buf.length, sha256: createHash('sha256').update(buf).digest('hex') });

  // Plugin A: media pinned directly in plugin.lock.json
  const artA = Buffer.from('alpha-avatar-png');
  const voiceA = Buffer.from('alpha-voice-ogg');
  put('plugins/hsr-alpha/plugin.json', JSON.stringify({ id: 'hsr-alpha', version: '1.2.0' }));
  put('plugins/hsr-alpha/plugin.lock.json', JSON.stringify({
    lock: 1,
    id: 'hsr-alpha',
    version: '1.2.0',
    files: {
      'README.md': pin(Buffer.from('# alpha')),
      'assets/art/alpha/avatar.png': pin(artA),
      'voice/attack.ogg': pin(voiceA),
    },
  }));
  put('plugins/hsr-alpha/assets/art/alpha/avatar.png', artA);
  put('plugins/hsr-alpha/voice/attack.ogg', voiceA);

  // Plugin B: media pinned in a dedicated release lock
  const iconB = Buffer.from('beta-bond-icon');
  put('plugins/hsr-beta/plugin.json', JSON.stringify({ id: 'hsr-beta', version: '0.3.0' }));
  put('plugins/hsr-beta/plugin.lock.json', JSON.stringify({
    lock: 1,
    id: 'hsr-beta',
    version: '0.3.0',
    files: { 'assets/bonds/beta.png': pin(iconB) },
  }));
  put('tools/assets/hsr-beta-release.json', JSON.stringify({
    id: 'hsr-beta',
    version: '0.3.0',
    files: { 'assets/bonds/beta.png': pin(iconB) },
  }));
  put('plugins/hsr-beta/assets/bonds/beta.png', iconB);

  const bundleDir = path.join(root, 'zips');
  fs.mkdirSync(bundleDir, { recursive: true });
  const zipA = packagePluginAssets(root, 'hsr-alpha', bundleDir);
  const zipB = packagePluginAssets(root, 'hsr-beta', bundleDir);
  assert.equal(path.basename(zipA), 'hsr-alpha-1.2.0-assets.zip');
  assert.equal(path.basename(zipB), 'hsr-beta-0.3.0-assets.zip');

  // Remove installed media and verify status reports missing.
  fs.rmSync(path.join(root, 'plugins/hsr-alpha/assets'), { recursive: true, force: true });
  fs.rmSync(path.join(root, 'plugins/hsr-alpha/voice'), { recursive: true, force: true });
  fs.rmSync(path.join(root, 'plugins/hsr-beta/assets'), { recursive: true, force: true });
  const before = checkPluginAssetsStatus(root);
  assert.deepEqual(before.map((s) => [s.id, s.ready]), [['hsr-alpha', false], ['hsr-beta', false]]);

  // Reject a tampered archive before writing any file.
  const tamperedPath = path.join(root, 'hsr-alpha-1.2.0-assets.zip');
  fs.writeFileSync(tamperedPath, zipFiles([
    { name: 'assets/art/alpha/avatar.png', data: Buffer.from('tampered-avatar!') },
    { name: 'voice/attack.ogg', data: voiceA },
  ]));
  assert.throws(() => setupPluginAssets(root, { id: 'hsr-alpha', archive: tamperedPath }), /sha256 mismatch/);
  assert.equal(fs.existsSync(path.join(root, 'plugins/hsr-alpha/voice/attack.ogg')), false);

  // Reject an archive missing a locked file before writing any file.
  const partialPath = path.join(root, 'partial.zip');
  fs.writeFileSync(partialPath, zipFiles([{ name: 'assets/art/alpha/avatar.png', data: artA }]));
  assert.throws(() => setupPluginAssets(root, { id: 'hsr-alpha', archive: partialPath }), /missing: voice\/attack\.ogg/);
  assert.equal(fs.existsSync(path.join(root, 'plugins/hsr-alpha/assets/art/alpha/avatar.png')), false);

  // Explicit <id>=<zip> and renamed-file inference both resolve cleanly.
  const renamed = path.join(root, 'renamed-alpha.zip');
  fs.copyFileSync(zipA, renamed);
  assert.equal(resolvePluginAssetInputs(root, [renamed])[0].id, 'hsr-alpha');
  assert.equal(resolvePluginAssetInputs(root, [`hsr-alpha=${renamed}`])[0].id, 'hsr-alpha');

  // Empty directory throws a clear error.
  const emptyDir = path.join(root, 'empty-zips');
  fs.mkdirSync(emptyDir);
  assert.throws(() => resolvePluginAssetInputs(root, [emptyDir]), /No matching plugin asset ZIP found/);

  // Directory install via setup CLI installs and verifies both plugins in one command.
  const runSetup = (args) => spawnSync(process.execPath, [path.join(root, 'tools/setup.mjs'), ...args], {
    cwd: root, encoding: 'utf8', timeout: 30000, env: { ...process.env, NO_COLOR: '1' },
  });
  const bad = runSetup(['--no-assets', '--no-local', '--no-scenes', '--plugin-assets', tamperedPath]);
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /sha256 mismatch/);

  const okRun = runSetup(['--no-assets', '--no-local', '--no-scenes', '--plugin-assets', bundleDir]);
  assert.equal(okRun.status, 0, `${okRun.stdout}\n${okRun.stderr}`);
  assert.match(okRun.stdout, /插件素材 hsr-alpha\s+已校验并从 ZIP 安装/);
  assert.match(okRun.stdout, /插件素材 hsr-beta\s+已校验并从 ZIP 安装/);
  assert.deepEqual(fs.readFileSync(path.join(root, 'plugins/hsr-alpha/assets/art/alpha/avatar.png')), artA);
  assert.deepEqual(fs.readFileSync(path.join(root, 'plugins/hsr-beta/assets/bonds/beta.png')), iconB);
  assert.deepEqual(checkPluginAssetsStatus(root).map((s) => [s.id, s.ready]), [['hsr-alpha', true], ['hsr-beta', true]]);

  // Re-running with the same directory is idempotent.
  const again = runSetup(['--no-assets', '--no-local', '--no-scenes', '--plugin-assets', bundleDir]);
  assert.equal(again.status, 0, `${again.stdout}\n${again.stderr}`);
  assert.match(again.stdout, /插件素材 hsr-alpha\s+已安装/);
});
