/* ============================================================
   Painter — 畫布與基本筆刷(+ CW.math 小工具)
   效能重點:
     - 點一顆一顆 fill。實測把上千顆併成一條大路徑反而較慢,不要再併。
     - 光暈用預先畫好的小貼圖(每色一張),不每顆建 gradient。
   用法:const p = new CW.Painter(canvas); p.resize(dpr); p.begin(); …
   ============================================================ */
window.CW = window.CW || {};

CW.math = (() => {
  const TAU = Math.PI * 2;
  const clamp = v => Math.max(0, Math.min(1, v));
  /* 流面:成像時由上往下掃的那道波面。高度與起伏都以圖形半徑為單位,e 是成像進度 */
  const front = e => -1.8 + e * 3.9;
  const wave = (x, t) => Math.sin(x * 3.2 + t * 4) * .13 + Math.sin(x * 7 - t * 3) * .05;
  return Object.freeze({
    front,
    wave,
    TAU,
    clamp,
    smooth: t => t * t * (3 - 2 * t),
    lerp: (a, b, t) => a + (b - a) * t,
    /** m 落在 a→b 之間的進度(0~1) */
    seg: (m, a, b) => clamp((m - a) / (b - a)),
    hash: n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); },
    /** 流面掃過:圖形裡的一顆點先騎在波面上,波面掃到它的高度就落到定位。
        x、y、回傳值以圖形半徑為單位;e 是成像進度,h 是這顆點的亂數。回傳 [x, y, 到位比例] */
    sweep(x, y, e, t, h) {
      const u = clamp((front(e) - y - h * .12) / .5), q = u * u * (3 - 2 * u);
      const wx = x * 1.15 + ((h * 7.31) % 1 - .5) * .5;
      const wy = front(e) + wave(wx, t) + ((h * 3.7) % 1 - .5) * .18;
      return [wx + (x - wx) * q, wy + (y - wy) * q, q];
    },
    /** 固定種子亂數:每次載入星星位置都一樣 */
    rng: seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    /** 兩個 #rrggbb 混色 */
    mix: (a, b, u) => '#' + [1, 3, 5].map(n => {
      const x = parseInt(a.slice(n, n + 2), 16), y = parseInt(b.slice(n, n + 2), 16);
      return Math.round(x + (y - x) * u).toString(16).padStart(2, '0');
    }).join(''),
  });
})();

CW.Painter = class Painter {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d', { alpha: false });
    this.w = 0;
    this.h = 0;
    this.dpr = 1;
    this._sprites = new Map();
    this.lamp = null; // 聚光(CW.Pointer):{ x, y, r, k },用目前圖形的座標
    this.veil = null; // 靠近文字淡出:{ from, to, min },y 用目前圖形的座標
  }

  resize(dpr) {
    this.dpr = dpr;
    this.w = this.canvas.clientWidth;
    this.h = this.canvas.clientHeight;
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
  }

  begin() {
    this.g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.g.globalAlpha = 1;
    this.g.globalCompositeOperation = 'source-over';
  }

  fill(color, alpha = 1) {
    if (alpha <= 0) return;
    this.g.globalAlpha = alpha;
    this.g.fillStyle = color;
    this.g.fillRect(0, 0, this.w, this.h);
    this.g.globalAlpha = 1;
  }

  /** 實心圓;alpha 趨近 0 就不畫 */
  dot(x, y, r, color, alpha = 1) {
    if (r <= 0 || alpha <= .01) return;
    const g = this.g;
    g.globalAlpha = alpha;
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, CW.math.TAU);
    g.fill();
  }

  /** 這個高度的透明度倍率:from 以上是 1,往下漸淡到 min */
  fade(y) {
    const v = this.veil;
    return v ? 1 - (1 - v.min) * CW.math.clamp((y - v.from) / (v.to - v.from)) : 1;
  }

  /** 圖形的點:有燈時,照到的變大變亮,其餘稍暗 */
  litDot(x, y, r, color) {
    const L = this.lamp;
    if (!L) { this.dot(x, y, r, color, this.fade(y)); return; }
    const f = Math.max(0, 1 - Math.hypot(x - L.x, y - L.y) / L.r) * L.k;
    this.dot(x, y, r * (1 + f * 1.1), color, Math.min(1, 1 - .45 * L.k + f) * this.fade(y));
  }

  /** fn 裡畫的東西用加亮混色 */
  glow(fn) {
    this.g.save();
    this.g.globalCompositeOperation = 'lighter';
    fn();
    this.g.restore();
  }

  halo(x, y, r, color, alpha) {
    this.g.globalAlpha = alpha;
    this.g.drawImage(this._sprite(color), x - r, y - r, r * 2, r * 2);
  }

  /** 四角星芒 */
  glint(x, y, r, color, alpha) {
    if (r <= .5 || alpha <= 0) return;
    const g = this.g;
    this.glow(() => {
      this.halo(x, y, r * .9, color, alpha * .55);
      g.globalAlpha = alpha;
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.moveTo(x, y - r);
      g.quadraticCurveTo(x, y, x + r, y);
      g.quadraticCurveTo(x, y, x, y + r);
      g.quadraticCurveTo(x, y, x - r, y);
      g.quadraticCurveTo(x, y, x, y - r);
      g.fill();
    });
  }

  _sprite(color) {
    let im = this._sprites.get(color);
    if (im) return im;
    im = document.createElement('canvas');
    im.width = im.height = 64;
    const q = im.getContext('2d');
    const gr = q.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, color + 'ff');
    gr.addColorStop(.25, color + '70');
    gr.addColorStop(1, color + '00');
    q.fillStyle = gr;
    q.fillRect(0, 0, 64, 64);
    this._sprites.set(color, im);
    return im;
  }
};
