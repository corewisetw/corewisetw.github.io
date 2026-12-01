// 芯睿 CoreWise 官網 — 效能量測(LCP / CLS / Long Task / FPS / 請求數)
// 跑法:node pool-run.mjs checks/perf-check.mjs   (預設測線上站;本機測試改 SITE)
// 回傳 { pass, summary, failed[], metrics }。紅線:LongTask<100ms、CLS<0.1、LCP<2500ms、FPS>=40、同步阻塞腳本=0。
async (page) => {
  const SITE = 'https://corewisetw.github.io/';
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });

  await page.addInitScript(() => {
    window.__perf = { lcp: 0, cls: 0, longTasks: [] };
    new PerformanceObserver(l => { for (const e of l.getEntries()) window.__perf.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__perf.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver(l => { for (const e of l.getEntries()) window.__perf.longTasks.push(e.duration); }).observe({ type: 'longtask', buffered: true });
  });

  await page.setViewportSize({ width: 1280, height: 900 });
  // 加時間戳避開瀏覽器自己的 HTTP 快取(池瀏覽器會吃舊頁面,導致量到舊版)
  await page.goto(SITE + '?cb=' + Date.now(), { waitUntil: 'load' });
  await page.waitForTimeout(1500);

  const m = await page.evaluate(async () => {
    // 靜止 3 秒量 FPS(背景光暈動畫持續運作時的幀率)
    const fps = await new Promise(res => { let n = 0; const t0 = performance.now();
      (function f() { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else res(n / 3); })(); });
    const res = performance.getEntriesByType('resource');
    const nav = performance.getEntriesByType('navigation')[0];
    // 同步阻塞腳本:<script src> 無 defer/async 且不是 module
    const blocking = [...document.querySelectorAll('script[src]')].filter(s => !s.defer && !s.async && s.type !== 'module').length;
    return {
      lcp: Math.round(window.__perf.lcp),
      cls: +window.__perf.cls.toFixed(4),
      longTaskCount: window.__perf.longTasks.length,
      longTaskWorst: Math.round(Math.max(0, ...window.__perf.longTasks)),
      fps: Math.round(fps),
      requests: res.length,
      kb: Math.round(res.reduce((a, r) => a + (r.transferSize || 0), 0) / 1024),
      scripts: res.filter(r => r.initiatorType === 'script').length,
      dcl: Math.round(nav.domContentLoadedEventEnd),
      blocking,
      qrLoadedEarly: res.some(r => r.name.includes('qrcode')),
    };
  });

  const f = [];
  if (m.longTaskWorst >= 100) f.push(`LongTask ${m.longTaskWorst}ms ≥ 100`);
  if (m.cls >= 0.1) f.push(`CLS ${m.cls} ≥ 0.1`);
  if (m.lcp >= 2500) f.push(`LCP ${m.lcp}ms ≥ 2500`);
  if (m.fps < 40) f.push(`FPS ${m.fps} < 40`);
  if (m.blocking > 0) f.push(`同步阻塞腳本 ${m.blocking} 支(請加 defer)`);
  return { pass: f.length === 0, summary: f.length ? `${f.length} 項超標` : '效能達標', failed: f, metrics: m };
}
