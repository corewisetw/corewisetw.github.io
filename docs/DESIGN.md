# DESIGN.md — 芯睿 CoreWise UIUX 設計規範

> 給新同事 / 新 AI:**改任何視覺前先讀這份**。所有數值的唯一來源是 [`css/tokens.css`](../css/tokens.css),這裡是它的「白話說明書」。
> 風格關鍵字:**深色、玻璃感、青藍漸層、克制的動態**。

## 1. 配色與主題(護眼 / 深色)

站台有兩套主題,由 `<html data-theme="eye|dark">` 切換,**預設護眼**;導覽列的「護眼」鈕可切到深色,選擇會記在 localStorage(`cw-theme`)。
兩套的色值都只定義在 [`css/tokens.css`](../css/tokens.css),其他 CSS / HTML **不准寫死色碼**,一律 `var(--token)`(例外:QR 白底、背景光暈色相)。

### 護眼模式設計原則
- 暖灰底(`#1c1b18`)+ 米白字(`#efe9db`),不用純黑純白,降低刺眼對比與藍光。
- 主色低飽和(青綠 `#7fd3c6`、淡靛 `#a3b0ee`、暖金 `#e0c284`)。背景光暈強度降到 12%(深色為 50%)。
- **灰階可辨(給色覺差異 / 黑白列印 / 低彩度螢幕)**:層級只靠**亮度**就分得出來,不靠色相。
  - 文字對比全數 ≥ 4.5:1(`--fg`/`--muted`/`--muted-dim` 對 `--bg`、`--card`,以及 `--on-brand` 對品牌色)。
  - 背景層 `bg → card → card-hi` 亮度比 ≥ 1.05。
  - 狀態用「形狀」補強:徽章 `上線中`=實心底+實線框+●,`即將推出`=透明底+虛線框;主按鈕=亮色實心,次按鈕=暗底+外框。
  - 以上由 `checks/ui-smoke.mjs` 的 **K1 / K2** 自動驗證;新增顏色後請重跑。

以下色票為**深色(dark)**主題的對照;護眼主題的對應值見 tokens.css。

| Token | 色值 | 用途 |
|---|---|---|
| `--bg` | `#0a0d14` | 頁面底色 |
| `--bg-soft` | `#10151f` | 次要底、輸入框底、捲軸軌道 |
| `--card` | `#141a26` | 卡片底 |
| `--card-hi` | `#1a2231` | 卡片 hover 底 |
| `--fg` | `#eef2f8` | 主文字 |
| `--muted` | `#9aa7bd` | 次要文字(說明、連結) |
| `--muted-dim` | `#6b7689` | 最弱文字(版權、標籤) |
| `--brand` | `#39d0d8` | **主色**(芯 core,青)。強調字、徽章、focus |
| `--brand-2` | `#6c7bff` | 漸層第二色(靛) |
| `--gold` | `#e8c37a` | 點綴色(睿 wisdom,暖金),只用在標題漸層尾端、數據數字 |
| `--line` / `--line-hi` | 白 9% / 16% | 分隔線 / 強調邊框 |

**品牌漸層**(按鈕、logo、標題強調):`linear-gradient(120deg, var(--brand), var(--brand-2))`。
**規則**:
- 不要新增色值。要新顏色先加進 `tokens.css` 再引用。
- 彩色背景(主按鈕、hover 的 soc)上的文字一律用深色 `#06121a`,確保對比。
- 金色只當點綴,別拿來做大面積。

## 2. 字體
- 內文:`Noto Sans TC`(400/500/700/900),fallback `system-ui`。
- 標題 / 品牌 / 數字:`Sora`(600–800),fallback `Noto Sans TC`。
- 行高:內文 1.7;標題 1.2。標題用 `clamp()` 隨螢幕縮放,不寫死 px。

## 3. 按鈕(最容易出事,請照規則)

