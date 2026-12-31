// 產生自家字型子集:只含本站用到的字,一個可變字重檔(400–900)。
// 為什麼:完整的 Noto Sans TC 樣式表有數百條 @font-face、要抓很多檔;子集只要一個小檔,且不依賴第三方 CSS。
// 跑法:node scripts/fonts.mjs   (改過任何中文 / 符號文案之後;接著跑 node scripts/stamp.mjs)
//       有 HTTPS 代理的環境:NODE_USE_ENV_PROXY=1 node scripts/fonts.mjs
// 忘了跑:缺的字會退回系統字型,checks/ui-smoke.mjs 的 P 項會抓到。
// 字型授權:Noto Sans TC,SIL Open Font License 1.1。
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'assets', 'fonts');

const stripComments = s => s.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const sources = [join(root, 'index.html'), ...['js', join('scripts', 'i18n')].flatMap(d => readdirSync(join(root, d)).map(f => join(root, d, f)))];
const chars = new Set();
for (let c = 0x20; c <= 0x7e; c++) chars.add(String.fromCharCode(c)); // 整組 ASCII
for (const f of sources) for (const c of stripComments(readFileSync(f, 'utf8'))) if (c >= ' ') chars.add(c);
const text = [...chars].sort().join('');

const api = 'https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400..900&display=swap&text=' + encodeURIComponent(text);
const ua = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const get = async url => {
  const r = await fetch(url, { headers: { 'user-agent': ua } });
  if (!r.ok) throw new Error(`${r.status} ${url.slice(0, 80)}`);
  return r;
};

const css = await (await get(api)).text();
const src = css.match(/src: url\(([^)]+)\) format\('woff2'\)/);
if (!src) throw new Error('Google Fonts 回應裡找不到 woff2');
const font = Buffer.from(await (await get(src[1])).arrayBuffer());

writeFileSync(join(out, 'noto-sans-tc-subset.woff2'), font);
writeFileSync(join(out, 'charset.txt'), text + '\n');
console.log(`fonts: ${chars.size} 個字,${(font.length / 1024).toFixed(1)} KB`);
