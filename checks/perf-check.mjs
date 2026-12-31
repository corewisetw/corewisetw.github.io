// 芯睿 CoreWise 官網 — 效能量測(LCP / CLS / Long Task / FPS / 傳輸量)
// 跑法:node checks/run-local.mjs perf-check   或   node pool-run.mjs checks/perf-check.mjs(測線上站)
// 回傳 { pass, summary, failed[], metrics }。紅線:LongTask<100ms、CLS<0.1、LCP<2500ms、FPS>=40、同步阻塞腳本=0。
// 第一次造訪(含開場動畫)量 LCP;接著量靜止與捲動時的幀率。
// 注意:沒有 GPU 的環境(headless / CI)畫布走軟體算圖,FPS 會偏低。
async (page) => {
  const SITE = globalThis.CW_SITE || 'https://corewise.me/';
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });

  await page.addInitScript(() => {
    window.__perf = { lcp: 0, cls: 0, longTasks: [] };
    new PerformanceObserver(l => { for (const e of l.getEntries()) window.__perf.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__perf.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver(l => { for (const e of l.getEntries()) window.__perf.longTasks.push(e.duration); }).observe({ type: 'longtask', buffered: true });
  });

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(SITE + '?cb=' + Date.now(), { waitUntil: 'load' });
  await page.waitForTimeout(4500); // 開場跑完

  const fps = scroll => page.evaluate(sc => new Promise(res => {
    let n = 0; const t0 = performance.now();
    (function f() {
      n++;
      const t = performance.now() - t0;
      if (sc) scrollTo(0, t / 4000 * (document.documentElement.scrollHeight - innerHeight));
      if (t < 4000) requestAnimationFrame(f); else res(Math.round(n / 4));
    })();
  }), scroll);
  const fpsIdle = await fps(false);
  const fpsScroll = await fps(true);
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(1200);
  const counting = fps(false);                       // 游標效果開著、滑鼠一直動
  for (let i = 0; i < 120; i++) {
    await page.mouse.move(640 + Math.sin(i / 9) * 420, 450 + Math.sin(i / 5) * 260);
    await page.waitForTimeout(25);
  }
  const fpsPointer = await counting;

  const m = await page.evaluate(() => {
    const res = performance.getEntriesByType('resource');
    const nav = performance.getEntriesByType('navigation')[0];
    // 同步阻塞腳本:<script src> 無 defer/async 且不是 module
    const blocking = [...document.querySelectorAll('script[src]')].filter(s => !s.defer && !s.async && s.type !== 'module').length;
    return {
      lcp: Math.round(window.__perf.lcp),
      cls: +window.__perf.cls.toFixed(4),
      longTaskCount: window.__perf.longTasks.length,
      longTaskWorst: Math.round(Math.max(0, ...window.__perf.longTasks)),
      requests: res.length,
      kb: Math.round((res.reduce((a, r) => a + (r.transferSize || 0), 0) + nav.transferSize) / 1024),
      thirdParty: res.filter(r => new URL(r.name).origin !== location.origin).length,
      dcl: Math.round(nav.domContentLoadedEventEnd),
      blocking,
    };
  });
  Object.assign(m, { fps: fpsIdle, fpsScroll, fpsPointer });

  const f = [];
  if (m.longTaskWorst >= 100) f.push(`LongTask ${m.longTaskWorst}ms ≥ 100`);
  if (m.cls >= 0.1) f.push(`CLS ${m.cls} ≥ 0.1`);
  if (m.lcp >= 2500 || !m.lcp) f.push(`LCP ${m.lcp}ms ≥ 2500`);
  if (m.fps < 40) f.push(`FPS ${m.fps} < 40`);
  if (m.fpsScroll < 40) f.push(`捲動 FPS ${m.fpsScroll} < 40`);
  if (m.fpsPointer < 40) f.push(`滑鼠移動 FPS ${m.fpsPointer} < 40`);
  if (m.blocking > 0) f.push(`同步阻塞腳本 ${m.blocking} 支(請加 defer)`);
  return { pass: f.length === 0, summary: f.length ? `${f.length} 項超標` : '效能達標', failed: f, metrics: m };
}
