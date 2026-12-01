// 為 index.html 內的 css/ js/ 資源網址加上內容雜湊版本號(?v=xxxxxxxx)。
// 為什麼:GitHub Pages 對每個檔案各自快取 10 分鐘,新 index.html 可能配到舊的 .js/.css(版本錯位)。
// 內容一變 → 版本號一變 → 網址就是新的 → 一定抓新檔。沒變則版本號不變,可持續吃快取。
// 跑法:node scripts/stamp.mjs   (改完 css/ 或 js/ 之後、commit 之前;AGENTS.md 流程第 2 步)
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const walk = d => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const hash = f => createHash('sha1').update(readFileSync(f)).digest('hex').slice(0, 8);

const file = join(root, 'index.html');
let html = readFileSync(file, 'utf8');
let changed = 0;
html = html.replace(/(href|src)="((?:css|js)\/[^"?]+)(?:\?v=[0-9a-f]+)?"/g, (m, attr, path) => {
  const v = hash(join(root, path));
  const next = `${attr}="${path}?v=${v}"`;
  if (next !== m) changed++;
  return next;
});
writeFileSync(file, html);
console.log(`stamp: ${changed} 個資源網址已更新版本號`);
