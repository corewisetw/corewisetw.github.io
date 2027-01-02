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
    this.flow = Array.from({ length: 380 }, () => [own(), own(), own()]);
    this.motes = Array.from({ length: 150 }, () => [own(), own(), own()]);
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
    const path = y => ex + Math.sin((y - ey) / R * 1.3 - t * .4) * R * .38 * narrow(y);
    p.glow(() => {
      for (let n = 0; n < 11; n++) { const y = top + span * (n + .5) / 11; p.halo(path(y), y, R * .6, color, .17 * k); }
    });
    for (const s of this.flow) {
      const f = (s[1] + flow + t * (.04 + .07 * s[2])) % 1, y = top + span * f, side = s[0] * 2 - 1;
      const x = path(y) + side * Math.abs(side) * R * .55 * (.2 + .8 * narrow(y));
      const r = .8 + 2.6 * s[2] * s[2] * s[2], a = k * (.55 + .45 * s[2]) * Math.min(1, (1 - f) * 5);
      p.dot(x, y, r, s[2] > .55 ? color : '#efe9db', a);
      if (s[2] > .985) p.glint(x, y, r * 2.6, color, a);
    }
  }

  /** 螢火:圖形周圍一閃一閃的小光點,慢慢聚攏後淡掉 */
  gather({ R }, [ax, ay], e, color, t) {
    const { clamp, smooth, TAU } = CW.math;
    const k = smooth(clamp(e / .1)) * (1 - smooth(clamp((e - .75) / .25)));
    if (k <= 0) return;
    const p = this.p;
    this.motes.forEach((s, i) => {
      const q = smooth(clamp((e - s[1] * .4) / .6)), a = s[0] * TAU, r = (1.2 + s[2] * 1.5) * (1 - q * .8) * R;
      const blink = .35 + .65 * Math.pow(.5 + .5 * Math.sin(t * (3 + s[2] * 4) + i), 2), al = k * blink * (1 - q * q);
      if (al <= .01) return;
      const x = ax + Math.cos(a) * r + Math.sin(t * 2 + i) * R * .14, y = ay + Math.sin(a) * r * .8 + Math.cos(t * 1.6 + i * 2) * R * .14;
      const size = .9 + 2 * s[2] * s[2];
      p.halo(x, y, size * 5, color, al * .35);
      p.dot(x, y, size, s[2] > .4 ? color : '#efe9db', al);
    });
  }

  rush({ W, H }, cam, color, power) {
    if (power <= 0) return;
    for (const s of this.big) {
      const d = .25 + s[2] * .75, y = this._y(s, cam, H);
      for (let n = 1; n < 6; n++) this.p.dot(s[0] * W, y + n * 11 * d * power, (1 + s[2] * 3) * (1 - n / 8), color, (.3 + .25 * s[2]) * power * (1 - n / 6));
    }
  }
};
