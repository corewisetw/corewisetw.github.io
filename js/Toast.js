/* ============================================================
   Toast — 畫面底部的短暫提示
   職責:顯示一則訊息,數秒後自動消失。
   依賴:HTML 裡有 <div id="toast" class="toast">;樣式在 css/components.css。
   用法:CW.toast.show('已複製連結 ✓')
   ============================================================ */
window.CW = window.CW || {};

CW.Toast = class Toast {
  /** @param {HTMLElement} el toast 容器 @param {number} [duration=1900] 顯示毫秒 */
  constructor(el, duration = 1900) {
    this.el = el;
    this.duration = duration;
    this._timer = null;
  }

  show(message) {
    this.el.textContent = message;
    this.el.classList.add('show');
    clearTimeout(this._timer);
    this._timer = setTimeout(() => this.el.classList.remove('show'), this.duration);
  }
};
