/* ============================================================
   Stage — 把一幀畫出來:靜止場景、兩場景間的轉場、開場
   轉場 m(0→1):目前場景收成一點 → 彗星吸入、鏡頭下移、換底色 → 展開下一幕。
   用法:new CW.Stage({ painter, sky, comet, art, layout, palette, rnd }).render(i, m, t, to)
   ============================================================ */
window.CW = window.CW || {};

CW.Stage = class Stage {
  constructor({ painter, sky, comet, art, layout, palette, rnd }) {
    this.p = painter;
    this.sky = sky;
    this.comet = comet;
    this.art = art;
    this.layout = layout;
    this.c = palette;
    this.bg = [palette.bg, palette.sceneProducts, palette.bg, palette.sceneContact, palette.bg];
    this.accent = [palette.brand, palette.brand, palette.gold, palette.brand2, palette.brand];
    this.cloud = Array.from({ length: 260 }, () => [rnd(), rnd() * CW.math.TAU, rnd()]);
  }

  render(i, m, t, to) {
    const { seg, smooth, lerp, mix, TAU } = CW.math;
    const p = this.p, view = this.layout.view, { W, H } = view;
    const step = H * 1.5;
    p.begin();
    if (m === 0) {
      p.fill(this.bg[i]);
      this.sky.stars(view, i * step, this.c.fg, t);
      this._content(i, 1, t);
      return;
    }
    const j = to ?? i + 1;
    const fold = 1 - seg(m, 0, .36), app = smooth(seg(m, .04, .34)), move = seg(m, .18, .82);
    const cam = (j - i) * step * smooth(move);
    const tint = smooth(seg(m, .48, .82)), gone = smooth(seg(m, .6, .9)), show = smooth(seg(m, .62, .96)), un = seg(m, .6, 1);
    const [sx, sy] = this._singularity();
    const x = sx + Math.sin(seg(m, .3, .7) * TAU) * W * .05 * (i % 2 ? -1 : 1);
    const bg = mix(this.bg[i], this.bg[j], tint);

    p.fill(bg);
    if (fold > 0) { this._content(i, fold, t); p.fill(bg, smooth(seg(m, .2, .36))); }
    if (un > 0) { this._content(j, un, t); p.fill(bg, 1 - show); }
    this.sky.stars(view, i * step + cam, this.c.fg, t);
    this.sky.rush(view, i * step + cam, this.c.fg, Math.sin(lerp(0, Math.PI, move)));
    this.comet.draw(view, x, sy, app, this.accent[j], t, app * (1 - gone), app * (1 - gone));
  }

  /** 開場:點雲聚成一點,再展開成首頁 */
  renderIntro(ms, t, { gather, hold, open }) {
    const { seg, smooth, lerp, clamp } = CW.math;
    const p = this.p, view = this.layout.view, { W, H, A, AS } = view;
    const gp = clamp(ms / gather), mv = smooth(seg(ms, gather + hold * .4, gather + hold + open * .3)), op = seg(ms, gather + hold, gather + hold + open);
    p.begin();
    p.fill(this.c.bg);
    const x = lerp(W / 2, A[0][0], mv), y = lerp(H / 2, A[0][1], mv);
    for (const c of this.cloud) {
      const q = smooth(clamp(gp * 1.7 - c[2] * .7));
      if (q >= 1) continue;
      const a = c[1] + q * 3.2, far = Math.hypot(W, H) * .55 * (.2 + .8 * c[0]) * (1 - q);
      p.dot(W / 2 + far * Math.cos(a), H / 2 + far * Math.sin(a), 2 + 4 * c[2], this.c.fg);
    }
    const g = p.g;
    g.save();
    g.translate(A[0][0], A[0][1]);
    g.scale(AS[0], AS[0]);
    this.art.draw(0, op, t, view);
    g.restore();
    const merged = smooth(seg(gp, .3, 1)), beat = 1 + .3 * Math.sin(Math.PI * seg(ms, gather, gather + hold));
    this.comet.draw(view, x, y, merged * beat * (1 - .3 * mv), this.c.brand, t, 0, 1 - smooth(seg(ms, gather + hold, gather + hold + open * .75)));
  }

  _singularity() {
    const { W, H } = this.layout.view;
    return [W / 2, H * .7];
  }

  _content(k, e, t) {
    const { smooth, clamp, lerp } = CW.math;
    const view = this.layout.view, g = this.p.g;
    const q = smooth(clamp(e)), [sx, sy] = this._singularity();
    g.save();
    g.translate(lerp(sx, view.A[k][0], q), lerp(sy, view.A[k][1], q));
    const z = lerp(1, view.AS[k], q);
    g.scale(z, z);
    this.art.draw(k, e, t, view);
    g.restore();
  }
};
