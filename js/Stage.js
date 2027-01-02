/* ============================================================
   Stage — 把一幀畫出來:靜止場景、兩場景間的轉場、開場
   轉場 m(0→1):目前場景收成一點 → 彗星吸入、鏡頭下移、換底色 → 下一幕螢火匯集成像。
   轉場跟著捲軸:滑動時銀河線由上往下流進彗星;成像是轉進來之後自己播(FORM_MS),播放中 busy 為 true。
   往回捲的轉場和往下一樣。
   用法:new CW.Stage({ painter, sky, comet, art, layout, palette, rnd, scenes, pointer, calm, formMs }).render(i, m, t, to)
   ============================================================ */
window.CW = window.CW || {};

CW.Stage = class Stage {
  /** 換一幕時星空往下移多少(畫面高的倍數)。太大、跳好幾幕時會暈 */
  static TRAVEL = .45;

  constructor({ painter, sky, comet, art, layout, palette, rnd, scenes, pointer, calm, formMs }) {
    this.calm = calm;
    this.formSec = formMs / 1000;
    this.busy = false;
    this.last = 0;      // 捲動時上一次停穩的場景(決定轉場方向)
    this.at = 0;        // 目前成像完、停留著的場景;首頁由開場展開
    this.form = null;   // 正在成像的 { k, t0 }
    this.cut = undefined;
    this.pointer = pointer;
    this.p = painter;
    this.sky = sky;
    this.comet = comet;
    this.art = art;
    this.layout = layout;
    this.c = palette;
    this.scenes = scenes; // [{ art, bg, accent }],順序同 .scene
    this.cloud = Array.from({ length: 260 }, () => [rnd(), rnd() * CW.math.TAU, rnd()]);
  }

  render(i, m, t, to) {
    const { seg, smooth, lerp, mix, TAU } = CW.math;
    const p = this.p, view = this.layout.view, { W, H } = view;
    const step = H * CW.Stage.TRAVEL;
    p.begin();
    this.pointer.tick(t);
    this.busy = false;
    const [a, b, u] = this._direction(i, m, to);
    if (u === 0) { this._rest(a, t); return; }
    /* 還沒成像完就捲走:用目前的樣子收進彗星,不要突然補滿 */
    if (this.cut === undefined) this.cut = this.form && this.form.k === a && this._formed(a, t) < 1 ? a : null;

    const fold = 1 - seg(u, 0, .36), app = smooth(seg(u, .04, .34)), move = seg(u, .18, .82);
    const cam = a * step + (b - a) * step * smooth(move);
    const tint = smooth(seg(u, .48, .82)), gone = smooth(seg(u, .6, .9));
    const [sx, sy] = this._singularity();
    const x = sx + Math.sin(seg(u, .3, .7) * TAU) * W * .02 * (a % 2 ? -1 : 1);
    const bg = mix(this.scenes[a].bg, this.scenes[b].bg, tint);
    if (u < .55 && this.form && this.form.k === b) this.form = null; // 退回去再進來就重播
    /* 成像中途往回滑:點跟著散回去,圖形不要突然消失 */
    const f = u >= .72 || (this.form && this.form.k === b) ? this._formed(b, t) * smooth(seg(u, .55, .72)) : 0;

    p.fill(bg);
    if (fold > 0) {
      if (this.cut === a) this._content(a, this._formed(a, t), t, true, fold);
      else this._content(a, fold, t);
      p.fill(bg, smooth(seg(u, .2, .36)));
    }
    if (f > 0) this._content(b, f, t, true);
    this.pointer.under(view);
    this.sky.stars(view, cam, this.c.fg, t);
    this.sky.rush(view, cam, this.c.fg, .4 * Math.sin(lerp(0, Math.PI, move)));
    /* 銀河線:尾端先接在彗頭上,到下一幕時移到圖形那裡 */
    const land = smooth(seg(u, .6, .9)), [ax, ay] = this._mouth(b);
    this.sky.river(view, [lerp(x, ax, land), lerp(sy, ay, land)], smooth(seg(u, .04, .2)) * this._flowing(f),
      (u + f) * .9, this.scenes[b].accent, t, 1 - land);
    this.comet.draw(view, x, sy, app, this.scenes[b].accent, t, app * (1 - gone), app * (1 - gone));
    if (f > 0 && f < 1) this.sky.gather(view, view.A[b], f, this.scenes[b].accent, t);
    this.pointer.over();
    this.busy = f > 0 && f < 1;
  }

  /** 停在第 k 幕:剛轉進來的話,把成像播完 */
  _rest(k, t) {
    const p = this.p, view = this.layout.view, f = this._formed(k, t);
    this.at = k;
    this.cut = undefined;
    p.fill(this.scenes[k].bg);
    this.sky.stars(view, k * view.H * CW.Stage.TRAVEL, this.c.fg, t);
    this.pointer.under(view);
    if (f < 1) {
      this.sky.river(view, this._mouth(k), this._flowing(f), (1 + f) * .9, this.scenes[k].accent, t);
      this._content(k, f, t, true);
      this.sky.gather(view, view.A[k], f, this.scenes[k].accent, t);
    } else {
      this._content(k, 1, t);
    }
    this.pointer.over();
    this.busy = f < 1;
  }

  /** 銀河線流進第 k 幕圖形的位置 */
  _mouth(k) {
    const { A, R } = this.layout.view;
    return [A[k][0], A[k][1] + R * .5];
  }

  /** 點開始匯集,銀河線就淡出 */
  _flowing(f) {
    const { seg, smooth } = CW.math;
    return 1 - smooth(seg(f, .05, .45));
  }

  /** 往哪邊走:回傳 [離開的場景, 前往的場景, 進度 0→1]。往回捲時對調,兩個方向看到的轉場一樣 */
  _direction(i, m, to) {
    if (to !== undefined) return [i, to, m]; // 點導覽跳場景,方向已知
    const j = i + 1;
    if (m === 0) this.last = i;
    else if (m === 1) this.last = j;
    else this.last = Math.max(i, Math.min(j, this.last)); // 一次捲過很多幕
    return this.last === j ? [j, i, 1 - m] : [i, j, m];
  }

  /** 第 k 幕的成像進度 0→1;換到新的場景才重新計時 */
  _formed(k, t) {
    if (this.calm) return 1;
    if (!this.form || this.form.k !== k) {
      if (k === this.at) return 1; // 一直停在這一幕,沒離開過
      this.form = { k, t0: t };
    }
    return CW.math.clamp((t - this.form.t0) / this.formSec);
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
    p.veil = this._veil(0, A[0][1], AS[0]);
    this.art.draw(this.scenes[0].art, op, t, view);
    p.veil = null;
    g.restore();
    const merged = smooth(seg(gp, .3, 1)), beat = 1 + .3 * Math.sin(Math.PI * seg(ms, gather, gather + hold));
    this.comet.draw(view, x, y, merged * beat * (1 - .3 * mv), this.c.brand, t, 0, 1 - smooth(seg(ms, gather + hold, gather + hold + open * .75)));
  }

  _singularity() {
    const { W, H } = this.layout.view;
    return [W / 2, H * .7];
  }

  /** 淡出範圍從畫面座標換成圖形自己的座標(原點高度 y、縮放 z) */
  _veil(k, y, z) {
    const v = this.layout.view.veil[k];
    return v && z > 0 ? { from: (v.from - y) / z, to: (v.to - y) / z, min: v.min } : null;
  }

  /** gather:匯集成像,圖形直接在定位上組起來;否則在彗星那一點與定位之間收放 */
  _content(k, e, t, gather = false, grip = gather ? 1 : e) {
    const { smooth, clamp, lerp } = CW.math;
    const view = this.layout.view, g = this.p.g;
    const q = smooth(clamp(grip)), [sx, sy] = this._singularity(); // grip:離彗星那一點多遠(1 = 在定位上)
    const x = lerp(sx, view.A[k][0], q), y = lerp(sy, view.A[k][1], q);
    const z = gather ? view.AS[k] * q : lerp(1, view.AS[k], q);
    g.save();
    g.translate(x, y);
    g.scale(z, z);
    this.p.lamp = this.pointer.lamp(view, x, y, z, view.A[k]);
    this.p.veil = this._veil(k, y, z);
    this.art.draw(this.scenes[k].art, e, t, view, gather);
    this.p.lamp = this.p.veil = null;
    g.restore();
  }
};
