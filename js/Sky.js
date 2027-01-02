/* ============================================================
   Sky — 背景星塵與轉場時的拖影
   cam 是「鏡頭往下移了多少」,越近的星星移得越快(視差)。
   用法:new CW.Sky(painter, rnd).stars(view, cam, color, t)
   ============================================================ */
window.CW = window.CW || {};

CW.Sky = class Sky {
  constructor(painter, rnd) {
    this.p = painter;
    const make = n => Array.from({ length: n }, () => [rnd(), rnd(), rnd()]);
    this.big = make(90);
    this.dust = make(190);
    const own = CW.math.rng(31);
    this.flow = Array.from({ length: 520 }, () => [own(), own(), own()]);
    this.sheet = Array.from({ length: 220 }, () => [own(), own(), own()]);
  }

  _y(s, cam, H) {
    const d = .25 + s[2] * .75, span = H * 1.4;
    return ((s[1] * span - cam * d) % span + span) % span - H * .2;
  }

  stars({ W, H }, cam, color, t) {
    const p = this.p;
    for (const s of this.dust) {
      p.dot(s[0] * W, this._y(s, cam, H), .5 + s[2] * .8, color, .12 + .5 * Math.pow(.5 + .5 * Math.sin(t * (1 + s[2] * 3) + s[0] * 90), 3));
    }
    const bright = [];
    for (const s of this.big) {
      const tw = .5 + .5 * Math.sin(t * (.8 + s[0] * 2.4) + s[1] * 50), y = this._y(s, cam, H);
      p.dot(s[0] * W, y, .8 + s[2] * 2, color, .12 + .4 * s[2] * tw);
      if (s[2] > .88) bright.push([s[0] * W, y, (3 + 32 * (s[2] - .88)) * (.4 + .7 * tw * tw), .15 + .55 * tw]);
    }
    for (const [x, y, r, a] of bright) p.glint(x, y, r, color, a);
  }

  /** 銀河線:沿著 S 形河道由上往下流到 (ex, ey)。k 是濃淡、flow 是流動量(跟著捲軸);
      pinch 越接近 1,尾端收得越窄(流進彗頭) */
  river({ R }, [ex, ey], k, flow, color, t, pinch = 0) {
    if (k <= 0) return;
    const p = this.p, top = -20, span = ey - top;
    const narrow = y => 1 - pinch * Math.exp(-(((y - ey) / (R * 1.4)) ** 2));
    const path = y => ex + Math.sin((y - ey) / R * 1.6 - t * .9) * R * .62 * narrow(y);
    p.glow(() => {
      for (let n = 0; n < 11; n++) { const y = top + span * (n + .5) / 11; p.halo(path(y), y, R * .6, color, .17 * k); }
    });
    for (const s of this.flow) {
      const f = (s[1] + flow + t * (.05 + .1 * s[2])) % 1, y = top + span * f, side = s[0] * 2 - 1;
      const x = path(y) + side * Math.abs(side) * R * .55 * (.2 + .8 * narrow(y));
      const r = .8 + 2.6 * s[2] * s[2] * s[2], a = k * (.55 + .45 * s[2]) * Math.min(1, (1 - f) * 5);
      p.dot(x, y, r, s[2] > .55 ? color : '#efe9db', a);
      if (s[2] > .985) p.glint(x, y, r * 2.6, color, a);
    }
  }

  /** 流面:一片由上往下掃的波動點面,掃過的地方圖形就成形 */
  surface({ R }, [ax, ay], e, color, t) {
    const { clamp, smooth, front, wave } = CW.math;
    const k = smooth(clamp(e / .08)) * (1 - smooth(clamp((e - .78) / .22)));
    if (k <= 0) return;
    const p = this.p, yf = front(e);
    p.glow(() => {
      for (let n = 0; n < 7; n++) { const x = n / 3 - 1; p.halo(ax + x * R * 1.4, ay + (yf + wave(x * 1.4, t)) * R, R * .55, color, .2 * k); }
    });
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 48; i++) {
        const s = i / 47 * 2 - 1, x = s * 1.65, edge = 1 - s * s * .85;
        p.dot(ax + x * R, ay + (yf + wave(x, t) - row * .09) * R, (2.2 - row * .38) * (.5 + .5 * edge),
          row ? color : '#efe9db', k * edge * (.95 - row * .22));
      }
    }
    for (const s of this.sheet) { // 波面帶起來的碎點
      const x = (s[0] * 2 - 1) * 1.7, lift = (s[1] + t * (.4 + s[2])) % 1;
      p.dot(ax + x * R, ay + (yf + wave(x, t) - lift * .55) * R, .6 + 1.4 * s[2] * s[2], color, k * (1 - lift) * .7);
    }
  }

  rush({ W, H }, cam, color, power) {
    if (power <= 0) return;
    for (const s of this.big) {
      const d = .25 + s[2] * .75, y = this._y(s, cam, H);
      for (let n = 1; n < 6; n++) this.p.dot(s[0] * W, y + n * 11 * d * power, (1 + s[2] * 3) * (1 - n / 8), color, (.3 + .25 * s[2]) * power * (1 - n / 6));
    }
  }
};
