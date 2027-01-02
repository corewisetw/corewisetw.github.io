/* ============================================================
   config.js — 全站設定(單一來源)
   網址、各語言的 JS 文字、開場與轉場時間、效能上限,只改這裡。
   ============================================================ */
window.CW = window.CW || {};

/** 依頁面語言(<html lang>)挑文字;HTML 本身的文字翻譯在 scripts/i18n/ */
CW.TEXT = Object.freeze({
  'zh-Hant': {
    SITE_URL: 'https://corewise.me/',
    COPY_OK: '已複製連結',
    COPY_FAIL: '無法自動複製，請長按上方網址',
    /** 章節點的名稱,順序對應 index.html 的 .scene */
    SCENE_NAMES: ['首頁', '盧恩占卜', '店家合作', '理念', '合作', '分享與聯絡'],
    /** 合作場景用點拼出的兩行字(第二行最後一個字是金色) */
    WORDS: ['有想法', '想一起做？'],
    /** 理念三角的三個圓 */
    TRIAD: ['芯', '睿', '心'],
  },
  en: {
    SITE_URL: 'https://corewise.me/en/',
    COPY_OK: 'Link copied',
    COPY_FAIL: 'Could not copy. Press and hold the address above.',
    SCENE_NAMES: ['Home', 'Rune', 'For shops', 'Philosophy', 'Work with us', 'Share and contact'],
    WORDS: ['Got an idea?', "Let's build it!"],
    TRIAD: ['Core', 'Wise', 'Heart'],
  },
});

CW.config = Object.freeze({
  ...(CW.TEXT[document.documentElement.lang] || CW.TEXT['zh-Hant']),
  /** 開場(毫秒):聚成一點 → 停 → 展開。文字在展開途中就淡入,不等動畫跑完 */
  INTRO: { gather: 1000, hold: 300, open: 1100 },
  /** 轉場進來後,流面掃過、圖形成像的時間(自己播,不跟捲軸) */
  FORM_MS: 2600,
  /** 點導覽跳場景的轉場時間 */
  WARP_MS: 2400,
  /** 效能:畫面靜止(沒在捲、沒在轉場)時的重畫上限 */
  IDLE_FPS: 30,
  /** 效能:畫布解析度上限(倍率與總像素) */
  MAX_DPR: 2,
  MAX_PIXELS: 4.5e6,
});
