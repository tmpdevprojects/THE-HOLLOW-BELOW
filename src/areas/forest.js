import * as THREE from 'three';
import { seedRng } from '../util.js';
import { doc, rec, item, puzzlePanel, clearOf } from './common.js';
import { addValleySides, addGrassFields, addPineRidge, addBroadleafRidge, valleyHeightAt } from './scenery.js';

export const FOREST = {
  id: 'forest',
  name: 'Blackridge Forest',
  kicker: 'AREA I',
  surface: 'gravel',
  env: {
    sky: 0x080e12, fog: 0x101a1f, fogDensity: 0.020, ambience: 'amb_rain', music: null, rain: 1.0,
    hemi: { sky: 0x7089a0, ground: 0x20281d, intensity: 0.82 },
    moon: { color: 0xb7cde2, intensity: 1.32, dir: [-0.35, -1, -0.28], shadowExtent: 42 }
  },
  spawn: { x: -2.5, z: 29.2, yaw: 0 },
  vehicles: [
    { x: 0, z: 27.4, yaw: Math.PI, color: 0x8d7650, headlights: true, opening: true },
    { x: 3.2, z: 24, yaw: 0.4, color: 0x715344, puzzle: 'p_car_trunk' }
  ],
  presence: {
    active: true, start: { x: 5, z: -27 },
    routes: [
      [{ x: 5, z: -27 }, { x: 1.5, z: -33 }, { x: -5, z: -35 }, { x: 1, z: -39 }, { x: 0, z: -47 }],
      [{ x: 5, z: -27 }, { x: 6, z: -33 }, { x: -2, z: -36.5 }, { x: 2.5, z: -40 }]
    ],
    sight: 11.5, speed: 0.95, chaseSpeed: 2.95, patrolSpeed: 1.25, searchSpeed: 2.0, investigateSpeed: 1.9,
    damage: 24, wait: 2.8
  },

  build(W, game) {
    seedRng(20261017);
    const P = W.props;
    const valley = { floorEdge: 16.5, peakAt: 59, height: 34, centerZ: -12 };
    const keep = [];
    const add = (o) => { if (o) keep.push({ x: o.x, z: o.z }); return o; };

    // ------------------------------------------------------------ ground & paths
    W.addBox(0, -0.2, -12, 34, 0.2, 170, 'dirt', { tile: 4.0, matOpts: { color: 0x778273, repeat: [1, 1], roughness: 0.95 } });
    addValleySides(W, { maxX: 78, halfLength: 85, ...valley, color: 0x4a5348 });
    W.groundHeightAt = (x, z) => Math.max(0, valleyHeightAt(x, z, valley));
    addPineRidge(W, { count: 280, seed: 771933, ...valley, maxHeight: 34, minZ: -92, maxZ: 68, castShadow: false });
    addBroadleafRidge(W, { count: 150, seed: 436119, ...valley, maxHeight: 34, minZ: -92, maxZ: 68, castShadow: false });
    // grassy patches
    for (const [x, z, w, d, c] of [
      [-9, 16, 11, 16, 0x55654c], [10, 8, 10, 18, 0x4e5f48], [-11, -10, 9, 12, 0x52614b],
      [10, -8, 9, 14, 0x4c5c46], [8, -34, 12, 18, 0x50604a], [-9, -38, 11, 20, 0x4b5a45], [0, 24, 13, 11, 0x5a654f]
    ]) W.addBox(x, 0.002, z, w, 0.01, d, 'grass', { tile: 3.2, matOpts: { color: c, roughness: 1.0, repeat: [1, 1] } });
    // trails
    const trail = (x, z, w, d) => W.addBox(x, 0.013, z, w, 0.012, d, 'dirt', { tile: 2.2, matOpts: { color: 0x8b7f6e, roughness: 0.95, repeat: [1, 1] } });
    trail(0, 8, 2.6, 48);
    trail(0, -32, 2.4, 34);
    trail(-2.2, -10.4, 3.4, 1.8);
    trail(-6, 2, 8, 1.6);
    trail(-9.4, -1.5, 1.6, 6.2);
    trail(4.2, -12, 7.6, 1.6);
    trail(7.6, -15, 1.8, 5.4);

    // ------------------------------------------------------------ start clearing
    for (const car of this.vehicles) P.car(car.x, car.z, car.yaw, car.color, { modelOnly: true });
    add(puzzlePanel(W, 'p_car_trunk', 2.38, 0.86, 21.84, { rotY: 0.4 + Math.PI, name: 'station wagon trunk latch', w: 0.36, h: 0.22, d: 0.08, color: 0x6b3a2c, emissive: 0x9c5a36, screen: true, sw: 0.2, sh: 0.07, prompt: 'Open trunk latch' }));
    keep.push({ x: 2.4, z: 21.8 });
    add(doc(W, 'd_car_note', 4.02, 1.22, 25.6, 0.4));
    add(doc(W, 'd_postcard', 4.25, 1.02, 25.15, 0.3));
    W.addLabel('THE HOLLOW BELOW', 0, 2.3, 31.2, 4.4, 1.0, 0, { bg: false, size: 58, color: '#b9b09b' });
    P.signPost(-3.2, 23.6, 0.08, 'BLACKRIDGE VALLEY\nPOP. 214 — INC. 1883', { w: 2.2, boardH: 0.8, size: 34 });
    // Scattered debris is kept off the main route so the trailhead stays open.
    P.crate(5.8, 27.6, 0.65, 0.3, 'wood');
    P.rocks(-5.6, 28.4, 0.9, 3);
    keep.push({ x: 3.2, z: 24 }, { x: -3.2, z: 23.6 }, { x: 5.8, z: 27.6 }, { x: 4.0, z: 25.6 });

    // ------------------------------------------------------------ ranger cabin
    W.room({
      x: -3.5, z: -14, w: 8, d: 6, h: 3.0, wall: 'wood', floor: 'wood_floor', ceil: 'wood', name: '',
      floorMatOpts: { color: 0x6b5a45, repeat: [1, 1] }, wallMatOpts: { color: 0x5a4a3a, repeat: [1, 1] },
      mapColor: '#3a3025',
      doors: [{ side: 's', offset: 0, id: 'ranger_door', width: 1.5, kind: 'wood', locked: true, puzzle: 'p_ranger_door', name: 'ranger cabin door' }]
    });
    add(P.desk(-5.9, -16.4, 1.8, 0.7, 0));
    add(doc(W, 'd_forest_letter', -6.38, 0.83, -16.36, 0.15));
    add(doc(W, 'd_ranger_log', -5.92, 0.83, -16.48, -0.12));
    add(item(W, 'valve_handle', -5.4, 0.86, -16.3, { rotY: 0.6 }));
    P.cabinet(-6.95, -13.6, 1.3, 0.92, 0.5, Math.PI / 2, 'wood');
    add(puzzlePanel(W, 'p_forest_radio', -6.93, 1.16, -13.6, { rotY: Math.PI / 2, w: 0.42, h: 0.36, d: 0.24, color: 0x3d3931, emissive: 0xb07a36, screen: true, sw: 0.26, sh: 0.12, prompt: 'Tune emergency radio', name: 'emergency radio' }));
    add(doc(W, 'd_generator_manual', -6.9, 0.955, -13.08, Math.PI / 2));
    P.generator(-0.8, -16.15, 0);
    add(puzzlePanel(W, 'p_ranger_generator', -0.8, 1.15, -15.58, { rotY: 0, w: 0.6, h: 0.36, d: 0.12, color: 0x353a33, emissive: 0x6d9c58, screen: true, sw: 0.34, sh: 0.1, prompt: 'Repair field generator', name: 'field generator' }));
    P.bed(-1.0, -13.25, Math.PI / 2, { len: 1.95, w: 0.9, frame: 'wood', sheetColor: 0x8a8578, blanket: 0x4c4638 });
    P.shelf(-3.9, -16.5, 1.4, 0.42, 0, 2.0, { count: 5, mat: 'wood', shelfMat: 'wood' });
    // ensure shelf and desk don't overlap: shelf shifted left of desk? desk occupies -6.8..-5.0; shelf -4.6..-3.2 ok
    W._cabinLamp = W.hangingLamp(-3.6, -14.0, 2.86, { intensity: 15, distance: 11, color: 0xffd49a, w: 0.8, d: 0.22 });
    P.wallLamp(-6.95, 2.2, -10.82, 0, { intensity: 0, color: 0xffb46a });
    // sign & crates outside
    W.addLabel('RANGER STATION', -3.5, 2.7, -10.86, 2.6, 0.5, 0, { bg: false, size: 46, color: '#cfc6af' });
    P.crate(-7.0, -10.1, 0.7, 0.25, 'wood');
    P.crate(-7.7, -10.5, 0.5, -0.3, 'wood');
    P.crate(0.9, -10.6, 0.6, 0.1, 'wood');
    P.barrel(1.6, -10.1, 'rust');
    W.mapRect(-3.5, -14, 8, 6, '#3b3228', 'Ranger Cabin');
    keep.push({ x: -3.5, z: -10.5 }, { x: -7.2, z: -10.2 }, { x: 1.2, z: -10.4 }, { x: -6.8, z: -16.4 }, { x: -3.5, z: -16.4 });

    // ------------------------------------------------------------ campsite (west)
    P.tent(-13.7, -3.8, 0.5);
    P.tent(-10.0, -6.7, -0.65);
    P.campfire(-11.6, -4.7, false);
    P.crate(-12.55, -2.55, 0.78, 0.18, 'wood');
    add(puzzlePanel(W, 'p_campsite_lockbox', -12.55, 1.0, -2.1, { rotY: 0.18, w: 0.44, h: 0.3, d: 0.3, color: 0x4c574f, emissive: 0x6d9c7a, screen: true, sw: 0.24, sh: 0.08, prompt: 'Open supply lockbox', name: 'campers’ lockbox' }));
    P.crate(-10.55, -3.9, 0.62, -0.25, 'wood');
    add(doc(W, 'd_campsite_diary', -10.55, 0.66, -3.86, 0.25));
    add(rec(W, 'r_camper_tape', -10.22, 0.68, -4.06, -0.4));
    add(item(W, 'steel_rod', -9.2, 0.3, -5.6, { rotY: 0.9 }));
    W.addLabel('CAMP SITE 4', -11.6, 2.2, -1.4, 2.2, 0.45, 0, { bg: true, size: 42, color: '#d3c7a8' });
    P.signPost(-8.2, 1.4, 0.1, '← CAMPSITE', { w: 1.6, boardH: 0.45, h: 1.8, size: 36 });
    W.addZone({ id: 'campsite', x: -11.5, z: -4.5, w: 10, d: 10 });
    W.mapRect(-11.5, -4.5, 9, 8, '#28352a', 'Campsite');
    keep.push({ x: -13.7, z: -3.8 }, { x: -10, z: -6.7 }, { x: -12.5, z: -2.6 }, { x: -10.5, z: -3.9 }, { x: -9.2, z: -5.6 }, { x: -8.2, z: 1.4 });

    // ------------------------------------------------------------ sluice / river
    const waterMat = W.simple(0x0a171c, { roughness: 0.06, metalness: 0.85, envMapIntensity: 1.5 });
    W.addBox(0, 0.004, -21.5, 31, 0.025, 5.4, waterMat, { tile: 4 });
    // banks
    W.addBox(0, 0.0, -18.62, 31, 0.16, 0.35, 'rock', { tile: 2.0, matOpts: { color: 0x5a6058, repeat: [1, 1] } });
    W.addBox(0, 0.0, -24.38, 31, 0.16, 0.35, 'rock', { tile: 2.0, matOpts: { color: 0x5a6058, repeat: [1, 1] } });
    // bridge
    W.addBox(0, 0.03, -21.5, 3.2, 0.1, 6.2, 'wood', { tile: 1.4, matOpts: { color: 0x5e5142, repeat: [1, 1] } });
    for (const sx of [-1, 1]) {
      W.addBox(sx * 1.55, 0, -20.3, 0.12, 1.1, 0.12, 'wood', { tile: 0.8 });
      W.addBox(sx * 1.55, 0, -21.5, 0.12, 1.1, 0.12, 'wood', { tile: 0.8 });
      W.addBox(sx * 1.55, 0, -22.7, 0.12, 1.1, 0.12, 'wood', { tile: 0.8 });
      W.addBox(sx * 1.55, 0.95, -21.5, 0.08, 0.09, 5.6, 'wood', { tile: 1.0 });
    }
    W.addDoor({ id: 'sluice_gate', x: 0, z: -21.5, width: 2.7, orient: 'x', kind: 'metal', locked: true, puzzle: 'p_sluice_valves', name: 'sluice gate', height: 2.3 });
    for (const sx of [-1, 1]) W.addBox(sx * 1.45, 0, -21.5, 0.22, 2.6, 0.3, 'rust', { tile: 1.0, collider: true, tag: 'wall' });
    // sluice control console on south bank
    W.addBox(5.3, 0, -17.65, 0.9, 1.0, 0.6, 'rust', { tile: 1.1, collider: true, tag: 'furniture' });
    add(puzzlePanel(W, 'p_sluice_valves', 5.3, 1.2, -17.3, { rotY: 0, w: 0.58, h: 0.4, d: 0.14, color: 0x41443c, emissive: 0x6f9fb5, screen: true, sw: 0.3, sh: 0.12, prompt: 'Operate sluice gate', name: 'sluice control console' }));
    W.addLabel('SLUICE GATE 9', 5.3, 2.25, -17.5, 2.0, 0.42, 0, { bg: false, size: 44, color: '#c9c1ac' });
    add(doc(W, 'd_sluice_plaque', 6.05, 1.12, -17.55, -0.25));
    P.barrel(4.1, -18.1, 'rust');
    P.rocks(-4.2, -19.4, 0.85, 3);
    W.mapRect(0, -21.5, 30, 5.4, '#16262c', 'River');
    W.mapRect(0, -21.5, 3.2, 6.2, '#4a3f30', 'Bridge');
    W.mapRect(5.3, -17.6, 3, 2, '#2e3b3c', 'Sluice');
    keep.push({ x: 5.3, z: -17.6 }, { x: 6.05, z: -17.5 }, { x: -4.2, z: -19.4 });

    // ------------------------------------------------------------ north trail / trail gate
    W.addBox(-8.25, 0, -42, 13.5, 2.5, 0.12, 'grate', { tile: 1.4, collider: true, tag: 'wall' });
    W.addBox(8.25, 0, -42, 13.5, 2.5, 0.12, 'grate', { tile: 1.4, collider: true, tag: 'wall' });
    for (const sx of [-1, 1]) W.addBox(sx * 1.5, 0, -42, 0.2, 2.8, 0.24, 'rust', { tile: 1.0, collider: true, tag: 'wall' });
    W.addDoor({ id: 'trail_gate', x: 0, z: -42, width: 2.8, orient: 'x', kind: 'metal', locked: true, puzzle: 'p_trail_gate', name: 'trail gate', height: 2.4 });
    W.addBox(2.75, 0, -41.5, 0.55, 1.15, 0.4, 'rust', { tile: 1.0, collider: true, tag: 'furniture' });
    add(puzzlePanel(W, 'p_trail_gate', 2.75, 1.3, -41.28, { rotY: 0, w: 0.44, h: 0.34, d: 0.12, color: 0x3a413f, emissive: 0x7bb37c, screen: true, sw: 0.24, sh: 0.1, prompt: 'Inspect gate relay panel', name: 'gate relay panel' }));
    add(doc(W, 'd_trail_gate_note', -1.9, 1.32, -41.9, 0.1));
    W.addLabel('TRAIL GATE — KEEP CLOSED', 0, 2.95, -41.9, 3.0, 0.42, 0, { bg: false, size: 40, color: '#cfc6af' });
    W.mapRect(0, -42, 3.0, 1.2, '#4a3f30', 'Trail Gate');
    keep.push({ x: 2.75, z: -41.3 }, { x: -1.9, z: -41.9 });

    // ------------------------------------------------------------ tunnel & exit
    W.addBox(-4.2, 0, -52.2, 0.7, 4.6, 6.8, 'rock', { tile: 2.0, collider: true, tag: 'wall', matOpts: { color: 0x585c55 } });
    W.addBox(4.2, 0, -52.2, 0.7, 4.6, 6.8, 'rock', { tile: 2.0, collider: true, tag: 'wall', matOpts: { color: 0x585c55 } });
    W.addBox(0, 4.1, -52.2, 9.2, 0.7, 6.8, 'rock', { tile: 2.2, matOpts: { color: 0x44483f } });
    W.addBox(0, 0, -52.2, 7.4, 4.1, 6.6, 'simple:#030405', { tile: 3 });
    // dark plane blocks the view into the tunnel end; we use a black box with no collider as backdrop
    W.addBox(0, 0.02, -55.2, 8, 4.1, 0.2, 'simple:#020303', { noAI: true });
    W.addLabel('HOLLOW-9 — SERVICE ACCESS', 0, 3.05, -48.78, 3.6, 0.5, 0, { bg: true, size: 40, color: '#c9b98f' });
    W.addPointLight(0, 2.6, -50.5, 0xffb068, 9, 9, { flicker: true, mode: 'dying', speed: 7 });
    W.addZone({ id: 'exit_town', x: 0, z: -53.4, w: 6.5, d: 2.4, onEnter: (g) => g.transitionTo('town') });
    W.mapRect(0, -52, 8.6, 7, '#1b1d1c', 'Tunnel');
    W.mapRect(0, -31, 4, 12, '#1b2320', 'North Trail');

    // ------------------------------------------------------------ forest sighting
    W.addZone({
      id: 'forest_sighting_trigger', x: 0, z: -31.5, w: 8, d: 5, once: true,
      condition: (g) => !g.state.flags.seen_forest_presence && !!g.state.puzzles.p_sluice_valves,
      onEnter: (g) => {
        g.setFlag('seen_forest_presence', true);
        g.emitEvent('cinematic:forest_sighting');
        g.audio.sfx('stinger', { volume: 0.5 });
        g.ui.glitch(450);
        g.presence?.scripted(4.4, -35.6, g.player.pos, 9.5);
        g.ui.subtitle('DANIEL', 'There. Between the trees.', 3.8);
        setTimeout(() => { if (g.ui && g.state?.area === 'forest') g.ui.subtitle('DANIEL', 'It’s… waiting for me to look away.', 4.4); }, 4300);
      }
    });

    // ------------------------------------------------------------ boundaries
    // Distant outer limits sit beyond the walkable valley, not beside the trail.
    W.addPhysBox(-77.5, 0, -12, 1.2, 58, 170, { noAI: true, tag: 'wall' });
    W.addPhysBox(77.5, 0, -12, 1.2, 58, 170, { noAI: true, tag: 'wall' });
    W.addPhysBox(0, 0, 73.2, 155, 58, 1.2, { noAI: true, tag: 'wall' });
    W.addPhysBox(0, 0, -97.2, 155, 58, 1.2, { noAI: true, tag: 'wall' });

    // ------------------------------------------------------------ trees, bushes, rocks
    W.walkRects.push(
      { x: 0, z: 6, w: 30, d: 52 },
      { x: 0, z: -39.5, w: 30, d: 35 },
      { x: 0, z: -21.5, w: 3.0, d: 4.2 }
    );
    const nearTrail = (x, z) => (Math.abs(x) < 3.4 && z > -95 && z < 71) || (Math.hypot(x + 2.2, z + 10.4) < 2.4) || (Math.abs(z - 2) < 1.6 && x > -11 && x < 0) || (Math.abs(z + 17.2) < 2.4 && x > 2 && x < 8);
    const inClearArea = (x, z) =>
      Math.hypot(x - 0, z - 26.5) < 8.5 ||
      (x > -9.5 && x < 3 && z > -19 && z < -8.8) ||
      Math.hypot(x + 11.5, z + 4.5) < 6.6 ||
      Math.hypot(x - 5.2, z + 17.6) < 3.8 ||
      (Math.abs(x) < 5 && z < -38.5) ||
      (Math.abs(x) < 6 && z < -47) ||
      Math.abs(z + 21.5) < 4.2;
    seedRng(771933);
    let placed = 0;
    for (let i = 0; i < 950 && placed < 210; i++) {
      const x = -14.6 + Math.random() * 29.2;
      const z = -92 + Math.random() * 160;
      if (nearTrail(x, z) || inClearArea(x, z) || !clearOf(keep, x, z, 2.1)) continue;
      const s = 0.78 + Math.random() * 0.55;
      P.tree(x, z, s, i, { collider: true });
      placed++;
      if (placed % 7 === 0) P.bush(x + 0.9, z + 0.6, 0.8 + Math.random() * 0.5);
    }
    // additional framing trees around clearings (kept off trails)
    for (const [x, z, s] of [
      [-8.6, 22.5, 1.15], [8.2, 29.5, 1.1], [-9.5, 28.5, 1.25], [8.9, 20.2, 1.0], [-7.8, 53.5, 1.1],
      [9.2, -11.8, 1.2], [10.5, -6.2, 1.0], [-12.6, 3.8, 1.05], [-6.2, -8.2, 0.95], [2.8, -8.6, 1.0],
      [-8.8, -24.2, 1.1], [8.6, -25.4, 1.2], [-9.5, -31.5, 1.05], [9.8, -36.2, 1.15], [-10.2, -40.5, 0.95],
      [7.4, -45.2, 1.1], [-6.2, -45.6, 1.05], [-7.4, 11.2, 1.15], [7.2, 12.5, 1.05], [6.8, 4.2, 0.95], [-7.6, 29.6, 1.0]
    ]) { if (clearOf(keep, x, z, 1.4)) { P.tree(x, z, s, x * 3, { collider: true }); } }
    // scattered undergrowth & rocks
    for (let i = 0; i < 82; i++) {
      const x = -13.5 + Math.random() * 27, z = -91 + Math.random() * 158;
      if (nearTrail(x, z) || inClearArea(x, z) || !clearOf(keep, x, z, 1.2)) continue;
      if (i % 5 === 0) P.rocks(x, z, 0.7 + Math.random() * 0.3, 2); else P.bush(x, z, 0.7 + Math.random() * 0.6);
    }
    // trail marker posts with white paint
    for (const z of [16, 6, -6, -28, -38]) {
      W.addBox(1.7, 0, z, 0.12, 1.3, 0.12, 'wood', { tile: 0.7, collider: true, tag: 'post' });
      W.addBox(1.7, 0.95, z + 0.02, 0.16, 0.18, 0.16, 'simple:#d9d5c8', { tile: 0.4 });
    }
    // forest boundary dense underbrush visuals
    for (let i = 0; i < 34; i++) {
      const side = i % 4;
      let x, z;
      if (side === 0) { x = -14.6; z = -56 + i * 2.6; } else if (side === 1) { x = 14.6; z = -56 + i * 2.6; } else if (side === 2) { x = -14 + i * 0.9; z = 31.6; } else { x = -14 + i * 0.9; z = -56.6; }
      P.bush(x, z, 1.4);
    }
    addGrassFields(W, [
      { x: 0, z: -12, w: 29, d: 166, tufts: 1, heightAt: W.groundHeightAt, keepOut: (x, z) => nearTrail(x, z) || inClearArea(x, z) },
      { x: 0, z: -12, w: 118, d: 166, tufts: 1.2, heightAt: W.groundHeightAt, keepOut: (x, z) => nearTrail(x, z) || inClearArea(x, z) }
    ], { tufts: 2600, seed: 771933, palette: [0x536347, 0x687352, 0x46573c, 0x737b59] });

    W.mapRect(0, 26, 15, 13, '#2a3424', 'Trailhead');
    W.mapRect(0, 4, 2.8, 62, '#3b3a2c', 'Forest Trail');
    W.mapRect(0, -31, 2.6, 14, '#3b3a2c', '');
    W.mapRect(0, 26, 0.1, 0.1, '#000000', '');
    W.setMapBounds(-78, 78, -98, 74);
    return { spawn: { ...this.spawn } };
  },

  sync(W, game) {
    const powered = !!game.state.flags.ranger_power;
    if (W._cabinLamp) { W._cabinLamp.light.intensity = powered ? W._cabinLamp.base : 0; }
  },

  onSolve(puzzleId, game, W) {
    if (puzzleId === 'p_ranger_generator') { game.audio.sfx('generator', { volume: 0.6 }); }
    if (puzzleId === 'p_sluice_valves') { game.audio.sfx('door_open', { volume: 0.7, rate: 0.6 }); }
  }
};
