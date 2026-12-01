/* ============================================================
   RippleEffect — 點擊漣漪回饋
   職責:對指定元素在 pointerdown 時產生擴散圓(樣式見 css/components.css 的 .ripple)。
   尊重 prefers-reduced-motion:使用者要求減少動態時完全不啟用。
   用法:new CW.RippleEffect('.btn,.nav-cta,.pcard').init()
   ============================================================ */
window.CW = window.CW || {};

CW.RippleEffect = class RippleEffect {
  constructor(selector) {
    this.selector = selector;
    this._onDown = this._onDown.bind(this);
  }

  init() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return this;
    document.querySelectorAll(this.selector).forEach(el => el.addEventListener('pointerdown', this._onDown));
    return this;
  }

  _onDown(e) {
    const t = e.currentTarget, r = t.getBoundingClientRect();
    const d = Math.max(r.width, r.height) * 1.25;
    const s = document.createElement('span');
    s.className = 'ripple';
    s.style.width = s.style.height = d + 'px';
    s.style.left = (e.clientX - r.left) + 'px';
    s.style.top = (e.clientY - r.top) + 'px';
    t.appendChild(s);
    s.addEventListener('animationend', () => s.remove());
  }
};
