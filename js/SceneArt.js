/* ============================================================
   SceneArt — 每個場景旁邊的點點圖形
     0 首頁:點的隧道   1 產品:盧恩牌卡   2 理念:芯睿心三角
     3 合作:交給 CW.Words   4 分享:QR 周圍的漩渦
   e 是展開進度(0 = 收在一點,1 = 完全展開);R 是圖形半徑。
   用法:new CW.SceneArt(painter, palette, words).draw(k, e, t, view)
   ============================================================ */
window.CW = window.CW || {};

CW.SceneArt = class SceneArt {
  constructor(painter, palette, words, triad) {
    this.triad = triad;
    this.p = painter;
    this.c = palette;
    this.words = words;
    this._parts = [this._tunnel, this._card, this._triad, null, this._spiral];
  }

  draw(k, e, t, view) {
    if (e <= 0) return;
    if (k === 3) this.words.draw(e, t, view);
    else this._parts[k].call(this, e, t, view.R);
  }

  _tunnel(e, t, R) {
    const { fg, brand } = this.c, l = [];
    for (let n = 0; n < 13; n++) {
      const u = ((n + t * .55) % 13) / 13, z = -6 + 6.4 * u, s = 2.2 / (2.2 - z);
      for (let i = 0; i < 20; i++) {
        const a = i / 20 * CW.math.TAU + u * 2.2;
        l.push([.82 * s * (Math.cos(a) + .45 * Math.sin((1 - u) * 3.2)), .82 * s * (Math.sin(a) - .25 * Math.sin((1 - u) * 2.5)),
          .82 * s * (.032 + .032 * u) * Math.min(1, (1 - u) * 9), i % 5 === 0 ? brand : fg, 1 - u]);
      }
    }
    this._dots(l, e, t, R);
  }

  _card(e, t, R) {
    const { card, brand, gold } = this.c, g = this.p.g, l = [];
    this._grow(e, () => {
      g.fillStyle = card;
      g.beginPath();
      if (g.roundRect) g.roundRect(-R * .62, -R * .9, R * 1.24, R * 1.8, R * .12);
      else g.rect(-R * .62, -R * .9, R * 1.24, R * 1.8);
      g.fill();
      g.strokeStyle = brand;
      g.lineWidth = 2;
      g.stroke();
    });
    this._line(l, -.18, -.55, -.18, .55, 19, .045, gold, t);
    this._line(l, -.18, -.2, .27, -.56, 11, .045, gold, t);
    this._line(l, -.18, .15, .27, -.21, 11, .045, gold, t);
    for (let i = 0; i < 60; i++) {
      const u = ((i + t * 2.4) % 60) / 60, a = u * CW.math.TAU;
      l.push([1.12 * Math.cos(a), Math.sin(a) * .42 + Math.cos(a) * .35, .008 + .03 * u, brand, u]);
    }
    this._dots(l, e, t, R);
  }

  _triad(e, t, R) {
    const { fg, gold, brand, brand2, bg } = this.c, { TAU, lerp } = CW.math;
    const P = [[0, -.8], [-.8, .55], [.8, .55]], l = [];
    for (let s = 0; s < 3; s++) {
      const a = P[s], b = P[(s + 1) % 3];
      for (let i = 0; i < 22; i++) {
        const u = ((i + t * 1.4) % 22) / 22;
        l.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u), .02, fg, u]);
      }
    }
    for (let i = 0; i < 36; i++) {
      const u = i / 36, a = u * TAU + t * .4;
      l.push([.2 * Math.cos(a), .1 + .2 * Math.sin(a), .012 + .012 * Math.sin(a * 3 + t * 2), gold, u]);
    }
    this._dots(l, e, t, R);
    const g = this.p.g;
    P.forEach((pt, s) => {
      const q = this._from(pt[0], pt[1], e, s * .2);
      g.save();
      g.translate(q[0] * R, q[1] * R);
      g.scale(q[2], q[2]);
      this.p.dot(0, 0, R * .27 * (1 + .04 * Math.sin(t * 2 + s * 2)), [brand, brand2, gold][s]);
      g.fillStyle = bg;
      g.font = `900 ${R * (this.triad[s].length > 1 ? .17 : .23)}px "Noto Sans TC",sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(this.triad[s], 0, R * .01);
      g.restore();
    });
  }

  _spiral(e, t, R) {
    const { brand, brand2 } = this.c, l = [];
    for (let s = 0; s < 12; s++) {
      for (let i = 0; i < 10; i++) {
        const u = ((i - t * 1.1) % 10 + 10) % 10 / 10, r = .95 + .5 * u, a = s * CW.math.TAU / 12 + u * 1.5;
        l.push([r * Math.cos(a), r * Math.sin(a), .038 * (1 - u) + .006, s % 3 ? brand : brand2, u]);
      }
    }
    this._dots(l, e, t, R);
  }

  /** 一個元素離開 / 回到中心點:邊轉邊走。回傳 [x, y, 展開比例] */
  _from(x, y, e, z) {
    const q = CW.math.smooth(CW.math.clamp(e * 1.6 - z * .6)), a = (1 - q) * 2.6, c = Math.cos(a), s = Math.sin(a);
    return [(x * c - y * s) * q, (x * s + y * c) * q, q];
  }

  /** list: [x, y, 半徑, 顏色, 展開順序]。分三層畫:光暈 → 實心點 → 星芒 */
  _dots(list, e, t, R) {
    const p = this.p, shown = [];
    list.forEach((d, i) => {
      const q = this._from(d[0], d[1], e, d[4]);
      const v = d[2] * R * (.3 + .7 * q[2]);
      if (q[2] > 0 && v > 0) shown.push([q[0] * R, q[1] * R, v, d[3], i + 1]);
    });
    p.glow(() => { for (const [x, y, v, c, i] of shown) if (i % 3 === 0) p.halo(x, y, v * 3.6, c, .17); });
    for (const [x, y, v, c] of shown) p.dot(x, y, v, c);
    for (const [x, y, v, c, i] of shown) {
      if (i % 11 !== 0) continue;
      const f = Math.pow(Math.max(0, Math.sin(t * 1.7 + i * 2.3)), 18);
      if (f > .05) p.glint(x, y, (v * 2.4 + 3) * f, c, f * .9);
    }
  }

  _grow(e, draw) {
    const q = CW.math.smooth(CW.math.clamp(e * 1.4 - .3));
    if (q <= 0) return;
    const g = this.p.g;
    g.save();
    g.rotate((1 - q) * -1.4);
    g.scale(q, q);
    draw();
    g.restore();
  }

  _line(l, x0, y0, x1, y1, n, r, color, t) {
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      l.push([CW.math.lerp(x0, x1, u), CW.math.lerp(y0, y1, u), r * (1 + .28 * Math.sin(t * 3 - i * .55)), color, u]);
    }
  }
};
