/* ============================================================
   config.js — 全站設定(單一來源)
   要改網址 / 信箱 / 預設封面,只改這裡,不要散落在各個 class 裡。
   例如 corewise.me DNS 生效後,把 SITE_URL 改成 'https://corewise.me/'。
   ============================================================ */
window.CW = window.CW || {};

CW.config = Object.freeze({
  /** 站台對外網址:QR code、分享、複製連結都用這個 */
  SITE_URL: 'https://corewisetw.github.io/',
  /** 分享面板的標題 / 文案 */
  SHARE_TITLE: '芯睿 CoreWise',
  SHARE_TEXT: '芯睿 CoreWise 數位工作室',
  /** 產品沒有自己的封面時使用的固定封面(與 css/components.css 的 .cover 預設同一張) */
  DEFAULT_COVER: 'assets/cover-default.svg?v=0701702b',
  /** QR 函式庫(CDN)。捲到分享區附近才載入,不拖慢首屏 */
  QR_LIB_URL: 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js',
  /** 主題:預設護眼(eye);可選 eye/light/dark/a11y。使用者選擇存在 localStorage[THEME_KEY] */
  THEME_KEY: 'cw-theme',
  DEFAULT_THEME: 'eye',
  /** 佔位連結(href="#")點擊時的提示 */
  PLACEHOLDER_MSG: '此連結即將上線,敬請期待 ✨',
});
