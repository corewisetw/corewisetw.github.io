# ARCHITECTURE.md — 程式架構(CSS / JS 的 OOP 與分層)

> 給新同事 / 新 AI:**找東西、加功能前先讀這份**。純靜態、**無建置、無相依、無第三方請求**。

## 1. 目錄地圖

```
index.html            中文版,唯一版型;<head> 有一小段決定版面的 inline script
en/index.html         英文版,scripts/stamp.mjs 產生(不要手改)
css/
  tokens.css          顏色(唯一來源,畫布也讀這裡)
  base.css            自家字型、reset、focus
  layout.css          導覽、場景位置、直排備援版面、RWD 斷點
  components.css      按鈕、文字、數據、清單、章節點
js/
  config.js           網址、文案、時間、效能上限
  Painter.js          class Painter(畫布筆刷)+ CW.math
  Sky.js              class Sky(星塵、拖影)
  Comet.js            class Comet(彗星)
  SceneArt.js         class SceneArt(各場景的點點圖形)
  Words.js            class Words(點拼成的「有想法,想一起做?」)
  Pointer.js          class Pointer:游標 / 手指效果(流星尾巴、三角網格、聚光)
  Stage.js            class Stage(畫一幀:靜止 / 轉場 / 開場)
  Layout.js           class Layout(依視窗算位置與字級縮放)
  SceneUI.js          class SceneUI(文字場景、QR、章節點的顯示)
  Director.js         class Director(時間軸:開場、捲動、跳場景、縮放)
  CopyLink.js         class CopyLink(複製連結)
  app.js              組裝入口
assets/fonts/         字型子集 + charset.txt(scripts/fonts.mjs 產生)
assets/qr.png         https://corewise.me/ 的 QR
checks/               ui-smoke.mjs、perf-check.mjs、run-local.mjs
assets/og.jpg         社群分享預覽圖(scripts/og.mjs 產生)
scripts/              fonts.mjs、og.mjs、stamp.mjs、i18n/en.mjs
```

## 2. CSS 分層與載入順序

`tokens → base → layout → components`(不要調換)。**不要寫死色碼**,一律 `var(--token)`。

兩套版面:沒有 `.js` 是一般直排頁;`html.js` 是固定畫布 + 固定場景。
`<head>` 的 script 加上 `.js`(要播開場再加 `.loading`);`CW.ready` 之前顯示 `#loader`;`window.load` 時還沒啟動成功就重新整理一次,仍失敗(或 15 秒都沒啟動)才拿掉 class 退回直排頁。

## 3. JS 的 OOP 設計

**一個 class 只做一件事;依賴由建構子傳入;由 `app.js` 組裝。** 傳統 `<script defer>` + 全域命名空間 `CW`。

```
app.js
  └─ Director ── Layout
      ├─ Stage ── Painter / Sky / Comet / SceneArt ── Words
      └─ SceneUI
  CopyLink
```

互動元素用 `data-go="場景 id"` 或 `data-action="…"`,由 class 綁定;導覽用 `<a href="#id">`,沒 JS 也能跳。

## 4. 常見修改對照

| 我想… | 改這裡 |
|---|---|
| 換顏色 | `css/tokens.css` |
| 改文案 | `index.html` → `node scripts/fonts.mjs` → `node scripts/stamp.mjs` |
| 換產品 / 連結 | `index.html` 的 `#products`、`#dashun` |
| 開場、轉場時間 | `js/config.js` → `INTRO` / `WARP_MS` |
| 改聯絡信箱 | `index.html` 內所有 `mailto:` 與顯示文字(smoke J1 會驗) |
| 新增作品場景 | index.html 加 `.scene`(`.l`/`.r`、`data-art`、`data-bg`、`data-accent`;要圖放大當背景加 `data-backdrop`);同步 `config.SCENE_NAMES`、翻譯表、smoke 的 `IDS`;要新圖形才改 `SceneArt`(含 `BOX` 邊界) |
| 改英文版文字 | `scripts/i18n/en.mjs`(HTML)、`js/config.js` 的 `CW.TEXT.en`(JS);`en/index.html` 是自動產生的 |

## 5. 部署與網域
- 推 `main` 即由 GitHub Pages 發布(`.nojekyll` 已關閉 Jekyll 處理)。
- 目前網址:https://corewise.me/(自訂網域已啟用;`CNAME` 檔由 GitHub 管理,請勿刪除)
- DNS 在 Cloudflare:根網域 4 筆 A(`185.199.108–111.153`)目前是**橘雲(Proxied)**,`www` CNAME → `corewisetw.github.io` 維持灰雲。橘雲是為了讓 Cloudflare 重新導向規則能對 `corewise.me` 生效(見下);SSL/TLS 模式必須是**完整**(Flexible 會造成重新導向迴圈)。已知取捨:GitHub Pages 憑證自動續約要經過 Cloudflare,理論上可能失敗;完整模式不嚴格驗證來源憑證,所以即使過期站也不會壞,但要留意。
- Cloudflare 的「電子郵件地址遮蔽」會把 `mailto:` 改寫成 `/cdn-cgi/l/email-protection#…`,沒開 JS 的人看到 `[email protected]`。index.html 裡的信箱一律包在 `<!--email_off-->…<!--/email_off-->`,不管後台開關都不會被改寫(smoke J2 測線上站時會驗)。
- **盧恩占卜已搬到獨立子網域**:`https://rune-ai.corewise.me/`(repo `corewisetw/rune-ai`,Cloudflare Pages 部署)。舊的子路徑版 `corewise.me/rune/`(repo `corewisetw/rune`)已下線,由 Cloudflare 重新導向規則 `rune v1 to rune-ai (301)` 處理:`https://corewise.me/rune/*` → `https://rune-ai.corewise.me/${1}`(保留路徑與參數)。站內直接連新網址,不再連舊網址。新增產品建議也用獨立子網域(DNS 加一筆橘雲 CNAME → Pages),產品場景的 `href` 指過去。
- 換網域時改:`js/config.js` 的 `SITE_URL`、index.html 分享場景顯示的網址、重做 `assets/qr.png`。

## 6. 效能設計(改動時請維持)

| 項目 | 做法 |
|---|---|
| 字型 | 自家子集一個可變字重檔 + preload;不載 Google Fonts 樣式表 |
| 腳本 | 全部 `defer`;QR 是靜態 PNG,不載函式庫 |
| 開場 | 文字在展開途中就淡入,不等動畫結束(LCP) |
| 靜止畫面 | 重畫降到 30fps(`IDLE_FPS`);背景分頁自然暫停 |
| 解析度 | 倍率 ≤ 2 且總像素 ≤ 450 萬;連續掉幀再往下降 |
| DOM | 版面只在視窗改變時計算;動畫迴圈只寫有變的值 |
| 無障礙動態 | `prefers-reduced-motion`:不播開場、不跑動畫迴圈 |
| 快取一致性 | `scripts/stamp.mjs` 加內容雜湊 `?v=` |

量測:`checks/perf-check.mjs`(LCP / CLS / Long Task / FPS / 傳輸量 / 阻塞腳本)。
