/* ============================================================
   Words — 「有想法,想一起做?」由兩團點雲飛進來拼成
   字形只在版面尺寸改變(或字型載好)時取樣一次,之後每幀只移動點。
   calm(使用者要求減少動態)時直接畫完成的字。
   用法:new CW.Words(painter, palette, calm).draw(e, t, view)
   ============================================================ */
window.CW = window.CW || {};

CW.Words = class Words {
  constructor(painter, palette, calm, lines) {
    this.lines = lines;
    this.p = painter;
    this.c = palette;
    this.calm = calm;
    this._shape = null;
    this._born = null;
    if (document.fonts) {
      document.fonts.load('700 64px "Noto Sans TC"', lines.join('')).then(() => { this._shape = null; }, () => {});
    }
  }

  _layout({ W, H, small }) {
    const base = Math.min(small ? W * .187 : W * .092, H * (small ? .105 : .16));
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    /* 最寬的一行不超過 5 個中文字寬;長句子(英文)自動縮小 */
    x.font = `700 ${base}px "Noto Sans TC",sans-serif`;
    const widest = Math.max(...this.lines.map(l => x.measureText(l).width));
    const sz = base * Math.min(1, base * 5 / widest), step = sz / 34;
    c.width = Math.ceil(widest * sz / base + sz * .6);
    c.height = Math.ceil(sz * 1.5);
    const list = [], hash = CW.math.hash;
    this.lines.forEach((line, n) => {
      x.clearRect(0, 0, c.width, c.height);
      x.font = `700 ${sz}px "Noto Sans TC",sans-serif`;
      x.textBaseline = 'middle';
      x.fillText(line, sz * .2, c.height / 2);
      const d = x.getImageData(0, 0, c.width, c.height).data, pts = [];
      let lo = 1e9, hi = -1e9;
      for (let py = step / 2; py < c.height; py += step) {
        for (let px = step / 2; px < c.width; px += step) {
          if (d[((py | 0) * c.width + (px | 0)) * 4 + 3] > 110) { pts.push([px, py]); lo = Math.min(lo, px); hi = Math.max(hi, px); }
        }
      }
      const goldFrom = n ? sz * .2 + x.measureText(line.slice(0, -1)).width : 1e9;
      for (const v of pts) {
        const i = list.length;
        list.push({ x: v[0] - (lo + hi) / 2, y: v[1] - c.height / 2 + (n - .5) * sz * 1.22, side: n ? 1 : -1,
          col: v[0] >= goldFrom ? this.c.gold : n ? this.c.brand2 : this.c.brand, h: hash(i + 1), j: hash(i + 9999) });
      }
    });
    let half = 0, up = 0, down = 0;
    for (const d of list) { half = Math.max(half, Math.abs(d.x)); up = Math.max(up, -d.y); down = Math.max(down, d.y); }
    return { list, sz, step, W, H, box: { half: half + step * 2, up: up + step * 2, down: down + step * 2 } };
  }

  box(view) {
    return this._ensure(view).box;
  }

  _ensure(view) {
    if (!this._shape || this._shape.W !== view.W || this._shape.H !== view.H) this._shape = this._layout(view);
    return this._shape;
  }

  draw(e, t, view) {
    const { W, H, R, small } = view;
    const { list, sz, step } = this._ensure(view), span = sz * 2.4;
    const { TAU, clamp, smooth, lerp, hash } = CW.math;
    const p = this.p, calm = this.calm;

    if (e < .15) this._born = null;
    else if (e > .75 && this._born === null) this._born = t;
    const a = calm ? 1 : this._born === null ? 0 : clamp((t - this._born) / 2.4);

    const pts = [];
    const put = (col, x, y, rr, z) => {
      if (this.gather) {
        const [X, Y, q] = CW.math.gather(x / R, y / R, e, t, z);
        pts.push([X * R, Y * R, rr * (.6 + .4 * q) * clamp(e / .1), col]);
        return;
      }
      const q = clamp(e * 1.6 - z * .6);
      if (q <= 0) return;
      const s = smooth(q), ang = (1 - s) * 2.6, cos = Math.cos(ang), sin = Math.sin(ang);
      const X = (x * cos - y * sin) * s, Y = (x * sin + y * cos) * s, v = rr * (.3 + .7 * s);
      pts.push([X, Y, v, col]);
    };

    /* 兩團旋轉的點雲(你的和我們的)飛進來,合成一句話 */
    for (const d of list) {
      const ang = d.h * TAU + t * (1.6 + d.j) * d.side, rad = Math.sqrt(d.j) * sz * .85;
      const sx = d.side * (small ? Math.min(W * .3, sz * 3) : sz * 1.6) + Math.cos(ang) * rad;
      const sy = -d.side * sz * .9 + Math.sin(ang) * rad * .8;
      const delay = clamp((d.x + span) / (span * 2)) * .3 + d.h * .18;
      const q = smooth(clamp((a - delay) / .5)), arc = Math.sin(q * Math.PI) * sz * .7 * d.side;
      const wave = Math.sin(t * 2.6 - d.x * .035 - d.y * .02), breathe = calm ? 0 : q * sz * .012;
      put(d.col, lerp(sx, d.x, q) + Math.sin(t * 1.7 + d.h * 40) * breathe,
        lerp(sy, d.y, q) - arc + Math.cos(t * 1.4 + d.j * 40) * breathe,
        step * (.43 + .08 * wave * q) * (1 - .2 * (1 - q)), d.h);
    }

    if (!calm) {
      /* 兩邊相遇的火花 */
      const m = clamp((a - .55) / .45);
      if (m > 0 && m < 1) {
        for (let i = 0; i < 48; i++) {
          const g2 = i / 48 * TAU, rr = sz * (.4 + 3.2 * smooth(m));
          put(this.c.gold, Math.cos(g2) * rr, Math.sin(g2) * rr * .62, step * (1.1 - m), i / 48);
        }
      }
      /* 之後小點持續從兩側飄來 */
      if (a >= 1) {
        for (let i = 0; i < 44; i++) {
          const u = (hash(i + 3) + t * (.16 + .1 * hash(i + 7))) % 1, side = i % 2 ? 1 : -1;
          const x0 = side * sz * (small ? 3.1 : 2.9), y0 = (hash(i + 5) - .5) * sz * 4.2;
          put(side < 0 ? this.c.brand : this.c.brand2, lerp(x0, side * sz * 2.2, u), lerp(y0, y0 * .35, u), step * .75 * Math.sin(u * Math.PI), u);
        }
      }
    }

    p.glow(() => { for (let i = 0; i < pts.length; i += 4) { const [x, y, v, c] = pts[i]; p.halo(x, y, v * 5, c, .13); } });
    for (const [x, y, v, c] of pts) p.litDot(x, y, v, c);

    /* 個別的點閃一下白光 */
    for (let i = 0; i < pts.length; i += 2) {
      const f = Math.pow(Math.max(0, Math.sin(t * (1.3 + hash(i + 11) * 2) + hash(i + 23) * 60)), 60);
      if (f < .05) continue;
      const [x, y, v] = pts[i];
      p.glow(() => p.halo(x, y, v * 5 * f, this.c.white, .55 * f));
      p.g.globalAlpha = 1;
      p.dot(x, y, v * (1 + .5 * f), this.c.white);
    }

    if (a >= 1 && !(this.gather && e < 1)) {
      for (let n = 0; n < 10; n++) {
        const u = t / 1.5 + n / 10, k = Math.floor(u), d = list[Math.floor(hash(n * 31 + k * 7 + 1) * list.length)];
        if (!d) continue;
        const v = Math.pow(Math.sin((u - k) * Math.PI), 2), s = smooth(clamp(e * 1.6 - d.h * .6));
        const ang = (1 - s) * 2.6, cos = Math.cos(ang), sin = Math.sin(ang);
        if (s > 0) p.glint((d.x * cos - d.y * sin) * s, (d.x * sin + d.y * cos) * s, step * (2.1 + 2.8 * hash(n + k * 13)) * v * s, n % 3 ? this.c.fg : this.c.gold, v * .9);
      }
    }
    p.g.globalAlpha = 1;
  }
};
