# AGENTS.md — 芯睿 CoreWise 官網協作守則

> **給所有 AI / session 的一句話規則：改完程式碼，一定要自己開瀏覽器做 E2E / UIUX 自檢，全綠才算「完成」。不要讓使用者幫你抓跑版、死連結、按鈕不一致。**

## 📚 先讀這兩份再動手
- [`docs/DESIGN.md`](docs/DESIGN.md) — 配色、按鈕、卡片、固定封面、動態規範
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — CSS 分層、JS 的 OOP class、怎麼新增功能

這是純靜態單頁網站（`index.html` 只放標記，CSS 在 `css/`、JS class 在 `js/`，無建置），部署在 GitHub Pages：
- Repo：`corewisetw/corewisetw.github.io`，推 `main` 根目錄即自動發布。
- 線上：https://corewise.me/（`corewisetw.github.io`、`www`、`http` 都會自動導向這裡；DNS 在 Cloudflare，根網域 4 筆 A 目前是**橘雲（Proxied）**、SSL/TLS 模式 **完整**，用來把舊的 `corewise.me/rune/*` 301 轉到盧恩占卜新站；`www` 仍是灰雲。詳見 `docs/ARCHITECTURE.md` §5）

---

## 🔗 產品站點
| 產品 | Repo | 網址 |
|---|---|---|
| 芯睿官網（本 repo） | `corewisetw/corewisetw.github.io` | https://corewise.me/ |
| 盧恩占卜 | `corewisetw/rune-ai` | https://rune-ai.corewise.me/ （舊 `corewise.me/rune/` 已 301 轉過去） |

子路徑產品是各自獨立的 repo + Pages；改產品不在本 repo。官網只放產品卡連結。

---

## 🚦 強制工作流（每次改動都走這五步，不准跳）

```
1. 改程式（標記 `index.html` / 樣式 `css/` / 行為 `js/`，依 ARCHITECTURE 分層）
2. **`node scripts/stamp.mjs`**（改過 css/ js/ **或 assets/ 圖片**就要跑：更新資源網址版本號，避免 CDN 快取造成新舊版錯位）→ commit（Conventional Commits，一次一事）
3. git push origin main          ← 觸發 Pages 重建
4. 等 Pages 建好 → 開瀏覽器跑自檢（下方）
5. 自檢全綠才回報「完成」；有紅 → 修 → 回到第 1 步
```

**跳過第 4 步 = 交半成品。** 這份守則存在的唯一理由，就是以前常常是使用者先看到 bug。

---

## ✅ E2E / UIUX 自檢清單（第 4 步要全過）

### 自動化（優先）：跑冒煙腳本
```bash
# 有常駐 BrowserPool（:9302）的環境：
node pool-run.mjs checks/ui-smoke.mjs
# 期望輸出： {"pass":true,"summary":"NN/NN passed", ...}
```
`checks/ui-smoke.mjs` 會自動驗這些（pass=false 就是要修）：

| 代號 | 驗什麼 | 為何重要 |
|---|---|---|
| A | 無 JS 錯誤、標題正確 | 基本健康 |
| B | 375 / 768 / 1280 三寬度**無橫向溢出** | 跑版 |
| C | 每個 `a`/`button` **可點 + 目標有效**（錨點存在、按鈕有行為） | 死連結 / 點不到 |
| D | `<button>` **沒有外洩瀏覽器預設樣式**（灰底 / outset 外框） | 按鈕不一致、文字看不見 |
| E | 佔位連結 `href="#"` 點了**不跳頁頂**、有 toast 回饋 | 「每個按鈕都要可以點」 |
| F | QR code canvas 有渲染 | 分享功能 |
| G | 分享 / 複製 函式存在 | 分享功能 |
| H | 手機漢堡選單可展開、連結可見 | 行動版導覽 |
| I | 每張產品卡都有封面（沒封面就是固定封面） | 封面不留白 |
| J | 所有 mailto 都是 corewise999@corewise.me | 聯絡資訊一致 |
| K | 四主題:文字對比 ≥ 4.5（a11y ≥ 7）、背景層級亮度可辨（灰階） | 護眼/亮/暗/無障礙都可讀 |
| L | 主題下拉：預設護眼、四主題可切換並記住、Esc 關閉 | 主題功能 |
| M | a11y 主題：無裝飾、連結底線、字 ≥18px、無轉場 | 無障礙 |
| N | 盧恩占卜連到 https://rune-ai.corewise.me/ | 產品連結 |
| O | 四主題 × 375px：無溢出、品牌名不折行 | 跑版 |

