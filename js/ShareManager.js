/* ============================================================
   ShareManager — QR code + 分享 + 複製連結
   職責:把 siteUrl 畫成 QR、提供 share()(Web Share API,不支援則退回複製)與 copy()。
   依賴:全域 QRCode(cdnjs qrcodejs)、CW.Toast 實例。
   HTML 需要:#qr、[data-action="share"]、[data-action="copy"]。
   用法:new CW.ShareManager({ siteUrl, title, text, toast, qrEl }).init()
   ============================================================ */
window.CW = window.CW || {};

CW.ShareManager = class ShareManager {
  constructor({ siteUrl, title, text, toast, qrEl }) {
    this.siteUrl = siteUrl;
    this.title = title;
    this.text = text;
    this.toast = toast;
    this.qrEl = qrEl;
  }

  init() {
    this._renderQR();
    this._bind('share', () => this.share());
    this._bind('copy', () => this.copy());
    return this;
  }

  async share() {
    if (navigator.share) {
      try { await navigator.share({ title: this.title, text: this.text, url: this.siteUrl }); }
      catch (e) { /* 使用者取消分享,忽略 */ }
    } else {
      this.copy();
    }
  }

  async copy() {
    try {
      await navigator.clipboard.writeText(this.siteUrl);
      this.toast.show('已複製連結 ✓');
    } catch (e) {
      this.toast.show('複製失敗,請手動複製');
    }
  }

  _bind(action, handler) {
    document.querySelectorAll(`[data-action="${action}"]`).forEach(el => el.addEventListener('click', handler));
  }

  _renderQR() {
    if (!window.QRCode || !this.qrEl) return; // CDN 沒載入:QR 區留白,其他功能不受影響
    try {
      new QRCode(this.qrEl, {
        text: this.siteUrl, width: 152, height: 152,
        colorDark: '#0a0d14', colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.M,
      });
    } catch (e) { console.warn('QR render failed', e); }
  }
};
