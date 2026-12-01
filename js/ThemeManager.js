/* ============================================================
   ThemeManager — 護眼 / 深色 主題切換
   職責:在 <html data-theme="eye|dark"> 間切換、記住選擇(localStorage)、同步按鈕狀態與提示。
   顏色全在 css/tokens.css;本 class 只改 data-theme,不碰任何色碼。
   防閃爍:index.html <head> 內有一小段 inline script 在首次繪製前先設好 data-theme。
   HTML 需要:[data-action="theme"] 按鈕(內含 .theme-label)。
   用法:new CW.ThemeManager({ root, key, defaultTheme, toast }).init()
   ============================================================ */
window.CW = window.CW || {};

CW.ThemeManager = class ThemeManager {
  static THEMES = { eye: '護眼', dark: '深色' };

  constructor({ root, key, defaultTheme, toast }) {
    this.root = root;
    this.key = key;
    this.defaultTheme = defaultTheme;
    this.toast = toast;
    this.buttons = [...document.querySelectorAll('[data-action="theme"]')];
  }

  init() {
    this._apply(this.current());
    this.buttons.forEach(b => b.addEventListener('click', () => this.toggle()));
    return this;
  }

  current() {
    const t = this.root.dataset.theme;
    return CW.ThemeManager.THEMES[t] ? t : this.defaultTheme;
  }

  toggle() {
    const next = this.current() === 'eye' ? 'dark' : 'eye';
    this._apply(next);
    this._save(next);
    if (this.toast) this.toast.show(`已切換為${CW.ThemeManager.THEMES[next]}模式`);
  }

  _apply(theme) {
    this.root.dataset.theme = theme;
    const isEye = theme === 'eye';
    this.buttons.forEach(b => {
      b.setAttribute('aria-pressed', String(isEye));            // 護眼開啟中 = pressed
      b.setAttribute('aria-label', isEye ? '護眼模式已開啟,點擊切換為深色' : '深色模式,點擊切換為護眼');
      const label = b.querySelector('.theme-label');
      if (label) label.textContent = CW.ThemeManager.THEMES[theme];
    });
  }

  _save(theme) {
    try { localStorage.setItem(this.key, theme); } catch (e) { /* 隱私模式:不記住即可 */ }
  }
};
