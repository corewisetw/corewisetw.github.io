/* ============================================================
   ScrollReveal — 捲動進場動畫
   職責:元素進入視窗時加上 .in(CSS 負責實際動畫,見 css/components.css 的 .reveal)。
   漸進增強:CSS 只在 html.js 時才隱藏 .reveal,JS 掛了內容仍可見。
   用法:new CW.ScrollReveal('.reveal').init()
   ============================================================ */
window.CW = window.CW || {};

CW.ScrollReveal = class ScrollReveal {
  /** @param {string} selector 要做進場的元素 */
  constructor(selector = '.reveal') {
    this.selector = selector;
    this._io = null;
  }

  init() {
    if (!('IntersectionObserver' in window)) { // 舊瀏覽器:直接顯示
      document.querySelectorAll(this.selector).forEach(el => el.classList.add('in'));
      return this;
    }
    this._io = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.isIntersecting) { e.target.classList.add('in'); this._io.unobserve(e.target); }
      }
    }, { threshold: .14, rootMargin: '0px 0px -40px 0px' });

    document.querySelectorAll(this.selector).forEach((el, i) => {
      el.style.transitionDelay = (Math.min(i, 6) * 55) + 'ms'; // 前幾個依序錯開
      this._io.observe(el);
    });
    return this;
  }
};
