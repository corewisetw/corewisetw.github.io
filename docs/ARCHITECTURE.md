# ARCHITECTURE.md — 程式架構(CSS / JS 的 OOP 與分層)

> 給新同事 / 新 AI:**找東西、加功能前先讀這份**。純靜態、**無建置、無相依**(除了 QR 的 CDN 小函式庫)。
> 規範對齊 rune-divination 的 `css/components/*`、`js/services/*` 做法:一支檔案一個職責。

## 1. 目錄地圖

```
index.html            只放標記(HTML),沒有內嵌 CSS / JS
css/
  tokens.css          設計變數(顏色/圓角/尺寸/緩動;四個主題)—— 唯一來源
  base.css            reset、body、捲軸、連結、.wrap、背景光暈
  layout.css          導覽、hero、section、格線、CTA、分享區、footer、RWD 斷點
  components.css      可重用元件:按鈕、卡片、徽章、soc、QR、Toast、漣漪、reveal、主題選單
  a11y.css            無障礙主題的非顏色規則(大字、底線、關動態、粗 focus);最後載入
js/
  config.js           全站設定(網址、文案、預設封面)
  Toast.js            class Toast
  ScrollReveal.js     class ScrollReveal
  RippleEffect.js     class RippleEffect
  MobileNav.js        class MobileNav
  ThemeManager.js     class ThemeManager(四主題下拉 + 記住 + 鍵盤)
  ShareManager.js     class ShareManager(QR + 分享 + 複製)
  ProductCover.js     class ProductCover(封面 + fallback)
  PlaceholderGuard.js class PlaceholderGuard(href="#" 守門)
  app.js              組裝入口:new 各 class 並 init()
assets/cover-default.svg   固定封面
checks/ui-smoke.mjs        E2E / UIUX 自檢
docs/                      DESIGN.md、ARCHITECTURE.md
```

## 2. CSS 分層與載入順序

`tokens → base → layout → components → a11y`(`index.html` 已按此順序引入,**不要調換**)。

| 層 | 放什麼 | 判斷法 |
|---|---|---|
| tokens | 只有 `:root` 變數 | 要改「值」 |
| base | 元素選擇器、全域 | 每頁都要、不屬於任何元件 |
| layout | 區塊專屬位置/排版、RWD | 「這個區塊怎麼擺」 |
| components | 可重複使用的外觀 | 「這個東西長怎樣」,可在別處再用 |

命名:BEM-ish 的扁平 class(`.pcard` / `.pcard.live` / `.btn-primary`),不寫過深的選擇器鏈。
**不要在 CSS 寫死色碼**,一律 `var(--token)`(例外:SVG 內部漸層)。

## 3. JS 的 OOP 設計

**原則:一個 class 只做一件事(單一職責);依賴由外部傳入(建構子注入);由 `app.js` 組裝。**
採「傳統 script + 全域命名空間 `CW`」,所以直接雙擊 `index.html` 也能跑,不需要 server / bundler。

```
app.js(組裝)
  ├─ Toast            顯示訊息            ← 被 ShareManager / PlaceholderGuard 注入使用
  ├─ ThemeManager     護眼/深色切換        (依賴 Toast;只改 data-theme,色碼全在 tokens.css)
  ├─ MobileNav        漢堡選單開合
  ├─ ScrollReveal     捲動進場
  ├─ RippleEffect     點擊漣漪
  ├─ ProductCover     產品封面 + fallback
  ├─ PlaceholderGuard 佔位連結 → toast        (依賴 Toast)
  └─ ShareManager     QR / 分享 / 複製        (依賴 Toast;用全域 QRCode)
```

每個 class 的慣例:
- `constructor(依賴/選項)`:只存參數,**不碰 DOM 副作用**。
- `init()`:綁事件、渲染,**回傳 `this`** 方便串接。
- 私有方法用底線前綴(`_apply`)。
- 檔頭註解寫清楚:職責、需要的 HTML、用法。
- 不使用 inline `onclick`;按鈕用 `data-action="…"`,由 class 綁定。

### 新增一個功能(SOP)
1. 在 `js/` 新增 `Xxx.js`,寫 `CW.Xxx = class Xxx {…}`(照上面慣例)。
2. `index.html` 底部 `<script src="js/Xxx.js">` 加在 `app.js` **之前**。
3. `app.js` 裡 `new CW.Xxx(...).init()`。
4. 設定值放 `js/config.js`,不要寫死在 class 裡。
5. 在 `checks/ui-smoke.mjs` 加一條斷言,跑到全綠再 commit(見 `AGENTS.md`)。

## 4. 常見修改對照

