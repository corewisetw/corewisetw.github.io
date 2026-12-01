/* ============================================================
   MobileNav — 手機漢堡選單
   職責:切換 header.nav 的 .open;點連結或點選單外面自動收合;同步 aria-expanded。
   HTML 需要:<header class="nav"> 內含 .menu-btn 與 .nav-links;樣式在 css/layout.css。
   用法:new CW.MobileNav(document.querySelector('header.nav')).init()
   ============================================================ */
window.CW = window.CW || {};

CW.MobileNav = class MobileNav {
  /** @param {HTMLElement} headerEl <header class="nav"> */
  constructor(headerEl) {
    this.header = headerEl;
    this.btn = headerEl.querySelector('.menu-btn');
  }

  init() {
    this.btn.addEventListener('click', () => this.toggle());
    this.header.querySelectorAll('.nav-links a').forEach(a => a.addEventListener('click', () => this.close()));
    document.addEventListener('click', e => {
      if (this.isOpen() && !this.header.contains(e.target)) this.close();
    });
    return this;
  }

  isOpen() { return this.header.classList.contains('open'); }
  toggle() { this._set(!this.isOpen()); }
  close() { this._set(false); }

  _set(open) {
    this.header.classList.toggle('open', open);
    this.btn.setAttribute('aria-expanded', String(open));
  }
};