| 類型 | class | 外觀 | 用在 |
|---|---|---|---|
| 主要 | `.btn .btn-primary` | 品牌漸層底、深色字、hover 上浮 + 青色光暈 | 每個區塊**最多一顆**主行動 |
| 次要 | `.btn .btn-ghost` | 白 7% 玻璃底、白 12% 細框、白字 | 次要行動(聊聊合作、複製連結) |
| 小尺寸 | 加 `.btn-sm` | padding 12/20、14px | 分享區等緊湊處 |
| 導覽 CTA | `.nav-cta` | 小膠囊漸層 | 只出現在導覽列 |
| 社群圖示 | `.soc` | 46px 圓角方塊、細框;hover 變漸層 | IG / Email / Web |

**鐵則**
1. 所有按鈕一律從 `.btn` 開始。`.btn` 已重置 `border/background/font/appearance`,
   **不重置的原生 `<button>` 會漏出灰底與 outset 外框**(曾經踩過:文字看不見、邊框很醜)。
2. 圓角固定 `999px`(膠囊)。不要混用方角按鈕。
3. 每顆按鈕都要有行為:`href` 有效、或有 `data-action` 由 JS class 綁定。**不允許點了沒反應或跳頁頂**。
4. 狀態四件套都要有:hover(上浮 2px)、active(縮 .97)、focus(瀏覽器預設可見)、點擊漣漪(RippleEffect)。

## 4. 卡片

- **產品卡 `.pcard`**:16:10 封面 + 內文。hover 上浮 6px + 陰影;上線中(`.live`)陰影帶青色。
- **徽章 `.badge`**:`.live`(青,「● 上線中」)/ `.soon`(灰,「即將推出」),右上角。
- **標籤 `.ptag`**:小膠囊;`.on` 為青色強調。
- **理念卡 `.vcard`**:圖示 + 標題 + 說明,hover 上浮 5px。
- 卡片圓角用 `var(--radius)`(18px);大區塊(CTA、分享盒)用 26px。

### 固定封面規則
- 產品**沒有自己的封面** → 自動套用 [`assets/cover-default.svg`](../assets/cover-default.svg)(深底 + 品牌光暈 + 六角 logo)。
  這是 `.cover` 的 CSS 預設,**不需任何額外設定**。要換全站預設封面,只換這一張圖。
- 產品**有自己的封面** → 卡片加 `data-cover="assets/covers/xxx.jpg"`,[`ProductCover.js`](../js/ProductCover.js) 會預載後套上。
- 自訂封面**載入失敗** → 自動退回固定封面,不會破圖。
- 封面建議比例 16:10(例如 1280×800)。

## 5. 間距 / 版面
- 版心 `.wrap`:最大 1120px,左右 padding 24px。
- 區塊 `.sec`:上下各 84px(手機 hero 縮為 72/64)。
- 格線:產品 / 理念 3 欄,gap 20–22px。
- **RWD 斷點**:`≤860px` → 2 欄;`≤640px` → 1 欄 + 漢堡選單。新增樣式請沿用這兩個斷點,不要自創。

## 6. 動態(Motion)
- 統一緩動 `--ease: cubic-bezier(.22,.61,.36,1)`;互動 .2–.3s、進場 .7s。
- 進場:`.reveal` 加到元素,捲到才淡入上移(ScrollReveal)。前 6 個元素依序錯開 55ms。
- **必須尊重 `prefers-reduced-motion`**:光暈、漣漪、reveal 都已有關閉規則,新增動畫也要補。
- **漸進增強**:`.reveal` 只在 `html.js` 下才先隱藏;JS 掛掉內容仍然可見。

## 7. 文案 / 語氣
- 繁體中文為主,英文品牌名 `CoreWise`。
- 口吻:親切、具體、不浮誇。理念關鍵字:**用心出發**。
- 聯絡信箱唯一:`corewise.me@gmail.com`(改信箱請同步 `index.html` 內所有 `mailto:`,smoke J1 會驗)。

## 8. 無障礙
- 純圖示按鈕必有 `aria-label`;漢堡鈕維護 `aria-expanded`。
- Toast 為 `role="status" aria-live="polite"`。
- 文字對比:淺字配深底、彩色底配深字(見第 1 節規則)。
