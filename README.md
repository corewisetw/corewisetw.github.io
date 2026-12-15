# 芯睿 CoreWise

芯睿 CoreWise 數位工作室官方網站 — 一頁式入口，展示並連結工作室底下的各個產品。

🔗 **線上網址**：https://corewise.me

## 技術

- 單一 `index.html`，純 HTML + CSS + 少量原生 JS，無建置流程、無相依套件。
- 響應式（RWD），深色主題，動畫採漸進增強：JS 未載入時內容照常顯示。
- 透過 GitHub Pages 由 `main` 分支根目錄直接部署。

## 新增一個產品

打開 `index.html`，在「產品區」(`#products` 的 `.grid`) 複製任一張 `<a class="pcard">` 卡片，改掉：

- 封面 emoji / 符號
- 標題與說明
- `href`（連到該產品的網址）
- 徽章：`badge live`（上線中）或 `badge soon`（即將推出）

## 本機預覽

直接用瀏覽器開 `index.html` 即可，或：

```bash
python -m http.server 8080
# 開 http://localhost:8080
```

## 部署

推到 `main` 分支後，GitHub Pages 會自動重新發布。

## 文件
- [docs/DESIGN.md](docs/DESIGN.md) — UIUX 設計規範（配色／按鈕／封面／動態）
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — 程式架構（CSS 分層、JS OOP）
- [AGENTS.md](AGENTS.md) — 協作與 E2E 自檢流程

## 產品
- 盧恩占卜 Rune — https://rune-ai.corewise.me/ （repo: [corewisetw/rune-ai](https://github.com/corewisetw/rune-ai)；舊的 corewise.me/rune/ 已 301 轉過去）
