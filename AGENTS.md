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
| 店家合作：cama café 左營大順店 | — | https://dashun.corewise.me/ |
| 芯睿官網（本 repo） | `corewisetw/corewisetw.github.io` | https://corewise.me/ |
| 盧恩占卜 | `corewisetw/rune-ai` | https://rune-ai.corewise.me/ （舊 `corewise.me/rune/` 已 301 轉過去） |

子路徑產品是各自獨立的 repo + Pages；改產品不在本 repo。官網只放產品卡連結。

---

## 🚦 強制工作流（每次改動都走這五步，不准跳）

```
1. 改程式（標記 `index.html` / 樣式 `css/` / 行為 `js/`，依 ARCHITECTURE 分層）
2. 改過文案先跑 `node scripts/fonts.mjs`（重做字型子集），再跑 **`node scripts/stamp.mjs`**（改過 css/ js/ assets/ 就要跑：更新資源網址版本號，避免 CDN 快取造成新舊版錯位）→ `node checks/run-local.mjs` 本機全綠 → commit（Conventional Commits，一次一事）
3. git push origin main          ← 觸發 Pages 重建
4. 等 Pages 建好 → 開瀏覽器跑自檢（下方）
5. 自檢全綠才回報「完成」；有紅 → 修 → 回到第 1 步
```

**跳過第 4 步 = 交半成品。** 這份守則存在的唯一理由，就是以前常常是使用者先看到 bug。

---

## ✅ E2E / UIUX 自檢清單（第 4 步要全過）

### 自動化（優先）：跑冒煙腳本
```bash
node checks/run-local.mjs ui-smoke          # 推之前,測本機(需要 npm i -D playwright)
node pool-run.mjs checks/ui-smoke.mjs       # 有常駐 BrowserPool(:9302)時,測線上站
# 期望： {"pass":true,"summary":"NN/NN passed", ...}
```
`checks/ui-smoke.mjs` 會自動驗這些（pass=false 就是要修）：

| 代號 | 驗什麼 | 為何重要 |
|---|---|---|
| A | 無 JS 錯誤、無 4xx 資源、標題正確 | 基本健康 |
| B | 六種視窗 × 各場景：文字不壓導覽 / 章節點 / QR、無橫向溢出 | 固定版面最容易跑版 |
| C / D | 連結目標有效、按鈕有行為、沒有瀏覽器預設樣式外洩 | 死連結 / 按鈕不一致 |
| E / M | 開場會自己跑完、可略過；「減少動態」時不播 | 不能卡住使用者 |
| F / G | 分享場景的 QR 有顯示、複製連結有回饋 | 分享功能 |
| H | 導覽、章節點、滾輪都能換場景 | 導覽功能 |
| J / N | 信箱一致、盧恩占卜與店家作品連結正確 | 聯絡與產品連結 |
| R | 語言切換、hreflang（中文與 /en/ 兩版都跑全套） | 多語系 |
| U | 載入動畫、載入失敗自動重試、畫面大小為 0 也能啟動 | 不能掉到備援版面 |
| T | 游標效果會出現、離開後淡出、減少動態時關閉 | 互動 |
| S | 間距規範：實際量圖形與文字的距離（見 `docs/DESIGN.md`） | 畫面要平衡、不擁擠 |
| K | 文字對比 ≥ 4.5（含各場景底色） | 可讀性 |
| L | `#products` `#about` `#contact` 直達 | 舊連結不能壞 |
| O | `og:image` 存在且 1200×630 | 分享到社群要有預覽圖 |
| P | 字型子集沒有缺字 | 漏跑 `fonts.mjs` |
| Q | 無 JS / JS 載入失敗時內容照樣看得到 | 漸進增強 |

### 效能自檢（每次改完也要跑）
```bash
node checks/run-local.mjs perf-check         # 或 node pool-run.mjs checks/perf-check.mjs
# 期望： {"pass":true,"summary":"效能達標", ...metrics}
```
紅線：Long Task < 100ms、CLS < 0.1、LCP < 2500ms、FPS ≥ 40、**同步阻塞腳本 = 0**（新增 `<script src>` 一律加 `defer`）。超標就修，不准說完成。

### 人工補看（截圖）：自動化測不到的「美感 / 一致性」
開 https://corewise.me/ ，桌面 + 手機各掃一遍：
- [ ] 按鈕風格一致（主要=漸層、次要=暗底細框；**沒有突兀外框、沒有看不見的文字**）。
- [ ] 間距、對齊、視覺層級順眼；鍵盤 focus 看得見。
- [ ] 文案正確、沒有佔位殘留。
- [ ] QR 掃得出來、複製連結有回饋文字。
- [ ] 捲動換場景滑順，彗星轉場沒有閃爍。

> ⚠️ 截圖提醒：剛 `goto` 後開場動畫還在跑，**先等 4 秒再截**，否則會拍到空白/半透明，誤判成 bug。

---

## 🧩 常見坑（踩過的，別再踩）

- **改了 `css/`、`js/` 或 `assets/` 一定要跑 `node scripts/stamp.mjs`**：Pages 對每個檔案各自快取 10 分鐘，不加版本號會出現「新 HTML + 舊 JS」的錯位。
- **改了首頁標題或畫面風格要跑 `node scripts/og.mjs`** 重做分享預覽圖（再跑 `stamp.mjs`）。
- **改了任何中文或符號文案要跑 `node scripts/fonts.mjs`**：字型只含用到的字，漏跑會混到系統字型（自檢 P）。
- **自檢看到「舊版」≠ 沒部署**：Pages CDN 快取最長 10 分鐘。檢查腳本已用 `?cb=時間戳` 繞過；手動驗證時也請加 query 或強制重新整理。
- **場景是固定定位**：文字變多時 `js/Layout.js` 會縮小字級（下限 0.6），再多就會壓到章節點，改完文案看自檢 B。
- **畫布效能**：點一顆一顆畫（併成大路徑實測更慢）；光暈用貼圖，不要每顆建 gradient；動畫迴圈裡不要讀版面（offsetHeight 之類）、DOM 沒變就不寫。
- **畫布顏色也走 `css/tokens.css`**，且必須是 `#rrggbb`。
- **腳本一律 `defer`**；不要寫 inline `onclick` / 內嵌 `<style>`：行為放 `js/` class、樣式放 `css/`。
- **多語系**：中文 `index.html` 是唯一版型，`en/index.html` 由 `stamp.mjs` 產生，不要手改；改中文文案要同步 `scripts/i18n/en.mjs`。
- 新增作品：加一個 `.scene`（見 `docs/ARCHITECTURE.md` §4）。不放「即將推出」佔位。

---

## 📦 Commit / 部署

- Conventional Commits：`<type>(<scope>): <描述>`（feat / fix / style / content / docs / chore…），一次一事。
- commit 訊息**不要**加 `Co-Authored-By`。
- 推 `main` 就是上線；等 Pages build 完成再驗（可用 `gh api repos/corewisetw/corewisetw.github.io/pages/builds/latest -q .status` 看是否 `built`）。

---
**維護**：芯睿 CoreWise ・ dogr2487@gmail.com
