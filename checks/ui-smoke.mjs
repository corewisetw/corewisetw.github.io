// 芯睿 CoreWise 官網 — E2E / UIUX 冒煙自檢
// 目的：改完程式碼後「自己開瀏覽器驗」，把跑版、按鈕不一致、死連結擋在上線前。
// 跑法（擇一）：
//   1) 本機(推之前)：        node checks/run-local.mjs ui-smoke
//   2) 有 BrowserPool 的環境： node pool-run.mjs checks/ui-smoke.mjs   (測線上站)
// 回傳 { pass, summary, failed[], results[] }；pass=false 代表有問題要修，不准說「完成」。
async (page) => {
  const SITE = globalThis.CW_SITE || 'https://corewise.me/';
  const results = [];
  const ok = (test, pass, detail) => results.push({ test, pass: !!pass, detail });
  const url = (hash = '') => SITE + '?cb=' + Date.now() + hash; // 時間戳:避開瀏覽器自己的快取
  const jsErrors = [];
  const badRequests = [];
  page.on('pageerror', e => jsErrors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) badRequests.push(r.status() + ' ' + r.url()); });

  const ready = () => page.waitForFunction(() => window.CW && CW.ready, null, { timeout: 10000 });
  const introDone = () => page.waitForFunction(() => !document.documentElement.classList.contains('loading') && !CW.director.intro, null, { timeout: 15000 });
  const sceneShown = id => page.waitForFunction(i => { const s = document.getElementById(i), c = getComputedStyle(s); return c.visibility === 'visible' && +c.opacity > .99; }, id, { timeout: 12000 }).then(() => true, () => false);
  const IDS = ['top', 'products', 'dashun', 'about', 'contact', 'share'];

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(url(), { waitUntil: 'load' });
  await ready();

  // ── A. 基本健康 ──
  const EN = new URL(SITE).pathname.startsWith('/en/');
  ok('A1 標題與語言正確', (await page.title()).includes('CoreWise') && await page.evaluate(() => document.documentElement.lang) === (EN ? 'en' : 'zh-Hant'));

  // ── E. 開場:播放中有「略過開場」,自己跑完會出現首頁;按略過立刻出現 ──
  ok('E1 開場中顯示略過鈕、導覽隱藏', await page.evaluate(() => getComputedStyle(document.getElementById('skip')).display !== 'none' && getComputedStyle(document.querySelector('header.top')).visibility === 'hidden'));
  await introDone();
  ok('E2 開場自己跑完 → 首頁可見', await sceneShown('top'));
  await page.goto(url(), { waitUntil: 'load' });
  await ready();
  await page.locator('#skip').click();
  ok('E3 略過開場 → 首頁立即可見', await sceneShown('top') && await page.locator('#skip').isHidden());

  // ── 正常動態:導覽 / 章節點的轉場會到得了目的地 ──
  await page.locator('header.top a.main').click();
  ok('H1 「合作洽談」轉場到合作場景', await sceneShown('contact'));
  await page.locator('#dots button').nth(1).click();
  ok('H2 章節點轉場到產品場景', await sceneShown('products'));
  await page.waitForFunction(() => !CW.director.warp);
  await page.mouse.wheel(0, 900 * 2.2); // 一個場景的捲動距離
  ok('H3 滑鼠捲動會換場景', await sceneShown('dashun'));

  // ── C / D. 連結、按鈕 ──
  const links = await page.evaluate(() => [...document.querySelectorAll('a,button')].map(el => {
    const href = el.getAttribute('href');
    const broken = el.tagName === 'A'
      ? !href || (href.startsWith('#') && !document.getElementById(href.slice(1)))
      : !el.dataset.action;
    const s = getComputedStyle(el);
    return { txt: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 12), href, broken, leak: el.tagName === 'BUTTON' && (s.borderTopStyle === 'outset' || s.backgroundColor === 'rgb(240, 240, 240)') };
  }));
  ok('C1 無壞連結（錨點存在、按鈕有行為）', links.every(l => !l.broken), links.filter(l => l.broken).map(l => `${l.txt}→${l.href}`).join(', '));
  ok('D1 按鈕無瀏覽器預設樣式外洩', links.every(l => !l.leak), links.filter(l => l.leak).map(l => l.txt).join(', '));

  // ── J / N. 信箱與產品連結 ──
  const mails = await page.evaluate(() => [...document.querySelectorAll('a[href^="mailto:"]')].map(a => a.getAttribute('href')));
  ok('J1 信箱皆為 corewise999@corewise.me', mails.length > 0 && mails.every(m => m === 'mailto:corewise999@corewise.me'), mails.join(','));
  const raw = await (await page.request.get(url())).text();
  ok('J2 送到瀏覽器的 HTML 信箱沒被 Cloudflare 遮蔽', !raw.includes('email-protection'));
  const rune = await page.evaluate(() => [...document.querySelectorAll('a[href*="rune"]')].map(a => a.href));
  ok('N1 盧恩占卜連到 https://rune-ai.corewise.me/', rune.length >= 1 && rune.every(h => h === 'https://rune-ai.corewise.me/'), rune.join(','));

  // ── O. 分享預覽圖 ──
  const og = await page.evaluate(async () => {
    const src = document.querySelector('meta[property="og:image"]')?.content;
    if (!src) return 'no og:image';
    const u = new URL(src), img = new Image();
    img.src = u.pathname + u.search; // 用本站路徑載,本機也測得到
    await img.decode().catch(() => {});
    return `${img.naturalWidth}x${img.naturalHeight}`;
  });
  ok('O1 og:image 存在且為 1200×630', og === '1200x630', og);

  const shop = await page.evaluate(() => [...document.querySelectorAll('a[href*="dashun"]')].map(a => a.href));
  ok('N2 店家作品連到 https://dashun.corewise.me/', shop.includes('https://dashun.corewise.me/'), shop.join(','));

  // ── G. 複製連結 ──
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await page.locator('#dots button').nth(5).click();
  await sceneShown('share');
  await page.locator('[data-action="copy"]').click();
  await page.waitForTimeout(200);
  const copied = await page.evaluate(async () => ({ said: document.getElementById('said').textContent, clip: await navigator.clipboard.readText().catch(() => null) }));
  const want = await page.evaluate(() => ({ said: CW.config.COPY_OK, url: CW.config.SITE_URL }));
  ok('G1 複製連結有回饋、剪貼簿是本語言的網址', copied.said === want.said && want.url === 'https://corewise.me/' + (EN ? 'en/' : '') && (copied.clip === null || copied.clip === want.url), JSON.stringify(copied));

  // ── F. QR ──
  const qr = await page.waitForFunction(() => { const b = document.getElementById('qr'), i = b.querySelector('img'), r = i.getBoundingClientRect(); return getComputedStyle(b).visibility === 'visible' && i.complete && i.naturalWidth === 200 && r.width >= 90 ? Math.round(r.width) : false; }, null, { timeout: 5000 }).then(h => h.jsonValue(), () => 0);
  ok('F1 分享場景的 QR 有顯示', qr >= 90, `width=${qr}`);

  // ── L. 網址錨點直達(舊連結 #products / #about / #contact 不能壞) ──
  for (const id of ['products', 'about', 'contact']) {
    await page.goto('about:blank');
    await page.goto(url('#' + id), { waitUntil: 'load' });
    await ready();
    ok(`L #${id} 直達、不播開場`, await sceneShown(id) && await page.evaluate(() => !document.documentElement.classList.contains('loading')));
  }

  // ── R. 多語系:切換鈕換到另一語言、停在同一場景;hreflang 兩邊都有 ──
  const alternates = await page.evaluate(() => [...document.querySelectorAll('link[rel="alternate"][hreflang]')].map(l => l.hreflang + '=' + l.href));
  ok('R1 hreflang 有中英文', alternates.includes('zh-Hant=https://corewise.me/') && alternates.includes('en=https://corewise.me/en/'), alternates.join(' '));
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto(url('#about'), { waitUntil: 'load' });
  await ready();
  await sceneShown('about');
  ok('R2 手機上語言切換鈕看得到', await page.locator('a.lang').isVisible());
  await page.locator('a.lang').click();
  await page.waitForURL(u => u.pathname.startsWith('/en/') !== EN, { timeout: 8000 }).catch(() => {});
  await ready();
  const switched = new URL(page.url());
  ok('R3 切換語言後停在同一場景', switched.pathname.startsWith('/en/') !== EN && switched.hash === '#about' && await sceneShown('about'), switched.pathname + switched.hash);
  await page.setViewportSize({ width: 1280, height: 900 });

  // ── B / H. 各種視窗:每個場景都放得下(不壓導覽、章節點、QR),無橫向溢出 ──
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(url(), { waitUntil: 'load' });
  await ready();
  ok('M1 減少動態:不播開場、首頁直接可見', await sceneShown('top') && await page.locator('#skip').isHidden());
  for (const [w, h] of [[1440, 900], [1280, 650], [768, 1024], [414, 896], [390, 844], [375, 667], [360, 640], [327, 664]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(250);
    const bad = [];
    for (let k = 0; k < IDS.length; k++) {
      await page.evaluate(n => CW.director.jump(n), k);
      if (!await sceneShown(IDS[k])) { bad.push(IDS[k] + ':看不到'); continue; }
      const issue = await page.evaluate(id => {
        const s = document.getElementById(id);
        const boxes = [...s.children].map(c => c.getBoundingClientRect()).filter(r => r.height > 1);
        const top = Math.min(...boxes.map(r => r.top)), bottom = Math.max(...boxes.map(r => r.bottom));
        const head = document.querySelector('header.top').getBoundingClientRect().bottom;
        const dots = document.getElementById('dots').getBoundingClientRect().top;
        const q = document.getElementById('qr').getBoundingClientRect();
        const out = [];
        if (top < head) out.push(`壓導覽${Math.round(head - top)}px`);
        if (bottom > dots + 1) out.push(`壓章節點${Math.round(bottom - dots)}px`);
        if (id === 'share' && boxes.some(r => r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top)) out.push('QR 蓋到文字');
        if (document.documentElement.scrollWidth - document.documentElement.clientWidth > 1) out.push('橫向溢出');
        return out.join('、');
      }, IDS[k]);
      if (issue) bad.push(IDS[k] + ':' + issue);
    }
    ok(`B ${w}×${h} 各場景版面正常`, bad.length === 0, bad.join(' / '));
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  // ── S. 間距規範(redline):量畫布上圖形的實際邊界與文字的距離 ──
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(url(), { waitUntil: 'load' });
  await ready();
  await page.evaluate(() => document.fonts.ready);
  for (const [w, h] of [[320, 568], [360, 640], [360, 730], [390, 844], [432, 843], [768, 1024], [1280, 800], [1440, 900]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(300);
    const bad = [];
    for (const id of IDS) {
      await page.evaluate(i => CW.director.jump(CW.director.ids.indexOf(i)), id);
      await sceneShown(id);
      const issue = await page.evaluate(id => {
        const d = CW.director, stars = d.stage.sky.stars;
        d.stage.sky.stars = () => {};           // 星星不算圖形
        d.paint(0);
        const cv = d.painter.canvas, px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, q = cv.width / cv.clientWidth;
        d.stage.sky.stars = stars;
        let l = 1e9, t = 1e9, r = -1, b = -1;
        for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) {
          const i = (y * cv.width + x) * 4;
          if (Math.abs(px[i] - px[0]) + Math.abs(px[i + 1] - px[1]) + Math.abs(px[i + 2] - px[2]) > 40) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
        }
        const art = { left: l / q, top: t / q, right: r / q, bottom: b / q };
        const sc = document.getElementById(id);
        const kids = [...sc.children].filter(c => !c.classList.contains('words')).map(c => c.getBoundingClientRect()).filter(k => k.height > 1);
        const top = kids[0].top, bottom = kids[kids.length - 1].bottom, box = sc.getBoundingClientRect();
        const head = document.querySelector('header.top').getBoundingClientRect().bottom;
        const dots = document.getElementById('dots').getBoundingClientRect().top;
        const out = [], need = (name, value, min) => { if (value < min - .5) out.push(`${name} ${Math.round(value)}<${min}`); };
        if ([...document.querySelectorAll('header.top nav a, .logo')].some(a => a.getClientRects().length && a.getBoundingClientRect().height > 44)) out.push('導覽列折行');
        if (matchMedia(CW.Layout.STACKED).matches && sc.dataset.backdrop !== undefined) {
          // 背景圖:要夠大、碰到大標,但文字區裡不能有亮點
          const title = sc.querySelector('h1').getBoundingClientRect(), tiny = Math.min(...[...sc.querySelectorAll('p')].map(n => parseFloat(getComputedStyle(n).fontSize)));
          need('內文字級', tiny, 10.5);
          need('導覽→圖', art.top - head, 4);
          need('圖寬', art.right - art.left, Math.min(innerWidth * .7, (title.bottom - head) * .75));
          need('圖伸到大標', art.bottom, title.top);
          let lit = 0, all = 0;
          for (let y = Math.round((top + 8) * q); y < Math.round(bottom * q) && y < cv.height; y++) for (let x = 0; x < cv.width; x++, all++) {
            const i = (y * cv.width + x) * 4;
            if (Math.abs(px[i] - px[0]) + Math.abs(px[i + 1] - px[1]) + Math.abs(px[i + 2] - px[2]) > 220) lit++;
          }
          if (lit / all > .003) out.push(`文字後面太亮 ${(lit / all * 100).toFixed(2)}%`);
          need('文字→章節點', dots - bottom, 20);
          kids.slice(1).forEach((k, i) => need('行距', k.top - kids[i].bottom, 8));
        } else if (matchMedia(CW.Layout.STACKED).matches) {
          const tiny = Math.min(...[...sc.querySelectorAll('p, li span')].map(n => parseFloat(getComputedStyle(n).fontSize)));
          need('內文字級', tiny, 10.5);
          need('導覽→圖', art.top - head, 20);
          need('圖→文字', top - art.bottom, 28);
          need('文字→章節點', dots - bottom, 20);
          if (Math.abs((art.top - head) - (dots - bottom)) > 28) out.push(`上下不平衡 ${Math.round(art.top - head)}/${Math.round(dots - bottom)}`);
          kids.slice(1).forEach((k, i) => need('行距', k.top - kids[i].bottom, 8));
        } else {
          const left = sc.classList.contains('l');
          need('圖→視窗邊', left ? innerWidth - art.right : art.left, 60);
          need('圖→文字欄', left ? art.left - box.right : box.left - art.right, 60);
          need('圖→導覽', art.top - head, 40);
          need('圖→章節點', dots - art.bottom, 40);
          const off = (art.top + art.bottom) / 2 - (top + bottom) / 2;
          if (Math.abs(off) > 24) out.push(`圖文中線差 ${Math.round(off)}`);
        }
        return out.join('、');
      }, id);
      if (issue) bad.push(id + ':' + issue);
    }
    ok(`S ${w}×${h} 間距符合規範`, bad.length === 0, bad.join(' / '));
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  // ── T. 游標效果:流星尾巴、三角網格、聚光 ──
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(url(), { waitUntil: 'load' });
  await ready();
  await page.waitForTimeout(300);
  await page.evaluate(() => CW.director.skipIntro());
  const busyPixels = () => page.evaluate(() => {      // 游標停留區(文字欄上方的空白)有多少非底色像素
    const cv = CW.director.painter.canvas, q = cv.width / cv.clientWidth;
    const d = cv.getContext('2d').getImageData(200 * q, 90 * q, 160 * q, 120 * q).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 0x1c) + Math.abs(d[i + 1] - 0x1b) + Math.abs(d[i + 2] - 0x18) > 6) n++;
    return n / (d.length / 4);
  });
  await page.mouse.move(2000, 2000);
  await page.waitForTimeout(300);
  const before = await busyPixels();
  for (let i = 0; i <= 20; i++) { await page.mouse.move(200 + i * 4, 150 + (i % 2) * 6); await page.waitForTimeout(16); }
  await page.waitForTimeout(250);
  const during = await busyPixels();
  ok('T1 游標附近有聚光與三角網格', during > before + .25, `${before.toFixed(2)} → ${during.toFixed(2)}`);
  await page.evaluate(() => dispatchEvent(new MouseEvent('mouseout', { relatedTarget: null })));
  await page.waitForTimeout(1500);
  const after = await busyPixels();
  ok('T2 游標離開後效果淡出', after < before + .08, `${after.toFixed(2)}`);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(url(), { waitUntil: 'load' });
  await ready();
  await page.mouse.move(300, 160);
  await page.mouse.move(320, 170);
  await page.waitForTimeout(300);
  ok('T3 減少動態時不啟用游標效果', await page.evaluate(() => !CW.director.stage.pointer.live));
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  // ── K. 文字對比 ≥ 4.5(含各場景底色) ──
  const low = await page.evaluate(() => {
    const css = getComputedStyle(document.documentElement);
    const lum = n => { const h = css.getPropertyValue(n).trim(); const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
    const pairs = [];
    for (const bg of ['--bg', '--card', '--scene-products', '--scene-shop', '--scene-contact']) for (const fg of ['--fg', '--muted', '--brand']) pairs.push([fg, bg]);
    pairs.push(['--on-brand', '--brand'], ['--on-brand', '--brand-2']);
    return pairs.map(([f, b]) => [f + '/' + b, ratio(f, b)]).filter(([, r]) => !(r >= 4.5)).map(([k, r]) => k + '=' + r.toFixed(2));
  });
  ok('K1 文字對比皆 ≥ 4.5', low.length === 0, low.join(', '));

  // ── P. 字型子集涵蓋頁面上所有的字(漏字就跑 node scripts/fonts.mjs) ──
  const missing = await page.evaluate(async () => {
    const have = new Set(await (await fetch('/assets/fonts/charset.txt', { cache: 'no-store' })).text());
    const text = document.body.textContent + [...document.querySelectorAll('[aria-label],[alt]')].map(e => (e.getAttribute('aria-label') || '') + (e.getAttribute('alt') || '')).join('') + CW.config.COPY_OK + CW.config.COPY_FAIL + CW.config.WORDS.join('') + CW.config.TRIAD.join('');
    return [...new Set(text)].filter(c => c >= ' ' && !have.has(c)).join('');
  });
  ok('P1 字型子集沒有缺字', missing === '', missing);

  // ── Q. JS 掛了 / 沒開:內容照樣看得到 ──
  const noJs = await page.context().browser().newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 800 } });
  const plain = await noJs.newPage();
  await plain.goto(url(), { waitUntil: 'load' });
  const visible = [];
  for (const id of IDS) visible.push(await plain.locator('#' + id).isVisible());
  ok('Q1 無 JS:五段內容都看得到', visible.every(Boolean), visible.join(','));
  await noJs.close();
  await page.route('**/js/app.js*', r => r.abort());
  await page.goto(url(), { waitUntil: 'load' });
  await page.waitForFunction(() => !document.documentElement.classList.contains('js'), null, { timeout: 8000 }).catch(() => {});
  ok('Q2 JS 一直載入失敗:退回直排版面,沒有卡在載入動畫', await page.locator('#about').isVisible() && !(await page.locator('#loader').isVisible()) && await page.evaluate(() => !document.documentElement.classList.contains('js')));
  await page.unroute('**/js/app.js*');

  // ── U. 載入過程:動畫、自動重試、畫面大小是 0 ──
  const fresh = async (setup) => {
    const ctx = await page.context().browser().newContext({ viewport: { width: 360, height: 730 } });
    const p = await ctx.newPage();
    await setup(p);
    return [ctx, p];
  };
  const started = p => p.waitForFunction(() => window.CW && CW.ready, null, { timeout: 8000 }).then(() => true, () => false);

  let release;
  const held = new Promise(r => { release = r; });
  let [ctx, p] = await fresh(p => p.route('**/js/app.js*', async r => { await held; await r.continue(); }));
  await p.goto(url(), { waitUntil: 'commit' });
  await p.waitForTimeout(900);
  ok('U1 載入中顯示載入動畫', await p.locator('#loader').isVisible());
  release();
  ok('U2 啟動後載入動畫撤掉', await started(p) && !(await p.locator('#loader').isVisible()));
  await ctx.close();

  let tries = 0;
  [ctx, p] = await fresh(p => p.route('**/js/Words.js*', r => (++tries === 1 ? r.abort() : r.continue())));
  await p.goto(url(), { waitUntil: 'commit' });
  await p.waitForTimeout(1500);
  ok('U3 少下載一支程式:自動重試後正常', await started(p) && tries === 2, `下載 ${tries} 次`);
  await ctx.close();

  [ctx, p] = await fresh(p => p.addInitScript(() => {
    let zero = true;
    const real = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth').get, h = window.innerHeight || 730;
    Object.defineProperty(Element.prototype, 'clientWidth', { configurable: true, get() { return zero ? 0 : real.call(this); } });
    Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => (zero ? 0 : h) });
    setTimeout(() => { zero = false; }, 800);
  }));
  const crashed = [];
  p.on('pageerror', e => crashed.push(e.message));
  await p.goto(url(), { waitUntil: 'load' });
  ok('U4 開啟瞬間畫面大小是 0:稍後正常啟動', await started(p) && crashed.length === 0, crashed[0]);
  await ctx.close();

  ok('A2 無 JS 錯誤', jsErrors.length === 0, jsErrors[0]);
  ok('A3 無 4xx / 5xx 資源', badRequests.filter(u => !u.includes('favicon')).length === 0, badRequests.join(', '));

  // ── 彙總 ──
  const failed = results.filter(r => !r.pass);
  return {
    pass: failed.length === 0,
    summary: `${results.length - failed.length}/${results.length} passed`,
    failed: failed.map(r => `${r.test}${r.detail ? ' (' + r.detail + ')' : ''}`),
    results,
  };
}
