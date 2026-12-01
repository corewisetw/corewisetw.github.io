/* ============================================================
   ThemeManager — 主題切換(護眼 / 亮色 / 深色 / 無障礙)
   職責:設定 <html data-theme>、記住選擇(localStorage)、管理下拉選單(開關、鍵盤、ARIA)。
   顏色全在 css/tokens.css、無障礙行為在 css/a11y.css;本 class 只改 data-theme,不碰任何色碼。
   防閃爍:index.html <head> 的 inline script 會在首次繪製前先套用已存的主題。
   HTML 需要:[data-action="theme"] 按鈕(含 .theme-label)、#themeMenu、
              [data-action="theme-set"][data-theme-value] 選項。
   鍵盤:Enter/Space 開啟;↑↓ 移動;Esc 關閉並回到按鈕;點外面關閉。
   用法:new CW.ThemeManager({ root, key, defaultTheme, toast }).init()
   ============================================================ */
window.CW = window.CW || {};

CW.ThemeManager = class ThemeManager {
  static THEMES = { eye: '護眼', light: '亮色', dark: '深色', a11y: '無障礙' };

  constructor({ root, key, defaultTheme, toast }) {
    this.root = root;
    this.key = key;
    this.defaultTheme = defaultTheme;
    this.toast = toast;
    this.btn = document.querySelector('[data-action="theme"]');
    this.menu = document.getElementById('themeMenu');
    this.opts = [...document.querySelectorAll('[data-action="theme-set"]')];
  }

  init() {
    this._apply(this.current());
    this.btn.addEventListener('click', () => this._toggleMenu());
    this.opts.forEach(o => o.addEventListener('click', () => this.set(o.dataset.themeValue)));
    document.addEventListener('click', e => {
      if (this._isOpen() && !this.btn.parentElement.contains(e.target)) this._closeMenu();
    });
    this.btn.parentElement.addEventListener('keydown', e => this._onKey(e));
    return this;
  }

  current() {
    const t = this.root.dataset.theme;
    return CW.ThemeManager.THEMES[t] ? t : this.defaultTheme;
  }

  set(theme) {
    if (!CW.ThemeManager.THEMES[theme]) return;
    this._apply(theme);
    this._save(theme);
    this._closeMenu(true);
    if (this.toast) this.toast.show(`已切換為「${CW.ThemeManager.THEMES[theme]}」模式`);
  }

  _apply(theme) {
    this.root.dataset.theme = theme;
    this.btn.querySelector('.theme-label').textContent = CW.ThemeManager.THEMES[theme];
    this.btn.setAttribute('aria-label', `切換主題(目前:${CW.ThemeManager.THEMES[theme]})`);
    this.opts.forEach(o => o.setAttribute('aria-checked', String(o.dataset.themeValue === theme)));
  }

  _save(theme) {
    try { localStorage.setItem(this.key, theme); } catch (e) { /* 隱私模式:不記住即可 */ }
  }

  _isOpen() { return !this.menu.hidden; }

  _toggleMenu() { this._isOpen() ? this._closeMenu() : this._openMenu(); }

  _openMenu() {
    this.menu.hidden = false;
    this.btn.setAttribute('aria-expanded', 'true');
    const cur = this.opts.find(o => o.getAttribute('aria-checked') === 'true') || this.opts[0];
    cur.focus();
  }

  _closeMenu(returnFocus = false) {
    this.menu.hidden = true;
    this.btn.setAttribute('aria-expanded', 'false');
    if (returnFocus) this.btn.focus();
  }

  _onKey(e) {
    if (e.key === 'Escape' && this._isOpen()) { e.preventDefault(); this._closeMenu(true); return; }
    if (!this._isOpen() || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    e.preventDefault();
    const i = this.opts.indexOf(document.activeElement);
    const n = this.opts.length;
    const next = e.key === 'ArrowDown' ? (i + 1) % n : (i - 1 + n) % n;
    this.opts[next].focus();
  }
};
