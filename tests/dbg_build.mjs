import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({
  executablePath: '/usr/bin/chromium', headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--window-size=1280,720', '--autoplay-policy=no-user-gesture-required', '--mute-audio']
});
const p = await b.newPage();
await p.setViewport({ width: 1280, height: 720 });
p.on('console', m => { if (m.type() === 'error') console.log('[err]', m.text().slice(0, 1200)); });
p.on('pageerror', e => console.log('[pageerror]', e.stack || e.message));
await p.goto('http://127.0.0.1:8123/index.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
await p.waitForFunction(() => window.HB && window.HB.ready, { timeout: 60000 });
const area = process.argv[2] || 'forest';
const r = await p.evaluate((area) => {
  HB.start(area);
  const W = HB.game.world;
  return { err: HB.game.lastBuildError ? (HB.game.lastBuildError.stack || String(HB.game.lastBuildError)) : null, doors: W?.doors?.size, pickups: W?.pickups?.size };
}, area);
console.log(JSON.stringify(r, null, 2).slice(0, 3000));
await b.close();
