import { seedRng } from '../util.js';
import { doc, rec, item, evidence, puzzlePanel } from './common.js';
import { addValleySides, addGrassFields, addRoadRibbon, addPineRidge, addBroadleafRidge, valleyHeightAt } from './scenery.js';

const WALL_POLICE = 0x6f7c84;
const WALL_HOSP = 0x84928f;
const WALL_SCHOOL = 0x76756a;
const WALL_MARKET = 0x8a8f88;

export const TOWN = {
  id: 'town',
  name: 'Blackridge',
  kicker: 'AREA II',
  surface: 'gravel',
  env: {
    sky: 0x080d11, fog: 0x0e171c, fogDensity: 0.021, ambience: 'amb_town', music: null, rain: 0.85,
    hemi: { sky: 0x6b8398, ground: 0x202524, intensity: 0.76 },
    moon: { color: 0xb0c6dc, intensity: 1.24, dir: [0.32, -1, -0.22], shadowExtent: 46 }
  },
  spawn: { x: 0, z: 36, yaw: 0 },
  vehicles: [
    { x: -2.2, z: 17.5, yaw: 0.16, color: 0x6f4d3e },
    { x: 2.3, z: -12.5, yaw: -0.32, color: 0x52616b },
    { x: -2.0, z: -37.5, yaw: 1.35, color: 0x67634b },
    { x: 2.1, z: 29.5, yaw: 0.05, color: 0x565650 },
    { x: 4.6, z: 39.4, yaw: 1.2, color: 0x56624b }
  ],
  presence: {
    active: true, start: { x: 2.2, z: -30 },
    routes: [
      [{ x: 2.2, z: -30 }, { x: -1.6, z: -40 }, { x: 1.8, z: -24 }, { x: 2.6, z: -8 }, { x: -1.8, z: 6 }, { x: 1.2, z: 18 }, { x: -1.5, z: 28 }],
      [{ x: 2.2, z: -30 }, { x: -2.2, z: -22 }, { x: 2.4, z: -14 }, { x: -1.2, z: 2 }, { x: 2.0, z: 14 }, { x: 0.4, z: 26 }]
    ],
    sight: 12.5, speed: 0.95, chaseSpeed: 3.0, patrolSpeed: 1.25, searchSpeed: 2.05, investigateSpeed: 1.95,
    damage: 25, wait: 2.6
  },

  build(W, game) {
    seedRng(18541103);
    const P = W.props;
    const valley = { floorEdge: 29, peakAt: 76, height: 39, centerZ: -10 };
    const rawRoom = W.room.bind(W);
    W.room = (cfg) => { const room = rawRoom(cfg); P.weatheredFacade(cfg); return room; };
    const lamps = (W._townLights = []);
    const flickerNear = (x, z, y, opts = {}) => W.hangingLamp(x, z, y, { flicker: true, ...opts });
    const streetLamp = (x, z, rotY, color = 0xffcf8f) => {
      P.streetlight(x, z, rotY, {});
      const hx = x + Math.sin(rotY) * 1.9, hz = z + Math.cos(rotY) * 1.9;
      const em = W.simple(color, { emissive: color, emissiveIntensity: 0.15, roughness: 0.4 }).clone();
      W.addBox(hx, 5.9, hz, 0.24, 0.03, 0.42, em, { tile: 0.4 });
      const entry = W.addPointLight(hx, 5.55, hz, color, 3.2, 22, {});
      lamps.push({ ...entry, em, dim: 3.2, on: 24 });
    };

    // ============================================================ ground & Main Street
    W.addBox(0, -0.25, -10, 66, 0.25, 172, 'dirt', { tile: 5, matOpts: { color: 0x4f5750, roughness: 1.0, repeat: [1, 1] } });
    W.addBox(0, 0.0, -9, 8.4, 0.02, 102, 'asphalt', { tile: 3.2, matOpts: { color: 0x2c3034, repeat: [1, 1] } });
    for (const sx of [-6.2, 6.2]) W.addBox(sx, 0.0, -9, 3.4, 0.035, 102, 'concrete', { tile: 2.2, matOpts: { color: 0x5f6462, repeat: [1, 1] } });
    addValleySides(W, { maxX: 100, halfLength: 86, ...valley, color: 0x454e49 });
    W.groundHeightAt = (x, z) => Math.max(0, valleyHeightAt(x, z, valley));
    for (const side of [-1, 1]) {
      addRoadRibbon(W, [
        { x: side * 8, z: 41 }, { x: side * 17, z: 41 }, { x: side * 24, z: 38 },
        { x: side * 28.8, z: 31 }, { x: side * 29, z: 18 }, { x: side * 29, z: -43 },
        { x: side * 27, z: -52 }, { x: side * 20, z: -57 }, { x: side * 8, z: -58 }
      ], 3.6, { color: 0x424849 });
      for (const z of [26, 3, -22, -47]) W.addPuddle(side * 28.7, z, 0.8 + (Math.abs(z) % 3) * 0.13, 1.6, side * 0.3);
    }
    const lineMat = W.simple(0xa69556, { roughness: 0.85 });
    for (let z = 42; z > -56; z -= 6.5) W.addBox(0, 0.021, z, 0.15, 0.012, 2.6, lineMat, { tile: 1 });
    for (const [x, z, r] of [[-1.8, 24, 1.5, 0.9], [1.6, 10, 1.2, 1.8], [-1.2, -7, 1.7, 1.1], [2.2, -27, 1.3, 1.5], [-1.6, -45, 1.5, 1.0], [1.2, 33, 1.1, 1.4]]) W.addPuddle(x, z, r[0], r[1], x);
    for (let i = 0; i < 8; i++) W.addDecal('blood', -3.2 + (i % 3) * 3.1, 14 - i * 7.5, 1.2 + (i % 2) * 0.7, 1.0, i * 0.7, 0.028, { opacity: 0.35 });
    // street lamps
    for (const z of [30, 12, -6, -24, -42]) { streetLamp(-6.9, z, Math.PI / 2); streetLamp(6.9, z + 6, -Math.PI / 2); }
    // abandoned & crashed cars
    for (const car of this.vehicles) P.car(car.x, car.z, car.yaw, car.color, { modelOnly: true });
    P.dumpster(-8.0, 26.6, Math.PI / 2); P.dumpster(8.1, 14.4, -Math.PI / 2);
    P.signPost(5.4, 33.2, -0.12, 'BLACKRIDGE\nMAIN STREET', { w: 2.2, boardH: 0.9, size: 34 });
    W.addLabel('WELCOME TO BLACKRIDGE', 0, 6.2, 41.6, 6.4, 0.8, Math.PI, { bg: true, size: 54, color: '#b9b09b' });
    // evacuation notice at the entrance
    W.addBox(-3.6, 0, 31.8, 0.16, 1.5, 0.9, 'wood', { tile: 1.0, collider: true, tag: 'furniture' });
    doc(W, 'd_town_notice', -3.5, 1.15, 31.8, Math.PI / 2);
    for (const [x, z, s, r] of [[-9.5, 38, 0.8, 0.4], [9.6, 41, 0.7, -0.2], [-10.2, 31, 0.75, 0.9], [12.5, 41.2, 0.9, 0.1], [-12.0, 10.5, 0.8, 0.3], [-6.8, 10.0, 0.6, 0.7], [6.8, 28.6, 0.7, 0.2], [-11.5, -34.4, 0.8, 0.1], [10.6, -34.8, 0.75, 0.5]]) P.crate(x, z, s, r, 'wood');

    // ============================================================ POLICE STATION (west)
    W.room({
      x: -14.5, z: 20, w: 12, d: 11, h: 3.25, wall: 'drywall', floor: 'tile', ceil: 'ceiling',
      wallMatOpts: { color: WALL_POLICE, repeat: [1, 1] }, floorMatOpts: { color: 0x767973, repeat: [1, 1] },
      mapColor: '#263a4a', name: 'Police', label: 'POLICE',
      doors: [{ side: 'e', offset: 0, id: 'police_door', width: 1.8, kind: 'glass', window: true, name: 'police station door' }]
    });
    P.counter(-12.2, 22.8, 3.8, 0.8, 1.02, Math.PI / 2, 'wood');
    rec(W, 'r_police_dispatch', -12.2, 1.05, 22.1, 0.3);
    P.desk(-13.8, 17.3, 2.0, 0.85, 0);
    P.terminal(-13.8, 0.82, 17.15, 0, 0x59c08a);
    P.chair(-13.8, 18.1, Math.PI, 'wood', true);
    puzzlePanel(W, 'p_police_terminal', -20.24, 1.36, 16.8, { rotY: Math.PI / 2, w: 0.5, h: 0.4, d: 0.1, color: 0x3a4240, emissive: 0x62b592, prompt: 'Use evidence terminal', name: 'evidence terminal' });
    P.lockers(-16.6, 14.94, 6, 0, { color: 0x59636a });
    puzzlePanel(W, 'p_police_locker', -17.2, 1.28, 15.24, { rotY: 0, w: 0.42, h: 0.32, d: 0.08, color: 0x434c52, emissive: 0x7fa9b9, prompt: 'Inspect evidence locker 7', name: 'evidence locker seven' });
    W.addHideSpot({ id: 'police_lockers', x: -19.55, z: 15.35, rotY: 0, kind: 'locker' });
    W.addBox(-17.5, 0, 25.18, 0.95, 1.05, 0.5, 'metal', { tile: 1.0, collider: true, tag: 'furniture', matOpts: { color: 0x3e4a44 } });
    puzzlePanel(W, 'p_police_safe', -17.5, 1.15, 24.9, { rotY: Math.PI, w: 0.44, h: 0.36, d: 0.1, color: 0x35403b, emissive: 0x86b98e, prompt: 'Open department safe', name: 'department safe' });
    P.desk(-13.9, 24.55, 2.0, 0.85, 0);
    P.chair(-13.9, 23.55, Math.PI, 'wood', true);
    P.table(-16.2, 21.0, 1.5, 0.8, 0, 0.76, 'metal');
    evidence(W, 'photo_emily', -16.2, 0.8, 21.0, { rotY: 0.2 });
    flickerNear(-14.5, 19.8, 3.12, { intensity: 15, distance: 14, color: 0xd9e4ea, mode: 'buzz', w: 1.4 });
    const chiefLight = W.hangingLamp(-15.6, 24.0, 3.12, { intensity: 9, distance: 10, color: 0xffe0b8 });
    W.addZone({ id: 'police_inside', x: -14.5, z: 20, w: 11, d: 10 });
    W.addLabel('BLACKRIDGE POLICE', -8.32, 3.02, 20, 4.2, 0.55, Math.PI / 2, { bg: true, size: 46, color: '#cfd6d3' });
    P.wallLamp(-8.38, 2.45, 18.6, Math.PI / 2, { intensity: 5, distance: 7, color: 0x9fc3ff });

    // ============================================================ MOTEL (west)
    // office
    W.room({
      x: -15, z: 4, w: 8, d: 6.5, h: 3.05, wall: 'drywall', floor: 'carpet', ceil: 'ceiling',
      wallMatOpts: { color: 0x7a6c5d, repeat: [1, 1] }, floorMatOpts: { color: 0x4d2f2a, repeat: [1, 1] },
      mapColor: '#3a2c25', name: 'Motel Office',
      doors: [{ side: 'e', offset: 0, id: 'motel_office_door', width: 1.6, kind: 'wood', name: 'motel office door' }]
    });
    P.desk(-17.2, 6.45, 2.0, 0.8, 0);
    doc(W, 'd_motel_register', -17.0, 0.81, 6.4, 0.15);
    P.cabinet(-18.35, 1.4, 1.1, 0.92, 0.5, 0, 'wood');
    P.wallLamp(-18.72, 2.25, 4.0, Math.PI / 2, { intensity: 10, distance: 10, color: 0xffc98c });
    P.chair(-16.8, 5.5, 0.1, 'wood');
    W.addLabel('MOTEL OFFICE', -10.84, 2.72, 4, 3.0, 0.48, Math.PI / 2, { bg: true, size: 44, color: '#e2c79a' });

    // room 9
    W.room({
      x: -15, z: -5, w: 8, d: 7, h: 3.05, wall: 'drywall', floor: 'carpet', ceil: 'ceiling',
      wallMatOpts: { color: 0x6f6470, repeat: [1, 1] }, floorMatOpts: { color: 0x3c3142, repeat: [1, 1] },
      mapColor: '#3a2c3a', name: 'Room 9',
      doors: [{ side: 'e', offset: 0, id: 'motel_room9_door', width: 1.6, kind: 'blue', locked: true, puzzle: 'p_motel_room9', name: 'room nine door' }]
    });
    P.bed(-17.7, -4.2, Math.PI / 2, { len: 2.05, w: 1.0, frame: 'wood', sheetColor: 0x8a8578, blanket: 0x3c4658 });
    rec(W, 'r_daniel_birthday', -17.7, 0.7, -4.85, 0.4);
    P.table(-14.7, -7.6, 1.7, 0.75, 0, 0.76, 'wood');
    doc(W, 'd_emily_motel_note', -15.15, 0.8, -7.6, 0.12);
    doc(W, 'd_emily_photo', -14.7, 0.8, -7.55, -0.25);
    rec(W, 'r_emily_motel', -14.25, 0.8, -7.62, -0.4);
    P.crate(-12.3, -7.5, 0.7, 0.1, 'wood');
    evidence(W, 'emily_locket', -12.3, 0.73, -7.5, { rotY: 0.5 });
    P.desk(-12.2, -2.4, 1.5, 0.7, Math.PI / 2);
    P.chair(-13.1, -2.4, -Math.PI / 2, 'wood');
    W.addHideSpot({ id: 'motel_wardrobe', x: -18.45, z: -2.95, rotY: Math.PI / 2, kind: 'wardrobe' });
    const room9Light = flickerNear(-15, -5, 3.0, { intensity: 11, distance: 11, color: 0xffcf9c, mode: 'dying', speed: 3.4, w: 1.0 });
    W.addLabel('ROOM 9', -10.84, 2.72, -5, 1.8, 0.45, Math.PI / 2, { bg: true, size: 46, color: '#e2c79a' });
    W.addPointLight(-10.2, 2.35, -5, 0xff4b3a, 4.5, 6, {});

    // motel boiler / utility
    W.room({
      x: -15, z: -14, w: 7.5, d: 6, h: 2.9, wall: 'concrete', floor: 'concrete_dark', ceil: 'ceiling',
      wallMatOpts: { color: 0x5a5b55, repeat: [1, 1] }, floorMatOpts: { color: 0x4d4e4a, repeat: [1, 1] },
      mapColor: '#2b2c28', name: 'Motel Utility',
      doors: [{ side: 'e', offset: 0, id: 'motel_boiler_door', width: 1.6, kind: 'metal', name: 'utility room door' }]
    });
    W.addBox(-16.2, 0, -16.3, 1.8, 1.95, 0.8, 'rust', { tile: 1.3, collider: true, tag: 'furniture' });
    puzzlePanel(W, 'p_motel_boiler', -16.2, 1.28, -15.85, { rotY: 0, w: 0.46, h: 0.34, d: 0.1, color: 0x4a4338, emissive: 0xb8864a, prompt: 'Adjust boiler valves', name: 'motel boiler' });
    P.pipes(-14.6, -16.62, 5.2, 0, [2.15, 2.4, 2.62]);
    P.verticalPipe(-17.9, -16.55, 2.8, 0, 'rust', 0.09);
    P.verticalPipe(-18.25, -16.55, 2.8, 0, 'metal', 0.06);
    P.crate(-12.5, -16.1, 0.7, 0.2, 'metal');
    flickerNear(-15, -13.4, 2.76, { intensity: 9, distance: 10, color: 0xffbe7a, mode: 'dying', speed: 5.2, w: 0.9 });
    W.addLabel('BOILER', -11.08, 2.55, -14, 1.6, 0.4, Math.PI / 2, { bg: false, size: 44, color: '#d9c9a8' });

    // ============================================================ SUBSTATION (west, north of motel)
    W.room({
      x: -15.5, z: -27, w: 11, d: 9, h: 4.1, wall: 'brick', floor: 'concrete_dark', ceil: 'ceiling',
      wallMatOpts: { color: 0x63534b, repeat: [1, 1] }, floorMatOpts: { color: 0x4f524f, repeat: [1, 1] },
      mapColor: '#3b3527', name: 'Substation',
      doors: [{ side: 'e', offset: 0, id: 'substation_door', width: 1.9, kind: 'metal', name: 'substation door' }]
    });
    W.addBox(-18.4, 0, -29.4, 2.4, 2.3, 1.7, 'rust', { tile: 1.8, collider: true, tag: 'furniture' });
    W.addBox(-18.4, 2.3, -29.4, 0.28, 1.1, 0.28, 'simple:#7c8284', { tile: 0.8 });
    W.addBox(-16.2, 0, -30.72, 3.5, 2.35, 0.85, 'metal', { tile: 1.4, collider: true, tag: 'furniture', matOpts: { color: 0x46534d } });
    puzzlePanel(W, 'p_substation_breaker', -16.2, 1.38, -30.25, { rotY: 0, w: 0.62, h: 0.42, d: 0.12, color: 0x36413c, emissive: 0x6fb7a0, prompt: 'Operate main breakers', name: 'main breaker board' });
    P.generator(-12.5, -29.6, 0);
    P.pipes(-16.4, -31.1, 9.4, 0, [2.72, 2.94, 3.14]);
    P.crate(-12.4, -24.2, 0.8, 0.15, 'wood');
    doc(W, 'd_substation_note', -12.4, 0.83, -24.2, 0.2);
    P.barrel(-19.8, -23.6, 'rust'); P.barrel(-19.2, -23.9, 'rust');
    flickerNear(-15.5, -27, 3.86, { intensity: 12, distance: 13, color: 0xffd9a0, mode: 'buzz', w: 1.5 });
    W.addLabel('BLACKRIDGE SUBSTATION', -9.84, 3.5, -27, 4.4, 0.56, Math.PI / 2, { bg: true, size: 42, color: '#d6ceb8' });
    W.addLabel('DANGER — HIGH VOLTAGE', -9.84, 2.86, -27, 2.8, 0.36, Math.PI / 2, { bg: false, size: 38, color: '#d2b14a' });

    // ============================================================ CHURCH (west, far north)
    W.room({
      x: -15.5, z: -45, w: 12, d: 16, h: 4.8, wall: 'brick', floor: 'wood_floor', ceil: 'wood',
      wallMatOpts: { color: 0x62544c, repeat: [1, 1] }, floorMatOpts: { color: 0x5e4c3b, repeat: [1, 1] },
      ceilMatOpts: { color: 0x4c3e30, repeat: [1, 1] }, mapColor: '#362d3a', name: 'Church',
      doors: [{ side: 'e', offset: 4, id: 'church_door', width: 1.8, kind: 'wood', name: 'chapel door' }]
    });
    for (const z of [-43.6, -45.5, -47.4, -49.3]) P.pew(-16.3, z, 0, 4.6);
    P.altar(-16.2, -51.7, 0);
    W.addBox(-17.8, 0, -52.82, 0.3, 2.6, 0.3, 'rock', { tile: 1.4, matOpts: { color: 0x4a4c47 } });
    W.addBox(-14.6, 0, -52.82, 0.3, 2.6, 0.3, 'rock', { tile: 1.4, matOpts: { color: 0x4a4c47 } });
    W.addBox(-16.2, 2.35, -52.82, 3.5, 0.32, 0.34, 'rock', { tile: 1.4, matOpts: { color: 0x4a4c47 } });
    puzzlePanel(W, 'p_church_crypt', -16.2, 1.3, -52.78, { rotY: 0, w: 0.52, h: 0.42, d: 0.1, color: 0x33383a, emissive: 0x9b88c2, prompt: 'Examine the crypt seal', name: 'crypt seal' });
    W.addBox(-21.0, 0, -39.8, 0.9, 2.1, 2.8, 'wood', { tile: 1.2, collider: true, tag: 'furniture', matOpts: { color: 0x4a3826, repeat: [1, 1] } });
    puzzlePanel(W, 'p_church_organ', -20.5, 1.45, -39.8, { rotY: Math.PI / 2, w: 0.5, h: 0.36, d: 0.1, color: 0x4c3a28, emissive: 0xd3a049, prompt: 'Play the organ console', name: 'bell tower organ' });
    P.verticalPipe(-21.1, -40.9, 3.9, 1.2, 'metal', 0.08); P.verticalPipe(-21.1, -40.5, 4.2, 1.2, 'metal', 0.07);
    P.verticalPipe(-21.1, -40.1, 3.6, 1.2, 'metal', 0.08); P.verticalPipe(-21.1, -39.3, 3.6, 1.2, 'metal', 0.08);
    P.verticalPipe(-21.1, -38.9, 4.2, 1.2, 'metal', 0.07); P.verticalPipe(-21.1, -38.5, 3.9, 1.2, 'metal', 0.08);
    P.table(-12.3, -43.4, 1.4, 0.7, 0, 0.76, 'wood');
    doc(W, 'd_church_hymn', -12.3, 0.8, -43.4, 0.1);
    W.hangingLamp(-16.2, -44.6, 4.64, { intensity: 18, distance: 19, color: 0xffd39a, flicker: true, mode: 'pulse', w: 1.6 });
    P.wallLamp(-21.28, 2.65, -51.0, Math.PI / 2, { intensity: 9, distance: 10, color: 0xffb46a });
    W.addLabel('ST. BARNABY CHAPEL', -9.24, 3.6, -45, 4.6, 0.58, Math.PI / 2, { bg: true, size: 46, color: '#d8cfb8' });
    W.mapRect(-15.5, -45, 12, 16, '#362d3a', '');

    // ============================================================ SUPERMARKET (east)
    W.room({
      x: 15, z: 22, w: 13, d: 12, h: 3.6, wall: 'drywall', floor: 'tile', ceil: 'ceiling',
      wallMatOpts: { color: WALL_MARKET, repeat: [1, 1] }, floorMatOpts: { color: 0x96938a, repeat: [1, 1] },
      mapColor: '#33402f', name: 'Market',
      doors: [{ side: 'w', offset: 0, id: 'market_door', width: 1.9, kind: 'glass', window: true, name: 'market door' }]
    });
    P.shelf(12.4, 20.0, 3.0, 0.6, 0, 1.9, { count: 9, mat: 'metal', shelfMat: 'metal' });
    P.shelf(12.4, 24.1, 3.0, 0.6, 0, 1.9, { count: 9, mat: 'metal', shelfMat: 'metal' });
    P.shelf(15.6, 17.2, 2.4, 0.55, 0, 1.8, { count: 6, mat: 'metal', shelfMat: 'metal' });
    P.fridge(18.9, 26.9, Math.PI, { w: 1.6, h: 2.1, d: 0.85, color: 0xa9b3b8 });
    P.fridge(20.6, 26.9, Math.PI, { w: 1.1, h: 2.1, d: 0.85, color: 0xa1acb0 });
    puzzlePanel(W, 'p_supermarket_freezer', 18.9, 1.4, 26.42, { rotY: Math.PI, w: 0.5, h: 0.38, d: 0.1, color: 0x3f4c55, emissive: 0x7fb5c9, prompt: 'Inspect freezer relay grid', name: 'freezer relay grid' });
    // manager's office partition (NE corner)
    W.addBox(17.8, 0, 19.6, 0.4, 2.85, 0.16, 'drywall', { tile: 2.2, collider: true, tag: 'wall', matOpts: { color: WALL_MARKET, repeat: [1, 1] } });
    W.addBox(20.5, 0, 19.6, 2.0, 2.85, 0.16, 'drywall', { tile: 2.2, collider: true, tag: 'wall', matOpts: { color: WALL_MARKET, repeat: [1, 1] } });
    W.addBox(17.6, 0, 17.85, 0.16, 2.85, 3.5, 'drywall', { tile: 2.2, collider: true, tag: 'wall', matOpts: { color: WALL_MARKET, repeat: [1, 1] } });
    W.addBox(18.75, 2.2, 19.6, 1.66, 0.65, 0.16, 'drywall', { tile: 2.2, matOpts: { color: WALL_MARKET, repeat: [1, 1] } });
    W.addDoor({ id: 'market_office_door', x: 18.75, z: 19.6, width: 1.5, orient: 'x', swing: 1, kind: 'wood', name: 'manager’s office door' });
    P.desk(20.2, 17.05, 1.9, 0.8, 0);
    P.chair(20.2, 17.9, 0, 'wood');
    W.addBox(20.25, 0, 17.1, 0.8, 0.72, 0.55, 'metal', { tile: 0.9, matOpts: { color: 0x39423d } });
    puzzlePanel(W, 'p_supermarket_safe', 20.2, 0.92, 17.58, { rotY: 0, w: 0.44, h: 0.34, d: 0.08, color: 0x35403b, emissive: 0x86b98e, prompt: 'Open manager’s safe', name: 'manager’s safe' });
    W.addLabel('MANAGER', 17.49, 2.3, 17.0, 1.2, 0.32, -Math.PI / 2, { bg: false, size: 40, color: '#cfc9b6' });
    P.crate(10.2, 18.2, 0.75, 0.2, 'wood');
    doc(W, 'd_supermarket_list', 10.2, 0.79, 18.15, 0.25);
    flickerNear(13.6, 22.0, 3.46, { intensity: 14, distance: 15, color: 0xe6f1ef, mode: 'dying', speed: 2.3, w: 1.8 });
    W.hangingLamp(15.2, 17.6, 3.46, { intensity: 11, distance: 12, color: 0xe6f1ef, w: 1.5 });
    W.addLabel('BLACKRIDGE MARKET', 8.24, 3.02, 22, 4.4, 0.56, -Math.PI / 2, { bg: true, size: 46, color: '#d6e0d2' });
    P.dumpster(8.2, 15.2, -Math.PI / 2);

    // ============================================================ PETROL STATION (east, south)
    W.room({
      x: 16.5, z: 36, w: 7, d: 7, h: 3.0, wall: 'drywall', floor: 'tile', ceil: 'ceiling',
      wallMatOpts: { color: 0x7b8588, repeat: [1, 1] }, floorMatOpts: { color: 0x777d78, repeat: [1, 1] },
      mapColor: '#3b3629', name: 'Fuel Kiosk',
      doors: [{ side: 'w', offset: 0, id: 'kiosk_door', width: 1.6, kind: 'glass', window: true, name: 'kiosk door' }]
    });
    P.counter(16.9, 38.2, 3.0, 0.8, 1.0, 0, 'wood');
    doc(W, 'd_petrol_manual', 16.4, 1.02, 38.2, 0.12);
    P.shelf(19.4, 34.4, 1.6, 0.5, -Math.PI / 2, 1.8, { count: 5, mat: 'metal', shelfMat: 'metal' });
    puzzlePanel(W, 'p_petrol_tank', 17.8, 1.32, 39.26, { rotY: Math.PI, w: 0.48, h: 0.36, d: 0.1, color: 0x464b42, emissive: 0xc9a35e, prompt: 'Balance underground tank', name: 'tank balance panel' });
    flickerNear(16.5, 36, 2.88, { intensity: 11, distance: 11, color: 0xffe0b0, mode: 'buzz', w: 1.1 });
    // canopy + pumps
    W.addBox(11.0, 4.25, 35.9, 6.6, 0.3, 9.8, 'metal', { tile: 2.0, matOpts: { color: 0x642a22, repeat: [1, 1] } });
    for (const [cx, cz] of [[8.1, 31.4], [8.1, 40.4], [13.9, 31.4], [13.9, 40.4]]) W.addBox(cx, 0, cz, 0.32, 4.25, 0.32, 'metal', { tile: 0.8, collider: true, tag: 'post' });
    P.cabinet(10.5, 33.2, 0.8, 1.6, 0.5, -Math.PI / 2, 'metal');
    P.cabinet(10.5, 38.6, 0.8, 1.6, 0.5, -Math.PI / 2, 'metal');
    puzzlePanel(W, 'p_petrol_pump', 10.21, 1.14, 38.6, { rotY: -Math.PI / 2, w: 0.42, h: 0.34, d: 0.1, color: 0x4a4e49, emissive: 0xd08a4a, prompt: 'Repair pump 2 controller', name: 'pump 2 controller' });
    W.addBox(11.0, 4.1, 35.9, 4.2, 0.05, 0.32, W.simple(0xffe2b0, { emissive: 0xffd9a0, emissiveIntensity: 1.7 }), { tile: 0.6 });
    W.addPointLight(11.0, 3.95, 35.9, 0xffd9a0, 15, 15, { flicker: true, mode: 'buzz', speed: 6 });
    W.addLabel('HALCYON FUEL', 7.74, 4.4, 35.9, 4.2, 0.5, -Math.PI / 2, { bg: false, size: 54, color: '#e8d8b4' });
    W.addZone({ id: 'petrol', x: 11.5, z: 35.8, w: 8.5, d: 10.5 });

    // ============================================================ HOSPITAL (east)
    W.room({
      x: 15.5, z: 4, w: 14, d: 14, h: 3.4, wall: 'hospital', floor: 'hospital', ceil: 'ceiling',
      wallMatOpts: { color: WALL_HOSP, repeat: [1, 1] }, floorMatOpts: { color: 0x89968f, repeat: [1, 1] },
      mapColor: '#2b3d40', name: 'Hospital',
      doors: [{ side: 'w', offset: 0, id: 'hospital_door', width: 2.0, kind: 'glass', window: true, name: 'hospital entrance' }]
    });
    P.counter(11.9, 8.6, 3.2, 0.8, 1.05, Math.PI / 2, 'wood');
    doc(W, 'd_hospital_admission', 11.9, 1.07, 8.4, 0.2);
    P.medicalBed(20.5, 0.1, 0);
    P.gurney(16.1, 9.5, 0);
    P.generator(19.6, 8.95, Math.PI);
    puzzlePanel(W, 'p_hospital_generator', 19.6, 1.2, 8.15, { rotY: Math.PI, w: 0.56, h: 0.38, d: 0.12, color: 0x36403d, emissive: 0x6d9c58, prompt: 'Balance emergency generator', name: 'emergency generator' });
    P.desk(17.3, 9.15, 1.6, 0.75, 0);
    doc(W, 'd_hospital_generator', 17.15, 0.81, 9.1, -0.15);
    P.counter(12.2, -1.55, 3.4, 0.75, 1.02, 0, 'wood');
    puzzlePanel(W, 'p_hospital_pharmacy', 12.2, 1.4, -2.74, { rotY: 0, w: 0.5, h: 0.36, d: 0.1, color: 0x4c5457, emissive: 0x86b3a4, prompt: 'Open pharmacy safe', name: 'pharmacy safe' });
    W.addBox(20.25, 0, -2.35, 1.7, 2.0, 0.85, 'metal', { tile: 1.4, collider: true, tag: 'furniture', matOpts: { color: 0xb3bebe } });
    puzzlePanel(W, 'p_hospital_fridge', 20.25, 1.32, -1.88, { rotY: 0, w: 0.5, h: 0.36, d: 0.12, color: 0x3f4f58, emissive: 0x7cc1d6, prompt: 'Open sample fridge', name: 'memory clinic sample fridge' });
    P.table(16.6, -0.9, 1.7, 0.75, 0, 0.76, 'metal');
    doc(W, 'd_hospital_fridge', 16.3, 0.8, -0.9, 0.1);
    item(W, 'bandage', 17.0, 0.8, -0.86, { rotY: 0.4 });
    W.addHideSpot({ id: 'hospital_lockers', x: 9.35, z: 9.55, rotY: Math.PI / 2, kind: 'locker' });
    P.lockers(14.3, -2.4, 3, Math.PI, { color: 0x7a8c8a });
    flickerNear(15.5, 4.4, 3.25, { intensity: 16, distance: 17, color: 0xdfeeee, mode: 'dying', speed: 2.6, w: 1.8 });
    W.hangingLamp(13.6, -0.6, 3.25, { intensity: 10, distance: 11, color: 0xbfe0d8, w: 1.3 });
    W.addLabel('COUNTY HOSPITAL', 8.26, 3.16, 4, 4.2, 0.55, -Math.PI / 2, { bg: true, size: 46, color: '#d3e0dd' });
    W.addLabel('EMERGENCY', 8.26, 2.62, 7.6, 1.9, 0.34, -Math.PI / 2, { bg: false, size: 40, color: '#c76a5f' });

    // ============================================================ SCHOOL (east)
    W.room({
      x: 15.5, z: -17, w: 13, d: 15, h: 3.4, wall: 'drywall', floor: 'wood_floor', ceil: 'ceiling',
      wallMatOpts: { color: WALL_SCHOOL, repeat: [1, 1] }, floorMatOpts: { color: 0x6e6352, repeat: [1, 1] },
      mapColor: '#3a3627', name: 'School',
      doors: [{ side: 'w', offset: 4, id: 'school_door', width: 1.8, kind: 'wood', name: 'school door' }]
    });
    // science lab partition (north end)
    W.addBox(13.25, 0, -20, 8.5, 2.85, 0.16, 'drywall', { tile: 2.2, collider: true, tag: 'wall', matOpts: { color: WALL_SCHOOL, repeat: [1, 1] } });
    W.addBox(20.6, 0, -20, 3.0, 2.85, 0.16, 'drywall', { tile: 2.2, collider: true, tag: 'wall', matOpts: { color: WALL_SCHOOL, repeat: [1, 1] } });
    W.addBox(18.3, 2.16, -20, 1.66, 0.68, 0.16, 'drywall', { tile: 2.2, matOpts: { color: WALL_SCHOOL, repeat: [1, 1] } });
    W.addDoor({ id: 'school_lab_door', x: 18.3, z: -20, width: 1.6, orient: 'x', swing: 1, kind: 'wood', locked: true, requiresItem: 'lab_key', name: 'science lab door' });
    W.addLabel('SCIENCE LAB', 18.3, 2.62, -19.9, 2.0, 0.36, 0, { bg: true, size: 40, color: '#cfd7c8' });
    P.shelf(10.9, -24.15, 2.4, 0.5, 0, 2.0, { count: 6, mat: 'metal', shelfMat: 'wood' });
    P.table(14.2, -22.3, 2.2, 0.9, 0, 0.86, 'wood');
    doc(W, 'd_school_note', 14.2, 0.9, -22.3, 0.1);
    P.cabinet(20.3, -24.1, 1.5, 1.55, 0.5, 0, 'metal');
    puzzlePanel(W, 'p_school_circuit', 20.3, 1.15, -23.8, { rotY: 0, w: 0.56, h: 0.4, d: 0.12, color: 0x3f4a45, emissive: 0x8ebf7a, prompt: 'Reset science lab breakers', name: 'science lab breaker panel' });
    P.lockers(21.45, -14.0, 6, -Math.PI / 2, { color: 0x4f5a50 });
    puzzlePanel(W, 'p_school_locker', 21.13, 1.3, -13.2, { rotY: -Math.PI / 2, w: 0.4, h: 0.32, d: 0.09, color: 0x46514a, emissive: 0x8ec59a, prompt: 'Inspect staff locker 3141', name: 'green staff locker' });
    P.desk(12.4, -12.0, 1.8, 0.8, Math.PI / 2);
    P.chair(13.25, -12.0, -Math.PI / 2, 'wood');
    P.desk(15.6, -11.1, 1.8, 0.8, 0);
    P.desk(15.6, -14.5, 1.8, 0.8, 0);
    P.chair(15.6, -10.3, 0, 'wood'); P.chair(15.6, -15.3, Math.PI, 'wood');
    P.desk(16.2, -17.5, 1.6, 0.75, 0);
    P.chair(16.2, -16.7, 0, 'wood');
    W.addHideSpot({ id: 'school_locker', x: 20.85, z: -17.9, rotY: -Math.PI / 2, kind: 'locker' });
    flickerNear(15.2, -16.4, 3.28, { intensity: 12, distance: 14, color: 0xe9e4cf, mode: 'buzz', w: 1.6 });
    W.hangingLamp(15.2, -22.3, 3.28, { intensity: 12, distance: 11, color: 0xd8efe0, w: 1.4 });
    flickerNear(14.5, -12.2, 3.28, { intensity: 12, distance: 13, color: 0xe9e4cf, mode: 'pulse', speed: 1.6, w: 1.6 });
    W.addLabel('BLACKRIDGE HIGH SCHOOL', 8.76, 3.16, -17, 5.2, 0.58, -Math.PI / 2, { bg: true, size: 44, color: '#ddd8c6' });
    W.addLabel('HOME OF THE MINERS', 8.76, 2.6, -17, 3.2, 0.34, -Math.PI / 2, { bg: false, size: 38, color: '#c9b06a' });

    // ============================================================ MINE HEAD (north end)
    W.addBox(-11.5, 0, -60.6, 16, 8.5, 1.6, 'rock', { tile: 3.0, collider: true, tag: 'wall', matOpts: { color: 0x565b54 } });
    W.addBox(11.5, 0, -60.6, 16, 8.5, 1.6, 'rock', { tile: 3.0, collider: true, tag: 'wall', matOpts: { color: 0x565b54 } });
    W.addBox(0, 4.35, -60.6, 7, 4.2, 1.6, 'rock', { tile: 3.0, matOpts: { color: 0x4f544d } });
    W.addBox(-22, 0, -59.9, 18, 10.5, 2.6, 'rock', { tile: 4.0, matOpts: { color: 0x4a4f48 } });
    W.addBox(22, 0, -59.9, 18, 10.5, 2.6, 'rock', { tile: 4.0, matOpts: { color: 0x4a4f48 } });
    // tunnel recess + lift cage
    W.addBox(0, 0.015, -62.4, 7.0, 0.03, 5.2, 'concrete_dark', { tile: 2.2, matOpts: { color: 0x3c3f3c, repeat: [1, 1] } });
    for (const sx of [-1, 1]) W.addBox(sx * 3.6, 0, -62.4, 0.3, 4.4, 5.2, 'rock', { tile: 2.2, collider: true, tag: 'wall', matOpts: { color: 0x454a44 } });
    W.addBox(0, 0, -65.1, 7.6, 4.6, 0.3, 'rock', { tile: 2.2, collider: true, tag: 'wall', matOpts: { color: 0x3d423d } });
    W.addBox(0, 0.04, -63.2, 4.8, 0.06, 3.2, 'grate', { tile: 1.4 });
    for (const sx of [-2.4, 2.4]) for (const sz of [-64.8, -61.6]) W.addBox(sx, 0.04, sz, 0.12, 2.6, 0.12, 'rust', { tile: 0.8 });
    W.addBox(0.9, 4.35, -62.6, 0.08, 0.6, 4.8, 'metal', { tile: 0.8 });
    W.addBox(-0.9, 4.35, -62.6, 0.08, 0.6, 4.8, 'metal', { tile: 0.8 });
    W.addBox(0, 2.9, -62.6, 4.8, 0.08, 0.08, 'metal', { tile: 0.8 });
    W.addDoor({ id: 'mine_lift_gate', x: 0, z: -60.42, width: 2.9, orient: 'x', kind: 'metal', locked: true, puzzle: 'p_mine_lift', name: 'mine service lift', height: 2.5, swing: 1 });
    W.addBox(2.5, 0, -59.78, 1.7, 2.25, 0.9, 'metal', { tile: 1.2, collider: true, tag: 'furniture', matOpts: { color: 0x49524f } });
    puzzlePanel(W, 'p_mine_lift', 2.5, 1.32, -59.3, { rotY: 0, w: 0.5, h: 0.38, d: 0.1, color: 0x39423f, emissive: 0xd6b25f, prompt: 'Call the service lift', name: 'lift call panel' });
    W.addPointLight(0, 2.5, -61.0, 0xffb068, 8, 10, { flicker: true, mode: 'dying', speed: 6 });
    W.addPointLight(2.5, 2.0, -58.6, 0x9fc3ff, 4, 6, {});
    P.crate(-2.7, -57.7, 0.9, 0.2, 'wood');
    doc(W, 'd_mine_log', -2.7, 0.94, -57.6, 0.2);
    P.signPost(-5.9, -55.4, 0.04, 'HOLLOW-9\nSERVICE LIFT', { w: 2.3, boardH: 0.95, size: 34 });
    P.sandbags(-3.6, -58.6, 0, 3); P.sandbags(4.2, -52.8, 0.2, 2);
    P.barrel(-4.9, -58.4, 'rust'); P.barrel(5.2, -58.2, 'rust');
    W.addLabel('BLACKRIDGE MINE No. 9', 0, 5.55, -59.72, 6.2, 0.82, 0, { bg: true, size: 52, color: '#c9b98f' });
    W.addLabel('HALCYON RESEARCH — AUTHORISED PERSONNEL ONLY', 0, 4.86, -59.7, 4.6, 0.4, 0, { bg: false, size: 34, color: '#b7a67a' });
    W.addZone({ id: 'mine', x: 0, z: -55.5, w: 16, d: 7 });
    W.addZone({ id: 'mine_lift', x: 0, z: -62.3, w: 5.2, d: 2.8, once: true, onEnter: (g) => g.transitionTo('facility') });

    // ============================================================ TOWN SIGHTING
    W.addZone({
      id: 'town_sighting_trigger', x: 0, z: -6, w: 9.5, d: 5.5, once: true,
      condition: (g) => !g.state.flags.seen_town_presence && !!g.state.puzzles.p_police_locker,
      onEnter: (g) => {
        g.setFlag('seen_town_presence', true);
        g.emitEvent('cinematic:first_presence_town');
        g.audio.sfx('stinger', { volume: 0.55 });
        g.ui.glitch(500);
        g.presence?.scripted(2.6, -22.5, g.player.pos, 10.2, () => {
          // after the apparition fades, let it hunt normally again
          if (g.presence && g.state?.area === 'town') g.presence.debugPlace(1.8, -34, 'patrol');
        });
        g.ui.subtitle('DANIEL', 'That’s not a survivor.', 3.5);
        setTimeout(() => { if (g.ui && g.state?.area === 'town' && g.mode === 'playing') g.ui.subtitle('DANIEL', 'It’s wearing a coat. It’s wearing someone.', 4.3); }, 3900);
      }
    });

    // ============================================================ boundaries, trees, map
    // Distant outer limits leave the streets and hillside approaches open to explore.
    W.addPhysBox(-99, 0, -10, 1.2, 66, 172, { noAI: true, tag: 'wall' });
    W.addPhysBox(99, 0, -10, 1.2, 66, 172, { noAI: true, tag: 'wall' });
    W.addPhysBox(0, 0, 75.2, 198, 66, 1.2, { noAI: true, tag: 'wall' });
    W.addPhysBox(0, 0, -95.2, 198, 66, 1.2, { noAI: true, tag: 'wall' });
    // street-Nav walk rects (rooms add their own)
    W.walkRects.push(
      { x: 0, z: -8, w: 10.2, d: 100 },
      { x: -6.6, z: -8, w: 3.0, d: 94 },
      { x: 6.6, z: -8, w: 3.0, d: 94 }
    );
    // sparse dead trees & debris around the edges
    for (const [x, z, s] of [[-25, 34, 1.1], [-26, 14, 1.0], [25, 10, 1.1], [26, 30, 1.0], [-25.5, -8, 1.15], [25.5, -8, 0.95], [26, -44, 1.1], [-26, -42, 1.0], [-24.5, -56, 1.2], [24.5, -55, 1.1], [-14, 40.5, 0.95], [16, 40.8, 1.05], [-24, -20, 1.0], [24, -24, 1.05]]) {
      P.tree(x, z, s, 3, { collider: true });
    }
    for (const [x, z] of [[-25, 26], [25.5, 19], [-26, -4], [26, -36], [-23, -50], [23, -52], [-23, 40], [24, 39], [-13.5, 30], [14.5, 29.5]]) P.bush(x, z, 1.1);
    for (const [x, z] of [[-8.6, 33], [7.6, -8.6], [-7.8, -21.4], [7.9, -30.6], [-8.0, 12.2], [23.5, 12.4], [-23.4, 4.2]]) {
      W.addBox(x, 0, z, 0.3, 0.95, 0.3, 'rust', { tile: 0.9, collider: true, tag: 'post' });
      W.addBox(x, 0.82, z, 0.22, 0.14, 0.22, W.simple(0xffb050, { emissive: 0xff9a3a, emissiveIntensity: 1.4 }), { tile: 0.5 });
    }
    addPineRidge(W, { count: 250, seed: 18541103, ...valley, maxHeight: 39, minZ: -91, maxZ: 71, castShadow: false });
    addBroadleafRidge(W, { count: 145, seed: 967243, ...valley, maxHeight: 39, minZ: -91, maxZ: 71, castShadow: false });
    // A blinking relay mast rewards players who climb the eastern ridge.
    const relayY = W.groundHeightAt(69, -10);
    W.addBox(69, relayY, -10, 0.24, 7.8, 0.24, 'rust', { tile: 1.2, collider: true, tag: 'post' });
    W.addBox(69, relayY + 6.4, -10, 3.0, 0.14, 0.14, 'metal', { tile: 0.8 });
    W.addBox(69, relayY + 7.55, -10, 0.34, 0.42, 0.34, W.simple(0xff6155, { emissive: 0xff4135, emissiveIntensity: 1.5 }));
    W.addPointLight(69, relayY + 7.9, -10, 0xff6458, 2.2, 15, { flicker: true, mode: 'buzz', speed: 3.7 });
    W.addLabel('RIDGE RELAY', 69, relayY + 9.1, -10, 3.2, 0.42, 0, { bg: true, size: 38, color: '#d3c7a8' });
    const buildingFootprints = [
      [-14.5, 20, 12, 11], [-15, 4, 8, 6.5], [-15, -5, 8, 7], [-15, -14, 7.5, 6],
      [-15.5, -27, 11, 9], [-15.5, -45, 12, 16], [15, 22, 13, 12], [16.5, 36, 7, 7],
      [15.5, 4, 14, 14], [15.5, -17, 13, 15]
    ];
    addGrassFields(W, [{
      x: 0, z: -10, w: 180, d: 164, tufts: 1, heightAt: W.groundHeightAt,
      keepOut: (x, z) => Math.abs(x) < 8.15 || Math.abs(Math.abs(x) - 29) < 2.2 ||
        (Math.abs(x - 11) < 4.2 && z > 29 && z < 42) ||
        buildingFootprints.some(([bx, bz, bw, bd]) => Math.abs(x - bx) < bw / 2 + 0.65 && Math.abs(z - bz) < bd / 2 + 0.65)
    }], { tufts: 2200, seed: 892744, palette: [0x4c573f, 0x62694b, 0x414f3b, 0x707654] });

    // map
    W.mapRect(0, -8, 8.2, 102, '#2b2f33', 'Main Street');
    W.mapRect(0, 36, 34, 13, '#262b2a', 'South Entrance');
    W.mapRect(0, -55.5, 34, 16, '#252725', 'Mine Head');
    W.mapRect(15, -17, 13, 15, '#3a3627', '');
    W.mapRect(15.5, 4, 14, 14, '#2b3d40', '');
    W.mapRect(15, 22, 13, 12, '#33402f', '');
    W.mapRect(-15, 4, 8, 6.5, '#3a2c25', '');
    W.mapRect(-15, -5, 8, 7, '#3a2c3a', '');
    W.mapRect(-15, -14, 7.5, 6, '#2b2c28', '');
    W.mapRect(16.5, 36, 7, 7, '#3b3629', '');
    W.setMapBounds(-100, 100, -96, 76);
    return { spawn: { ...this.spawn } };
  },

  sync(W, game) {
    const on = !!game.state.flags.town_power;
    for (const l of W._townLights || []) {
      l.light.intensity = on ? l.on : l.dim;
      if (l.em) l.em.emissiveIntensity = on ? 2.7 : 0.15;
    }
  },

  onSolve(puzzleId, game, W) {
    if (puzzleId === 'p_mine_lift') { W.unlockDoor('mine_lift_gate', true); game.audio.sfx('elevator', { volume: 0.65 }); }
    else if (puzzleId === 'p_substation_breaker') {
      game.audio.sfx('generator', { volume: 0.6 });
      game.ui.notify('POWER RESTORED', 'The street lamps of Blackridge flicker back to life.');
    } else if (puzzleId === 'p_church_crypt') game.audio.sfx('stinger', { volume: 0.35, rate: 0.65 });
    else if (puzzleId === 'p_motel_room9') game.audio.sfx('door_open', { volume: 0.5 });
  }
};