| 我想… | 改這裡 |
|---|---|
| 換主色 / 圓角 / 護眼或深色色票 | `css/tokens.css`(兩個主題區塊各一份) |
| 新增/調整主題 | tokens.css 加一個 `:root[data-theme="xxx"]` 區塊(**全部 token 都要給**)、ThemeManager.THEMES、index.html 選單與 head 防閃爍、smoke K/O 的主題清單 |
| 換預設主題 | `js/config.js` → `DEFAULT_THEME`(並同步 index.html `<head>` 的 inline 預設值) |
| 換站台網址(QR/分享) | `js/config.js` → `SITE_URL` |
| 換預設封面 | 換 `assets/cover-default.svg` |
| 新增產品 | 複製 `index.html` 的 `.pcard`,改字;有封面圖加 `data-cover` |
| 換 IG / 產品連結 | 把對應 `href="#"` 改成真網址(PlaceholderGuard 自動放行) |
| 改聯絡信箱 | `index.html` 內所有 `mailto:`(smoke J1 會驗) |
| 新增 RWD 規則 | `css/layout.css` 最底部的 860 / 640 斷點內 |

## 5. 部署與網域
- 推 `main` 即由 GitHub Pages 發布(`.nojekyll` 已關閉 Jekyll 處理)。
- 目前網址:https://corewise.me/(自訂網域已啟用;`CNAME` 檔由 GitHub 管理,請勿刪除)
- DNS 在 Cloudflare:根網域 4 筆 A(`185.199.108–111.153`)目前是**橘雲(Proxied)**,`www` CNAME → `corewisetw.github.io` 維持灰雲。橘雲是為了讓 Cloudflare 重新導向規則能對 `corewise.me` 生效(見下);SSL/TLS 模式必須是**完整**(Flexible 會造成重新導向迴圈)。已知取捨:GitHub Pages 憑證自動續約要經過 Cloudflare,理論上可能失敗;完整模式不嚴格驗證來源憑證,所以即使過期站也不會壞,但要留意。
- Cloudflare 的**「電子郵件地址遮蔽」已關閉**(`corewise.me` zone → 網路安全 → 設定)。開著會把頁面 `mailto:` 改寫成 `/cdn-cgi/l/email-protection#…` 並注入 JS,沒開 JS 的人看到 `[email protected]`,smoke J1 也會失敗。橘雲狀態下請維持關閉。
- **盧恩占卜已搬到獨立子網域**:`https://rune-ai.corewise.me/`(repo `corewisetw/rune-ai`,Cloudflare Pages 部署)。舊的子路徑版 `corewise.me/rune/`(repo `corewisetw/rune`)已下線,由 Cloudflare 重新導向規則 `rune v1 to rune-ai (301)` 處理:`https://corewise.me/rune/*` → `https://rune-ai.corewise.me/${1}`(保留路徑與參數)。站內產品卡與頁尾直接連新網址,不再連舊網址。新增產品建議也用獨立子網域(DNS 加一筆橘雲 CNAME → Pages),產品卡 `href` 指過去。
- 站台網址只在 `js/config.js` 的 `SITE_URL`(QR / 分享 / 複製)與 index.html 的官方網站連結;換網域時一併改。

## 6. 效能設計(已落實,改動時請維持)

| 項目 | 做法 | 為什麼 |
|---|---|---|
| 腳本載入 | 所有 `<script src>` 皆 `defer`(維持順序、不阻塞解析) | 首屏不被 JS 卡住(同步阻塞腳本 11 → 0) |
| QR 函式庫 | `ShareManager` 動態載入:分享區離視窗 400px 內,或載入後 3 秒(先到者) | 首屏少一個第三方請求;3 秒保底因為背景分頁不觸發 IntersectionObserver |
| 背景光暈 | `radial-gradient` 漸層到透明,**不用 `filter:blur`** | 全螢幕固定元素的即時模糊很吃 GPU;視覺幾乎相同 |
| 動畫 | 只用 `transform` / `opacity`;`will-change` 只給光暈 | 停在 Composite 層,不觸發 Reflow |
| 字型 | Noto Sans TC 400/700/900 + Sora 700/800,`display=swap`、`preconnect` | 少載用不到的字重 |
| 無障礙動態 | 尊重 `prefers-reduced-motion` | 同時降低動畫負擔 |
| 快取一致性 | `scripts/stamp.mjs` 在 css/js 網址加內容雜湊 `?v=` | Pages 逐檔快取 10 分鐘,避免新 HTML 配舊 JS |

量測:`checks/perf-check.mjs`(LCP / CLS / Long Task / FPS / 請求數 / 阻塞腳本)。
