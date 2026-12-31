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

  rush({ W, H }, cam, color, power) {
    if (power <= 0) return;
    for (const s of this.big) {
      const d = .25 + s[2] * .75, y = this._y(s, cam, H);
      for (let n = 1; n < 6; n++) this.p.dot(s[0] * W, y + n * 11 * d * power, (1 + s[2] * 3) * (1 - n / 8), color, (.3 + .25 * s[2]) * power * (1 - n / 6));
    }
  }
};
