/* ============================================================
   SceneUI — 文字場景、QR、章節點的顯示狀態
   效能:記住上次寫進 DOM 的值,沒變就不寫(動畫迴圈每幀都會呼叫)。
   用法:new CW.SceneUI({ scenes, qr, dots, names, calm, onPick }).update(i, m, to)
   ============================================================ */
window.CW = window.CW || {};

CW.SceneUI = class SceneUI {
  constructor({ scenes, qr, dots, names, calm, onPick }) {
    this.scenes = scenes;
    this.qr = qr;
    this.calm = calm;
    this._last = [];
    this._qrAlpha = null;
    this._current = -1;
    this.buttons = names.map((name, k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.action = 'jump';
      b.setAttribute('aria-label', name);
      b.addEventListener('click', () => onPick(k));
      dots.appendChild(b);
      return b;
    });
  }

  update(i, m, to) {
    const { seg, smooth } = CW.math;
    const N = this.scenes.length, j = to ?? i + 1, dir = j > i ? 1 : -1;
    this.scenes.forEach((s, k) => {
      let o = 0;
      if (k === i) o = 1 - seg(m, 0, .18);
      if (k === j) o = smooth(seg(m, .74, 1));
      const y = this.calm || o <= .02 ? 0 : (k === i ? -dir : dir) * (1 - o) * 40;
      const key = o > .02 ? o.toFixed(3) + '/' + y.toFixed(1) : 'off';
      if (this._last[k] === key) return;
      this._last[k] = key;
      s.style.visibility = o > .02 ? 'visible' : 'hidden';
      s.style.opacity = o;
      s.style.transform = y ? `translateY(${y}px)` : 'none';
    });

    const end = j === N - 1 ? smooth(seg(m, .88, 1)) : i === N - 1 ? 1 - seg(m, 0, .18) : 0;
    if (end !== this._qrAlpha) {
      this._qrAlpha = end;
      this.qr.style.opacity = end;
      this.qr.style.visibility = end > .05 ? 'visible' : 'hidden';
    }

    const now = to ?? (m > .6 ? j : i);
    if (now !== this._current) {
      this._current = now;
      this.buttons.forEach((b, k) => b.setAttribute('aria-current', String(k === now)));
    }
  }
};