> standalone 版（沒有 BrowserPool 時）：在本 repo `npm i -D playwright`，另寫一支 `node` 入口
> `import { chromium } from 'playwright'` → `const b = await chromium.launch(); const p = await b.newPage();`
> 把 `checks/ui-smoke.mjs` 匯出的 `async (page)=>{}` 丟進去跑即可。腳本本身不綁 pool。

### 效能自檢（每次改完也要跑）
```bash
node pool-run.mjs checks/perf-check.mjs
# 期望： {"pass":true,"summary":"效能達標", ...metrics}
```
紅線：Long Task < 100ms、CLS < 0.1、LCP < 2500ms、FPS ≥ 40、**同步阻塞腳本 = 0**（新增 `<script src>` 一律加 `defer`）。超標就修，不准說完成。

### 人工補看（截圖）：自動化測不到的「美感 / 一致性」
開 https://corewise.me/ ，桌面 + 手機各掃一遍：
- [ ] 按鈕風格一致（主要=漸層、次要=玻璃感；**沒有突兀外框、沒有看不見的文字**）。
- [ ] 間距、對齊、視覺層級順眼；hover / :active / 點擊漣漪都有反應。
- [ ] 文案正確、沒有佔位殘留（除非刻意保留並有 toast）。
- [ ] QR 掃得出來、分享/複製有 toast。
- [ ] 捲軸樣式在、滑順。

> ⚠️ 截圖提醒：剛 `goto` 後 reveal 淡入動畫未完成，**先 `waitForTimeout(1500)` 再截**，否則會拍到空白/半透明，誤判成 bug。

---

## 🧩 常見坑（踩過的，別再踩）

- **封面/圖片設計：卡片上的符號在封面正中央，所以封面圖本身中央要留空，不要再畫置中圖形**（曾疊成兩層六角形）。
- **改了 `css/`、`js/` 或 `assets/` 一定要跑 `node scripts/stamp.mjs`**：Pages 對每個檔案各自快取 10 分鐘，不加版本號會出現「新 HTML + 舊 JS」的錯位（曾讓 QR 變空白）。
- **自檢看到「舊版」≠ 沒部署**：Pages CDN 快取最長 10 分鐘，BrowserPool 瀏覽器自己也會吃快取（`deliveryType:"cache"`）。檢查腳本已用 `?cb=時間戳` 繞過；手動驗證時也請加 query 或強制重新整理，別因為看到舊頁面就誤判部署失敗。

- **`<button>` 當按鈕用一定要重置預設**：`.btn` 已有 `border:0;background:none;font-family:inherit;appearance:none`。新增任何 `<button>` 樣式，先確認沒有灰底 `rgb(240,240,240)` 與 `outset` 外框。
- **動畫用漸進增強**：`.reveal` 只在 `html.js` 時隱藏；JS 沒載入也要能看到內容。
- **佔位連結**用 `href="#"`，由頁尾 JS 統一攔截跳 toast，不要讓它死跳頁頂。
- 新增產品：複製產品區 `.pcard` 卡片，改 emoji / 標題 / 說明 / `href` / 徽章；有封面圖加 `data-cover`，沒有就自動用固定封面。
- **顏色一律用 `var(--token)`，不要寫死色碼**（否則護眼/深色切換會漏掉那一塊）；新增顏色先進 `css/tokens.css` 的**四個主題**，再跑自檢 K / O。
- **效能守則**：腳本一律 `defer`；第三方函式庫要「用到才載入」（見 ShareManager 的 QR）；不要在全螢幕固定元素上用 `filter:blur`/大面積即時濾鏡；動畫只用 `transform`/`opacity`；字型只載用到的字重。
- **不要寫 inline `onclick` / 內嵌 `<style>`**：行為放 `js/` class、樣式放 `css/`。

---

## 📦 Commit / 部署

- Conventional Commits：`<type>(<scope>): <描述>`（feat / fix / style / content / docs / chore…），一次一事。
- commit 訊息**不要**加 `Co-Authored-By`。
- 推 `main` 就是上線；等 Pages build 完成再驗（可用 `gh api repos/corewisetw/corewisetw.github.io/pages/builds/latest -q .status` 看是否 `built`）。

---
**維護**：芯睿 CoreWise ・ dogr2487@gmail.com
