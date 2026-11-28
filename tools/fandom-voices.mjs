import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { parseArgs } from 'node:util';

const defaultCategory = 'https://honkai-star-rail.fandom.com/wiki/Category:March_7th_Chinese_Voice-Overs';
const audioExtension = /\.(?:ogg|oga|opus|mp3|wav|flac|m4a|aac|webm)$/i;

async function request(url, accept) {
  const response = await fetch(url, {
    headers: { accept, 'user-agent': 'StrongholdProtocol-VoiceCollector/1.0' },
    redirect: 'error',
    signal: AbortSignal.timeout(30_000),
  });
  if (response.headers.get('cf-mitigated') === 'challenge' || [401, 403, 429].includes(response.status)) {
    throw new Error(`访问受限（HTTP ${response.status}），已停止采集`);
  }
  if (!response.ok) throw new Error(`HTTP ${response.status} (${url})`);
  return response;
}

async function collect(categoryUrl) {
  const category = decodeURIComponent(categoryUrl.pathname.slice('/wiki/'.length)).replaceAll('_', ' ');
  const endpoint = new URL('/api.php', categoryUrl);
  const params = {
    action: 'query', format: 'json', formatversion: '2',
    generator: 'categorymembers', gcmtitle: category, gcmtype: 'file', gcmlimit: '50',
    prop: 'imageinfo', iiprop: 'url|mime|mediatype|size',
  };
  const files = new Map();
  let continuation = {};
  do {
    endpoint.search = new URLSearchParams({ ...params, ...continuation });
    const response = await request(endpoint, 'application/json');
    if (!response.headers.get('content-type')?.startsWith('application/json')) {
      throw new Error('API 返回了非 JSON 响应，可能是验证页面。已停止采集');
    }
    const result = await response.json();
    if (result.error) throw new Error(result.error.info ?? result.error.code);
    for (const page of result.query?.pages ?? []) {
      const info = page.imageinfo?.[0];
      const filename = page.title.slice('File:'.length).replaceAll(' ', '_');
      if (!info?.url || !audioExtension.test(filename)) continue;
      if (!info.mime?.startsWith('audio/') && info.mediatype !== 'AUDIO') continue;
      files.set(page.pageid, {
        filename, audioUrl: info.url, sourceUrl: info.descriptionurl, mime: info.mime, bytes: info.size,
      });
    }
    continuation = result.continue;
    if (continuation) await delay(500);
  } while (continuation);

  return [...files.values()].sort((a, b) => a.filename.localeCompare(b.filename, 'en'));
}

async function download(files, directory) {
  await mkdir(directory, { recursive: true });
  for (const file of files) {
    if (/[<>:"/\\|?*\u0000-\u001f]/u.test(file.filename)) throw new Error(`非法文件名 ${file.filename}`);
    const url = new URL(file.audioUrl);
    if (url.protocol !== 'https:' || url.hostname !== 'static.wikia.nocookie.net' || url.username || url.password || url.port) {
      throw new Error(`意外的音频来源 ${url}`);
    }
    const response = await request(url, 'audio/*');
    const type = response.headers.get('content-type')?.split(';')[0];
    if (!type?.startsWith('audio/') && !['application/ogg', 'application/octet-stream'].includes(type)) {
      throw new Error(`音频请求返回了 ${type ?? '未知类型'}，已停止采集`);
    }
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length !== file.bytes || !bytes.length) throw new Error(`音频大小与 API 不符 ${file.filename}`);
    await writeFile(join(directory, file.filename), bytes, { flag: 'wx' });
    await delay(500);
  }
}

async function main() {
  const { values, positionals } = parseArgs({
    options: { help: { type: 'boolean' }, download: { type: 'string' } },
    allowPositionals: true,
  });
  if (values.help) {
    console.log('用法：node tools/fandom-voices.mjs [Fandom 分类 URL] [--download 本地目录]');
    return;
  }
  if (positionals.length > 1) throw new Error('只接受一个 Fandom 分类 URL');
  const categoryUrl = new URL(positionals[0] ?? defaultCategory);
  if (categoryUrl.protocol !== 'https:' || !/^[a-z0-9-]+\.fandom\.com$/.test(categoryUrl.hostname) ||
    categoryUrl.username || categoryUrl.password || categoryUrl.port ||
    !decodeURIComponent(categoryUrl.pathname).startsWith('/wiki/Category:')) {
    throw new Error('请输入 Fandom 的 HTTPS 分类页 URL');
  }
  const files = await collect(categoryUrl);
  if (!files.length) throw new Error('分类中未找到可读取的音频文件');
  console.log(JSON.stringify({ categoryUrl: categoryUrl.href, files }, null, 2));
  if (values.download) await download(files, values.download);
}

main().catch(error => {
  console.error(`[fandom-voices] ${error.message}`);
  process.exitCode = 1;
});
