// 產生社群分享預覽圖 assets/og.jpg、og-en.jpg(1200×630):直接拍首頁場景,藏掉按鈕與導覽列。
// 跑法:node scripts/og.mjs   (改過首頁標題或畫面風格之後;需要 playwright:npm i -D playwright;接著跑 node scripts/stamp.mjs)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, extname, dirname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2' };

const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  try {
    const body = await readFile(join(root, path.endsWith('/') ? path + 'index.html' : path));
    res.writeHead(200, { 'content-type': types[extname(path) || '.html'] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));

const browser = await chromium.launch();
/* 減少動態 = 不播開場、畫面靜止,拍出來每次一樣 */
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
for (const [path, file, h1] of [['', 'og.jpg', 58], ['en/', 'og-en.jpg', 50]]) {
await page.goto(`http://127.0.0.1:${server.address().port}/${path}`);
await page.waitForFunction(() => window.CW && CW.ready);
await page.evaluate(() => document.fonts.ready);
await page.addStyleTag({ content: `
  header.top nav, #dots, .scene .row, .scene .stats, .scene p { display:none !important }
  header.top { background:none; height:96px; padding:0 72px; font-size:30px }
  .logo svg { width:36px; height:40px }
  .js #top.scene { left:72px; width:600px; gap:24px }
  #top .kicker { font-size:22px }
  #top h1 { font-size:${h1}px; line-height:1.4 }
  #top::after { content:"corewise.me"; font-size:26px; font-weight:700; color:var(--muted) }
` });
await page.waitForTimeout(300);
await page.screenshot({ path: join(root, 'assets', file), type: 'jpeg', quality: 88 });
console.log('og: assets/' + file);
}
await browser.close();
server.close();
