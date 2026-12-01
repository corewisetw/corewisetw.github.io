/* ============================================================
   app.js — 組裝入口(Composition Root)
   只負責「把各個 class new 出來、接上線」,不放任何業務邏輯。
   載入順序:config → 各 class → app.js(見 index.html 底部)。
   要新增功能:寫一個 class 放 js/,在這裡 new 並 init()。
   ============================================================ */
(function () {
  const { config } = CW;

  const toast = new CW.Toast(document.getElementById('toast'));

  new CW.ThemeManager({ root: document.documentElement, key: config.THEME_KEY, defaultTheme: config.DEFAULT_THEME, toast }).init();
  new CW.MobileNav(document.querySelector('header.nav')).init();
  new CW.ScrollReveal('.reveal').init();
  new CW.RippleEffect('.btn,.nav-cta,.pcard').init();
  new CW.ProductCover('.pcard', config.DEFAULT_COVER).init();
  new CW.PlaceholderGuard(toast, config.PLACEHOLDER_MSG).init();

  CW.share = new CW.ShareManager({
    siteUrl: config.SITE_URL,
    title: config.SHARE_TITLE,
    text: config.SHARE_TEXT,
    toast,
    qrEl: document.getElementById('qr'),
    qrLibUrl: config.QR_LIB_URL,
  }).init();

  CW.toast = toast; // 供除錯 / 測試取用

  document.getElementById('yr').textContent = new Date().getFullYear();
})();
