/* ============================================================
   app.js — 組裝入口(Composition Root)
   只負責「把各個 class new 出來、接上線」,不放業務邏輯。
   載入順序:config → 各 class → app.js(見 index.html 底部)。
   最後設 CW.ready(撤掉載入動畫);沒設到的話 index.html 會重試、再退回直排版面。
   ============================================================ */
(function () {
  const root = document.documentElement;
  /* 有些內嵌瀏覽器剛打開時畫面大小是 0,畫布會算不出東西:等有大小再啟動 */
  const sized = () => root.clientWidth > 0 && window.innerHeight > 0;

  function boot() {
    const { config } = CW;
    const css = getComputedStyle(root);
    const token = name => css.getPropertyValue(name).trim();
    const palette = Object.freeze({
      bg: token('--bg'), card: token('--card'), fg: token('--fg'), white: token('--white'),
      brand: token('--brand'), brand2: token('--brand-2'), gold: token('--gold'),
    });

    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scenes = [...document.querySelectorAll('.scene')];
    const qr = document.getElementById('qr');
    const settings = scenes.map(s => ({ art: s.dataset.art, bg: token(s.dataset.bg), accent: token(s.dataset.accent) }));
    const rnd = CW.math.rng(9);

    const painter = new CW.Painter(document.getElementById('cv'));
    const sky = new CW.Sky(painter, rnd);
    const comet = new CW.Comet(painter, rnd);
    const art = new CW.SceneArt(painter, palette, new CW.Words(painter, palette, calm, config.WORDS), config.TRIAD);
    const layout = new CW.Layout({ scenes, qr, space: document.getElementById('space'), art });
    const pointer = new CW.Pointer({ painter, palette, calm }).listen();
    const stage = new CW.Stage({ painter, sky, comet, art, layout, palette, rnd, scenes: settings, pointer, calm, formMs: config.FORM_MS });
    const ui = new CW.SceneUI({ scenes, qr, dots: document.getElementById('dots'), names: config.SCENE_NAMES, calm, onPick: k => director.jump(k) });
    const director = new CW.Director({ config, painter, layout, stage, ui, main: document.querySelector('main'), scenes, calm });

    document.querySelectorAll('[data-go]').forEach(el => el.addEventListener('click', e => {
      e.preventDefault();
      director.jump(scenes.findIndex(s => s.id === el.dataset.go));
    }));
    document.querySelector('[data-action="skip"]').addEventListener('click', () => director.skipIntro());
    new CW.CopyLink({ url: config.SITE_URL, out: document.getElementById('said'), ok: config.COPY_OK, fail: config.COPY_FAIL }).init();
    document.getElementById('yr').textContent = new Date().getFullYear();

    /* 切換語言時停在同一個場景 */
    const lang = document.querySelector('a.lang');
    lang.addEventListener('click', () => {
      const k = Math.round(director.shown);
      lang.hash = k ? scenes[k].id : '';
    });

    director.start();

    CW.director = director; // 供除錯 / 測試取用
    CW.ready = true;
    root.classList.add('ready');
    try { sessionStorage.removeItem('cw-retry'); } catch (e) {}
  }

  if (sized()) { boot(); return; }
  CW.waiting = true;
  (function wait() {
    if (!sized()) { setTimeout(wait, 50); return; }
    try { boot(); } catch (e) { root.classList.remove('js', 'loading'); throw e; }
  })();
})();
