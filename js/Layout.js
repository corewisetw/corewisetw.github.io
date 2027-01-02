/* ============================================================
   Layout — 依視窗大小算版面
   輸出 view:{ W, H, small, R, A(各場景圖形中心), AS(圖形縮放) }
   並讓文字放得下(縮小 --f)、擺好 QR、撐開捲動高度。
   只在尺寸改變時執行(會觸發 reflow,不要放進動畫迴圈)。
   用法:const layout = new CW.Layout({ scenes, qr, space, art }); layout.compute()
   圖形種類讀 scenes[k].dataset.art,左右位置看 .l / .r。
   間距規範(docs/DESIGN.md §5,smoke S 項會量):
     直向堆疊(手機、直式平板):導覽→圖、文字→章節點 ≥ 32(矮螢幕 22)且相等;圖→文字 32~88。
     左右並排(電腦):圖離視窗邊、離文字欄至少一個 --margin;圖與文字同一條水平中線。
     data-backdrop(首幕,直向堆疊):圖放大到外圈碰到大標底部,靠近文字處淡出(veil)。
   ============================================================ */
window.CW = window.CW || {};

CW.Layout = class Layout {
  /** 導覽列高度、章節點上緣到視窗底 */
  static TOP = 56;
  static BOT = 50;
  /** 直向堆疊版面的條件;css/layout.css、components.css 與 smoke 用同一句 */
  static STACKED = '(max-width:760px),(orientation:portrait) and (max-width:1100px)';
  static GAP = [32, 88];
  /** 手機網址列收合造成的高度變化小於這個值,就不改捲動高度(避免畫面跳動) */
  static HEIGHT_SLACK = 160;

  constructor({ scenes, qr, space, art }) {
    this.art = art;
    this.scenes = scenes;
    this.qr = qr;
    this.space = space;
    this.view = null;
    this.sceneHeight = 0;
    this._base = { w: 0, h: 0 };
  }

  compute() {
    const W = document.documentElement.clientWidth, H = window.innerHeight;
    const small = matchMedia(CW.Layout.STACKED).matches, N = this.scenes.length;
    const R = small ? Math.min(W * .33, H * (H <= 700 ? .13 : .165)) : Math.min(W * .17, H * .29);
    /* 中心與縮放在 _fit 決定 */
    this.view = { W, H, small, R, A: this.scenes.map(() => [W / 2, H / 2]), AS: this.scenes.map(() => 1), veil: this.scenes.map(() => null) };
    this._fit();
    this._placeQr();
    if (W !== this._base.w || Math.abs(H - this._base.h) > CW.Layout.HEIGHT_SLACK) {
      this._base = { w: W, h: H };
      this.sceneHeight = H * 2.2;
    }
    this.space.style.height = ((N - 1) * this.sceneHeight + H) + 'px';
    return this.view;
  }

  _fit() {
    const { TOP, BOT } = CW.Layout, { H, small } = this.view;
    this.scenes.forEach((s, k) => {
      s.style.setProperty('--air', '0px');
      s.style.top = s.style.bottom = '';
      if (small) this._stack(s, k, H - TOP - BOT);
      else this._sideBySide(s, k, H - TOP - BOT);
    });
  }

  /** 把文字縮到 max 以內,回傳高度 */
  _textHeight(s, max) {
    const tall = () => {
      s.style.height = 'auto';
      s.style.bottom = 'auto';
      const h = s.offsetHeight;
      s.style.height = s.style.bottom = '';
      return h;
    };
    let f = 1;
    s.style.setProperty('--f', f);
    let th = tall();
    while (th > max && f > .6) {
      f -= .04;
      s.style.setProperty('--f', f.toFixed(2));
      th = tall();
    }
    return th;
  }

  /** 手機:圖在上、文字在下 */
  _stack(s, k, room) {
    const { TOP, GAP } = CW.Layout, { W, H, A, AS } = this.view;
    const PAD = H <= 700 ? 22 : 32;
    const box = this.art.box(s.dataset.art, this.view), artH = box.up + box.down, min = 2 * PAD + GAP[0];
    /* 字優先:圖最少保留 H*.16,其餘給文字 */
    let th = this._textHeight(s, room - min - H * .16);
    const fit = () => Math.max(.3, Math.min(1, (room - th - min) / artH, (W - 32) / (2 * box.half)));
    let z = fit();
    /* 有多的高度:先給一點行距,再給圖文間距,剩下上下平分 */
    const air = Math.max(0, Math.min(8, (room - th - artH * z - min) * .2 / Math.max(1, s.children.length - 1)));
    if (air > 0) {
      s.style.setProperty('--air', air.toFixed(1) + 'px');
      s.style.height = 'auto';
      s.style.bottom = 'auto';
      th = s.offsetHeight;
      s.style.height = s.style.bottom = '';
      z = fit();
    }
    const extra = Math.max(0, room - th - artH * z - min);
    const gap = Math.min(GAP[1], GAP[0] + extra * .4);
    const pad = Math.max(0, (room - th - artH * z - gap) / 2);
    AS[k] = z;
    A[k] = [W / 2, TOP + pad + box.up * z];
    const textTop = Math.round(TOP + pad + artH * z + gap);
    s.style.top = textTop + 'px';
    if (s.dataset.backdrop !== undefined) this._backdrop(s, k, box, textTop);
  }

  /** 圖放大當背景:外圈到大標底部;越靠近文字越淡,不搶字。文字位置不變。 */
  _backdrop(s, k, box, textTop) {
    const { TOP } = CW.Layout, { W, A, AS, veil } = this.view;
    const title = s.querySelector('h1');
    const reach = textTop + title.offsetTop + title.offsetHeight;
    const half = Math.min((reach - TOP - 8) / 2, W * .48);
    AS[k] = half / box.half;
    A[k] = [W / 2, reach - half];
    veil[k] = { from: textTop - 90, to: textTop + 6, min: .14 };   // 小標開始就是最淡
  }

  /** 電腦:文字一側、圖在另一側剩下空間的正中央 */
  _sideBySide(s, k, room) {
    const { W, H, A, AS } = this.view;
    this._textHeight(s, room - 32);
    const margin = Math.max(32, Math.min(96, W * .06)), left = s.classList.contains('l');
    const rect = s.getBoundingClientRect();
    const from = left ? rect.right + margin : margin, to = left ? W - margin : rect.left - margin;
    const box = this.art.box(s.dataset.art, this.view), artH = box.up + box.down;
    const z = Math.max(.3, Math.min(1, (to - from) / (2 * box.half), (room - 112) / artH, H * .68 / artH));
    AS[k] = z;
    A[k] = [(from + to) / 2, H / 2 + (box.up - box.down) / 2 * z];
  }

  _placeQr() {
    const { small, R, A, AS } = this.view;
    const last = this.scenes.length - 1;
    const q = Math.max(120, R * (small ? 1.2 : .95) * AS[last]);
    this.qr.style.width = q + 'px';
    this.qr.style.left = A[last][0] + 'px';
    this.qr.style.top = A[last][1] + 'px';
  }
};
