import puppeteer from 'puppeteer-core';
const SHOTS = '/home/user/THE_HOLLOW_BELOW/docs/screenshots';
const b = await puppeteer.launch({
  executablePath: '/usr/bin/chromium', headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--window-size=1280,720', '--autoplay-policy=no-user-gesture-required', '--mute-audio']
});
const p = await b.newPage();
await p.setViewport({ width: 1280, height: 720 });
p.on('console', m => { if (m.type() === 'error') console.log('[err]', m.text().slice(0, 300)); });
p.on('pageerror', e => console.log('[pageerror]', e.message));
await p.goto('http://127.0.0.1:8123/index.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
await p.waitForFunction(() => window.HB && window.HB.ready, { timeout: 60000 });
const areas = process.argv.slice(2).length ? process.argv.slice(2) : ['forest', 'town', 'facility', 'lower'];
for (const a of areas) {
  const t0 = Date.now();
  const info = await p.evaluate((a) => {
    HB.start(a);
    const g = HB.game, W = g.world, pl = g.player;
    HB.tick(1 / 30, 12);
    return { ms: 0, spawn: { x: pl.pos.x, z: pl.pos.z, yaw: pl.yaw }, lights: W.lights.length, colliders: W.colliders.length, nav: !!W.nav, err: g.lastBuildError && String(g.lastBuildError), env: W.env, children: W.group.children.length };
  }, a);
  await new Promise(r => setTimeout(r, 900));
  await p.evaluate(() => HB.tick(1 / 30, 3));
  await p.screenshot({ path: `${SHOTS}/area_${a}.png` });
  console.log(a, Date.now() - t0, 'ms', JSON.stringify({ ...info, env: undefined }));
}
await b.close();
