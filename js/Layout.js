/* ============================================================
   Layout — 依視窗大小算版面
   輸出 view:{ W, H, small, R, A(各場景圖形中心), AS(圖形縮放) }
   並讓文字放得下(縮小 --f)、擺好 QR、撐開捲動高度。
   只在尺寸改變時執行(會觸發 reflow,不要放進動畫迴圈)。
   用法:const layout = new CW.Layout({ scenes, qr, space }); layout.compute()
   ============================================================ */
window.CW = window.CW || {};

CW.Layout = class Layout {
  static TOP = 58;
  static BOT = 56;
  /** 各場景圖形需要的半高(R 的倍數) */
  static NEED = [1.08, 1.02, 1.12, 0, 1.47];
  /** 手機網址列收合造成的高度變化小於這個值,就不改捲動高度(避免畫面跳動) */
  static HEIGHT_SLACK = 160;

  constructor({ scenes, qr, space }) {
    this.scenes = scenes;
    this.qr = qr;
    this.space = space;
    this.view = null;
    this.sceneHeight = 0;
    this._base = { w: 0, h: 0 };
  }

  compute() {
    const W = document.documentElement.clientWidth, H = window.innerHeight;
    const small = W <= 760, N = this.scenes.length;
    const R = small ? Math.min(W * .3, H * (H <= 700 ? .12 : .15)) : Math.min(W * .19, H * .33);
    const y = small ? H * (H <= 700 ? .21 : .25) : H * .5;
    const A = [.74, .28, .73, .28, .72].map(x => [W * (small ? .5 : x), y]);
    if (small) A[3][1] = H * (H <= 700 ? .23 : .265);
    this.view = { W, H, small, R, A, AS: [1, 1, 1, 1, 1] };
    this._fit();
    if (W !== this._base.w || Math.abs(H - this._base.h) > CW.Layout.HEIGHT_SLACK) {
      this._base = { w: W, h: H };
      this.sceneHeight = H * 2.2;
    }
    this.space.style.height = ((N - 1) * this.sceneHeight + H) + 'px';
    return this.view;
  }

  _fit() {
    const { W, H, small, R, A, AS } = this.view, { TOP, BOT, NEED } = CW.Layout;
    this.scenes.forEach((s, k) => {
      let f = 1;
      s.style.setProperty('--f', f);
      s.style.top = s.style.bottom = '';
      const tall = () => {
        s.style.height = 'auto';
        s.style.bottom = 'auto';
        const h = s.offsetHeight;
        s.style.height = s.style.bottom = '';
        return h;
      };
      const max = small ? H - BOT - TOP - H * .2 : H - TOP - BOT;
      let th = tall();
      while (th > max && f > .6) {
        f -= .04;
        s.style.setProperty('--f', f.toFixed(2));
        th = tall();
      }
      if (!small) return;
      const textTop = Math.min(H * (H <= 700 ? .36 : .44), H - BOT - th);
      s.style.top = textTop + 'px';
      const half = k === 3 ? Math.min(W * .187, H * .105) * 1.35 : NEED[k] * R, room = textTop - TOP;
      if (A[k][1] - half < TOP + 2 || A[k][1] + half > textTop - 4) {
        A[k][1] = TOP + room / 2;
        AS[k] = Math.min(1, (room - 8) / (2 * half));
      }
    });
    const last = this.scenes.length - 1;
    const q = small ? Math.max(108, R * 1.2 * AS[last]) : R * .95;
    this.qr.style.width = q + 'px';
    this.qr.style.left = A[last][0] + 'px';
    this.qr.style.top = A[last][1] + 'px';
  }
};
