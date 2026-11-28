// The fork's March 7th media ships as a separate release attachment. The plugin lock pins each file.
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fetchHttps } from '../../server/plugins/install.js';
import { plainPath } from '../../server/plugins/pack.js';
import { readPluginZip, zipFiles } from '../../server/plugins/zip.js';
import { isPackPath } from '../../shared/plugins/manifest.js';

const ID = 'hsr-march-test';
const REPO = 'https://github.com/Student-Institution-of-Mihoyo-Players/Mihoyo-Stronghold-Protocol';
export const MARCH7_LOCK = `plugins/${ID}/plugin.lock.json`;

const json = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const matches = (data, pin) => data.length === pin.bytes && createHash('sha256').update(data).digest('hex') === pin.sha256;

function assetSpec(root) {
  const dir = plainPath(root, `plugins/${ID}`);
  const lock = json(plainPath(dir, 'plugin.lock.json'));
  const { version } = json(path.join(root, 'package.json'));
  const validVersion = (value) => /^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(value ?? '');
  if (lock.id !== ID || !validVersion(lock.version) || !validVersion(version)) throw new Error('Invalid March 7th release version');
  const files = new Map(Object.entries(lock.files).filter(([name]) => /^(assets|fx|voice)\//.test(name)));
  if (!files.size || [...files].some(([name, pin]) => !isPackPath(name) ||
      !Number.isSafeInteger(pin?.bytes) || pin.bytes <= 0 || !/^[0-9a-f]{64}$/.test(pin.sha256))) {
    throw new Error('Invalid March 7th asset lock');
  }
  const name = `${ID}-${lock.version}-assets.zip`;
  const tag = `v${version.replace(/-dev$/, '')}`;
  const bytes = [...files.values()].reduce((sum, pin) => sum + pin.bytes, 0);
  // ZIP headers and filenames fit in this allowance for the locked set.
  const zipBytes = bytes + 64 * 1024;
  return { dir, files, bytes, zipBytes, name, url: `${REPO}/releases/download/${tag}/${name}`,
    cache: path.join(root, '.cache', 'plugin-assets', name) };
}

function readBounded(file, maxBytes) {
  const st = fs.statSync(file);
  if (!st.isFile() || st.size > maxBytes) throw new Error(`Invalid asset file: ${path.basename(file)}`);
  return fs.readFileSync(file);
}

function readArchive(zip, spec) {
  const entries = readPluginZip(zip, { maxBytes: spec.bytes, maxFiles: spec.files.size });
  if (entries.length !== spec.files.size || entries.some(({ name, data }) => !spec.files.has(name) || !matches(data, spec.files.get(name)))) {
    throw new Error(`${spec.name} does not match plugin.lock.json`);
  }
  return entries;
}

function writeAtomic(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = path.join(path.dirname(file), `.march7-${randomUUID()}.tmp`);
  try {
    fs.writeFileSync(temp, data, { flag: 'wx' });
    fs.renameSync(temp, file);
  } finally {
    fs.rmSync(temp, { force: true });
  }
}

function missingAssets(spec) {
  return [...spec.files].filter(([name, pin]) => {
    const file = plainPath(spec.dir, name);
    const st = fs.lstatSync(file, { throwIfNoEntry: false });
    if (!st) return true;
    if (!st.isFile()) throw new Error(`${name} is not a regular file`);
    return st.size !== pin.bytes || !matches(fs.readFileSync(file), pin);
  }).map(([name]) => name);
}

export async function setupMarch7(root, { archive = '', check = false, download = fetchHttps } = {}) {
  const spec = assetSpec(root);
  if (check || !archive) {
    const missing = missingAssets(spec);
    if (!missing.length) return 'ready';
    if (check) return 'missing';
  }

  let entries;
  if (archive) {
    entries = readArchive(readBounded(archive, spec.zipBytes), spec);
  } else {
    try { entries = readArchive(readBounded(spec.cache, spec.zipBytes), spec); } catch {
      const zip = await download(spec.url, { maxBytes: spec.zipBytes });
      entries = readArchive(zip, spec);
      writeAtomic(spec.cache, zip);
    }
  }

  // Validate the whole archive before any plugin write. Recheck the installed files after a download.
  const missing = new Set(missingAssets(spec));
  for (const { name, data } of entries) {
    if (missing.has(name)) writeAtomic(plainPath(spec.dir, name), data);
  }
  return missing.size ? 'installed' : 'ready';
}

export function packageMarch7(root, outputDir = '', { force = false } = {}) {
  const spec = assetSpec(root);
  const file = outputDir ? path.resolve(outputDir, spec.name) : spec.cache;
  if (file !== spec.cache && fs.existsSync(file)) {
    try {
      readArchive(readBounded(file, spec.zipBytes), spec);
      return file;
    } catch (error) {
      if (!force) throw new Error(`Existing release attachment does not match plugin.lock.json: ${file}`, { cause: error });
    }
  }
  let zip;
  try {
    const cached = readBounded(spec.cache, spec.zipBytes);
    readArchive(cached, spec);
    if (file === spec.cache) return file;
    zip = cached;
  } catch {
    const entries = [...spec.files].map(([name, pin]) => {
      const data = readBounded(plainPath(spec.dir, name), pin.bytes);
      if (!matches(data, pin)) throw new Error(`${name} does not match plugin.lock.json (run plugin pack after editing media)`);
      return { name, data };
    });
    zip = zipFiles(entries);
    readArchive(zip, spec);
  }
  writeAtomic(file, zip);
  return file;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  try {
    console.log(packageMarch7(root, process.argv[2]));
  } catch (error) {
    console.error(`March 7th assets: ${error.message}`);
    process.exitCode = 1;
  }
}
