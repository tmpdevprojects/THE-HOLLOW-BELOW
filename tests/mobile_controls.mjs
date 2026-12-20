import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';

const baseUrl = process.env.GAME_URL || 'http://127.0.0.1:8123';
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/chromium',
  headless: 'new',
  args: [
    '--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle',
    '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--autoplay-policy=no-user-gesture-required', '--mute-audio'
  ]
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.HB?.ready, { timeout: 60000 });
  await page.evaluate(() => localStorage.setItem('hb_settings_v1', JSON.stringify({ brightness: 1.05 })));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.HB?.ready, { timeout: 60000 });

  const initial = await page.evaluate(() => ({
    brightness: HB.game.settings.brightness,
    exposure: HB.game.renderer.toneMappingExposure,
    mobileControls: HB.game.settings.mobileControls,
    titleDisplay: getComputedStyle(document.querySelector('#title-screen')).display,
    settingsWidth: getComputedStyle(document.querySelector('.settings-panel')).width,
    vignette: getComputedStyle(document.querySelector('#fx-vignette')).backgroundImage,
    touchCss: getComputedStyle(document.querySelector('#touch-controls')).zIndex
  }));
  assert.equal(initial.brightness, 1.15, 'legacy brightness should migrate to 1.15');
  assert.equal(initial.exposure, 1.15, 'renderer exposure should use the migrated brightness');
  assert.equal(initial.mobileControls, true, 'touch devices should default to mobile controls');
  assert.equal(initial.titleDisplay, 'flex', 'root stylesheet should include the complete title UI layout');
  assert.notEqual(initial.settingsWidth, 'auto', 'root stylesheet should include settings panel sizing');
  assert.equal(initial.touchCss, '80', 'root stylesheet should include touch-control layering');

  await page.click('#menu-main [data-action="new"]');
  await page.waitForFunction(() => HB.game.mode === 'cinematic' && document.querySelector('#touch-controls')?.classList.contains('active'), { timeout: 30000 });
  const cinematic = await page.evaluate(() => [...document.querySelectorAll('#touch-controls .touch-button')].map(button => ({
    action: button.dataset.action,
    display: getComputedStyle(button).display
  })));
  assert.notEqual(cinematic.find(button => button.action === 'skip')?.display, 'none', 'cinematic should expose the skip button');
  assert(cinematic.filter(button => button.action !== 'skip').every(button => button.display === 'none'), 'cinematic should hide non-skip action buttons');

  const cinematicOpening = await page.evaluate(() => ({ inVehicle: HB.game.player.inVehicle, cockpitVisible: HB.game.player.cockpit.visible }));
  assert.equal(cinematicOpening.inVehicle, true, 'new game should begin seated in the opening car');
  assert.equal(cinematicOpening.cockpitVisible, true, 'the cockpit should be visible during the opening');
  await page.evaluate(() => {
    const button = document.querySelector('#touch-controls [data-action="skip"]');
    button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 70, pointerType: 'touch', isPrimary: true }));
  });
  await page.waitForFunction(() => HB.game.mode === 'playing' && !HB.game.player.inVehicle && document.querySelector('#touch-controls')?.classList.contains('active') && !document.querySelector('#touch-controls')?.classList.contains('cinematic'), { timeout: 30000 });
  const openingState = await page.evaluate(() => ({ inVehicle: HB.game.player.inVehicle, flashlightCount: HB.game.state.inv.items.flashlight, flashlightOn: HB.game.player.flashOn }));
  assert.equal(openingState.inVehicle, false, 'skipping the opening should automatically exit the car');
  assert(openingState.flashlightCount > 0, 'new game should grant a flashlight');
  assert.equal(openingState.flashlightOn, true, 'default flashlight should be on after the car exit');
  const startingState = await page.evaluate(() => ({
    flashlightCount: HB.game.state.inv.items.flashlight,
    flashlightOn: HB.game.player.flashOn,
    x: HB.game.player.pos.x,
    z: HB.game.player.pos.z
  }));
  assert(startingState.flashlightCount > 0, 'new game should grant a flashlight');
  assert.equal(startingState.flashlightOn, true, 'default flashlight should be switched on');

  await page.evaluate(() => {
    const button = document.querySelector('#touch-controls [data-action="light"]');
    button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 71, pointerType: 'touch', isPrimary: true }));
  });
  const flashlightAfterTouch = await page.evaluate(() => HB.game.player.flashOn);
  assert.equal(flashlightAfterTouch, false, 'touch flashlight button should toggle the default light');

  await page.evaluate(() => {
    const stick = document.querySelector('#touch-controls .touch-stick');
    const rect = stick.getBoundingClientRect();
    const init = { bubbles: true, pointerId: 72, pointerType: 'touch', isPrimary: true, clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 - 45 };
    stick.dispatchEvent(new PointerEvent('pointerdown', init));
    HB.tick(1 / 30, 45);
    stick.dispatchEvent(new PointerEvent('pointerup', init));
  });
  const moved = await page.evaluate(() => ({ x: HB.game.player.pos.x, z: HB.game.player.pos.z }));
  assert(Math.hypot(moved.x - startingState.x, moved.z - startingState.z) > 0.01, 'joystick input should move the player');

  await page.evaluate(() => HB.game.ui.openSettings('controls'));
  await page.waitForSelector('#settings-content .toggle');
  await page.click('#settings-content .toggle');
  await page.evaluate(() => HB.game.ui.closeOverlay('settings-modal'));
  await page.waitForFunction(() => !document.querySelector('#touch-controls')?.classList.contains('active'), { timeout: 5000 });
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('hb_settings_v1')).mobileControls);
  assert.equal(stored, false, 'turning mobile controls off should persist the preference');

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.HB?.ready, { timeout: 60000 });
  const afterReload = await page.evaluate(() => ({
    mobileControls: HB.game.settings.mobileControls,
    controlsActive: document.querySelector('#touch-controls')?.classList.contains('active')
  }));
  assert.equal(afterReload.mobileControls, false, 'mobile-controls setting should survive reload');
  assert.equal(afterReload.controlsActive, false, 'disabled controls should remain hidden after reload');
  assert.deepEqual(pageErrors, [], `browser page errors: ${pageErrors.join('; ')}`);

  console.log(JSON.stringify({ result: 'PASS', initial, cinematic, startingState, moved, afterReload }, null, 2));
} finally {
  await browser.close();
}
