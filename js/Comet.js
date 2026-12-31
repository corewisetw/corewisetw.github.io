/* ============================================================
   Comet — 只用點組成的彗星(轉場時吸入 / 展開下一幕的那一點)
   用法:new CW.Comet(painter, rnd).draw(view, x, y, k, color, t, tailK, alpha)
   ============================================================ */
window.CW = window.CW || {};

CW.Comet = class Comet {
  constructor(painter, rnd) {
    this.p = painter;
    this.tail = Array.from({ length: 420 }, () => [rnd(), rnd(), rnd(), rnd()]);
  }

  draw({ W, H, small }, x, y, k, color, t, tailK, al) {
    if (k <= 0 || al <= 0) return;
    const p = this.p, g = p.g;
    const u = small ? 1 : 1.35;
    const breath = 1 + .13 * Math.sin(t * 2.7) + .04 * Math.sin(t * 6.1);
    const rc = (small ? W * .1 : 50) * (.35 + .65 * k) * breath;

    const glow = g.createRadialGradient(x, y, 0, x, y, rc * 3.2);
    glow.addColorStop(0, color);
    glow.addColorStop(1, color + '00');
    g.globalAlpha = .38 * al * k;
    g.fillStyle = glow;
    g.beginPath();
    g.arc(x, y, rc * 3.2, 0, CW.math.TAU);
    g.fill();

    /* 尾巴:點從彗頭出生、往上飄、散開變淡 */
    if (tailK > 0) {
      for (const z of this.tail) {
        const f = (z[0] + t * (.28 + .42 * z[3])) % 1, side = z[1] + z[2] - 1;
        const px = x + side * rc * (.75 + 2.1 * f) + Math.sin(f * 6 - t * 2.6 + z[2]) * rc * 1.1 * f;
        const py = y - f * H * .62 * tailK;
        p.dot(px, py, u * (.9 + 5.2 * z[3] * z[3]) * (1 - f * .8), color, al * k * Math.pow(1 - f, .9) * (.45 + .55 * z[2]));
      }
    }

    /* 彗頭:旋轉的點團,中心又密又亮 */
    for (let n = 0; n < 230; n++) {
      const f = Math.sqrt((n + .5) / 230), a = n * 2.39996 + t * (3 - 2.1 * f);
      const r = rc * 1.15 * f * (1 + .14 * Math.sin(t * 3.4 + n)), sn = Math.sin(a);
      p.dot(x + Math.cos(a) * r, y + sn * r * (sn < 0 ? 1.45 : 1), u * (1 + 4 * (1 - f)), f < .34 ? '#ffffff' : color, al * k * (1 - .35 * f));
    }
    p.dot(x, y, rc * .2, '#ffffff', al * k);
  }
};
