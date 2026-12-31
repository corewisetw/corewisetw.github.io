// 為資源網址加上「內容雜湊版本號」(?v=xxxxxxxx),解決 CDN / 瀏覽器快取造成新舊版錯位。
// 為什麼:GitHub Pages 對每個檔案各自快取 10 分鐘,新 index.html 可能配到舊的 .js/.css/.svg。
// 內容一變 → 版本號一變 → 網址就是新的 → 一定抓新檔。沒變則版本號不變,可持續吃快取。
// 處理三層(順序很重要,因為上層的雜湊包含下層寫入的版本號):
//   1) css/*.css 內引用的 url("../assets/..")
//   2) index.html 內的 assets/ 網址
//   3) index.html 內的 css/ js/ 網址(此時 css 內容已含最新版本號)
// 跑法:node scripts/stamp.mjs   (改過 css/ js/ assets/ 之後、commit 之前;AGENTS.md 流程第 2 步)
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const hash = f => createHash('sha1').update(readFileSync(f)).digest('hex').slice(0, 8);
let changed = 0;

function rewrite(file, regex, build) {
  const src = readFileSync(file, 'utf8');
  const out = src.replace(regex, (...m) => { const r = build(...m); if (r !== m[0]) changed++; return r; });
  if (out !== src) writeFileSync(file, out);
}

// 1) css 內引用的 assets(字型、圖片)
const cssDir = join(root, 'css');
for (const f of readdirSync(cssDir).filter(n => n.endsWith('.css'))) {
  rewrite(join(cssDir, f), /url\("((?:\.\.\/)?)(assets\/[^"?]+)(?:\?v=[0-9a-f]+)?"\)/g,
    (m, up, path) => `url("${up}${path}?v=${hash(join(root, path))}")`);
}

// 2) index.html 的 assets/(QR、字型 preload;網址要跟 css 裡的一模一樣才吃得到 preload)
const index = join(root, 'index.html');
rewrite(index, /(href|src)="(assets\/[^"?]+)(?:\?v=[0-9a-f]+)?"/g,
  (m, attr, path) => `${attr}="${path}?v=${hash(join(root, path))}"`);

// 2b) 分享預覽圖(og:image 要用完整網址)
rewrite(index, /content="(https:\/\/corewise\.me\/)(assets\/[^"?]+)(?:\?v=[0-9a-f]+)?"/g,
  (m, origin, path) => `content="${origin}${path}?v=${hash(join(root, path))}"`);

// 3) index.html 的 css/ js/
rewrite(index, /(href|src)="((?:css|js)\/[^"?]+)(?:\?v=[0-9a-f]+)?"/g,
  (m, attr, path) => `${attr}="${path}?v=${hash(join(root, path))}"`);

console.log(`stamp: ${changed} 個資源網址已更新版本號`);
