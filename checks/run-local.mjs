// 本機跑自檢:起一個靜態伺服器指向本 repo,用 Playwright 跑 ui-smoke 與 perf-check。
// 跑法:node checks/run-local.mjs [ui-smoke|perf-check]   (需要 playwright:npm i -D playwright)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, extname, dirname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  try {
    const body = await readFile(join(root, path.endsWith('/') ? path + 'index.html' : path));
    res.writeHead(200, { 'content-type': types[extname(path) || '.html'] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}/`;

const names = process.argv[2] ? [process.argv[2]] : ['ui-smoke', 'perf-check'];
const browser = await chromium.launch();
let ok = true;
for (const [name, lang] of names.flatMap(n => [[n, ''], [n, 'en/']])) {
  globalThis.CW_SITE = origin + lang;
  const check = (0, eval)(`(${readFileSync(join(root, 'checks', name + '.mjs'), 'utf8')}\n)`);
  const context = await browser.newContext();
  const out = await check(await context.newPage());
  delete out.results;
  console.log(name, '/' + lang, JSON.stringify(out, null, 1));
  ok = ok && out.pass;
  await context.close();
}
await browser.close();
server.close();
process.exit(ok ? 0 : 1);
