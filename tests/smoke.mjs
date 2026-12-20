import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
import fs from 'fs';

const SHOTS = '/home/user/THE_HOLLOW_BELOW/docs/screenshots';
fs.mkdirSync(SHOTS, { recursive: true });

const b = await puppeteer.launch({
  executablePath: '/usr/bin/chromium', headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--window-size=1280,720', '--autoplay-policy=no-user-gesture-required', '--mute-audio']
});
const p = await b.newPage();
await p.setViewport({ width: 1280, height: 720 });
const logs = [];
p.on('console', m => { const t = m.text(); logs.push(`[${m.type()}] ${t}`); if (m.type() === 'error' || m.type() === 'warning') console.log(`[${m.type()}] ${t.slice(0, 300)}`); });
p.on('pageerror', e => { logs.push('[pageerror] ' + e.message); console.log('[pageerror]', e.message); });

await p.goto('http://127.0.0.1:8123/index.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
await p.waitForFunction(() => window.HB && window.HB.ready, { timeout: 60000 });
console.log('boot ready');
await new Promise(r => setTimeout(r, 1500));
await p.screenshot({ path: SHOTS + '/01_title.png' });
console.log('mode', await p.evaluate(() => HB.game.mode));
console.log('state', await p.evaluate(() => ({ slots: HB.slots(), hasSave: HB.game.hasAnySave(), audioReady: HB.game.audio.ready, buffers: HB.game.audio.buffers.size })));

// click new game
await p.click('#menu-main [data-action="new"]');
await new Promise(r => setTimeout(r, 700));
console.log('after new:', await p.evaluate(() => ({ mode: HB.game.mode, cine: HB.game.cine && HB.game.cine.name, t: HB.game.cine && HB.game.cine.t })));
await p.screenshot({ path: SHOTS + '/02_intro.png' });
// advance intro to mid
await p.evaluate(() => { HB.tick(1 / 30, 60); });
await new Promise(r => setTimeout(r, 300));
await p.screenshot({ path: SHOTS + '/03_intro_mid.png' });
await p.keyboard.press('e');
await new Promise(r => setTimeout(r, 1800));
const afterSkip = await p.evaluate(() => ({ mode: HB.game.mode, area: HB.game.state.area, areaDef: HB.game.areaDef && HB.game.areaDef.name, inVehicle: HB.game.player.inVehicle, flashlightOn: HB.game.player.flashOn, pos: HB.game.player && { x: HB.game.player.pos.x, z: HB.game.player.pos.z }, err: HB.game.lastBuildError && String(HB.game.lastBuildError) }));
assert.equal(afterSkip.mode, 'playing');
assert.equal(afterSkip.inVehicle, false, 'pressing E to skip the intro should also get the player out of the car');
console.log('after skip:', afterSkip);
await p.evaluate(() => HB.tick(1 / 30, 30));
await new Promise(r => setTimeout(r, 500));
await p.screenshot({ path: SHOTS + '/04_forest.png' });
console.log('FINAL', await p.evaluate(() => ({ mode: HB.game.mode, area: HB.game.state.area, hist: HB.game.state.history.slice(0, 8), objs: Object.keys(HB.game.state.objectives), doors: HB.listDoors().length, pickups: HB.listPickups().length, inter: HB.listInteractables().length, frames: HB.frames })));
fs.writeFileSync('/tmp/opencode/smoke_logs.txt', logs.join('\n'));
await b.close();
