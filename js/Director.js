/* ============================================================
   Director — 時間軸:開場、捲動、跳場景、網址 #錨點、視窗縮放
   效能:
     - 畫面靜止時重畫降到 IDLE_FPS(捲動 / 轉場 / 開場維持全速)。
     - 連續掉幀就降低畫布解析度(只降不升)。
     - 分頁在背景時 requestAnimationFrame 自然暫停。
     - calm(減少動態):不跑迴圈,只在捲動 / 縮放時重畫。
   停在兩幕中間時自動滑到定位,不讓轉場卡在一半。
   用法:new CW.Director({ config, painter, layout, stage, ui, main, scenes, calm }).start()
   ============================================================ */
window.CW = window.CW || {};

CW.Director = class Director {
  constructor({ config, painter, layout, stage, ui, main, scenes, calm }) {
    this.cfg = config;
    this.painter = painter;
    this.layout = layout;
    this.stage = stage;
    this.ui = ui;
    this.main = main;
    this.ids = scenes.map(s => s.id);
    this.calm = calm;
    this.root = document.documentElement;
    this.shown = 0;
    this.warp = null;
    this.home = 0;        // 上一次停穩在哪一幕(判斷要往哪邊滑到定位)
    this._touching = false;
    this._snapTimer = 0;
    this.intro = this.root.classList.contains('loading');
    this._t0 = null;
    this._last = 0;
    this._painted = 0;
    this._slow = 0;
    this._frames = 0;
    this._quality = 1;
    this._loop = this._loop.bind(this);
  }

  start() {
    const hashScene = this._sceneOf(location.hash);
    if (this.intro || hashScene >= 0) { history.scrollRestoration = 'manual'; scrollTo(0, 0); }
    this.relayout();
    if (hashScene >= 0) this._park(hashScene);
    this.shown = this.calm ? Math.round(this._target()) : this._target();
    this.home = Math.round(this.shown);
    if (!this.calm) this._watchRest();

    let queued = false;
    addEventListener('resize', () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; this.relayout(); if (!this.intro) this.paint(performance.now() / 1000); });
    });
    addEventListener('hashchange', () => { const k = this._sceneOf(location.hash); if (k >= 0) this.jump(k); });
    if (document.fonts) document.fonts.ready.then(() => { this.relayout(); if (this.calm) this.paint(0); });

    if (this.calm) {
      addEventListener('scroll', () => { this.shown = Math.round(this._target()); this.paint(0); }, { passive: true });
      this.paint(0);
    } else {
      requestAnimationFrame(this._loop);
    }
    return this;
  }

  relayout() {
    /* 分頁被收起時大小可能是 0,這時重排會讓畫布出錯、動畫停掉 */
    if (!this.main.ownerDocument.documentElement.clientWidth || !window.innerHeight) return;
    const { MAX_DPR, MAX_PIXELS } = this.cfg;
    this.layout.compute();
    const cv = this.painter.canvas;
    const cap = Math.sqrt(MAX_PIXELS / Math.max(1, cv.clientWidth * cv.clientHeight));
    this.painter.resize(Math.max(1, Math.min(devicePixelRatio || 1, MAX_DPR, cap) * this._quality));
  }

  /** 跳到第 k 個場景 */
  jump(k) {
    if (this.calm) { this._park(k); return; }
    const w = this.warp;
    this.home = k;
    if (w) { // 轉場中又點別幕:前半段直接改目的地,後半段等這段轉完再接,畫面不跳
      if (k === w.to) w.next = null;
      else if (w.m < .5 && k !== w.from) { w.to = k; w.next = null; }
      else w.next = k;
      this._park(k);
      return;
    }
    const here = Math.round(this.shown);
    if (here === k) { scrollTo({ top: k * this.layout.sceneHeight, behavior: 'smooth' }); return; }
    this.shown = here;
    this.warp = { from: here, to: k, t0: null, m: 0, next: null };
    this._park(k);
  }

  _watchRest() {
    const later = () => { clearTimeout(this._snapTimer); this._snapTimer = setTimeout(() => this._snap(), 160); };
    addEventListener('scroll', later, { passive: true });
    addEventListener('touchstart', () => { this._touching = true; }, { passive: true });
    ['touchend', 'touchcancel'].forEach(n => addEventListener(n, e => { this._touching = e.touches.length > 0; later(); }, { passive: true }));
  }

  /** 捲動停在兩幕中間:往剛剛捲的方向滑到定位(手指還按著時不動) */
  _snap() {
    if (this._touching || this.intro || this.warp) return;
    const at = this._target(), gone = at - this.home;
    let k = Math.round(at);
    if (Math.abs(gone) > .03 && Math.abs(gone) < 1) k = gone > 0 ? Math.ceil(at) : Math.floor(at);
    this.home = k;
    if (Math.abs(at - k) > .002) scrollTo({ top: k * this.layout.sceneHeight, behavior: 'smooth' });
  }

  skipIntro() {
    if (!this.intro) return;
    this.intro = false;
    this.root.classList.remove('loading');
    this.main.style.opacity = '';
    this.paint(performance.now() / 1000);
  }

  paint(t) {
    const N = this.ids.length;
    const i = Math.min(N - 1, Math.floor(this.shown));
    const m = i < N - 1 ? CW.math.seg(this.shown - i, .02, .97) : 0;
    this.stage.render(i, m, t);
    this.ui.update(i, m);
  }

  _sceneOf(hash) { return this.ids.indexOf(hash.slice(1)); }
  _target() { return Math.max(0, Math.min(this.ids.length - 1, scrollY / this.layout.sceneHeight)); }
  _park(k) { scrollTo({ top: k * this.layout.sceneHeight, behavior: 'instant' }); }

  _loop(now) {
    const dt = Math.min(50, now - (this._last || now));
    this._last = now;
    const t = now / 1000;
    if (this.intro) this._playIntro(now, t);
    else if (this.warp) this._playWarp(now, t);
    else this._follow(now, dt, t);
    this._watchFrameRate(dt);
    requestAnimationFrame(this._loop);
  }

  _playIntro(now, t) {
    const timing = this.cfg.INTRO, { gather, hold, open } = timing;
    if (this._t0 === null) this._t0 = now;
    const ms = now - this._t0;
    this.stage.renderIntro(ms, t, timing);
    /* 展開途中文字就淡入 */
    const a = CW.math.seg(ms, gather + hold + open * .25, gather + hold + open);
    if (a > 0) {
      this.root.classList.remove('loading');
      this.ui.update(0, 0);
      this.main.style.opacity = CW.math.smooth(a);
    }
    if (a >= 1) this.skipIntro();
  }

  _playWarp(now, t) {
    const w = this.warp;
    if (w.t0 === null) w.t0 = now;
    const m = w.m = CW.math.clamp((now - w.t0) / this.cfg.WARP_MS);
    if (m < 1) {
      this.stage.render(w.from, m, t, w.to);
      this.ui.update(w.from, m, w.to);
    } else {
      this.shown = w.to;
      this.warp = null;
      if (w.next === null) this._park(this.shown);
      this.paint(t);
      if (w.next !== null) this.jump(w.next);
    }
  }

  _follow(now, dt, t) {
    const target = this._target(), gap = target - this.shown;
    const moving = Math.abs(gap) > .001;
    this.shown = moving ? this.shown + gap * Math.min(1, dt / 150) : target;
    if (!moving && !this.stage.pointer.busy && !this.stage.busy && now - this._painted < 1000 / this.cfg.IDLE_FPS - 4) return;
    this._painted = now;
    this.paint(t);
  }

  _watchFrameRate(dt) {
    if (this._quality <= .5 || dt <= 0) return;
    this._frames++;
    if (dt > 26) this._slow++;
    if (this._frames < 90) return;
    if (this._slow > 45) { this._quality -= .25; this.relayout(); }
    this._frames = this._slow = 0;
  }
};
