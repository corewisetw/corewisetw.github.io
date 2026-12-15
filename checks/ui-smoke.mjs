// 芯睿 CoreWise 官網 — E2E / UIUX 冒煙自檢
// 目的：改完程式碼後「自己開瀏覽器驗」，把跑版、按鈕不一致、死連結擋在上線前。
// 跑法（擇一）：
//   1) 有 BrowserPool 的環境：  node pool-run.mjs checks/ui-smoke.mjs
//   2) 本機 standalone：        見 AGENTS.md 的 standalone 版說明
// 預設測線上站；要測本機改下面 SITE 即可。
// 回傳 { pass, summary, failed[], results[] }；pass=false 代表有問題要修，不准說「完成」。
async (page) => {
  const SITE = 'https://corewise.me/';
  const results = [];
  const ok = (test, pass, detail) => results.push({ test, pass: !!pass, detail });

  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });

  const jsErrors = [];
  page.on('pageerror', e => jsErrors.push(e.message));

  await page.setViewportSize({ width: 1280, height: 900 });
  // 加時間戳避開瀏覽器自己的 HTTP 快取(池瀏覽器會吃舊頁面)
  await page.goto(SITE + '?cb=' + Date.now(), { waitUntil: 'load' });
  await page.waitForTimeout(1300); // 等字型 / reveal / QR

  // ── A. 無 JS 錯誤、標題正確 ───────────────────────────────
  ok('A1 無 JS 錯誤', jsErrors.length === 0, jsErrors[0]);
  ok('A2 標題含「芯睿」', (await page.title()).includes('芯睿'));

  // ── B. 三種寬度無橫向溢出（RWD 跑版） ─────────────────────
  for (const w of [375, 768, 1280]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.waitForTimeout(250);
    const over = await page.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok(`B ${w}px 無橫向溢出`, over <= 1, `overflow=${over}px`);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.waitForTimeout(200);

  // ── C. 每個連結/按鈕：可點 + 目標有效（無壞連結） ──────────
  const links = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll('a,button').forEach(el => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const visible = s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
      const href = el.getAttribute('href');
      let broken = false;
      if (el.tagName === 'A') {
        if (href == null || href === '') broken = true;                         // 無 href
        else if (href.startsWith('#') && href !== '#') broken = !document.getElementById(href.slice(1)); // 錨點不存在
        // href="#" 視為佔位，交由 JS 攔截（另測），不算壞
      } else { // button
        broken = !(el.getAttribute('data-action') || el.getAttribute('onclick') || el.onclick); // 按鈕要有行為(data-action 由 js/ 的 class 綁定)
      }
      const dead = visible && (s.pointerEvents === 'none'); // 看得到卻點不到
      out.push({ tag: el.tagName, txt: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 12), href, visible, broken, dead });
    });
    return out;
  });
  const brokenLinks = links.filter(l => l.visible && l.broken);
  const deadLinks = links.filter(l => l.dead);
  ok('C1 無壞連結（錨點/按鈕行為）', brokenLinks.length === 0, brokenLinks.map(l => `${l.txt}→${l.href}`).join(', '));
  ok('C2 無「看得到卻點不到」', deadLinks.length === 0, deadLinks.map(l => l.txt).join(', '));

  // ── D. 原生 <button> 預設樣式沒有外洩（灰底 / outset 外框） ──
  const btnLeak = await page.evaluate(() => {
    const bad = [];
    document.querySelectorAll('button.btn').forEach(b => {
      const s = getComputedStyle(b);
      if (s.borderTopStyle === 'outset') bad.push((b.textContent || '').trim() + ':outset');
      if (s.backgroundColor === 'rgb(240, 240, 240)') bad.push((b.textContent || '').trim() + ':gray-bg');
    });
    return bad;
  });
  ok('D1 按鈕無瀏覽器預設樣式外洩', btnLeak.length === 0, btnLeak.join(', '));

  // ── E. 佔位連結 href="#" 點擊不跳頁頂、且有 toast 回饋 ──────
  const placeholder = page.locator('a[href="#"]').first();
  if (await placeholder.count()) {
    await page.evaluate(() => window.scrollTo(0, 400));
    await page.waitForTimeout(100);
    const before = await page.evaluate(() => window.scrollY);
    await placeholder.click({ force: true });
    await page.waitForTimeout(200);
    const after = await page.evaluate(() => window.scrollY);
    const toastShown = await page.locator('#toast.show').count() > 0;
    ok('E1 佔位連結不跳頁頂', Math.abs(after - before) < 30, `scroll ${before}→${after}`);
    ok('E2 佔位連結有 toast 回饋', toastShown);
  }

  // ── F. QR code 有渲染（canvas 或 img，取較大者；不同瀏覽器顯示不同） ──
  await page.evaluate(() => document.getElementById('share').scrollIntoView());
  // QR 函式庫是延後載入(近視窗或載入後 3 秒保底),所以「等它出現」而不是睡固定時間
  await page.waitForFunction(() => document.querySelector('#qr canvas, #qr img'), null, { timeout: 10000 }).catch(() => {});
  const qr = await page.evaluate(() => {
    let best = { w: 0, h: 0, tag: null };
    document.querySelectorAll('#qr canvas, #qr img').forEach(n => {
      const r = n.getBoundingClientRect();
      if (r.width > best.w) best = { w: Math.round(r.width), h: Math.round(r.height), tag: n.tagName };
    });
    return best;
  });
  ok('F1 QR 已渲染', qr.w >= 100 && qr.h >= 100, JSON.stringify(qr));

  // ── G. 分享 / 複製 函式存在 ───────────────────────────────
  const fns = await page.evaluate(() => ({ share: typeof (window.CW && CW.share && CW.share.share), copy: typeof (window.CW && CW.share && CW.share.copy) }));
  ok('G1 分享/複製(CW.share)存在', fns.share === 'function' && fns.copy === 'function', JSON.stringify(fns));

  // ── I. 固定封面:每張產品卡都有封面圖(預設封面或自訂),沒破圖 ──
  const covers = await page.evaluate(() => [...document.querySelectorAll('.pcard .cover')].map(c => getComputedStyle(c).backgroundImage));
  ok('I1 每張產品卡都有封面', covers.length > 0 && covers.every(b => b && b !== 'none' && b.includes('url(')), JSON.stringify(covers.map(b => b.slice(0, 50))));

  // ── J. 聯絡信箱正確(單一官方信箱) ──
  const mails = await page.evaluate(() => [...document.querySelectorAll('a[href^="mailto:"]')].map(a => a.getAttribute('href')));
  ok('J1 信箱皆為 corewise999@corewise.me', mails.length > 0 && mails.every(m => m === 'mailto:corewise999@corewise.me'), mails.join(','));

  // ── K. 護眼 / 深色:文字對比 ≥ 4.5、背景層級「只看亮度」也分得出(灰階可辨) ──
  const themeReport = await page.evaluate(() => {
    const root = document.documentElement;
    const lum = hex => { const m = hex.trim().match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i); if (!m) return null;
      const c = [1,2,3].map(i => parseInt(m[i],16)/255).map(v => v <= .03928 ? v/12.92 : Math.pow((v+.055)/1.055, 2.4));
      return .2126*c[0] + .7152*c[1] + .0722*c[2]; };
    const ratio = (a,b) => { const [x,y] = [lum(a),lum(b)].sort((p,q)=>q-p); return (x+.05)/(y+.05); };
    const out = {};
    for (const theme of ['eye', 'light', 'dark', 'a11y']) {
      root.dataset.theme = theme;
      const v = n => getComputedStyle(root).getPropertyValue(n);
      const t = {};
      t['fg/bg'] = ratio(v('--fg'), v('--bg'));
      t['muted/bg'] = ratio(v('--muted'), v('--bg'));
      t['muted-dim/bg'] = ratio(v('--muted-dim'), v('--bg'));
      t['muted/card'] = ratio(v('--muted'), v('--card'));
      t['muted-dim/card'] = ratio(v('--muted-dim'), v('--card'));
      t['brand/bg'] = ratio(v('--brand'), v('--bg'));
      t['brand/card'] = ratio(v('--brand'), v('--card'));
      t['on-brand/brand'] = ratio(v('--on-brand'), v('--brand'));
      t['on-brand/brand-2'] = ratio(v('--on-brand'), v('--brand-2'));
      const layers = { 'card/bg': ratio(v('--card'), v('--bg')), 'card-hi/card': ratio(v('--card-hi'), v('--card')) };
      out[theme] = { text: t, layers };
    }
    root.dataset.theme = 'eye';
    return out;
  });
  for (const theme of ['eye', 'light', 'dark', 'a11y']) {
    const min = theme === 'a11y' ? 7 : 4.5; // 無障礙主題要求 AAA(7:1)
    const low = Object.entries(themeReport[theme].text).filter(([, r]) => r < min).map(([k, r]) => k + '=' + r.toFixed(2));
    ok(`K1 ${theme} 文字對比皆 ≥ ${theme === 'a11y' ? 7 : 4.5}`, low.length === 0, low.join(', '));
    const flat = Object.entries(themeReport[theme].layers).filter(([, r]) => r < 1.05).map(([k, r]) => k + '=' + r.toFixed(2));
    ok(`K2 ${theme} 背景層級亮度可辨(灰階)`, flat.length === 0, flat.join(', '));
  }

  // ── L. 主題下拉:預設護眼、可選四種、會記住、鍵盤可操作 ──
  const themeState = () => page.evaluate(() => ({ th: document.documentElement.dataset.theme, saved: localStorage.getItem('cw-theme'), exp: document.querySelector('.theme-btn').getAttribute('aria-expanded'), menuHidden: document.getElementById('themeMenu').hidden, label: document.querySelector('.theme-label').textContent }));
  const pick = async (t) => { await page.locator('.theme-btn').click(); await page.waitForTimeout(120); await page.locator(`[data-theme-value="${t}"]`).click(); await page.waitForTimeout(150); };
  await page.evaluate(() => localStorage.removeItem('cw-theme'));
  const t0 = await themeState();
  ok('L1 預設為護眼模式', t0.th === 'eye' && t0.label === '護眼', JSON.stringify(t0));
  await page.locator('.theme-btn').click(); await page.waitForTimeout(120);
  const open = await themeState();
  ok('L2 點按鈕展開四個選項', open.exp === 'true' && !open.menuHidden && (await page.locator('.theme-opt').count()) === 4, JSON.stringify(open));
  await page.keyboard.press('Escape'); await page.waitForTimeout(120);
  const esc = await themeState();
  ok('L3 Esc 可關閉選單', esc.exp === 'false' && esc.menuHidden, JSON.stringify(esc));
  const seen = {};
  for (const t of ['light', 'dark', 'a11y', 'eye']) { await pick(t); const st = await themeState(); seen[t] = st.th === t && st.saved === t && st.menuHidden; }
  ok('L4 四個主題皆可切換並記住', Object.values(seen).every(Boolean), JSON.stringify(seen));

  // ── M. 無障礙主題:光暈關閉、連結有底線、字放大、按鈕仍可見 ──
  await pick('a11y');
  const a11y = await page.evaluate(() => {
    const cs = (sel, p) => getComputedStyle(document.querySelector(sel))[p];
    return { orbs: cs('.bg-orbs', 'display'), underline: cs('.foot-col a', 'textDecorationLine'), fs: parseFloat(cs('body', 'fontSize')), anim: cs('.btn', 'transitionDuration') };
  });
  ok('M1 a11y:無背景裝飾、連結底線、字 ≥ 18px、無轉場', a11y.orbs === 'none' && a11y.underline.includes('underline') && a11y.fs >= 18 && parseFloat(a11y.anim) === 0, JSON.stringify(a11y));
  await pick('eye');

  // ── O. 四個主題 × 手機寬度:無橫向溢出、品牌名不折行(a11y 放大字最容易跑版) ──
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(200);
  const rwd = {};
  for (const t of ['eye', 'light', 'dark', 'a11y']) {
    rwd[t] = await page.evaluate(th => { document.documentElement.dataset.theme = th; const b = document.querySelector('header .brand').getBoundingClientRect(); return { over: document.documentElement.scrollWidth - document.documentElement.clientWidth, brandH: Math.round(b.height) }; }, t);
  }
  await page.evaluate(() => { document.documentElement.dataset.theme = 'eye'; });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.waitForTimeout(200);
  ok('O1 四主題手機寬度:無溢出、品牌名單行', Object.values(rwd).every(r => r.over <= 1 && r.brandH <= 40), JSON.stringify(rwd));

  // ── N. 盧恩占卜連到 rune-ai.corewise.me（舊的 corewise.me/rune 已下線，由 Cloudflare 301 轉過去，站內不再連舊網址）──
  const runeLinks = await page.evaluate(() => [...document.querySelectorAll('a[href*="rune"]')].map(a => a.href).filter(h => /rune/i.test(new URL(h).pathname + new URL(h).hostname)));
  ok('N1 盧恩卡片與頁尾連到 https://rune-ai.corewise.me/', runeLinks.length >= 2 && runeLinks.every(h => h === 'https://rune-ai.corewise.me/'), runeLinks.join(','));

  // ── H. 手機漢堡選單：顯示、可展開、連結可見 ────────────────
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(250);
  const menuBtn = page.locator('.menu-btn');
  ok('H1 手機漢堡鈕顯示', await menuBtn.isVisible());
  const navLinksHidden = await page.locator('.nav-links a').first().evaluate(a => getComputedStyle(a.closest('.nav-links')).opacity);
  await menuBtn.click();
  await page.waitForTimeout(350);
  const opened = await page.evaluate(() => document.querySelector('header.nav').classList.contains('open'));
  const navLinksShown = await page.locator('.nav-links').evaluate(el => getComputedStyle(el).opacity);
  ok('H2 漢堡可展開', opened && navLinksShown === '1', `closed-opacity=${navLinksHidden} open-opacity=${navLinksShown}`);

  // ── 彙總 ──────────────────────────────────────────────────
  const failed = results.filter(r => !r.pass);
  return {
    pass: failed.length === 0,
    summary: `${results.length - failed.length}/${results.length} passed`,
    failed: failed.map(r => `${r.test}${r.detail ? ' (' + r.detail + ')' : ''}`),
    results,
  };
}
