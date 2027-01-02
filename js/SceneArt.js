/* ============================================================
   SceneArt — 每個場景旁邊的點點圖形
     tunnel 首頁:點的隧道     rune 盧恩牌卡     cafe 咖啡杯與飄進來的訂單
     triad 理念:芯睿心三角    words 交給 CW.Words    spiral QR 周圍的漩渦
   名稱寫在 index.html 各場景的 data-art。
   e 是展開進度(0 = 收在一點,1 = 完全展開);R 是圖形半徑。
   用法:new CW.SceneArt(painter, palette, words).draw(name, e, t, view)
   ============================================================ */
window.CW = window.CW || {};

CW.SceneArt = class SceneArt {
  /** 各圖形實際畫到哪裡(R 的倍數,含光暈):[左右半寬, 中心以上, 中心以下]。改圖形要重量。 */
  static BOX = { tunnel: [1, 1, 1], rune: [1.16, .92, .92], cafe: [1.32, 1.1, 1.02], triad: [1.09, 1.09, .84], spiral: [1.46, 1.46, 1.46] };

  constructor(painter, palette, words, triad) {
    this.triad = triad;
    this.p = painter;
    this.c = palette;
    this.words = words;
    this._parts = { tunnel: this._tunnel, rune: this._card, cafe: this._cafe, triad: this._triad, spiral: this._spiral };
  }

  /** 圖形未縮放時的大小(px):{ half 半寬, up 中心以上, down 中心以下 } */
  box(name, view) {
    if (name === 'words') return this.words.box(view);
    const [half, up, down] = CW.SceneArt.BOX[name];
    return { half: half * view.R, up: up * view.R, down: down * view.R };
  }

  /** sweep 為 true 時用流面掃過成像(轉場進來的那一幕),否則從中心旋轉展開 */
  draw(name, e, t, view, sweep = false) {
    if (e <= 0) return;
    this.sweep = this.words.sweep = sweep;
    this.t = t;
    this.R = view.R;
    if (name === 'words') this.words.draw(e, t, view);
    else this._parts[name].call(this, e, t, view.R);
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

  _cafe(e, t, R) {
    const { card, fg, gold, brand } = this.c, g = this.p.g, l = [], { TAU } = CW.math;
    this._grow(e, () => {
      g.fillStyle = card;
      g.strokeStyle = gold;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(-R * .6, -R * .12);
      g.lineTo(R * .6, -R * .12);
      g.quadraticCurveTo(R * .56, R * .74, R * .2, R * .78);
      g.lineTo(-R * .2, R * .78);
      g.quadraticCurveTo(-R * .56, R * .74, -R * .6, -R * .12);
      g.fill();
      g.stroke();
    });
    this._line(l, -.6, -.12, .6, -.12, 23, .03, fg, t);                    // 杯口
    for (let i = 0; i < 14; i++) {                                          // 把手
      const a = i / 13 * Math.PI - Math.PI / 2;
      l.push([.62 + .26 * Math.cos(a), .22 + .22 * Math.sin(a), .035, fg, i / 13]);
    }
    this._line(l, -.78, .94, .78, .94, 25, .028, brand, t);                 // 杯盤
    for (let s = 0; s < 3; s++) {                                           // 熱氣
      for (let i = 0; i < 14; i++) {
        const u = ((i + t * 2.2) % 14) / 14;
        l.push([(s - 1) * .3 + Math.sin(u * 6 + t * 1.6 + s) * .09, -.28 - u * .8, .042 * (1 - u) + .006, gold, u]);
      }
    }
    for (let i = 0; i < 12; i++) {                                          // 從兩邊飄進來的訂單
      const u = (i / 12 + t * .12) % 1, side = i % 2 ? 1 : -1;
      l.push([side * (1.3 - .6 * u), .6 - .5 * Math.sin(u * TAU / 2) + (i % 3) * .07, .035 * Math.sin(u * TAU / 2) + .004, brand, u]);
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
      const q = this._from(pt[0], pt[1], e, s * .2, s);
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

  /** 一個元素離開 / 回到定位:跟著流面落下,或從中心邊轉邊走。回傳 [x, y, 大小比例] */
  _from(x, y, e, z, i) {
    if (this.sweep) {
      const [X, Y, q] = CW.math.sweep(x, y, e, this.t, CW.math.hash(i + 1));
      return [X, Y, (.6 + .4 * q) * CW.math.clamp(e / .1)];
    }
    const q = CW.math.smooth(CW.math.clamp(e * 1.6 - z * .6)), a = (1 - q) * 2.6, c = Math.cos(a), s = Math.sin(a);
    return [(x * c - y * s) * q, (x * s + y * c) * q, q];
  }

  /** list: [x, y, 半徑, 顏色, 展開順序]。分三層畫:光暈 → 實心點 → 星芒 */
  _dots(list, e, t, R) {
    const p = this.p, shown = [];
    list.forEach((d, i) => {
      const q = this._from(d[0], d[1], e, d[4], i);
      const v = d[2] * R * (.3 + .7 * q[2]);
      if (q[2] > 0 && v > 0) shown.push([q[0] * R, q[1] * R, v, d[3], i + 1]);
    });
    p.glow(() => { for (const [x, y, v, c, i] of shown) if (i % 3 === 0) p.halo(x, y, v * 3.6, c, .17 * p.fade(y)); });
    for (const [x, y, v, c] of shown) p.litDot(x, y, v, c);
    for (const [x, y, v, c, i] of shown) {
      if (i % 11 !== 0) continue;
      const f = Math.pow(Math.max(0, Math.sin(t * 1.7 + i * 2.3)), 18);
      if (f > .05) p.glint(x, y, (v * 2.4 + 3) * f, c, f * .9 * p.fade(y));
    }
  }

  _grow(e, draw) {
    /* 流面掃過時外框跟著波面由上往下顯出,其他時候邊轉邊放大 */
    const q = CW.math.smooth(CW.math.clamp(e * 1.4 - .3));
    if (!this.sweep && q <= 0) return;
    const g = this.p.g;
    g.save();
    g.globalAlpha = 1; // 前一顆星 / 光暈留下的透明度會讓外框忽淡忽亮
    if (this.sweep) {
      g.beginPath();
      g.rect(-this.R * 3, -this.R * 3, this.R * 6, this.R * (CW.math.front(e) + 3));
      g.clip();
    } else {
      g.rotate((1 - q) * -1.4);
      g.scale(q, q);
    }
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
