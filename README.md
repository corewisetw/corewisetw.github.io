# 芯睿 CoreWise

芯睿 CoreWise 數位工作室官方網站 — 一頁式入口，展示並連結工作室底下的各個產品。

🔗 **線上網址**：https://corewise.me

## 技術

- 純 HTML + CSS + 原生 JS(Canvas 2D),無建置流程、無相依套件、無第三方請求。
- 一頁五個場景,捲動轉場;JS 沒載入時退回一般直排頁面。
- 透過 GitHub Pages 由 `main` 分支根目錄直接部署。

## 改文案或產品

改 `index.html`,然後:

```bash
node scripts/fonts.mjs      # 重做字型子集(只含用到的字)
node scripts/stamp.mjs      # 更新資源版本號
node checks/run-local.mjs   # 本機自檢(需要 npm i -D playwright)
```

## 本機預覽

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
