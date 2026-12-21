import * as THREE from 'three';
import { seedRng } from '../util.js';
import { doc, rec, item, puzzlePanel } from './common.js';

const WALL_C = 0x4a5557;
const WALL_D = 0x39423f;
const WALL_LAB = 0x4b5a5d;
const WALL_MED = 0x53625f;
const WALL_PERS = 0x4c4f58;
const WALL_SERV = 0x333c40;
const WALL_ARCH = 0x4a453c;

function buildRay(W, x, z) {
  const g = new THREE.Group();
  const coat = W.simple(0x3e4a44, { roughness: 0.85 });
  const skin = W.simple(0x8a6f5a, { roughness: 0.8 });
  const dark = W.simple(0x23282a, { roughness: 0.9 });
  const add = (mat, w, h, d, px, py, pz) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(px, py, pz); m.castShadow = true; g.add(m); return m;
  };
  add(dark, 0.19, 0.82, 0.22, -0.14, 0.41, 0); add(dark, 0.19, 0.82, 0.22, 0.14, 0.41, 0);
  add(coat, 0.58, 0.72, 0.3, 0, 1.18, 0);
  add(coat, 0.16, 0.68, 0.2, -0.37, 1.16, 0.06); add(coat, 0.16, 0.68, 0.2, 0.37, 1.16, 0.06);
  add(skin, 0.24, 0.28, 0.24, 0, 1.7, 0);
  add(dark, 0.27, 0.1, 0.27, 0, 1.86, -0.01);
  const eye = W.simple(0xe8e4d8, { emissive: 0xcfd8d0, emissiveIntensity: 0.6 });
  add(eye, 0.05, 0.03, 0.02, -0.06, 1.72, 0.125); add(eye, 0.05, 0.03, 0.02, 0.06, 1.72, 0.125);
  g.position.set(x, 0, z);
  W.group.add(g);
  return g;
}

