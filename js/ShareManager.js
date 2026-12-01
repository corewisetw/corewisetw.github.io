/* ============================================================
   ShareManager — QR code + 分享 + 複製連結
   職責:把 siteUrl 畫成 QR、提供 share()(Web Share API,不支援則退回複製)與 copy()。
   依賴:CW.Toast 實例;QRCode 函式庫(cdnjs)由本 class 在 QR 區接近視窗時才動態載入。
   HTML 需要:#qr、[data-action="share"]、[data-action="copy"]。
   用法:new CW.ShareManager({ siteUrl, title, text, toast, qrEl }).init()
   ============================================================ */
window.CW = window.CW || {};

CW.ShareManager = class ShareManager {
  constructor({ siteUrl, title, text, toast, qrEl, qrLibUrl }) {
    this.qrLibUrl = qrLibUrl;
    this.siteUrl = siteUrl;
    this.title = title;
    this.text = text;
    this.toast = toast;
    this.qrEl = qrEl;
  }

  init() {
    this._lazyRenderQR();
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

  /** 效能:QR 函式庫不在首屏載入。分享區接近視窗(提前 400px)或頁面載入後 3 秒閒置時(取先到者)才下載並繪製。
   *  3 秒保底是因為:背景分頁不會觸發 IntersectionObserver,沒有保底 QR 會一直空白。 */
  _lazyRenderQR() {
    if (!this.qrEl) return;
    let started = false;
    const go = () => { if (started) return; started = true; this._loadLib().then(() => this._renderQR()); };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: '400px 0px' });
      io.observe(this.qrEl);
    }
    const idle = () => setTimeout(go, 3000);
    if (document.readyState === 'complete') idle(); else window.addEventListener('load', idle, { once: true });
  }

  _loadLib() {
    if (window.QRCode) return Promise.resolve();
    return new Promise(resolve => {
      const el = document.createElement('script');
      el.src = this.qrLibUrl; el.async = true;
      el.onload = el.onerror = () => resolve(); // 載入失敗:QR 區留白,其他功能不受影響
      document.head.appendChild(el);
    });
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
