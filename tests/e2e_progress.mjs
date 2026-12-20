import puppeteer from 'puppeteer-core';
import fs from 'fs';

const SHOTS = '/home/user/THE_HOLLOW_BELOW/docs/screenshots';
const T0 = Date.now();
const log = (...a) => console.log((((Date.now() - T0) / 1000).toFixed(1)) + 's', ...a);
const b = await puppeteer.launch({
  executablePath: '/usr/bin/chromium', headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--window-size=1280,720', '--autoplay-policy=no-user-gesture-required', '--mute-audio']
});
const p = await b.newPage();
await p.setViewport({ width: 1280, height: 720 });
const errors = [];
p.on('console', m => { if (m.type() === 'error') { const t = m.text(); errors.push(t); console.log('[err]', t.slice(0, 400)); } });
p.on('pageerror', e => { errors.push(e.message); console.log('[pageerror]', e.message); });
await p.goto('http://127.0.0.1:8123/index.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
await p.waitForFunction(() => window.HB && window.HB.ready, { timeout: 60000 });
await p.evaluate(() => { HB.stopLoop(); HB.start('forest'); });
console.log('started forest');

const summary = () => p.evaluate(() => {
  const g = HB.game, st = g.state, C = HB.content;
  return {
    area: st.area, mode: g.mode, objects: Object.keys(st.objectives).length + '/' + C.OBJECTIVES.length,
    puzzles: Object.keys(st.puzzles).length, docs: Object.keys(st.docs).length, recs: Object.keys(st.recs).length,
    flags: Object.keys(st.flags), invSlots: g.inventoryStats().slots,
    items: st.inv.items, keys: Object.keys(st.inv.keys), evidence: Object.keys(st.inv.evidence),
    missingObj: C.OBJECTIVES.filter(o => !st.objectives[o.id]).map(o => o.id + ':' + o.event + (o.prereq.length ? ' <- ' + o.prereq.join(',') : '')),
    histHas: (e) => st.history.includes(e)
  };
});

// ------------------------------------------------------------------ phase 1: forest UI interaction for the car trunk
const phase1 = await p.evaluate(async () => {
  const g = HB.game, ui = g.ui, pl = g.player, W = g.world;
  const log = [];
  // test pickup by raycast + E on the car note
  const note = [...W.pickups.values()].find(x => x.ref === 'd_car_note');
  const n = HB.find(note.id);
  // stand near note and look at it
  HB.teleport(n.x, n.z + 1.1, 0);
  HB.lookAt(n.x, n.z, -0.5);
  HB.tick(1 / 30, 1);
  const rt = HB.rayTarget();
  log.push('ray note: ' + (rt ? rt.interact.type + ':' + rt.entry.ref : 'null'));
  if (rt) { HB.interactFirst(); HB.tick(1 / 30, 1); }
  log.push('reader open: ' + ui.open.has('reader-modal') + ' docs=' + Object.keys(g.state.docs).length);
  if (ui.open.has('reader-modal')) ui.closeReader();

  // puzzle panel by raycast + E
  const pz = HB.find('pz_p_car_trunk');
  const rot = W.interactables.get('pz_p_car_trunk').rotY;
  HB.teleport(pz.x + Math.sin(rot) * 1.35, pz.z + Math.cos(rot) * 1.35, 0);
  HB.lookAt(pz.x, pz.z, -0.35);
  HB.tick(1 / 30, 1);
  const rt2 = HB.rayTarget();
  log.push('ray panel: ' + (rt2 ? rt2.interact.type + ':' + rt2.entry.puzzle + ' d=' + rt2.distance.toFixed(2) : 'null'));
  if (rt2) { HB.interactFirst(); }
  log.push('puzzleUI active: ' + (g.puzzleUI.active ? g.puzzleUI.active.id : 'none'));
  if (g.puzzleUI.active) {
    const stage = document.querySelector('#puzzle-stage');
    const clickKey = (txt) => [...stage.querySelectorAll('button')].find(b => b.textContent === txt)?.click();
    for (const ch of '0417') clickKey(ch);
    clickKey('↵');
    await new Promise(r => setTimeout(r, 1100));
    log.push('after keypad: active=' + (g.puzzleUI.active ? 'yes' : 'no') + ' solved=' + !!g.state.puzzles.p_car_trunk + ' flashlight=' + !!g.state.inv.items.flashlight + ' battery=' + g.state.inv.items.battery);
  }
  return log;
});
log('PHASE1', JSON.stringify(phase1));

// helper eval for collect+solve in current area
const collectAndSolve = () => p.evaluate(() => {
  const g = HB.game, ui = g.ui, st = g.state, C = HB.content;
  const out = { area: st.area, pickups: 0, skipped: [], puzzlesSolved: [], puzzlesFailed: [] };
  // combos needed for gating
  if (st.inv.items.valve_handle > 0 && st.inv.items.steel_rod > 0 && !st.inv.items.valve_key) {
    out.combine = g.combineItems('valve_handle', 'steel_rod');
  }
  // first give required key items via pickups (town)
  for (const p of [...g.world.pickups.values()]) {
    if (p.taken) continue;
    g.handlePickup(p);
    if (ui.open.has('reader-modal')) ui.closeReader();
    if (ui.open.has('journal-modal')) { try { ui.stopTape(); } catch (e) {} ui.closeOverlay('journal-modal'); }
    if (p.taken) out.pickups++; else out.skipped.push(p.id + '|' + p.ref);
  }
  if (st.inv.items.valve_handle > 0 && st.inv.items.steel_rod > 0 && !st.inv.items.valve_key) {
    out.combine2 = g.combineItems('valve_handle', 'steel_rod');
  }
  for (const def of Object.values(C.PUZZLES)) {
    if (def.area !== st.area || st.puzzles[def.id]) continue;
    const ok = g.onPuzzleSolved(def.id);
    (ok ? out.puzzlesSolved : out.puzzlesFailed).push(def.id);
  }
  if (g.ui.open.size) { for (const id of [...g.ui.open]) g.ui.closeOverlay(id); }
  return out;
});

log('FOREST', JSON.stringify(await collectAndSolve()));
log('forest summary', JSON.stringify(await p.evaluate(() => { const s = HB.state(); return { objs: Object.keys(s.objectives).length, miss: HB.content.OBJECTIVES.filter(o => !s.objectives[o.id]).map(o => o.id + ':' + o.event) }; })));

// trigger forest sighting zone
log('forest zones:', await p.evaluate(() => {
  const g = HB.game; const z = HB.find('forest_sighting_trigger');
  HB.teleport(z.x, z.z, 0); g.update(1 / 30);
  const a = { mode: g.mode, cine: g.cine && g.cine.name, flags: { ...g.state.flags }, seen: !!g.state.flags.seen_forest_presence };
  if (g.mode === 'cinematic') { HB.skipCinematic(); g.update(1 / 30); }
  a.after = g.mode; a.presState = g.presence && g.presence.state;
  return a;
}));

// transition to town
const toTown = async () => { await p.evaluate(() => HB.transition('town')); await new Promise(r => setTimeout(r, 600)); return p.evaluate(() => { HB.tick(1 / 30, 2); return { area: HB.game.state.area, mode: HB.game.mode, err: HB.game.lastBuildError && String(HB.game.lastBuildError) }; }); };
log('->TOWN', await toTown());
log('TOWN', JSON.stringify(await collectAndSolve()));
log('town zones:', await p.evaluate(() => {
  const g = HB.game, W = g.world; const out = {};
  for (const id of ['police_inside', 'petrol', 'mine']) { const z = W.zones.find(z => z.id === id); if (z) { HB.teleport(z.x, z.z, 0); g.update(1 / 30); out[id] = 'ok'; } }
  // sighting trigger
  const z = W.zones.find(z => z.id === 'town_sighting_trigger');
  if (z) {
    HB.teleport(z.x, z.z, 0); g.update(1 / 30);
    out.sighting = { mode: g.mode, cine: g.cine && g.cine.name, flag: !!g.state.flags.seen_town_presence, pres: g.presence && g.presence.state };
    if (g.mode === 'cinematic') { HB.skipCinematic(); g.update(1 / 30); }
    for (let i = 0; i < 40; i++) g.update(1 / 30);
    out.after = { mode: g.mode, pres: g.presence && g.presence.state };
  }
  return out;
}));
log('after town:', JSON.stringify(await p.evaluate(() => { const s = HB.state(); return { objs: Object.keys(s.objectives).length, miss: HB.content.OBJECTIVES.filter(o => !s.objectives[o.id]).map(o => o.id + ':' + o.event) }; })));

// transition to facility
const toArea = async (a) => { await p.evaluate((a) => HB.transition(a), a); await new Promise(r => setTimeout(r, 700)); return p.evaluate(() => { HB.tick(1 / 30, 2); return { area: HB.game.state.area, mode: HB.game.mode, err: HB.game.lastBuildError && String(HB.game.lastBuildError) }; }); };
log('->FACILITY', await toArea('facility'));
// skip lift_arrival cinematic if any
await p.evaluate(() => { const g = HB.game; if (g.mode === 'cinematic') HB.skipCinematic(); g.update(1 / 30); });
log('FACILITY', JSON.stringify(await collectAndSolve()));
log('facility zones:', await p.evaluate(async () => {
  const g = HB.game, W = g.world, out = {};
  for (const id of ['labs', 'lift_arrival', 'restricted']) {
    const z = W.zones.find(z => z.id === id); if (!z) continue;
    HB.teleport(z.x, z.z, 0); g.update(1 / 30);
    out[id] = { mode: g.mode, cine: g.cine && g.cine.name };
    if (g.mode === 'cinematic') { HB.skipCinematic(); g.update(1 / 30); }
  }
  return out;
}));
log('after facility:', JSON.stringify(await p.evaluate(() => { const s = HB.state(); return { objs: Object.keys(s.objectives).length, miss: HB.content.OBJECTIVES.filter(o => !s.objectives[o.id]).map(o => o.id + ':' + o.event) }; })));

log('->LOWER', await toArea('lower'));
await p.evaluate(() => { const g = HB.game; if (g.mode === 'cinematic') HB.skipCinematic(); g.update(1 / 30); });
log('LOWER', JSON.stringify(await collectAndSolve()));
log('lower zones:', await p.evaluate(() => {
  const g = HB.game, W = g.world, out = {};
  const z = W.zones.find(z => z.id === 'core'); HB.teleport(z.x, z.z, 0); g.update(1 / 30);
  out.core = { mode: g.mode, cine: g.cine && g.cine.name, hist: g.state.history.filter(h => h.startsWith('zone:') || h.startsWith('cinematic:')) };
  if (g.mode === 'cinematic') { HB.skipCinematic(); g.update(1 / 30); }
  return out;
}));
const fin = await summary(); delete fin.items; delete fin.histHas; fin.missingObj = fin.missingObj; log('SUMMARY', JSON.stringify(fin));
fs.writeFileSync('/tmp/opencode/e2e_progress_errors.txt', errors.join('\n'));
await b.close();
