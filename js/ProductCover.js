/* ============================================================
   ProductCover — 產品封面(含「固定封面」fallback)
   規則:
     1) 產品沒有封面  → 用 CSS 的預設封面 assets/cover-default.svg(.cover 本身就有,不需 JS)。
     2) 產品有封面    → 在卡片上寫 data-cover="路徑",本 class 會預載後套上。
     3) 封面載入失敗  → 自動退回固定封面,卡片不會破圖或留白。
   新增產品的封面:<a class="pcard" data-cover="assets/covers/my-product.jpg"> 即可。
   用法:new CW.ProductCover('.pcard', CW.config.DEFAULT_COVER).init()
   ============================================================ */
window.CW = window.CW || {};

CW.ProductCover = class ProductCover {
  constructor(cardSelector, defaultCover) {
    this.cardSelector = cardSelector;
    this.defaultCover = defaultCover;
  }

  init() {
    document.querySelectorAll(this.cardSelector).forEach(card => {
      const cover = card.querySelector('.cover');
      if (!cover) return;
      const src = card.dataset.cover;
      this._apply(cover, src || this.defaultCover);
    });
    return this;
  }

  _apply(coverEl, src) {
    const img = new Image();
    img.onload = () => { coverEl.style.backgroundImage = `url("${src}")`; };
    img.onerror = () => {
      // 自訂封面壞掉 → 退回固定封面
      if (src !== this.defaultCover) this._apply(coverEl, this.defaultCover);
    };
    img.src = src;
  }
};
