import * as THREE from 'three';
import { seedRng } from '../util.js';
import { doc, rec, item, puzzlePanel } from './common.js';

function hotspot(W, id, x, y, z, w, h, d, mat, prompt, onInteract) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  W.group.add(mesh);
  return W.addInteract({ id, mesh, x, y, z, w, h, d, prompt, onInteract });
}

export const LOWER = {
  id: 'lower',
  name: 'The Lower Levels',
  kicker: 'AREA IV',
  surface: 'concrete',
  env: {
    sky: 0x020307, fog: 0x050a10, fogDensity: 0.027, ambience: 'amb_lower', music: null, rain: 0,
    hemi: { sky: 0x34496a, ground: 0x0b0808, intensity: 0.4 },
    moon: { color: 0x7f9cc8, intensity: 0.44, dir: [0.24, -1, 0.2], shadowExtent: 28 }
  },
  spawn: { x: 0, z: 21.9, yaw: 0 },
  presence: {
    active: true, start: { x: 2.2, z: -22.0 },
    routes: [
      [{ x: 2.2, z: -22.0 }, { x: 0, z: -19.0 }, { x: 0, z: -16.0 }, { x: -2.2, z: -18.5 }, { x: -5.0, z: -22.5 }, { x: -1.5, z: -25.5 }, { x: 0, z: -29.0 }, { x: -2.5, z: -31.6 }, { x: 2.5, z: -31.4 }, { x: 0, z: -28.4 }, { x: 0, z: -23.0 }, { x: 3.0, z: -20.2 }, { x: 2.2, z: -22.0 }],
      [{ x: 2.2, z: -22.0 }, { x: 0, z: -17.5 }, { x: 0, z: -12.0 }, { x: 0, z: -5.0 }, { x: 0, z: 1.0 }, { x: 3.0, z: 7.0 }, { x: -3.2, z: 6.6 }, { x: -2.0, z: 9.4 }, { x: 3.4, z: 8.8 }, { x: 0, z: 2.5 }, { x: 0, z: -5.0 }, { x: 0, z: -12.0 }, { x: 0, z: -18.0 }, { x: 2.2, z: -22.0 }]
    ],
    sight: 11.5, speed: 0.95, chaseSpeed: 3.0, patrolSpeed: 1.25, searchSpeed: 2.05, investigateSpeed: 1.95,
    damage: 28, wait: 2.4
  },

  build(W, game) {
    seedRng(5177709);
    const P = W.props;
    const rockOpts = (c) => ({ tile: 3.6, matOpts: { color: c, roughness: 0.96, repeat: [1, 1] } });
    const runeMat = W.simple(0x62c6e0, { emissive: 0x62c6e0, emissiveIntensity: 1.35, roughness: 0.4 });
    const runeRed = W.simple(0xff6a4a, { emissive: 0xff6a4a, emissiveIntensity: 1.3, roughness: 0.4 });
    const brazier = (x, z, color = 0xff8a3a, intensity = 9) => {
      W.addCyl(x, 0, z, 0.52, 0.36, 0.82, 'rock', { segments: 10, tile: 1.6, matOpts: { color: 0x4a4d48 } });
      W.addBox(x, 0.82, z, 0.62, 0.18, 0.62, 'simple:#1a1310', { tile: 0.6 });
      W.addBox(x, 0.96, z, 0.38, 0.24, 0.38, W.simple(color, { emissive: color, emissiveIntensity: 2.4 }), { tile: 0.4 });
      W.addPointLight(x, 1.75, z, color, intensity, 13, { flicker: true, mode: 'buzz', amount: 0.28, speed: 8.5 });
    };
    const obelisk = (x, z, h = 3.2, rotY = 0) => {
      W.addBox(x, 0, z, 1.25, h, 1.05, 'rock', { ...rockOpts(0x565a55), collider: true, tag: 'wall' });
      W.addBox(x, h, z, 0.85, 0.25, 0.8, 'rock', { ...rockOpts(0x5f635c), rotY });
      W.addBox(x + Math.sin(rotY) * 0.54, 1.9, z + Math.cos(rotY) * 0.54, 0.22, 0.34, 0.04, runeMat, { tile: 0.4 });
      W.addBox(x + Math.sin(rotY) * 0.54, 0.85, z + Math.cos(rotY) * 0.54, 0.16, 0.16, 0.04, runeMat, { tile: 0.4 });
    };

    // ============================================================ LIFT LOBBY (arrival)
    W.room({
      x: 0, z: 20.5, w: 7.0, d: 7.0, h: 3.4, wall: 'concrete', floor: 'grate', ceil: 'rock',
      wallMatOpts: { color: 0x464c50, repeat: [1, 1] }, floorMatOpts: { color: 0x3d4548, repeat: [1, 1] },
      mapColor: '#28333a', name: 'Lower Lift',
      doors: [{ side: 'n', offset: 0, id: 'lower_exit_door', width: 1.8, kind: 'metal', name: 'cavern door' }]
    });
    W.addBox(0, 0, 23.72, 2.4, 2.3, 0.18, 'metal', { tile: 1.4, matOpts: { color: 0x4e585c, metalness: 0.7 } });
    W.addBox(0, 0.05, 23.62, 0.05, 2.22, 0.04, 'simple:#090b0c', { tile: 0.4 });
    W.addLabel('DESCENT LIFT', 0, 2.86, 23.6, 2.6, 0.4, Math.PI, { bg: true, size: 46, color: '#cfe2ee' });
    W.addLabel('LEVEL 5 — THE CORE', 0, 2.42, 23.6, 2.2, 0.28, Math.PI, { bg: false, size: 36, color: '#c9a36c' });
    P.crate(2.5, 22.6, 0.8, 0.3, 'wood'); P.crate(2.6, 21.7, 0.6, -0.15, 'metal');
    item(W, 'battery', 2.55, 0.63, 21.7, { rotY: 0.4 });
    item(W, 'bandage', -2.4, 0.0, 22.2, { rotY: 0.2, lift: 0.08 });
    P.barrel(-2.5, 23.1, 'rust');
    P.wallLamp(-3.38, 2.35, 19.6, Math.PI / 2, { intensity: 7, distance: 8, color: 0x9fc3e0 });
    W.hangingLamp(0, 20.6, 3.2, { intensity: 11, distance: 11, color: 0xbfd6e6, flicker: true, mode: 'buzz', w: 1.2 });
    W.addLabel('THE LOWER LEVELS', 0, 2.72, 17.02, 3.2, 0.44, 0, { bg: true, size: 48, color: '#d0c6b2' });
    W.addLabel('NO ONE GOES BELOW', -3.36, 2.1, 19.2, 2.2, 0.34, Math.PI / 2, { bg: false, size: 38, color: '#8f2f2b' });

    // ============================================================ CORRIDOR (lobby -> south ledge)
    W.corridor({ x1: 0, z1: 17.0, x2: 0, z2: 14.2, width: 2.6, h: 3.0, wall: 'rock', floor: 'concrete_dark', floorTile: 2.2 });
    W.hangingLamp(0, 15.6, 2.84, { intensity: 7, distance: 9, color: 0xb9d2e2, flicker: true, mode: 'dying', speed: 2.8, w: 1.0 });
    W.addDecal('blood', 0.3, 15.2, 1.3, 1.8, 0.3, 0.022, { opacity: 0.5 });

    // ============================================================ GREAT CAVERN — structure
    // south ledge
    W.addBox(0, -0.3, 9.2, 26, 0.3, 10.8, 'rock', { ...rockOpts(0x4a4e4a) });
    // north ledge
    W.addBox(0, -0.3, -26.6, 26, 0.3, 25.2, 'rock', { ...rockOpts(0x474b48) });
    // south ledge walls with entrance gap
    W.addBox(-7.2, 0, 15.0, 11.8, 7.2, 1.6, 'rock', { ...rockOpts(0x40443f), collider: true, tag: 'wall' });
    W.addBox(7.2, 0, 15.0, 11.8, 7.2, 1.6, 'rock', { ...rockOpts(0x3f433e), collider: true, tag: 'wall' });
    W.addBox(0, 3.0, 15.0, 2.6, 4.2, 1.6, 'rock', { ...rockOpts(0x3f433e) });
    W.addBox(-13.4, 0, 9.4, 1.6, 8.0, 12.6, 'rock', { ...rockOpts(0x3d413c), collider: true, tag: 'wall' });
    W.addBox(13.4, 0, 9.4, 1.6, 8.0, 12.6, 'rock', { ...rockOpts(0x3d413c), collider: true, tag: 'wall' });
    // cliff faces dropping into the chasm
    W.addBox(0, -9.0, 4.3, 26.4, 9.2, 1.0, 'rock', { ...rockOpts(0x2c302d) });
    W.addBox(0, -9.0, -14.4, 26.4, 9.2, 1.0, 'rock', { ...rockOpts(0x2c302d) });
    W.addBox(-13.2, -12, -5.0, 1.8, 12, 19.6, 'rock', { ...rockOpts(0x272b29) });
    W.addBox(13.2, -12, -5.0, 1.8, 12, 19.6, 'rock', { ...rockOpts(0x272b29) });
    W.addBox(0, -17.2, -5.0, 58, 1.2, 26, 'rock', { ...rockOpts(0x0e1518) });
    // north ledge side + back walls
    W.addBox(-13.4, 0, -26.4, 1.6, 9.0, 26.6, 'rock', { ...rockOpts(0x3d413c), collider: true, tag: 'wall' });
    W.addBox(13.4, 0, -26.4, 1.6, 9.0, 26.6, 'rock', { ...rockOpts(0x3d413c), collider: true, tag: 'wall' });
    W.addBox(0, 0, -39.7, 28.4, 9.6, 1.8, 'rock', { ...rockOpts(0x383c38), collider: true, tag: 'wall' });
    // hanging rock ceiling pieces (decorative, above the fog)
    W.addBox(-9.5, 7.6, 22.0, 8, 3, 8, 'rock', { ...rockOpts(0x242825) });
    W.addBox(14.2, 8.2, -6.0, 1.6, 10, 42, 'rock', { ...rockOpts(0x2b2f2c) });
    W.addBox(-14.2, 8.2, -6.0, 1.6, 10, 42, 'rock', { ...rockOpts(0x2b2f2c) });

    // chasm mist + deep glow
    const mist = new THREE.Mesh(new THREE.PlaneGeometry(54, 18), W.simple(0x4a82a0, { transparent: true, opacity: 0.14, depthWrite: false }));
    mist.rotation.x = -Math.PI / 2; mist.position.set(0, -5.6, -5); W.group.add(mist);
    W.addPointLight(0, -9.5, -5.0, 0x2f6fa0, 16, 30, {});
    W.addPointLight(-6.0, -3.0, -1.5, 0x3f7ab0, 8, 16, {});
    W.addPointLight(7.0, -3.0, -9.0, 0x4a5fb0, 8, 16, {});
    for (const [px, pz, ph, pr] of [[-6.5, -1.0, 13.5, 1.5], [7.2, -8.6, 14.5, 1.8], [-8.4, -9.8, 12.4, 1.2], [5.4, 0.8, 11.5, 1.0], [10.4, -4.6, 15.2, 1.9]]) {
      W.addCyl(px, -17, pz, pr * 0.45, pr, ph, 'rock', { segments: 7, tile: 3.4, matOpts: { color: 0x252b2b } });
      W.addCyl(px, -17 + ph, pz, 0.16, pr * 0.5, 2.2, 'rock', { segments: 6, tile: 2.6, matOpts: { color: 0x252b2b } });
    }

    // chasm colliders (centre one opens with the bridge)
    W.addPhysBox(-16.0, 0, -5.0, 28.2, 8, 18, { tag: 'wall', noAI: true });
    W.addPhysBox(16.0, 0, -5.0, 28.2, 8, 18, { tag: 'wall', noAI: true });
    W._chasmCenter = W.addPhysBox(0, 0, -5.0, 3.8, 8, 18, { tag: 'wall' });

    // ============================================================ BRIDGE (hidden until relays solved)
    const bridge = new THREE.Group();
    const slabMat = W.simple(0x5c6059, { roughness: 0.95 });
    const slabDark = W.simple(0x444843, { roughness: 0.96 });
    for (let i = 0; i < 9; i++) {
      const sz = 3.0 - i * 2.0;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.24, 1.86), i % 2 ? slabMat : slabDark);
      slab.position.set(0, -0.12, sz); slab.receiveShadow = true; slab.castShadow = true; bridge.add(slab);
      const mark = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.16), runeMat);
      mark.position.set(i % 2 ? 1.2 : -1.2, 0.012, sz); bridge.add(mark);
    }
    for (const sx of [-1.78, 1.78]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 18.0), slabDark);
      curb.position.set(sx, 0.17, -5.0); curb.castShadow = true; bridge.add(curb);
      for (let i = 0; i < 6; i++) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.72, 0.34), slabMat);
        post.position.set(sx, 0.36, 3.6 - i * 3.4); post.castShadow = true; bridge.add(post);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.16), runeMat);
        cap.position.set(sx, 0.8, 3.6 - i * 3.4); bridge.add(cap);
      }
    }
    for (const bz of [1.4, -5.0, -11.4]) {
      const bl = new THREE.PointLight(0x5fb8d8, 6.5, 10, 2); bl.position.set(0, 1.9, bz); bridge.add(bl);
    }
    bridge.visible = false;
    W.group.add(bridge);
    W._bridgeGroup = bridge;

    // ============================================================ SOUTH LEDGE — rings, bridge panel, lectern
    // resonance monolith (south-west)
    W.addBox(-4.2, 0, 12.5, 3.8, 3.5, 0.75, 'rock', { ...rockOpts(0x50544f), collider: true, tag: 'wall' });
    W.addBox(-4.2, 3.5, 12.5, 3.0, 0.35, 0.9, 'rock', { ...rockOpts(0x5a5e57) });
    W.addBox(-4.2, 3.85, 12.5, 1.6, 0.28, 0.7, 'rock', { ...rockOpts(0x60645c) });
    for (const [ry, rr] of [[1.0, 0.52], [1.95, 0.4], [2.78, 0.3]]) {
      W.addCyl(-6.02 + 0.04, ry, 12.5, rr, rr, 0.05, 'rock', { rotZ: Math.PI / 2, segments: 16, tile: 0.9, matOpts: { color: 0x303633 } });
    }
    W.addBox(-5.5, 1.0, 12.9, 0.22, 0.22, 0.04, runeMat, { tile: 0.4 });
    W.addBox(-2.9, 1.0, 12.9, 0.22, 0.22, 0.04, runeMat, { tile: 0.4 });
    puzzlePanel(W, 'p_lower_rings', -4.2, 1.55, 12.92, { rotY: 0, w: 0.72, h: 0.5, d: 0.1, color: 0x2c3538, emissive: 0x6fc2e2, prompt: 'Adjust the resonance rings', name: 'resonance rings' });
    W.addLabel('THE WATCHING RINGS', -4.2, 3.05, 12.92, 3.4, 0.42, 0, { bg: true, size: 46, color: '#c9d6e2' });
    W.addLabel('WHAT WAS SEALED REMEMBERS', -4.2, 2.6, 12.92, 2.9, 0.3, 0, { bg: false, size: 34, color: '#9fb6c6' });
    W.addPointLight(-4.2, 2.2, 13.8, 0x4f9fd8, 7, 9, { flicker: true, mode: 'pulse', speed: 1.1 });
    // causeway relay pedestal
    W.addBox(-2.4, 0, 6.55, 1.25, 1.15, 0.65, 'rock', { ...rockOpts(0x4c504b), collider: true, tag: 'wall' });
    puzzlePanel(W, 'p_lower_bridge', -2.4, 1.2, 6.9, { rotY: 0, w: 0.62, h: 0.42, d: 0.12, color: 0x2b3639, emissive: 0x6fb7d6, prompt: 'Align the bridge relays', name: 'causeway relay pedestal' });
    W.addLabel('CAUSEWAY RELAYS', -2.4, 1.76, 6.95, 2.2, 0.3, 0, { bg: false, size: 36, color: '#b9d2de' });
    // Core instructions on a stone lectern
    W.addBox(2.6, 0, 5.1, 0.95, 0.96, 0.6, 'rock', { ...rockOpts(0x4c504b), collider: true, tag: 'wall' });
    doc(W, 'd_core_manual', 2.6, 0.98, 5.05, 0.12);
    W.addLabel('CORE INSTRUCTIONS', 2.6, 1.5, 5.1, 2.0, 0.3, 0, { bg: false, size: 36, color: '#c9be9c' });
    // obelisks, braziers, expedition crates
    obelisk(-8.4, 8.0, 3.3, 0.2); obelisk(8.6, 8.4, 3.5, -0.15);
    obelisk(-7.4, 4.9, 2.6, 0.1); obelisk(7.6, 4.9, 2.6, -0.1);
    brazier(-10.2, 11.6); brazier(10.2, 11.6);
    P.crate(8.0, 12.4, 0.85, 0.3, 'wood'); P.crate(8.7, 11.7, 0.65, -0.2, 'wood');
    P.crate(-10.4, 12.5, 0.9, 0.15, 'metal');
    item(W, 'battery', 8.08, 0.88, 12.4, { rotY: 0.4 });
    W.addHideSpot({ id: 'lower_cabinet', x: 11.3, z: 8.0, rotY: -Math.PI / 2, kind: 'locker' });
    W.addDecal('blood', 0.4, 11.6, 1.8, 2.4, 0.3, 0.022, { opacity: 0.5 });
    W.addDecal('blood', 3.6, 8.2, 1.6, 1.8, 1.1, 0.022, { opacity: 0.45 });
    W.addDecal('blood', -1.2, 4.6, 1.5, 2.2, 0.1, 0.022, { opacity: 0.5 });
    W.addBox(0, 0.02, 4.12, 3.9, 0.02, 0.3, 'simple:#2a2f2c', { tile: 1.0 });
    W.addBox(0, 0.02, -13.92, 3.9, 0.02, 0.3, 'simple:#2a2f2c', { tile: 1.0 });
    W.walkRects.push({ x: 0, z: 9.3, w: 24.4, d: 10.3 }, { x: 0, z: -5.0, w: 3.0, d: 18.0 });
    W.mapRect(0, 9.3, 26, 10.6, '#3a3f3a', 'South Ledge');
    W.mapRect(0, -5.0, 6, 18, '#2f3436', 'Bridge');

    // ============================================================ NORTH LEDGE — approach to the Core
    obelisk(-6.2, -19.0, 3.6, 0.12); obelisk(6.2, -19.0, 3.6, -0.12);
    obelisk(-8.6, -25.6, 3.0, 0.1); obelisk(8.6, -25.6, 3.0, -0.1);
    brazier(-9.6, -16.4); brazier(9.6, -16.4); brazier(-9.8, -25.4); brazier(9.8, -25.4);
    // Emily's last recording on a pedestal by the bridge landing
    W.addBox(-2.7, 0, -15.9, 0.85, 0.96, 0.65, 'rock', { ...rockOpts(0x4c504b), collider: true, tag: 'wall' });
    rec(W, 'r_emily_lower', -2.7, 0.99, -15.86, 0.25);
    W.addLabel('FROM THE CORE', -2.7, 1.52, -15.9, 1.8, 0.28, 0, { bg: false, size: 34, color: '#b9b0dc' });
    P.rocks(-10.8, -21.0, 1.25, 3); P.rocks(10.6, -22.4, 1.15, 3); P.rocks(10.4, -14.9, 0.9, 2); P.rocks(-10.9, -13.6, 0.85, 2);
    P.crate(3.4, -16.2, 0.8, 0.3, 'wood'); P.crate(4.2, -16.9, 0.6, -0.2, 'metal');
    item(W, 'medkit', 3.4, 0.83, -16.2, { rotY: 0.2 });
    W.addDecal('blood', 0.4, -17.8, 1.8, 2.6, 0.2, 0.022, { opacity: 0.5 });
    W.addDecal('blood', -3.8, -22.8, 1.5, 2.0, 0.8, 0.022, { opacity: 0.45 });
    W.addDecal('blood', 4.6, -23.8, 1.4, 1.8, 1.2, 0.022, { opacity: 0.45 });
    // antechamber wall with the Core gate
    W.addBox(-6.5, 0, -27.5, 11.0, 6.0, 0.8, 'rock', { ...rockOpts(0x444843), collider: true, tag: 'wall' });
    W.addBox(6.5, 0, -27.5, 11.0, 6.0, 0.8, 'rock', { ...rockOpts(0x444843), collider: true, tag: 'wall' });
    W.addBox(0, 2.2, -27.5, 2.0, 3.8, 0.8, 'rock', { ...rockOpts(0x3f433e) });
    for (const gx of [-10.4, -8.8, -7.2, -5.6, -4.0, -2.4, 2.4, 4.0, 5.6, 7.2, 8.8, 10.4]) {
      W.addBox(gx, 1.45, -27.08, 0.24, 0.42, 0.05, runeMat, { tile: 0.4 });
      W.addBox(gx, 3.1, -27.08, 0.5, 0.14, 0.05, runeMat, { tile: 0.4 });
    }
    W.addDoor({ id: 'core_gate', x: 0, z: -27.5, width: 2.0, orient: 'x', swing: 1, kind: 'metal', height: 2.2, locked: true, requiresFlag: 'core_gate_open', name: 'Core gate', lockedText: 'The gate is sealed. Four resonating plates wait beside it.' });
    puzzlePanel(W, 'p_lower_sequence', 2.6, 1.42, -27.03, { rotY: 0, w: 0.56, h: 0.44, d: 0.1, color: 0x2c3540, emissive: 0x8f8fe2, prompt: 'Play the memory sequence', name: 'memory sequence plates' });
    W.addLabel('THE CORE REMEMBERS', 2.6, 2.56, -27.04, 3.2, 0.4, 0, { bg: true, size: 44, color: '#c6c4ea' });
    W.addLabel('SPEAK THE TONES — DO NOT SPEAK WHILE IT PLAYS', 0, 5.0, -27.06, 6.4, 0.46, 0, { bg: true, size: 40, color: '#b7b4d6' });
    W.addPointLight(0, 2.6, -26.2, 0x7a6fe0, 7, 10, { flicker: true, mode: 'pulse', speed: 0.9 });
    W.walkRects.push({ x: 0, z: -26.0, w: 23.6, d: 23.6 });

    // ============================================================ CORE CHAMBER
    W.addDecal('blood', 0.4, -29.6, 2.0, 2.8, 0.3, 0.022, { opacity: 0.5 });
    W.addDecal('blood', -3.6, -32.0, 1.8, 2.2, 0.9, 0.022, { opacity: 0.45 });
    W.addCyl(0, 0, -34.4, 3.9, 4.1, 0.06, 'rock', { segments: 26, tile: 2.4, matOpts: { color: 0x3d4046 } });
    W.addCyl(0, 0.06, -34.4, 3.5, 3.7, 0.05, 'rock', { segments: 26, tile: 2.4, matOpts: { color: 0x4a4c55 } });
    // floating Core crystal
    const coreGroup = new THREE.Group();
    coreGroup.position.set(0, 3.15, -34.8);
    const coreOuterMat = new THREE.MeshStandardMaterial({ color: 0x1c1434, emissive: 0x6a4fd0, emissiveIntensity: 1.15, roughness: 0.25, metalness: 0.5, flatShading: true });
    const coreInnerMat = new THREE.MeshStandardMaterial({ color: 0x6a58a8, emissive: 0xc8a8ff, emissiveIntensity: 2.2, roughness: 0.2, metalness: 0.1 });
    const coreShellMat = new THREE.MeshStandardMaterial({ color: 0x1a1428, emissive: 0x3a2a80, emissiveIntensity: 0.7, roughness: 0.3, metalness: 0.6, flatShading: true, transparent: true, opacity: 0.82 });
    const coreOuter = new THREE.Mesh(new THREE.IcosahedronGeometry(1.62, 1), coreOuterMat);
    const coreShell = new THREE.Mesh(new THREE.IcosahedronGeometry(2.0, 1), coreShellMat);
    const coreInner = new THREE.Mesh(new THREE.IcosahedronGeometry(0.82, 0), coreInnerMat);
    coreOuter.castShadow = true; coreGroup.add(coreShell, coreOuter, coreInner);
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x2a2450, emissive: 0x8a6ae0, emissiveIntensity: 1.2, roughness: 0.3, metalness: 0.6 });
    const coreRings = [];
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.35 + i * 0.42, 0.045, 8, 44), ringMat);
      ring.rotation.set(i * 0.9 + 0.4, i * 1.1, i * 0.5);
      coreGroup.add(ring); coreRings.push(ring);
    }
    W.group.add(coreGroup);
    const coreLight = new THREE.PointLight(0x7a4fe0, 20, 24, 2); coreLight.position.set(0, 3.0, -34.6); W.group.add(coreLight);
    const coreLight2 = new THREE.PointLight(0xbf9aff, 7, 12, 2); coreLight2.position.set(0, 1.3, -33.4); W.group.add(coreLight2);
    // ribbons of light around the chamber
    for (const [rx, rz] of [[-10.5, -29.5], [10.5, -29.5], [-10.5, -37.6], [10.5, -37.6]]) {
      W.addBox(rx, 2.2, rz, 0.26, 1.4, 0.08, runeMat, { tile: 0.4 });
      W.addPointLight(rx * 0.82, 2.5, rz, 0x5f7fd8, 4, 8, {});
    }
    brazier(-8.6, -31.4, 0xff8a3a, 8); brazier(8.6, -31.4, 0xff8a3a, 8);
    P.rocks(-10.6, -37.6, 1.2, 3); P.rocks(10.6, -37.4, 1.15, 3);
    W.addLabel('THE CORE', 0, 5.55, -38.76, 6.0, 0.95, 0, { bg: false, size: 86, color: '#d3c8f2' });
    W.addLabel('IT REMEMBERS EVERYONE', 0, 4.9, -38.76, 4.0, 0.42, 0, { bg: false, size: 42, color: '#9f96c6' });
    // charges console (west) + antenna console (east)
    W.addBox(-5.6, 0, -34.4, 1.3, 1.15, 1.7, 'rock', { ...rockOpts(0x474a50), collider: true, tag: 'wall' });
    puzzlePanel(W, 'p_final_charges', -4.88, 1.32, -34.4, { rotY: Math.PI / 2, w: 0.64, h: 0.44, d: 0.12, color: 0x352c2c, emissive: 0xff6a4a, prompt: 'Wire the containment charges', name: 'containment charge detonators' });
    W.addLabel('CONTAINMENT CHARGES', -5.6, 2.15, -33.5, 2.8, 0.34, 0, { bg: false, size: 38, color: '#f0a892' });
    W.addBox(-3.6, 0.014, -34.4, 1.9, 0.012, 0.14, runeRed, { tile: 0.5 });
    W.addPointLight(-4.5, 2.1, -34.4, 0xff5a3a, 5, 7, { flicker: true, mode: 'pulse', speed: 1.6 });
    W.addBox(5.6, 0, -34.4, 1.3, 1.15, 1.7, 'rock', { ...rockOpts(0x44494f), collider: true, tag: 'wall' });
    puzzlePanel(W, 'p_final_antenna', 4.88, 1.32, -34.4, { rotY: -Math.PI / 2, w: 0.64, h: 0.44, d: 0.12, color: 0x2b3338, emissive: 0x6fc2e2, prompt: 'Align the surface antenna', name: 'surface antenna array' });
    W.addLabel('SURFACE ANTENNA', 5.6, 2.15, -33.5, 2.4, 0.34, 0, { bg: false, size: 38, color: '#a8d8e8' });
    W.addBox(3.6, 0.014, -34.4, 1.9, 0.012, 0.14, runeMat, { tile: 0.5 });
    W.addPointLight(4.5, 2.1, -34.4, 0x5fb8d8, 5, 7, { flicker: true, mode: 'pulse', speed: 1.3 });
    // finale console
    W.addBox(0, 0, -31.4, 1.8, 1.02, 0.85, 'rock', { ...rockOpts(0x41444c), collider: true, tag: 'wall' });
    W.addBox(0, 1.02, -31.4, 1.55, 0.07, 0.62, W.simple(0x5347a8, { emissive: 0x7a6ae0, emissiveIntensity: 1.35, roughness: 0.3 }), { tile: 0.8 });
    const finaleMesh = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.58, 0.12), W.simple(0x2a2440, { emissive: 0x5f52b8, emissiveIntensity: 0.9, roughness: 0.4 }));
    finaleMesh.position.set(0, 1.38, -30.94); W.group.add(finaleMesh);
    W.addInteract({ id: 'core_finale', mesh: finaleMesh, x: 0, y: 1.38, z: -30.94, w: 1.35, h: 0.58, d: 0.12, prompt: 'Touch the Core console', onInteract: (g) => g.coreFinale() });
    W.addLabel('THE CORE', 0, 1.86, -30.96, 2.0, 0.3, 0, { bg: false, size: 40, color: '#c9bcf2' });
    W.addPointLight(0, 2.2, -30.6, 0x7a6ae0, 6, 8, { flicker: true, mode: 'pulse', speed: 1.0 });

    W.addZone({
      id: 'core', x: 0, z: -33.0, w: 20.0, d: 9.6, once: true,
      onEnter: (g) => { g.emitEvent('cinematic:finale_reveal'); }
    });
    W.updaters.push((dt, time) => {
      coreGroup.position.y = 3.15 + Math.sin(time * 0.8) * 0.16;
      coreOuter.rotation.y += dt * 0.22; coreOuter.rotation.x += dt * 0.08;
      coreShell.rotation.y -= dt * 0.12; coreShell.rotation.z += dt * 0.05;
      coreInner.rotation.y += dt * 0.45;
      for (let i = 0; i < coreRings.length; i++) {
        coreRings[i].rotation.z += dt * (0.3 - i * 0.16);
        coreRings[i].rotation.x += dt * (0.12 + i * 0.07);
      }
      coreLight.intensity = 19 + Math.sin(time * 2.1) * 3.5 + Math.sin(time * 5.3) * 1.2;
      coreLight2.intensity = 6 + Math.sin(time * 3.2 + 1) * 1.6;
      if (W._bridgeGroup && W._bridgeGroup.visible) {
        for (const c of W._bridgeGroup.children) if (c.isPointLight) c.intensity = 6 + Math.sin(time * 2.4 + c.position.z) * 1.2;
      }
    });

    W.mapRect(0, -26.0, 26, 25.2, '#393d3b', 'North Ledge');
    W.mapRect(0, -33.4, 24, 11.2, '#2c2a3f', 'The Core');
    W.setMapBounds(-15, 15, -40, 25);
    return { spawn: { ...this.spawn } };
  },

  sync(W, game) {
    const bridged = !!game.state.flags.bridge_extended;
    if (W._bridgeGroup) W._bridgeGroup.visible = bridged;
    if (W._chasmCenter) W._chasmCenter.active = !bridged;
  },

  onSolve(puzzleId, game, W) {
    const g = game;
    switch (puzzleId) {
      case 'p_lower_rings':
        g.audio.sfx('generator', { volume: 0.55, rate: 0.6 });
        g.audio.sfx('stinger', { volume: 0.32, rate: 0.6 });
        g.ui.notify('RINGS ALIGNED', 'Something vast shifts in the dark below the chasm.');
        break;
      case 'p_lower_bridge':
        W._chasmCenter && (W._chasmCenter.active = false);
        if (W._bridgeGroup) W._bridgeGroup.visible = true;
        g.audio.sfx('generator', { volume: 0.65, rate: 0.55 });
        g.audio.sfx('elevator', { volume: 0.45 });
        g.ui.notify('BRIDGE EXTENDED', 'The ancient causeway grinds across the chasm.');
        break;
      case 'p_lower_sequence':
        W.unlockDoor('core_gate', true);
        g.audio.sfx('door_open', { volume: 0.6, rate: 0.7 });
        g.ui.notify('CORE GATE OPEN', 'The way to the Core is clear.');
        break;
      case 'p_final_charges':
        g.audio.sfx('success', { volume: 0.6 });
        g.ui.notify('CHARGES ARMED', 'The containment charges are wired and waiting.');
        break;
      case 'p_final_antenna':
        g.audio.sfx('success', { volume: 0.6 });
        g.ui.notify('ANTENNA ALIGNED', 'The surface antenna array is locked on target.');
        break;
      default: break;
    }
  }
};