export const FACILITY = {
  id: 'facility',
  name: 'HOLLOW-9',
  kicker: 'AREA III',
  surface: 'metal',
  env: {
    sky: 0x020507, fog: 0x071013, fogDensity: 0.032, ambience: 'amb_facility', music: null, rain: 0,
    hemi: { sky: 0x3f5862, ground: 0x0b1012, intensity: 0.44 },
    moon: { color: 0x84a6c2, intensity: 0.5, dir: [0.18, -1, 0.14], shadowExtent: 30 }
  },
  spawn: { x: 0, z: 41.1, yaw: 0 },
  presence: {
    active: true, start: { x: 0, z: 10.3 },
    routes: [
      [{ x: 0, z: 10.3 }, { x: 0, z: 13.0 }, { x: 0, z: 18.2 }, { x: -1.0, z: 24.5 }, { x: -3.4, z: 27.2 }, { x: -1.0, z: 21.0 }, { x: 0, z: 13.0 }, { x: 0, z: 10.3 }],
      [{ x: 0, z: 10.3 }, { x: -4.2, z: 10.3 }, { x: -6.6, z: 10.3 }, { x: -10.6, z: 8.6 }, { x: -13.2, z: 12.2 }, { x: -9.4, z: 12.8 }, { x: -6.2, z: 10.3 }, { x: -1.5, z: 10.3 }, { x: 0, z: 5.6 }, { x: 0, z: 1.2 }, { x: 0, z: 5.4 }, { x: 0, z: 10.3 }],
      [{ x: 0, z: 10.3 }, { x: 0.6, z: 13.0 }, { x: 0, z: 20.0 }, { x: 0, z: 26.0 }, { x: 0, z: 32.0 }, { x: 0, z: 39.2 }, { x: 0, z: 32.0 }, { x: 0, z: 24.0 }, { x: 0, z: 13.0 }, { x: 0, z: 10.3 }],
      [{ x: 0, z: 10.3 }, { x: 4.2, z: 10.6 }, { x: 6.8, z: 10.6 }, { x: 8.2, z: 13.4 }, { x: 7.0, z: 15.4 }, { x: 6.2, z: 10.6 }, { x: 2.0, z: 10.3 }, { x: 0, z: 10.3 }]
    ],
    sight: 11.0, speed: 0.95, chaseSpeed: 2.95, patrolSpeed: 1.25, searchSpeed: 2.05, investigateSpeed: 1.95,
    damage: 27, wait: 2.2
  },

  build(W, game) {
    seedRng(9090423);
    const P = W.props;
    const flickerNear = (x, z, y, opts = {}) => W.hangingLamp(x, z, y, { flicker: true, ...opts });
    const glassMat = W.simple(0x0d1c22, { roughness: 0.12, metalness: 0.55, transparent: true, opacity: 0.72 });

    // ============================================================ LIFT LOBBY (arrival)
    W.room({
      x: 0, z: 40, w: 6.4, d: 6.4, h: 3.2, wall: 'concrete', floor: 'concrete_dark', ceil: 'ceiling',
      wallMatOpts: { color: WALL_C, repeat: [1, 1] }, floorMatOpts: { color: 0x40474a, repeat: [1, 1] },
      mapColor: '#2b3a40', name: 'Lift Lobby',
      doors: [{ side: 'n', offset: 0, id: 'lift_lobby_door', width: 1.8, kind: 'metal', name: 'lift lobby door' }]
    });
    // decorative lift doors on the south wall (way back to the mine)
    W.addBox(0, 0, 43.02, 2.4, 2.3, 0.18, 'metal', { tile: 1.4, matOpts: { color: 0x555f62, metalness: 0.7 } });
    W.addBox(0, 0.05, 42.92, 0.05, 2.2, 0.04, 'simple:#0b0d0e', { tile: 0.5 });
    W.addLabel('SERVICE LIFT — LEVEL 1', 0, 2.82, 42.9, 3.0, 0.34, Math.PI, { bg: true, size: 40, color: '#c9d2cf' });
    W.addLabel('HALCYON RESEARCH  ·  HOLLOW-9', 0, 2.38, 42.9, 2.9, 0.26, Math.PI, { bg: false, size: 32, color: '#9fb3ae' });
    P.signPost(-2.55, 38.2, 0.6, 'LEVEL 1\nRECEPTION  →', { w: 1.5, boardH: 0.7, size: 30 });
    P.crate(2.3, 42.1, 0.75, 0.3, 'metal'); P.crate(2.5, 41.2, 0.6, -0.2, 'wood');
    P.barrel(-2.6, 42.3, 'rust');
    item(W, 'battery', 2.5, 0.63, 41.2, { rotY: 0.4 });
    item(W, 'bandage', -2.1, 0.82, 42.2, { rotY: 0.1 });
    P.wallLamp(-3.08, 2.35, 39.6, Math.PI / 2, { intensity: 7, distance: 8, color: 0xbfd6dc });
    flickerNear(0, 40.2, 3.08, { intensity: 11, distance: 10, color: 0xcfe2e2, mode: 'buzz', w: 1.2 });
    W.addLabel('LEVEL 1', 0, 2.72, 36.72, 1.9, 0.36, 0, { bg: true, size: 46, color: '#c7d2ce' });
    W.addZone({ id: 'lift_arrival', x: 0, z: 40.6, w: 5.6, d: 4.4, once: true, onEnter: (g) => { g.emitEvent('cinematic:facility_reveal'); } });

    // ============================================================ CORRIDOR A (lobby -> reception)
    W.corridor({ x1: 0, z1: 36.8, x2: 0, z2: 29.6, width: 2.4, h: 3.0, wall: 'concrete', floor: 'tile', floorTile: 1.8 });
    P.pipes(1.02, 33.2, 7.2, Math.PI / 2, [2.32, 2.52], 'rust', 0.06);
    P.verticalPipe(-1.02, 31.4, 3.0, 0, 'metal', 0.05);
    flickerNear(0, 33.3, 2.86, { intensity: 7, distance: 9, color: 0xb8d2d4, mode: 'dying', speed: 2.8, w: 0.9 });
    W.addDecal('blood', 0.3, 32.2, 1.3, 1.8, 0.3, 0.022, { opacity: 0.55 });
    W.addDecal('blood', -0.4, 30.4, 1.1, 1.2, 1.2, 0.022, { opacity: 0.4 });
    W.addLabel('RECEPTION', 1.16, 2.1, 31.6, 1.6, 0.3, -Math.PI / 2, { bg: false, size: 36, color: '#b7c4c0' });

    // ============================================================ RECEPTION
    W.room({
      x: 0, z: 23, w: 13.2, d: 13.2, h: 3.8, wall: 'concrete', floor: 'tile', ceil: 'ceiling',
      wallMatOpts: { color: WALL_C, repeat: [1, 1] }, floorMatOpts: { color: 0x4f5859, repeat: [1, 1] },
      mapColor: '#31434b', name: 'Reception',
      doors: [
        { side: 's', offset: 0, id: 'reception_south_door', width: 1.8, kind: 'metal', name: 'reception door' },
        { side: 'n', offset: 0, id: 'airlock_door', width: 2.2, kind: 'metal', locked: true, puzzle: 'p_security_airlock', name: 'inner airlock', height: 2.3 },
        { side: 'e', offset: 0, id: 'security_office_door', width: 1.6, kind: 'metal', locked: true, puzzle: 'p_security_office', name: 'security office door', swing: -1 }
      ]
    });
    // reception counter (west of the entrance aisle)
    P.counter(-2.9, 25.6, 4.4, 0.85, 1.05, Math.PI / 2, 'metal');
    W.addBox(-2.9, 1.05, 25.6, 0.12, 0.28, 4.4, 'simple:#243033', { tile: 1.0 });
    doc(W, 'd_reception_memo', -2.92, 1.08, 26.1, 0.12);
    item(W, 'battery', -2.86, 1.08, 24.2, { rotY: 0.5 });
    P.chair(-3.75, 25.6, -Math.PI / 2, 'wood');
    // reception terminal on the west wall
    W.addBox(-5.95, 0, 23.2, 0.9, 0.86, 1.9, 'metal', { tile: 1.2, collider: true, tag: 'furniture', matOpts: { color: 0x38474a } });
    P.terminal(-5.86, 0.88, 23.2, Math.PI / 2, 0x65c0a8, 0.62);
    puzzlePanel(W, 'p_security_terminal', -6.44, 1.42, 23.2, { rotY: Math.PI / 2, w: 0.62, h: 0.44, d: 0.1, color: 0x30393a, emissive: 0x5fbfa6, prompt: 'Use reception security terminal', name: 'security terminal' });
    W.addLabel('RECEPTION', -6.44, 2.9, 23.2, 3.2, 0.62, Math.PI / 2, { bg: true, size: 56, color: '#d3dedb' });
    W.addLabel('ALL VISITORS MUST SIGN IN', -6.44, 2.34, 23.2, 2.4, 0.3, Math.PI / 2, { bg: false, size: 32, color: '#9fb2ae' });
    // door-side puzzle panels (reception side)
    puzzlePanel(W, 'p_security_office', 6.42, 1.38, 21.75, { rotY: -Math.PI / 2, w: 0.44, h: 0.36, d: 0.1, color: 0x363f40, emissive: 0x8fb7c2, prompt: 'Use security office override pad', name: 'security office keypad' });
    W.addLabel('SECURITY', 6.42, 2.46, 21.3, 1.9, 0.34, -Math.PI / 2, { bg: false, size: 40, color: '#c2cdc9' });
    puzzlePanel(W, 'p_security_airlock', 2.25, 1.38, 16.6, { rotY: 0, w: 0.56, h: 0.4, d: 0.1, color: 0x303a3b, emissive: 0x6fc0b4, prompt: 'Use airlock tone panel', name: 'airlock tone lock' });
    W.addLabel('RESEARCH LABS  ·  MEDICAL  ↑', 0, 3.38, 16.62, 4.4, 0.46, 0, { bg: true, size: 42, color: '#c8d4d0' });
    W.addLabel('AIRLOCK B', 2.25, 2.2, 16.6, 1.8, 0.3, 0, { bg: false, size: 36, color: '#c9b171' });
    W.addPointLight(0, 3.1, 17.3, 0xff3c2a, 5.5, 6.5, {});
    // waiting area
    for (let i = 0; i < 3; i++) P.chair(1.4 + i * 0.85, 28.0, 0.1 * i, 'metal');
    P.table(2.4, 27.9, 2.2, 0.5, 0, 0.45, 'metal');
    W.addDecal('blood', -0.6, 19.6, 1.6, 2.4, 0.5, 0.022, { opacity: 0.6 });
    W.addDecal('blood', 1.8, 18.2, 1.2, 1.0, 1.4, 0.022, { opacity: 0.45 });
    W.addDecal('blood', -4.6, 27.6, 1.4, 1.1, 0.2, 0.022, { opacity: 0.4 });
    W.addBox(5.6, 0, 27.6, 1.1, 0.7, 1.1, 'rust', { tile: 1.2, collider: true, tag: 'furniture', matOpts: { color: 0x4a423a } });
    W.addBox(5.6, 0.7, 27.6, 1.2, 0.08, 1.2, 'metal', { tile: 1.0 });
    P.crate(5.0, 18.6, 0.85, 0.3, 'metal'); P.crate(5.7, 19.2, 0.65, -0.1, 'wood');
    P.barrel(-5.6, 28.3, 'rust');
    flickerNear(0, 23.2, 3.68, { intensity: 18, distance: 16, color: 0xcfe0e0, mode: 'buzz', w: 1.8 });
    W.hangingLamp(-2.6, 26.0, 3.68, { intensity: 10, distance: 10, color: 0xe2d3b0, w: 1.3 });
    P.wallLamp(6.42, 2.4, 25.6, -Math.PI / 2, { intensity: 6, distance: 7, color: 0xa9c3d0 });

    // ============================================================ SECURITY OFFICE (east of reception)
    W.room({
      x: 10.3, z: 23, w: 7.4, d: 7.4, h: 3.3, wall: 'concrete', floor: 'tile', ceil: 'ceiling',
      wallMatOpts: { color: WALL_D, repeat: [1, 1] }, floorMatOpts: { color: 0x424a4b, repeat: [1, 1] },
      mapColor: '#28353b', name: 'Security', openSides: ['w']
    });
    // CCTV wall
    for (let i = 0; i < 3; i++) {
      const em = i === 1 ? 0x5aa08c : 0x4f8ea3;
      W.addBox(9.25 + i * 1.25, 1.72, 19.68, 1.05, 0.62, 0.06, W.simple(0x102024, { emissive: em, emissiveIntensity: 0.75, roughness: 0.25 }), { tile: 0.8 });
      W.addBox(9.25 + i * 1.25, 1.62, 19.64, 1.15, 0.82, 0.05, 'metal', { tile: 0.8, matOpts: { color: 0x1c2326 } });
    }
    W.addLabel('CCTV', 10.5, 2.86, 19.6, 1.8, 0.34, 0, { bg: false, size: 40, color: '#9fc0c4' });
    P.desk(12.3, 25.5, 2.4, 0.95, 0);
    P.terminal(11.9, 0.82, 25.35, 0, 0x6fb8c9, 0.7);
    P.chair(12.3, 24.5, Math.PI, 'wood');
    rec(W, 'r_kessler', 12.65, 0.84, 25.45, -0.25);
    P.lockers(10.35, 19.74, 4, 0, { color: 0x445054 });
    W.addHideSpot({ id: 'security_locker', x: 10.35, z: 19.78, rotY: 0, kind: 'locker' });
    item(W, 'battery', 13.2, 0.84, 25.45, { rotY: 0.7 });
    W.addBox(13.1, 0, 21.2, 0.9, 1.25, 0.55, 'metal', { tile: 1.0, collider: true, tag: 'furniture', matOpts: { color: 0x3b4a4a } });
    W.addLabel('FIRST AID', 13.1, 1.55, 20.9, 0.8, 0.22, Math.PI, { bg: false, size: 32, color: '#d9d9cf' });
    item(W, 'bandage', 13.1, 1.28, 21.2, { rotY: 0.2 });
    P.pipes(10.4, 22.6, 5.6, Math.PI / 2, [2.95, 3.12], 'metal', 0.05);
    flickerNear(10.4, 23.2, 3.18, { intensity: 12, distance: 11, color: 0xd0e2e4, mode: 'pulse', speed: 1.8, w: 1.3 });
    W.addLabel('SECURITY OFFICE', 13.9, 2.42, 23.6, 3.6, 0.5, -Math.PI / 2, { bg: true, size: 46, color: '#c8d4d2' });
    W.addPointLight(8.2, 2.6, 23.0, 0x62a3b5, 4.5, 6, {});

    // ============================================================ CORRIDOR B + RESEARCH HUB
    W.corridor({ x1: 0, z1: 16.4, x2: 0, z2: 13.8, width: 2.4, h: 3.0, wall: 'concrete', floor: 'tile', floorTile: 1.8 });
    W.hangingLamp(0, 15.1, 2.86, { intensity: 8, distance: 8, color: 0xc4d8d8, flicker: true, mode: 'buzz', w: 0.8 });
    W.room({
      x: 0, z: 10.3, w: 9.6, d: 7.0, h: 3.4, wall: 'concrete', floor: 'tile', ceil: 'ceiling',
      wallMatOpts: { color: WALL_C, repeat: [1, 1] }, floorMatOpts: { color: 0x4a5455, repeat: [1, 1] },
      mapColor: '#30424a', name: 'Junction',
      doors: [
        { side: 's', offset: 0, id: 'hub_south_door', width: 1.8, kind: 'metal', name: 'junction door' },
        { side: 'w', offset: 0, id: 'labs_door', width: 1.6, kind: 'metal', locked: true, requiresItem: 'keycard_l2', name: 'research labs door', lockedText: 'A card reader blinks red. Level 2 clearance required.' },
        { side: 'e', offset: 0.3, id: 'medical_door', width: 1.6, kind: 'metal', locked: true, puzzle: 'p_medical_quarantine', name: 'medical quarantine door' },
        { side: 'n', offset: 0, id: 'hub_north_door', width: 1.6, kind: 'metal', name: 'personnel door' }
      ]
    });
    // hub directional signage
    W.addLabel('RESEARCH LABS', -4.61, 2.52, 9.15, 2.3, 0.4, Math.PI / 2, { bg: true, size: 42, color: '#c9d6d2' });
    W.addLabel('LAB 3  ·  LEVEL 2', -4.61, 2.02, 9.15, 1.8, 0.26, Math.PI / 2, { bg: false, size: 32, color: '#9db0ad' });
    W.addLabel('MEDICAL', 4.61, 2.52, 9.15, 1.9, 0.4, -Math.PI / 2, { bg: true, size: 42, color: '#c9d6d2' });
    W.addLabel('QUARANTINE', 4.61, 2.02, 9.15, 1.7, 0.26, -Math.PI / 2, { bg: false, size: 32, color: '#c9a36c' });
    W.addLabel('PERSONNEL', 0, 2.86, 6.99, 2.4, 0.38, 0, { bg: false, size: 42, color: '#c3cfcd' });
    W.addLabel('LEVEL 2 — RESEARCH', 0, 3.05, 13.6, 3.6, 0.4, Math.PI, { bg: true, size: 40, color: '#c3cfcd' });
    puzzlePanel(W, 'p_medical_quarantine', 4.6, 1.38, 9.15, { rotY: -Math.PI / 2, w: 0.5, h: 0.38, d: 0.1, color: 0x333d3e, emissive: 0x74b8ac, prompt: 'Use quarantine door keypad', name: 'quarantine keypad' });
    W.walkRects.push({ x: -4.8, z: 10.3, w: 1.0, d: 1.4 }, { x: 4.8, z: 10.6, w: 1.0, d: 1.4 });
    W.addDecal('blood', 0.2, 11.4, 1.5, 2.0, 0.4, 0.022, { opacity: 0.55 });
    P.crate(3.9, 12.9, 0.7, 0.25, 'metal');
    W.addBox(0, 0.016, 10.3, 2.2, 0.004, 0.22, W.simple(0x9c8a4a, { roughness: 0.8 }), { tile: 1 });
    W.addBox(0, 0.016, 10.3, 0.22, 0.004, 2.2, W.simple(0x9c8a4a, { roughness: 0.8 }), { tile: 1 });
    flickerNear(0, 10.4, 3.26, { intensity: 14, distance: 13, color: 0xd4e4e2, mode: 'buzz', w: 1.5 });
    W.addPointLight(0, 2.9, 7.5, 0x4d9bb0, 4, 6, {});
    W.addPointLight(-4.0, 2.9, 12.4, 0xff7a4a, 3, 5, {});

    // ============================================================ RESEARCH LABS (west)
    W.room({
      x: -10.8, z: 10.3, w: 12, d: 11, h: 3.5, wall: 'concrete', floor: 'tile', ceil: 'ceiling',
      wallMatOpts: { color: WALL_LAB, repeat: [1, 1] }, floorMatOpts: { color: 0x46565a, repeat: [1, 1] },
      mapColor: '#2c4148', name: 'Lab 3', openSides: ['e']
    });
    // west bench + microscope
    W.addBox(-14.6, 0, 10.3, 0.95, 0.84, 5.2, 'metal', { tile: 1.3, collider: true, tag: 'furniture', matOpts: { color: 0x3e4d50 } });
    W.addBox(-14.6, 0.84, 10.3, 1.12, 0.05, 5.4, 'metal', { tile: 1.1, matOpts: { color: 0x56676a } });
    puzzlePanel(W, 'p_lab_microscope', -14.5, 1.11, 9.2, { rotY: Math.PI / 2, w: 0.56, h: 0.44, d: 0.3, color: 0x364247, emissive: 0x6fc2cf, prompt: 'Align calibration rings', name: 'calibration microscope' });
    doc(W, 'd_lab_protocol', -14.48, 0.92, 11.5, 0.15);
    item(W, 'battery', -14.55, 0.93, 12.35, { rotY: 0.4 });
    W.addBox(-14.7, 0.89, 8.0, 0.4, 0.3, 0.4, 'metal', { tile: 0.8, matOpts: { color: 0x2c3638 } });
    // centrifuge bank on north wall
    W.addBox(-9.4, 0, 15.16, 2.4, 1.25, 1.0, 'metal', { tile: 1.2, collider: true, tag: 'furniture', matOpts: { color: 0x44565a } });
    W.addCyl(-9.95, 1.25, 14.9, 0.3, 0.3, 0.14, 'metal', { tile: 0.6, matOpts: { color: 0x5b6d70 } });
    W.addCyl(-8.85, 1.25, 14.9, 0.3, 0.3, 0.14, 'metal', { tile: 0.6, matOpts: { color: 0x5b6d70 } });
    puzzlePanel(W, 'p_lab_centrifuge', -9.4, 1.2, 14.52, { rotY: 0, w: 0.62, h: 0.42, d: 0.12, color: 0x333f42, emissive: 0x64b8c4, prompt: 'Set centrifuge speed', name: 'laboratory centrifuge' });
    W.addLabel('CENTRIFUGE 07', -9.4, 2.42, 15.56, 2.4, 0.36, 0, { bg: false, size: 42, color: '#b9cccb' });
    // Voss's desk (north-east corner)
    P.desk(-7.6, 7.0, 2.0, 0.85, Math.PI / 2);
    P.terminal(-7.65, 0.82, 7.75, Math.PI / 2, 0x62b6c9, 0.55);
    doc(W, 'd_voss_log_1', -7.55, 0.84, 6.55, 0.1);
    rec(W, 'r_voss_1', -7.55, 0.85, 7.15, -0.2);
    P.chair(-8.5, 7.0, Math.PI / 2, 'wood');
    // south bench + supplies
    W.addBox(-11.4, 0, 5.55, 3.0, 0.86, 0.85, 'metal', { tile: 1.2, collider: true, tag: 'furniture', matOpts: { color: 0x3f4c50 } });
    rec(W, 'r_emily_1', -11.85, 0.93, 5.5, 0.3);
    item(W, 'bandage', -10.85, 0.93, 5.55, { rotY: 0.5 });
    // specimen fridge + clutter
    P.fridge(-13.0, 15.24, Math.PI, { w: 1.5, h: 2.05, d: 0.82, color: 0x8fa3a8 });
    W.addHideSpot({ id: 'lab_locker', x: -6.0, z: 5.32, rotY: 0, kind: 'locker' });
    W.addLabel('SPECIMENS', -13.0, 2.36, 15.56, 1.8, 0.3, 0, { bg: false, size: 36, color: '#c9d6d2' });
    P.shelf(-16.2, 14.3, 2.2, 0.5, Math.PI / 2, 2.0, { count: 6, mat: 'metal', shelfMat: 'metal' });
    P.crate(-5.9, 13.4, 0.75, 0.2, 'metal');
    W.addDecal('blood', -11.4, 12.8, 1.8, 2.2, 0.4, 0.022, { opacity: 0.55 });
    W.addDecal('blood', -7.3, 9.8, 1.3, 1.6, 1.1, 0.022, { opacity: 0.42 });
    W.addDecal('blood', -14.0, 11.9, 0.9, 1.4, 0.2, 0.022, { opacity: 0.5 });
    P.pipes(-10.8, 8.2, 11.4, 0, [3.28, 3.42], 'metal', 0.07);
    P.verticalPipe(-16.55, 8.2, 3.5, 0, 'metal', 0.06); P.verticalPipe(-5.08, 12.6, 3.5, 0, 'rust', 0.06);
    flickerNear(-10.8, 10.4, 3.36, { intensity: 16, distance: 15, color: 0xd4e6e2, mode: 'dying', speed: 2.2, w: 1.6 });
    W.hangingLamp(-6.2, 11.8, 3.36, { intensity: 10, distance: 10, color: 0xbfe0d2, w: 1.2 });
    P.wallLamp(-16.52, 2.4, 13.2, Math.PI / 2, { intensity: 6, distance: 8, color: 0x7fc0d0 });
    W.addLabel('RESEARCH LAB 3', -10.9, 2.78, 15.56, 3.0, 0.46, 0, { bg: true, size: 46, color: '#cbd7d4' });
    W.addLabel('HALCYON — PROJECT LATCH', -12.4, 2.5, 5.03, 3.0, 0.34, Math.PI, { bg: false, size: 36, color: '#9db3ae' });
    W.addZone({ id: 'labs', x: -10.8, z: 10.3, w: 11.4, d: 10.6 });

    // ============================================================ MEDICAL WING (east) + HOLDING CELL
    W.room({
      x: 11.0, z: 10.6, w: 12.4, d: 11.2, h: 3.5, wall: 'concrete', floor: 'hospital', ceil: 'ceiling',
      wallMatOpts: { color: WALL_MED, repeat: [1, 1] }, floorMatOpts: { color: 0x5c6d6b, repeat: [1, 1] },
      mapColor: '#2b4246', name: 'Medical', openSides: ['w']
    });
    // holding-cell partitions
    W.addBox(8.91, 0, 8.8, 7.98, 2.85, 0.16, 'drywall', { tile: 2.2, collider: true, tag: 'wall', matOpts: { color: WALL_MED, repeat: [1, 1] } });
    W.addBox(15.69, 0, 8.8, 2.78, 2.85, 0.16, 'drywall', { tile: 2.2, collider: true, tag: 'wall', matOpts: { color: WALL_MED, repeat: [1, 1] } });
    W.addBox(13.6, 2.1, 8.8, 1.4, 0.75, 0.16, 'drywall', { tile: 2.2, matOpts: { color: WALL_MED, repeat: [1, 1] } });
    W.addBox(11.88, 0, 7.0, 0.16, 2.85, 3.6, 'drywall', { tile: 2.2, collider: true, tag: 'wall', matOpts: { color: WALL_MED, repeat: [1, 1] } });
    W.addDoor({ id: 'holding_cell_door', x: 13.6, z: 8.8, width: 1.4, orient: 'x', swing: 1, kind: 'metal', locked: true, requiresFlag: 'ray_saved', name: 'holding cell door', window: true, lockedText: 'The holding cell is sealed by a magnetic lock.' });
    W.walkRects.push({ x: 13.6, z: 8.8, w: 1.3, d: 0.9 });
    W._rayGroup = buildRay(W, 13.85, 6.25);
    P.bed(16.2, 6.5, 0, { len: 1.85, w: 0.8, frame: 'metal', sheetColor: 0x7d858a, blanket: 0x3c4a52 });
    W.addBox(12.55, 0, 6.3, 0.6, 0.8, 0.6, 'metal', { tile: 1.0, collider: true, tag: 'furniture', matOpts: { color: 0x3a4648 } });
    rec(W, 'r_ray', 12.55, 0.86, 6.3, 0.2);
    W.addLabel('HOLDING — B7', 13.6, 2.42, 8.91, 2.2, 0.34, 0, { bg: false, size: 40, color: '#c9b277' });
    W.addLabel('SUBJECT R-0', 16.96, 1.9, 6.8, 1.6, 0.3, -Math.PI / 2, { bg: false, size: 36, color: '#8b9b98' });
    W.addPointLight(14.4, 2.7, 6.9, 0xff4a38, 4.5, 6, { flicker: true, mode: 'pulse', speed: 1.2 });
    W.addDecal('blood', 15.0, 7.6, 1.1, 1.0, 0.5, 0.022, { opacity: 0.4 });
    // main medical floor: scanner + console + beds
    P.scannerBed(15.2, 12.6, 0);
    W.addBox(12.25, 0, 13.2, 0.8, 1.05, 1.3, 'metal', { tile: 1.2, collider: true, tag: 'furniture', matOpts: { color: 0x35464a } });
    puzzlePanel(W, 'p_medical_scanner', 11.81, 1.22, 13.2, { rotY: -Math.PI / 2, w: 0.5, h: 0.4, d: 0.1, color: 0x333f43, emissive: 0x64bfd0, prompt: 'Calibrate memory scanner', name: 'memory scanner console' });
    W.addLabel('MEMORY SCANNER', 13.8, 2.62, 14.32, 2.6, 0.36, Math.PI, { bg: false, size: 40, color: '#bcd3d4' });
    W.addBox(9.6, 0, 11.8, 1.7, 0.8, 0.75, 'metal', { tile: 1.2, collider: true, tag: 'furniture', matOpts: { color: 0x465356 } });
    rec(W, 'r_emily_2', 9.3, 0.86, 11.8, 0.25);
    item(W, 'bandage', 10.0, 0.86, 11.75, { rotY: 0.2 });
    P.gurney(6.6, 7.4, 0);
    P.medicalBed(6.2, 14.0, Math.PI / 2);
    P.cabinet(6.2, 15.78, 1.0, 1.6, 0.55, 0, 'metal');
    item(W, 'medkit', 6.2, 1.64, 15.78, { rotY: 0.2 });
    P.shelf(9.1, 15.81, 2.4, 0.5, 0, 2.0, { count: 6, mat: 'metal', shelfMat: 'metal' });
    W.addBox(8.4, 0.55, 15.8, 0.5, 0.34, 0.34, 'metal', { tile: 0.5, matOpts: { color: 0x5d7074 } });
    W.addBox(9.9, 0.55, 15.8, 0.5, 0.34, 0.34, 'metal', { tile: 0.5, matOpts: { color: 0x5d7074 } });
    W.addDecal('blood', 8.8, 12.6, 1.7, 2.0, 0.3, 0.022, { opacity: 0.5 });
    W.addDecal('blood', 13.6, 10.8, 1.5, 1.3, 0.9, 0.022, { opacity: 0.5 });
    P.pipes(11.0, 14.7, 11.8, 0, [3.28, 3.4], 'metal', 0.06);
    flickerNear(10.6, 11.2, 3.36, { intensity: 15, distance: 14, color: 0xd6e8e4, mode: 'dying', speed: 2.9, w: 1.5 });
    W.hangingLamp(15.2, 12.4, 3.36, { intensity: 10, distance: 10, color: 0xbfe2e0, w: 1.3 });
    P.wallLamp(5.03, 2.35, 14.5, Math.PI / 2, { intensity: 6, distance: 8, color: 0x9bd0c8 });
    W.addLabel('QUARANTINE — MEMORY CLINIC', 8.55, 2.5, 8.92, 3.4, 0.4, 0, { bg: true, size: 42, color: '#c9d6d2' });
    W.addLabel('MEDICAL', 15.4, 3.02, 5.05, 2.6, 0.46, Math.PI, { bg: true, size: 46, color: '#c9d6d2' });

    // ============================================================ CORRIDOR C + PERSONNEL WING
    W.corridor({ x1: 0, z1: 6.8, x2: 0, z2: 3.2, width: 2.2, h: 3.0, wall: 'concrete', floor: 'tile', floorTile: 1.8 });
    W.hangingLamp(0, 5.0, 2.86, { intensity: 7, distance: 8, color: 0xcfe0e2, flicker: true, mode: 'buzz', w: 0.9 });
    W.addDecal('blood', 0.2, 4.6, 1.2, 1.5, 0.4, 0.022, { opacity: 0.45 });
    W.room({
      x: 0, z: -2.0, w: 13.0, d: 10.4, h: 3.3, wall: 'drywall', floor: 'tile', ceil: 'ceiling',
      wallMatOpts: { color: WALL_PERS, repeat: [1, 1] }, floorMatOpts: { color: 0x4a4d55, repeat: [1, 1] },
      mapColor: '#333848', name: 'Personnel',
      doors: [
        { side: 's', offset: 0, id: 'personnel_door', width: 1.8, kind: 'metal', name: 'personnel wing door' },
        { side: 'e', offset: 2.9, id: 'server_access_door', width: 1.6, kind: 'metal', name: 'service corridor door' }
      ]
    });
    // internal partition with the blue door (Room 14)
    W.addBox(-3.615, 0, -1.8, 5.53, 2.85, 0.16, 'drywall', { tile: 2.2, collider: true, tag: 'wall', matOpts: { color: WALL_PERS, repeat: [1, 1] } });
    W.addBox(3.615, 0, -1.8, 5.53, 2.85, 0.16, 'drywall', { tile: 2.2, collider: true, tag: 'wall', matOpts: { color: WALL_PERS, repeat: [1, 1] } });
    W.addBox(0, 2.1, -1.8, 1.7, 0.75, 0.16, 'drywall', { tile: 2.2, matOpts: { color: WALL_PERS, repeat: [1, 1] } });
    W.addDoor({ id: 'emily_blue_door', x: 0, z: -1.8, width: 1.7, orient: 'x', swing: 1, kind: 'blue', locked: true, puzzle: 'p_emily_door', name: 'Room 14 — blue door' });
    W.walkRects.push({ x: 0, z: -1.8, w: 1.4, d: 1.0 });
    puzzlePanel(W, 'p_emily_door', 1.5, 1.38, -1.66, { rotY: 0, w: 0.5, h: 0.38, d: 0.1, color: 0x2e3d4c, emissive: 0x6fa6d6, prompt: 'Use Room 14 keypad', name: 'blue door keypad' });
    W.addLabel('ROOM 14 — E. MERCER', 0, 2.46, -1.7, 3.4, 0.44, 0, { bg: true, size: 46, color: '#cfe2f2' });
    W.addLabel('DON’T GO BELOW', -6.3, 1.95, -4.4, 2.8, 0.5, Math.PI / 2, { bg: false, size: 50, color: '#8f2f2b' });
    // --- Emily's room (north of the partition)
    P.bed(-4.6, -4.9, Math.PI / 2, { len: 2.0, w: 0.95, frame: 'metal', sheetColor: 0x8d99a4, blanket: 0x2c4a66 });
    P.desk(2.7, -6.45, 2.0, 0.8, 0);
    P.chair(2.7, -5.55, Math.PI, 'wood');
    item(W, 'server_key', 2.15, 0.84, -6.4, { rotY: 0.3, prompt: 'Take Server Room Key' });
    doc(W, 'd_emily_log_final', 2.68, 0.83, -6.42, 0.1);
    rec(W, 'r_emily_3', 3.18, 0.84, -6.38, -0.2);
    P.crate(4.9, -2.9, 0.7, 0.2, 'metal');
    item(W, 'battery', 4.9, 0.73, -2.9, { rotY: 0.4 });
    P.cabinet(-0.2, -6.76, 1.5, 0.92, 0.5, 0, 'wood');
    W.addDecal('blood', 1.5, -5.7, 1.4, 1.6, 0.4, 0.022, { opacity: 0.5 });
    W.addDecal('blood', 0.3, -3.6, 1.1, 1.8, 1.0, 0.022, { opacity: 0.38 });
    W.hangingLamp(0, -4.3, 3.16, { intensity: 8, distance: 9, color: 0x6b9fd6, flicker: true, mode: 'pulse', speed: 1.5, w: 1.1 });
    W.addPointLight(0, 2.45, -3.0, 0x4f86c9, 5, 7, {});
    P.wallLamp(6.3, 2.3, -5.2, -Math.PI / 2, { intensity: 5, distance: 7, color: 0x7fa8d0 });
    // --- common area (south of the partition)
    P.lockers(-6.15, 0.9, 4, Math.PI / 2, { color: 0x4a5a55 });
    W.addHideSpot({ id: 'personnel_locker', x: -6.22, z: 0.9, rotY: Math.PI / 2, kind: 'locker' });
    W.addBox(2.4, 0, 1.5, 2.2, 0.76, 0.9, 'metal', { tile: 1.2, collider: true, tag: 'furniture', matOpts: { color: 0x414a4d } });
    item(W, 'medkit', 1.75, 0.8, 1.5, { rotY: 0.2 });
    item(W, 'bandage', 2.55, 0.8, 1.45, { rotY: -0.3 });
    item(W, 'battery', 3.1, 0.8, 1.55, { rotY: 0.5 });
    P.fridge(5.65, 2.67, Math.PI, { w: 1.3, h: 2.0, d: 0.8, color: 0x8b9aa0 });
    P.bed(-3.9, 2.1, Math.PI, { len: 1.9, w: 0.85, frame: 'metal', sheetColor: 0x7c8588, blanket: 0x3a4348 });
    P.crate(-6.0, -1.1, 0.65, 0.3, 'wood');
    W.addLabel('PERSONNEL WING', 0, 2.86, -1.7, 3.0, 0.42, 0, { bg: false, size: 44, color: '#c8cfd6' });
    flickerNear(1.2, 0.85, 3.16, { intensity: 13, distance: 13, color: 0xd3e0e2, mode: 'buzz', w: 1.5 });
    P.wallLamp(6.3, 2.35, -1.0, -Math.PI / 2, { intensity: 5, distance: 7, color: 0x9fb8d0 });

    // ============================================================ CORRIDOR D (personnel -> server room)
    W.corridor({ x1: 6.5, z1: 0.9, x2: 11.0, z2: 0.9, width: 2.0, h: 3.0, wall: 'concrete', floor: 'grate', floorTile: 1.6 });
    P.wallLamp(8.75, 2.45, -0.06, 0, { intensity: 6, distance: 7, color: 0xcfe0e2 });
    W.addDecal('blood', 8.9, 1.2, 1.2, 1.4, 0.2, 0.022, { opacity: 0.45 });
    P.pipes(8.75, -0.2, 4.6, 0, [2.62, 2.8], 'rust', 0.055);

    // ============================================================ SERVER ROOM
    W.room({
      x: 16.5, z: 0.0, w: 11.0, d: 9.2, h: 3.4, wall: 'concrete', floor: 'tile', ceil: 'ceiling',
      wallMatOpts: { color: WALL_SERV, repeat: [1, 1] }, floorMatOpts: { color: 0x30393c, repeat: [1, 1] },
      mapColor: '#22323a', name: 'Server Room',
      doors: [
        { side: 'w', offset: 0.9, id: 'server_door', width: 1.6, kind: 'metal', locked: true, requiresItem: 'server_key', name: 'server room door', lockedText: 'A steel key lock. It needs a key.' },
        { side: 'n', offset: 0, id: 'archive_door', width: 1.8, kind: 'metal', locked: true, requiresFlag: 'archive_open', name: 'archive door', lockedText: 'The archive index lock is engaged.' }
      ]
    });
    for (const rx of [12.15, 13.05, 13.95, 14.85]) P.serverRack(rx, -3.9, 0);
    for (const rz of [-2.9, -1.7, 1.9, 3.1]) P.serverRack(21.35, rz, -Math.PI / 2);
    W.addBox(18.7, 0, -4.12, 1.25, 0.92, 0.6, 'metal', { tile: 1.0, collider: true, tag: 'furniture', matOpts: { color: 0x2e3e44 } });
    P.terminal(18.7, 0.94, -4.14, 0, 0x78c9b6, 0.7);
    puzzlePanel(W, 'p_server_decode', 18.7, 1.5, -4.4, { rotY: 0, w: 0.6, h: 0.42, d: 0.1, color: 0x2c3a3d, emissive: 0x6fc2b0, prompt: 'Decode archive index', name: 'archive index terminal' });
    W.addLabel('ARCHIVE INDEX', 18.7, 2.3, -4.4, 2.2, 0.32, 0, { bg: false, size: 38, color: '#a9c9c2' });
    // coolant panel on the west wall
    W.addBox(11.2, 0.86, -2.2, 0.14, 1.2, 2.6, 'metal', { tile: 1.0, matOpts: { color: 0x344347 } });
    puzzlePanel(W, 'p_server_coolant', 11.3, 1.42, -2.2, { rotY: Math.PI / 2, w: 0.62, h: 0.42, d: 0.12, color: 0x2e3b40, emissive: 0x69b6c6, prompt: 'Balance coolant valves', name: 'coolant loop valves' });
    W.addLabel('COOLANT LOOP', 11.3, 2.36, -2.2, 2.0, 0.32, Math.PI / 2, { bg: false, size: 38, color: '#a9c9d2' });
    P.pipes(11.34, -2.8, 2.8, Math.PI / 2, [1.95, 2.12], 'rust', 0.05);
    P.verticalPipe(11.34, -0.55, 3.4, 0, 'rust', 0.06);
    P.desk(19.6, 3.9, 1.8, 0.85, 0);
    P.chair(19.6, 3.05, 0, 'wood');
    doc(W, 'd_server_manual', 19.15, 0.83, 3.9, 0.15);
    P.terminal(20.05, 0.82, 3.82, 0, 0x62a6c9, 0.5);
    P.crate(16.4, 2.9, 0.7, 0.3, 'metal');
    item(W, 'battery', 16.4, 0.73, 2.9, { rotY: 0.2 });
    P.crate(15.6, 3.4, 0.6, -0.2, 'wood');
    W.addDecal('blood', 16.2, 0.2, 1.6, 2.0, 0.3, 0.022, { opacity: 0.5 });
    W.addDecal('blood', 12.6, 1.2, 1.2, 1.5, 0.9, 0.022, { opacity: 0.45 });
    flickerNear(16.0, 1.0, 3.26, { intensity: 13, distance: 14, color: 0xb9d4dd, mode: 'dying', speed: 3.2, w: 1.6 });
    W.addPointLight(16.4, 2.25, 0.2, 0x3f8fb5, 8, 11, { flicker: true, mode: 'pulse', speed: 2.4 });
    W.addLabel('DATA ARCHIVE — SERVER ROOM', 16.5, 2.82, 4.4, 4.6, 0.48, Math.PI, { bg: true, size: 44, color: '#b9ccd2' });

    // ============================================================ CORRIDOR E (server -> archive)
    W.corridor({ x1: 16.5, z1: -4.6, x2: 16.5, z2: -11.0, width: 2.0, h: 3.0, wall: 'concrete', floor: 'tile', floorTile: 1.8 });
    flickerNear(16.5, -7.8, 2.86, { intensity: 7, distance: 9, color: 0xd9d2b8, mode: 'dying', speed: 2.4, w: 1.0 });
    W.addDecal('blood', 16.2, -8.4, 1.3, 2.2, 0.2, 0.022, { opacity: 0.5 });
    P.pipes(15.56, -7.8, 6.2, Math.PI / 2, [2.4, 2.58], 'metal', 0.055);

    // ============================================================ CENTRAL ARCHIVE
    W.room({
      x: 16.5, z: -14.8, w: 13.0, d: 7.6, h: 3.3, wall: 'concrete', floor: 'tile', ceil: 'ceiling',
      wallMatOpts: { color: WALL_ARCH, repeat: [1, 1] }, floorMatOpts: { color: 0x463f35, repeat: [1, 1] },
      mapColor: '#3a3428', name: 'Archive',
      doors: [
        { side: 's', offset: 0, id: 'archive_south_door', width: 1.8, kind: 'metal', name: 'archive door' },
        { side: 'n', offset: 0, id: 'restricted_door', width: 1.8, kind: 'metal', locked: true, requiresFlag: 'restricted_open', name: 'restricted wing door', lockedText: 'RESTRICTED — the magnetic lock is still engaged.' }
      ]
    });
    P.shelf(12.4, -12.4, 2.6, 0.55, 0, 2.1, { count: 7, mat: 'metal', shelfMat: 'wood' });
    P.shelf(12.4, -16.9, 2.6, 0.55, Math.PI, 2.1, { count: 7, mat: 'metal', shelfMat: 'wood' });
    P.shelf(20.7, -12.4, 2.6, 0.55, 0, 2.1, { count: 7, mat: 'metal', shelfMat: 'wood' });
    // reel-to-reel tape deck
    W.addBox(12.4, 0, -14.65, 2.6, 1.05, 0.95, 'metal', { tile: 1.2, collider: true, tag: 'furniture', matOpts: { color: 0x3a4042 } });
    W.addCyl(11.9, 1.08, -14.65, 0.27, 0.27, 0.06, 'metal', { tile: 0.5, matOpts: { color: 0x6d777a } });
    W.addCyl(12.9, 1.08, -14.65, 0.27, 0.27, 0.06, 'metal', { tile: 0.5, matOpts: { color: 0x6d777a } });
    puzzlePanel(W, 'p_archive_tape', 12.4, 0.64, -14.12, { rotY: 0, w: 0.62, h: 0.42, d: 0.1, color: 0x333b3d, emissive: 0xc9a35e, prompt: 'Synchronise archive tape', name: 'reel-to-reel tape deck' });
    W.addLabel('ARCHIVE TAPE DECK', 10.2, 2.1, -14.65, 2.0, 0.34, Math.PI / 2, { bg: false, size: 38, color: '#c9bea4' });
    // light table with the torn photograph
    W.addBox(19.7, 0, -16.3, 2.5, 1.05, 1.15, 'metal', { tile: 1.2, collider: true, tag: 'furniture', matOpts: { color: 0x3c4646 } });
    W.addBox(19.7, 1.05, -16.3, 2.3, 0.03, 0.98, W.simple(0xbfe9e2, { emissive: 0x8fd8cc, emissiveIntensity: 0.85 }), { tile: 1.0 });
    puzzlePanel(W, 'p_archive_photo', 19.7, 0.62, -15.66, { rotY: 0, w: 0.62, h: 0.42, d: 0.1, color: 0x334140, emissive: 0x8fd8cc, prompt: 'Reconstruct torn photograph', name: 'archive light table' });
    W.addLabel('LIGHT TABLE', 19.7, 2.5, -18.4, 2.2, 0.38, 0, { bg: false, size: 40, color: '#b9d6d0' });
    // reading table with Voss's second log
    W.addBox(19.9, 0, -14.2, 1.8, 0.78, 0.85, 'metal', { tile: 1.2, collider: true, tag: 'furniture', matOpts: { color: 0x423d35 } });
    doc(W, 'd_voss_log_2', 19.55, 0.82, -14.2, 0.1);
    rec(W, 'r_voss_2', 20.2, 0.84, -14.15, -0.2);
    item(W, 'battery', 20.55, 0.82, -14.3, { rotY: 0.4 });
    P.crate(21.8, -17.6, 0.8, 0.2, 'wood'); P.crate(22.0, -16.7, 0.6, -0.3, 'wood');
    W.addDecal('blood', 15.4, -14.0, 1.8, 2.4, 0.5, 0.022, { opacity: 0.45 });
    W.addDecal('blood', 21.0, -15.4, 1.2, 1.4, 0.2, 0.022, { opacity: 0.4 });
    flickerNear(16.5, -14.8, 3.16, { intensity: 12, distance: 13, color: 0xe2d4b4, mode: 'dying', speed: 2.0, w: 1.5 });
    W.addPointLight(19.6, 1.6, -16.1, 0x8fd8cc, 6, 7, {});
    P.wallLamp(22.8, 2.35, -13.0, -Math.PI / 2, { intensity: 5, distance: 7, color: 0xd9c9a0 });
    W.addLabel('CENTRAL ARCHIVE — LEVEL 2', 19.9, 2.56, -11.22, 4.2, 0.44, Math.PI, { bg: true, size: 42, color: '#cfc5ad' });
    W.addLabel('RESTRICTED', 16.5, 2.66, -18.4, 2.4, 0.38, 0, { bg: true, size: 42, color: '#c98a6a' });
    W.addPointLight(16.5, 2.9, -17.4, 0xff4a38, 4.5, 6, {});

    // ============================================================ CORRIDOR F (archive -> restricted wing)
    W.corridor({ x1: 16.5, z1: -18.6, x2: 16.5, z2: -22.2, width: 2.2, h: 3.0, wall: 'concrete', floor: 'tile', floorTile: 1.8 });
    W.hangingLamp(16.5, -20.4, 2.86, { intensity: 7, distance: 9, color: 0xd0dce2, flicker: true, mode: 'dying', speed: 2.7, w: 1.0 });
    W.addDecal('blood', 16.6, -20.6, 1.4, 2.2, 0.5, 0.022, { opacity: 0.5 });

    // ============================================================ RESTRICTED / OBSERVATION WING
    W.room({
      x: 16.5, z: -28.6, w: 14.0, d: 12.8, h: 3.6, wall: 'concrete', floor: 'concrete_dark', ceil: 'ceiling',
      wallMatOpts: { color: 0x3d4146, repeat: [1, 1] }, floorMatOpts: { color: 0x3f4346, repeat: [1, 1] },
      mapColor: '#2a2f3c', name: 'Restricted',
      doors: [
        { side: 's', offset: 0, id: 'restricted_south_door', width: 1.8, kind: 'metal', name: 'restricted wing door' },
        { side: 'n', offset: 0, id: 'descent_lift_door', width: 2.2, kind: 'metal', locked: true, requiresFlag: 'descent_open', name: 'descent lift door', lockedText: 'The descent lift seal is engaged.', height: 2.3 }
      ]
    });
    // observation window (east wall)
    W.addBox(23.3, 0.95, -30.3, 0.08, 1.7, 4.8, W.simple(0x0a2029, { emissive: 0x123a48, emissiveIntensity: 0.75, roughness: 0.12, metalness: 0.5 }), { tile: 1.0 });
    for (const fy of [0.9, 2.68]) W.addBox(23.22, fy, -30.3, 0.14, 0.12, 5.1, 'metal', { tile: 0.8, matOpts: { color: 0x2c3438 } });
    for (const fz of [-32.74, -27.86]) W.addBox(23.22, 0.9, fz, 0.14, 1.9, 0.12, 'metal', { tile: 0.8, matOpts: { color: 0x2c3438 } });
    W.addLabel('OBSERVATION 01', 23.2, 3.0, -30.3, 2.8, 0.42, -Math.PI / 2, { bg: true, size: 44, color: '#9fc4d2' });
    W.addPointLight(22.4, 2.2, -30.3, 0x3f7fb0, 8, 10, { flicker: true, mode: 'pulse', speed: 0.9 });
    // auxiliary power board (west wall)
    W.addBox(9.68, 0.86, -27.0, 0.12, 1.2, 4.2, 'metal', { tile: 1.0, matOpts: { color: 0x2f3b3f } });
    puzzlePanel(W, 'p_restricted_power', 9.77, 1.42, -27.0, { rotY: Math.PI / 2, w: 0.64, h: 0.44, d: 0.12, color: 0x2a363a, emissive: 0x6fb7b0, prompt: 'Operate auxiliary power relays', name: 'auxiliary relay board' });
    W.addLabel('AUXILIARY POWER', 9.75, 2.42, -27.0, 2.6, 0.36, Math.PI / 2, { bg: false, size: 40, color: '#a9c6c4' });
    W.addBox(12.0, 0, -31.8, 2.6, 1.6, 1.0, 'metal', { tile: 1.3, collider: true, tag: 'furniture', matOpts: { color: 0x37454a } });
    W.addLabel('AUXILIARY RELAYS', 12.0, 1.92, -31.3, 2.4, 0.34, 0, { bg: false, size: 38, color: '#a9bcc0' });
    P.pipes(9.96, -28.6, 10.0, Math.PI / 2, [3.22, 3.4], 'rust', 0.07);
    P.verticalPipe(9.97, -23.2, 3.6, 0, 'rust', 0.06); P.verticalPipe(23.1, -25.2, 3.6, 0, 'metal', 0.06);
    // desks + documents
    P.desk(12.1, -24.3, 1.8, 0.85, 0);
    P.chair(12.1, -23.5, Math.PI, 'wood');
    doc(W, 'd_restricted_memo', 12.05, 0.83, -24.3, 0.1);
    P.terminal(12.65, 0.82, -24.2, 0, 0x62b6c9, 0.55);
    P.desk(20.4, -24.4, 2.0, 0.9, 0);
    P.chair(20.4, -23.55, Math.PI, 'wood');
    doc(W, 'd_kessler_confession', 20.15, 0.83, -24.4, -0.1);
    P.terminal(20.95, 0.82, -24.3, 0, 0x8a6ad0, 0.6);
    W.addLabel('DIRECTOR KESSLER', 20.4, 2.62, -22.42, 3.2, 0.46, Math.PI, { bg: true, size: 46, color: '#d6cfa8' });
    // resonance key pedestal
    W.addBox(13.3, 0, -32.6, 0.7, 0.95, 0.7, 'metal', { tile: 1.0, collider: true, tag: 'furniture', matOpts: { color: 0x2f3a3f } });
    W.addBox(13.3, 0.95, -32.6, 0.5, 0.03, 0.5, W.simple(0x3f7fa5, { emissive: 0x3f8fb8, emissiveIntensity: 1.2 }), { tile: 0.6 });
    item(W, 'core_key', 13.3, 1.05, -32.6, { rotY: 0.4, emissive: 0x3a6a8a, prompt: 'Take Resonance Key' });
    W.addLabel('RESONANCE KEY — DO NOT REMOVE', 13.3, 1.62, -32.2, 2.0, 0.26, 0, { bg: false, size: 32, color: '#9fc3d4' });
    // descent lift seal
    puzzlePanel(W, 'p_observation_lock', 19.3, 1.42, -34.8, { rotY: 0, w: 0.56, h: 0.44, d: 0.1, color: 0x2c353b, emissive: 0x8f9fd0, prompt: 'Examine descent lift seal', name: 'descent lift seal' });
    W.addLabel('DESCENT LIFT', 16.5, 3.06, -34.8, 3.2, 0.5, 0, { bg: true, size: 54, color: '#d6cfc0' });
    W.addLabel('LEVEL 5 — THE CORE', 16.5, 2.56, -34.8, 2.6, 0.32, 0, { bg: false, size: 38, color: '#c9a36c' });
    W.addPointLight(16.5, 2.95, -33.6, 0xff9a4a, 8, 9, { flicker: true, mode: 'pulse', speed: 1.5 });
    W.addBox(11.0, 0, -33.4, 0.95, 0.9, 0.95, 'wood', { tile: 1.0, collider: true, tag: 'furniture', matOpts: { color: 0x4a4136 } });
    W.addBox(11.05, 0.9, -33.4, 0.85, 0.12, 0.85, 'metal', { tile: 0.8, collider: false, matOpts: { color: 0x586164 } });
    P.crate(22.2, -34.0, 0.85, 0.25, 'metal'); P.crate(21.2, -34.2, 0.65, -0.2, 'wood');
    W.addDecal('blood', 15.4, -29.8, 2.2, 2.8, 0.7, 0.022, { opacity: 0.55 });
    W.addDecal('blood', 11.5, -28.6, 1.4, 1.8, 0.2, 0.022, { opacity: 0.45 });
    W.addDecal('blood', 19.2, -26.4, 1.5, 1.3, 1.1, 0.022, { opacity: 0.45 });
    flickerNear(16.5, -28.2, 3.46, { intensity: 16, distance: 16, color: 0xc9d8de, mode: 'dying', speed: 2.5, w: 1.8 });
    W.hangingLamp(20.4, -25.4, 3.46, { intensity: 10, distance: 10, color: 0xe2cfae, w: 1.3 });
    P.wallLamp(12.1, 2.5, -22.44, Math.PI, { intensity: 5, distance: 7, color: 0x8fb0c0 });
    W.addZone({ id: 'restricted', x: 16.5, z: -27.2, w: 12.0, d: 8.0, once: true, onEnter: (g) => { g.emitEvent('cinematic:kessler_reveal'); } });

    // ============================================================ CORRIDOR G + DESCENT VESTIBULE
    W.corridor({ x1: 16.5, z1: -35.0, x2: 16.5, z2: -37.8, width: 2.2, h: 3.0, wall: 'concrete', floor: 'grate', floorTile: 1.6 });
    W.hangingLamp(16.5, -36.4, 2.86, { intensity: 8, distance: 9, color: 0xa9c9e2, flicker: true, mode: 'pulse', speed: 1.6, w: 1.0 });
    W.room({
      x: 16.5, z: -39.75, w: 4.8, d: 4.2, h: 3.2, wall: 'concrete', floor: 'grate', ceil: 'ceiling',
      wallMatOpts: { color: 0x3a4447, repeat: [1, 1] }, floorMatOpts: { color: 0x3a4447, repeat: [1, 1] },
      mapColor: '#263239', name: 'Descent Lift', openSides: ['s']
    });
    W.addBox(16.5, 0, -41.62, 2.4, 2.3, 0.16, 'metal', { tile: 1.2, matOpts: { color: 0x4e5a5e, metalness: 0.7 } });
    W.addBox(16.5, 0.04, -41.52, 0.05, 2.22, 0.04, 'simple:#090b0c', { tile: 0.4 });
    W.addLabel('DESCENT LIFT', 16.5, 2.74, -41.5, 2.6, 0.4, 0, { bg: true, size: 46, color: '#cfe2ee' });
    W.addLabel('LEVEL 5 — THE CORE', 16.5, 2.3, -41.5, 2.2, 0.28, 0, { bg: false, size: 36, color: '#c9a36c' });
    W.addBox(16.5, 0.02, -39.85, 2.8, 0.004, 0.16, 'simple:#9c8a4a', { tile: 0.8 });
    W.addBox(16.5, 0.02, -39.85, 0.16, 0.004, 2.8, 'simple:#9c8a4a', { tile: 0.8 });
    P.wallLamp(14.13, 2.35, -39.6, Math.PI / 2, { intensity: 6, distance: 7, color: 0x5f9fd0 });
    P.wallLamp(18.87, 2.35, -39.6, -Math.PI / 2, { intensity: 6, distance: 7, color: 0x5f9fd0 });
    W.addPointLight(16.5, 2.7, -40.2, 0x5f9fd0, 9, 10, { flicker: true, mode: 'pulse', speed: 1.2 });
    W.addZone({ id: 'lift_lower', x: 16.5, z: -39.7, w: 3.2, d: 2.2, once: true, onEnter: (g) => g.transitionTo('lower') });

    // ============================================================ outer safety walls + map
    W.addPhysBox(-20, 0, 1, 2, 10, 92, { noAI: true, tag: 'wall' });
    W.addPhysBox(27, 0, 1, 2, 10, 92, { noAI: true, tag: 'wall' });
    W.addPhysBox(3, 0, 46, 50, 10, 2, { noAI: true, tag: 'wall' });
    W.addPhysBox(3, 0, -45, 50, 10, 2, { noAI: true, tag: 'wall' });
    W.setMapBounds(-18, 25, -43, 45);
    return { spawn: { ...this.spawn } };
  },

  sync(W, game) {
    if (W._rayGroup) W._rayGroup.visible = !game.state.flags.ray_saved;
  },

  onSolve(puzzleId, game, W) {
    const g = game;
    switch (puzzleId) {
      case 'p_security_terminal':
        g.audio.sfx('success', { volume: 0.6 });
        g.ui.notify('TERMINAL UNLOCKED', 'The airlock accepts a tone sequence.');
        break;
      case 'p_security_airlock':
        W.unlockDoor('airlock_door', true);
        break;
      case 'p_security_office':
        W.unlockDoor('security_office_door', true);
        g.audio.sfx('success', { volume: 0.6 });
        g.ui.notify('SECURITY OFFICE OPEN', 'Chief Okonkwo’s override card is inside.');
        break;
      case 'p_lab_centrifuge':
        g.audio.sfx('success', { volume: 0.6 });
        g.ui.notify('SAMPLE CABINET OPEN', 'A white Level 3 card slides out of the dispenser.');
        break;
      case 'p_lab_microscope':
        g.audio.sfx('success', { volume: 0.6 });
        g.ui.subtitle('DANIEL', 'Sample 09. It’s her blood — and something else is growing in it.', 4.6);
        break;
      case 'p_medical_quarantine':
        W.unlockDoor('medical_door', true);
        break;
      case 'p_medical_scanner':
        g.audio.sfx('tape', { volume: 0.55 });
        g.ui.subtitle('DANIEL', 'It’s still calibrated to her. Twenty-three years, and it’s still waiting for Emily.', 4.6);
        break;
      case 'p_emily_door':
        W.unlockDoor('emily_blue_door', true);
        g.audio.sfx('stinger', { volume: 0.3, rate: 0.7 });
        g.ui.subtitle('DANIEL', 'Em…?', 2.4);
        break;
      case 'p_server_coolant':
        g.audio.sfx('generator', { volume: 0.5 });
        g.ui.notify('COOLANT LOOP STABLE', 'The server racks fall quiet.');
        break;
      case 'p_server_decode':
        W.unlockDoor('archive_door', true);
        g.audio.sfx('success', { volume: 0.6 });
        break;
      case 'p_archive_photo':
        g.audio.sfx('stinger', { volume: 0.3, rate: 0.6 });
        g.ui.subtitle('DANIEL', 'Event 23. They didn’t open a door. They opened a person.', 4.4);
        break;
      case 'p_archive_tape':
        W.unlockDoor('restricted_door', true);
        g.audio.sfx('tape', { volume: 0.55 });
        break;
      case 'p_restricted_power':
        g.audio.sfx('generator', { volume: 0.6 });
        g.ui.notify('AUXILIARY POWER', 'The observation wing hums back to life.');
        break;
      case 'p_observation_lock':
        W.unlockDoor('descent_lift_door', true);
        g.audio.sfx('elevator', { volume: 0.65 });
        g.ui.notify('DESCENT LIFT UNLOCKED', 'The lift down to the Lower Levels is open.');
        break;
      default: break;
    }
  }
};
