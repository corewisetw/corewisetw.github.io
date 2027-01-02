/* ============================================================
   Pointer — 跟著游標 / 手指的點線面效果
     點:流星尾巴          面:三角網格、聚光(照到的圖形點變大變亮)
   滑鼠用 pointer 事件;手指用 passive 的 touch 事件,所以不影響滑動捲頁。
   「減少動態效果」時整個不啟用。
   用法:const ptr = new CW.Pointer({ painter, palette, calm }).listen();
        每幀 ptr.tick(t) → under(view) → 畫圖形(painter.lamp = ptr.lamp(...))→ over()
   ============================================================ */
window.CW = window.CW || {};

CW.Pointer = class Pointer {
  /** 三角網格的格距(px)、尾巴最多幾段、尾巴每秒消退量 */
  static STEP = 46;
  static TRAIL = 60;
  static FADE = 1.7;

  constructor({ painter, palette, calm }) {
    this.p = painter;
    this.c = palette;
    this.calm = calm;
    this.x = 0;
    this.y = 0;
    this.live = false;
    this.s = 0;            // 出現程度 0~1,進出都漸變
    this._trail = [];
    this._movedAt = -1e9;
    this._last = null;     // 上一幀的時間
    this._dt = 0;
    this._mesh = null;
  }

  listen() {
    if (this.calm) return this;
    const at = (x, y) => {
      if (!this.live) this._trail = [];
      this.x = x;
      this.y = y;
      this.live = true;
      this._movedAt = performance.now();
    };
    const off = () => { this.live = false; };
    /* 手機模擬器等會在 (0,0) 送假的滑鼠事件,略過 */
    const mouse = e => { if (e.pointerType !== 'touch' && (e.clientX || e.clientY)) at(e.clientX, e.clientY); };
    const touch = e => at(e.touches[0].clientX, e.touches[0].clientY);
    addEventListener('pointermove', mouse, { passive: true });
    addEventListener('pointerdown', mouse, { passive: true });
    addEventListener('touchstart', touch, { passive: true });
    addEventListener('touchmove', touch, { passive: true });
    addEventListener('touchend', off, { passive: true });
    addEventListener('touchcancel', off, { passive: true });
    addEventListener('mouseout', e => { if (!e.relatedTarget) off(); });
    addEventListener('blur', off);
    return this;
  }

  /** 正在動或正在淡出:動畫迴圈需要全速 */
  get busy() {
    return this._trail.length > 0 || performance.now() - this._movedAt < 700 || Math.abs((this.live ? 1 : 0) - this.s) > .02;
  }

  tick(t) {
    this._dt = this._last === null ? 0 : Math.max(0, Math.min(.05, t - this._last));
    this._last = t;
    this.s += ((this.live ? 1 : 0) - this.s) * Math.min(1, this._dt * 9);
    if (!this.live && this.s < .01) this.s = 0;

    for (const q of this._trail) q.life -= this._dt * CW.Pointer.FADE;
    this._trail = this._trail.filter(q => q.life > 0);
    const head = this._trail[0];
    if (this.live && (!head || Math.hypot(this.x - head.x, this.y - head.y) > 3)) {
      this._trail.unshift({ x: this.x, y: this.y, life: 1 });
      if (this._trail.length > CW.Pointer.TRAIL) this._trail.pop();
    }
  }

  reach({ W, H }) {
    return Math.max(70, Math.min(150, Math.min(W, H) * .17));
  }

  /** 墊在圖形下面:聚光 + 三角網格 */
  under(view) {
    if (this.s <= 0) return;
    const { x, y, s } = this, p = this.p, g = p.g, r = this.reach(view);
    p.halo(x, y, r * 2, this.c.gold, .2 * s);

    const { pts, tris } = this._lattice(view), far = r * 1.6, t = this._last;
    g.lineWidth = .8;
    g.strokeStyle = this.c.brand;
    for (let i = 0; i < tris.length; i++) {
      const [a, b, c] = tris[i], A = pts[a], B = pts[b], C = pts[c];
      const f = (1 - Math.hypot((A.x + B.x + C.x) / 3 - x, (A.y + B.y + C.y) / 3 - y) / far) * s;
      if (f <= 0) continue;
      g.beginPath();
      g.moveTo(A.x, A.y);
      g.lineTo(B.x, B.y);
      g.lineTo(C.x, C.y);
      g.closePath();
      g.globalAlpha = f * .18 * (.55 + .45 * Math.sin(i * 1.7 + t * 2));
      g.fillStyle = i % 3 ? this.c.brand : this.c.brand2;
      g.fill();
      g.globalAlpha = f * .36;
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  /** 蓋在圖形上面:流星尾巴 */
  over() {
    const list = this._trail, p = this.p;
    for (let i = list.length - 1; i > 0; i--) {
      const a = list[i], b = list[i - 1];
      for (let j = 0; j < 3; j++) {
        const u = j / 3, wob = 3 * (1 - a.life);
        p.dot(a.x + (b.x - a.x) * u + Math.sin(i * 2.1 + j) * wob, a.y + (b.y - a.y) * u + Math.cos(i * 1.7 + j) * wob,
          6 * a.life ** 1.5, j % 2 ? this.c.brand : this.c.fg, a.life * .9);
      }
    }
    p.g.globalAlpha = 1;
  }

  /**
   * 給圖形用的燈:換算成圖形自己的座標(原點 ox,oy、縮放 z)。
   * 游標靠近圖形中心 center 才生效,讀文字時圖形不會變暗。
   */
  lamp(view, ox, oy, z, center) {
    if (this.s <= 0 || z <= 0) return null;
    const near = CW.math.clamp((view.R * 2.2 - Math.hypot(this.x - center[0], this.y - center[1])) / view.R);
    if (near <= 0) return null;
    return { x: (this.x - ox) / z, y: (this.y - oy) / z, r: this.reach(view) * 1.5 / z, k: this.s * near };
  }

  _lattice({ W, H }) {
    if (this._mesh && this._mesh.W === W && this._mesh.H === H) return this._mesh;
    const step = CW.Pointer.STEP, cols = Math.ceil(W / step) + 2, rows = Math.ceil(H / step) + 2;
    const rnd = CW.math.rng(11), pts = [], tris = [];
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) pts.push({ x: (i - .5 + (j % 2) * .5) * step + (rnd() - .5) * 24, y: (j - .5) * step + (rnd() - .5) * 24 });
    }
    for (let j = 0; j < rows - 1; j++) {
      for (let i = 0; i < cols - 1; i++) {
        const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1;
        if (j % 2) tris.push([a, d, c], [a, b, d]);
        else tris.push([a, b, c], [b, d, c]);
      }
    }
    this._mesh = { W, H, pts, tris };
    return this._mesh;
  }
};
