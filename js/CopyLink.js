/* ============================================================
   CopyLink — 複製網站連結,結果寫在 #said(aria-live)
   HTML 需要:[data-action="copy"]、#said。
   用法:new CW.CopyLink({ url, out, ok, fail }).init()
   ============================================================ */
window.CW = window.CW || {};

CW.CopyLink = class CopyLink {
  constructor({ url, out, ok, fail }) {
    this.url = url;
    this.out = out;
    this.ok = ok;
    this.fail = fail;
  }

  init() {
    document.querySelectorAll('[data-action="copy"]').forEach(el => el.addEventListener('click', () => this.copy()));
    return this;
  }

  async copy() {
    try {
      await navigator.clipboard.writeText(this.url);
      this.out.textContent = this.ok;
    } catch (e) {
      this.out.textContent = this.fail;
    }
  }
};
