// 1) 為資源網址加上「內容雜湊版本號」(?v=xxxxxxxx);2) 由 index.html 產生各語言頁面。
// 為什麼要版本號:GitHub Pages 對每個檔案各自快取 10 分鐘,新 index.html 可能配到舊的 .js/.css。
// 內容一變 → 版本號一變 → 網址就是新的 → 一定抓新檔。
// 順序很重要(上層的雜湊包含下層寫入的版本號):
//   a) css/*.css 內引用的 url("../assets/..")
//   b) index.html 內的 css/ js/ assets/ 與 og:image
//   c) en/index.html = index.html 套上 scripts/i18n/en.mjs(不要手改 en/index.html)
// 跑法:node scripts/stamp.mjs   (改過 index.html / css / js / assets / 翻譯表之後、commit 之前)
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import en from './i18n/en.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const hash = path => createHash('sha1').update(readFileSync(join(root, path))).digest('hex').slice(0, 8);
let changed = 0;

function save(file, out) {
  let before = null;
  try { before = readFileSync(file, 'utf8'); } catch { /* 新檔 */ }
  if (out === before) return;
  writeFileSync(file, out);
  changed++;
}

// a) css
const cssDir = join(root, 'css');
for (const f of readdirSync(cssDir).filter(n => n.endsWith('.css'))) {
  const file = join(cssDir, f);
  save(file, readFileSync(file, 'utf8').replace(/url\("((?:\.\.\/)?)(assets\/[^"?]+)(?:\?v=[0-9a-f]+)?"\)/g,
    (m, up, path) => `url("${up}${path}?v=${hash(path)}")`));
}

// b) html
const stampHtml = html => html
  .replace(/(href|src)="((?:\.\.\/)?)((?:css|js|assets)\/[^"?]+)(?:\?v=[0-9a-f]+)?"/g,
    (m, attr, up, path) => `${attr}="${up}${path}?v=${hash(path)}"`)
  .replace(/content="(https:\/\/corewise\.me\/)(assets\/[^"?]+)(?:\?v=[0-9a-f]+)?"/g,
    (m, origin, path) => `content="${origin}${path}?v=${hash(path)}"`);
const index = join(root, 'index.html');
const zh = stampHtml(readFileSync(index, 'utf8'));
save(index, zh);

// c) 語言頁
function translate(source, pairs, keep) {
  let out = source.replace(/\?v=[0-9a-f]+/g, '');
  for (const [from, to] of pairs) {
    if (!out.includes(from)) throw new Error(`翻譯表對不到:${from}`);
    out = out.replaceAll(from, () => to);
  }
  const visible = out.replace(/<!--[\s\S]*?-->/g, '').replace(/<script>[\s\S]*?<\/script>/g, '');
  const left = [...new Set(visible.match(/[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/g) || [])].filter(c => !keep.includes(c));
  if (left.length) throw new Error(`還有沒翻譯的字:${left.join('')}`);
  return out.replace(/(href|src)="((?:css|js|assets)\/)/g, '$1="../$2');
}
mkdirSync(join(root, 'en'), { recursive: true });
/* 保留:品牌字(芯睿、心)與切回中文的「中文」 */
save(join(root, 'en', 'index.html'), stampHtml(translate(zh, en, '芯睿心中文'))
  .replace('<head>', '<head>\n<!-- 自動產生,請勿手改:改 index.html 或 scripts/i18n/en.mjs 後跑 node scripts/stamp.mjs -->'));

console.log(`stamp: ${changed} 個檔案已更新`);
