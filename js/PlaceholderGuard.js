/* ============================================================
   PlaceholderGuard — 佔位連結守門員
   職責:href="#" 的連結(IG、盧恩產品頁等尚未提供網址者)點擊時不跳頁頂,改跳 toast。
   換成真實網址後(href 不再是 "#"),本 class 自動不影響它。
   用法:new CW.PlaceholderGuard(toast, message).init()
   ============================================================ */
window.CW = window.CW || {};

CW.PlaceholderGuard = class PlaceholderGuard {
  constructor(toast, message) {
    this.toast = toast;
    this.message = message;
  }

  init() {
    document.querySelectorAll('a[href="#"]').forEach(a => {
      a.addEventListener('click', e => {
        e.preventDefault();
        this.toast.show(this.message);
      });
    });
    return this;
  }
};
