/* ============================================================
   Layout — 依視窗大小算版面
   輸出 view:{ W, H, small, R, A(各場景圖形中心), AS(圖形縮放) }
   並讓文字放得下(縮小 --f)、擺好 QR、撐開捲動高度。
   只在尺寸改變時執行(會觸發 reflow,不要放進動畫迴圈)。
   用法:const layout = new CW.Layout({ scenes, qr, space }); layout.compute()
   圖形種類讀 scenes[k].dataset.art,左右位置看 .l / .r。
   手機:圖和文字依剩下的高度上下分散,避免全擠在上半部。
   ============================================================ */
window.CW = window.CW || {};

CW.Layout = class Layout {
  static TOP = 58;
  static BOT = 56;
  /** 各種圖形需要的半高(R 的倍數) */
  static NEED = { tunnel: 1.08, rune: 1.02, cafe: 1.12, triad: 1.12, spiral: 1.47 };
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
    const R = small ? Math.min(W * .33, H * (H <= 700 ? .13 : .165)) : Math.min(W * .19, H * .33);
    /* 文字在左,圖形就在右;手機一律置中,高度在 _fit 決定 */
    const A = this.scenes.map(s => [W * (small ? .5 : s.classList.contains('l') ? .73 : .28), H * (small ? .25 : .5)]);
    this.view = { W, H, small, R, A, AS: this.scenes.map(() => 1) };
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
    const room = H - TOP - BOT;
    this.scenes.forEach((s, k) => {
      let f = 1;
      s.style.setProperty('--f', f);
      s.style.setProperty('--air', '0px');
      s.style.top = s.style.bottom = '';
      const tall = () => {
        s.style.height = 'auto';
        s.style.bottom = 'auto';
        const h = s.offsetHeight;
        s.style.height = s.style.bottom = '';
        return h;
      };
      const max = small ? room - H * .2 : room;
      let th = tall();
      while (th > max && f > .6) {
        f -= .04;
        s.style.setProperty('--f', f.toFixed(2));
        th = tall();
      }
      if (!small) return;
      const art = s.dataset.art;
      const half = art === 'words' ? Math.min(W * .187, H * .105) * 1.35 : NEED[art] * R;
      AS[k] = Math.max(.3, Math.min(1, (room - th - 24) / (2 * half)));
      const artH = 2 * half * AS[k];
      /* 有多的高度:一部分給行距,其餘分給上、中、下 */
      const air = Math.max(0, Math.min(10, (room - artH - th) * .2 / Math.max(1, s.children.length - 1)));
      s.style.setProperty('--air', air.toFixed(1) + 'px');
      th = tall();
      const free = Math.max(0, room - artH - th), pad = free * .3;
      A[k][1] = TOP + pad + artH / 2;
      s.style.top = Math.round(TOP + pad + artH + (free - 2 * pad)) + 'px';
    });
    const last = this.scenes.length - 1;
    const q = small ? Math.max(108, R * 1.2 * AS[last]) : R * .95;
    this.qr.style.width = q + 'px';
    this.qr.style.left = A[last][0] + 'px';
    this.qr.style.top = A[last][1] + 'px';
  }
};
