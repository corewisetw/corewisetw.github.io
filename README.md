# 芯睿 CoreWise

芯睿 CoreWise 數位工作室的官方網站：一頁式入口，介紹工作室並連到各個作品。

🔗 [中文版](https://corewise.me/) ｜ [English](https://corewise.me/en/)

![網站預覽](assets/og.jpg)

## 網站內容

一頁六幕，捲動或點下方圓點切換，每一幕有自己的點陣圖形。停在哪就是哪，不會自動滑到下一幕。

| 場景 | 網址後綴 | 圖形 |
|---|---|---|
| 首頁 | `#top` | 點的隧道 |
| 盧恩占卜 | `#products` | 盧恩牌卡 |
| 店家合作 | `#dashun` | 咖啡杯與飄進來的訂單 |
| 理念 | `#about` | 芯、睿、心三角 |
| 合作洽談 | `#contact` | 點拼成的大字 |
| 分享與聯絡 | `#share` | QR 與漩渦 |

## 功能

- **轉場**：滑動時目前畫面收成彗星、黑幕淡入下一幕，銀河流由上往下流進彗星（停下就淡掉）；轉入後點像螢火一樣匯集成圖形。
- **中英雙語**：`/` 與 `/en/`，切換語言時停在同一幕。
- **游標效果**：流星尾巴、三角網格、聚光；手機跟著手指，不影響捲頁。
- **各種螢幕**：電腦左右並排，手機與直式平板圖上文下。
- **載入保護**：啟動前顯示載入動畫；啟動失敗自動重新整理一次，仍失敗或沒開 JavaScript 時顯示直排版面，內容照樣看得到。
- **減少動態效果**：系統開啟時，不播開場、動畫與游標效果。

## 作品

| 作品 | 說明 | 網址 |
|---|---|---|
| 盧恩占卜 Rune | 沉浸式北歐盧恩符文占卜（repo：[rune-ai](https://github.com/corewisetw/rune-ai)） | https://rune-ai.corewise.me/ |
| cama café 左營大順店 | 店家合作：SEO 行銷與接單系統 | https://dashun.corewise.me/ |

## 技術

純 HTML、CSS、原生 JavaScript（Canvas 2D），沒有框架、沒有建置步驟，程式本身不載第三方資源。由 GitHub Pages 部署，網域經 Cloudflare。

## 本機開發

預覽：

```bash
python3 -m http.server 8080
# 開 http://localhost:8080
```

自檢需要 Node 18 以上與 Playwright：

```bash
npm i -D playwright
npx playwright install chromium

node checks/run-local.mjs              # 介面 + 效能，中英兩版
node checks/run-local.mjs ui-smoke     # 只跑介面
```

## 修改內容

| 想改什麼 | 改哪裡 |
|---|---|
| 中文文案、作品連結 | `index.html` |
| 英文文案 | `scripts/i18n/en.mjs`（頁面）、`js/config.js`（畫布與提示文字） |
| 顏色 | `css/tokens.css` |
| 開場、轉場與成像時間 | `js/config.js`（`INTRO`、`WARP_MS`、`FORM_MS`） |

改完依序執行：

```bash
node scripts/fonts.mjs      # 改過文字才需要：重做字型子集（需連網）
node scripts/og.mjs         # 改過首頁標題或風格才需要：重做分享預覽圖
node scripts/stamp.mjs      # 一定要跑：更新資源版本號、產生英文版
node checks/run-local.mjs   # 全部通過才提交
```

`en/index.html` 是自動產生的，不要手改。

## 部署

合併到 `main` 後，GitHub Pages 會自動發布。發布後最多約 10 分鐘，看到的可能還是舊版。

## 專案結構

```
index.html        中文版（唯一版型）
en/               英文版（自動產生）
css/              tokens → base → layout → components
js/               一個 class 一個檔，app.js 組裝
assets/           字型子集、QR、分享預覽圖
scripts/          字型、預覽圖、版本號與英文版產生
checks/           介面與效能自檢
docs/             設計與架構文件
```

## 文件

- [設計規範](docs/DESIGN.md)：配色、版面間距、轉場、載入與游標效果
- [程式架構](docs/ARCHITECTURE.md)：分層、各 class 的職責、部署與網域
- [協作守則](AGENTS.md)：修改流程與自檢清單
