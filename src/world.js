import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { AABB, clamp } from './util.js';
import { NavGrid } from './nav.js';
import { Props } from './props.js';

let glowTexCache = null;
function glowTexture() {
  if (glowTexCache) return glowTexCache;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,225,160,0.9)');
  g.addColorStop(0.35, 'rgba(255,200,120,0.35)');
  g.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  glowTexCache = new THREE.CanvasTexture(c);
  return glowTexCache;
}

function normalizeGeometry(g) {
  for (const name of Object.keys(g.attributes)) {
    if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
  }
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) {
    const n = g.attributes.position.count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  }
  if (!g.index) {
    const n = g.attributes.position.count;
    const idx = n > 65535 ? new Uint32Array(n) : new Uint16Array(n);
    for (let i = 0; i < n; i++) idx[i] = i;
    g.setIndex(new THREE.BufferAttribute(idx, 1));
  }
  g.morphAttributes = {};
  g.clearGroups();
  return g;
}

function adjustBoxUV(geom, w, h, d, tile) {
  const uv = geom.attributes.uv;
  const spans = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    const [su, sv] = spans[f];
    for (let i = 0; i < 4; i++) {
      const idx = f * 4 + i;
      uv.setXY(idx, uv.getX(idx) * su / tile, uv.getY(idx) * sv / tile);
    }
  }
  uv.needsUpdate = true;
}

function rotateExtents(w, d, rotY) {
  const c = Math.abs(Math.cos(rotY)), s = Math.abs(Math.sin(rotY));
  if (c > 0.999) return [w, d];
  if (c < 0.001) return [d, w];
  return [w * c + d * s, w * s + d * c];
}

export class World {
  constructor(game, areaId, mats) {
    this.game = game; this.areaId = areaId; this.mats = mats;
    this.group = new THREE.Group(); this.group.name = 'world-' + areaId;
    this.batches = new Map();
    this.colliders = [];
    this.interactMeshes = [];
    this.interactables = new Map();
    this.doors = new Map();
    this.pickups = new Map();
    this.hideSpots = new Map();
    this.zones = [];
    this.lights = [];
    this.flickers = [];
    this.updaters = [];
    this.walkRects = [];
    this.noAIRects = [];
    this.spawns = {};
    this.ambientLoops = [];
    this.mapInfo = { shapes: [], labels: [], bounds: null };
    this.env = { sky: 0x050708, fog: 0x050708, fogDensity: 0.03, ambience: null, music: null };
    this.navCell = 0.5;
    this.labelMats = new Map();
    this.props = new Props(this);
    this.mapRect = (x, z, w, d, color, label) => this.mapInfo.shapes.push({ x, z, w, d, color, label });
    this.mapLabel = (x, z, text) => this.mapInfo.labels.push({ x, z, text });
  }

  // ------------------------------------------------------------------ materials
  mat(name, opts) { return typeof name === 'string' ? this.mats.get(name, opts) : name; }
  simple(color, opts) { return this.mats.simple(color, opts); }

  // ------------------------------------------------------------------ static batched geometry
  _batched(mat, geom) {
    let arr = this.batches.get(mat);
    if (!arr) { arr = []; this.batches.set(mat, arr); }
    arr.push(geom);
  }

  addBox(x, y, z, w, h, d, matName, opts = {}) {
    const mat = this.mat(matName, opts.matOpts);
    const geom = new THREE.BoxGeometry(w, h, d);
    adjustBoxUV(geom, w, h, d, opts.tile ?? 2.2);
    const rotY = opts.rotY || 0;
    if (opts.rotX) geom.rotateX(opts.rotX);
    if (opts.rotZ) geom.rotateZ(opts.rotZ);
    if (rotY) geom.rotateY(rotY);
    geom.translate(x, y + h / 2, z);
    this._batched(mat, geom);
    if (opts.collider) {
      const [ew, ed] = rotateExtents(w, d, rotY);
      const pad = typeof opts.collider === 'object' ? (opts.collider.pad || 0) : 0;
      const c = new AABB(x - ew / 2 - pad, x + ew / 2 + pad, z - ed / 2 - pad, z + ed / 2 + pad, y, y + h,
        { tag: opts.tag || null, noAI: opts.noAI || false });
      this.colliders.push(c);
    }
    return this;
  }

  addPhysBox(x, y, z, w, h, d, opts = {}) {
    const pad = opts.pad || 0;
    const [ew, ed] = rotateExtents(w, d, opts.rotY || 0);
    const c = new AABB(x - ew / 2 - pad, x + ew / 2 + pad, z - ed / 2 - pad, z + ed / 2 + pad, y, y + h, { tag: opts.tag || null, noAI: opts.noAI || false, door: !!opts.door, id: opts.id || null });
    this.colliders.push(c);
    return c;
  }

  addCyl(x, y, z, rTop, rBot, h, matName, opts = {}) {
    const mat = this.mat(matName, opts.matOpts);
    const geom = new THREE.CylinderGeometry(rTop, rBot, h, opts.segments || 10, 1, !!opts.open);
    const tile = opts.tile ?? 1.5;
    const uv = geom.attributes.uv;
    const circ = Math.PI * (rTop + rBot);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * circ / tile, uv.getY(i) * h / tile);
    uv.needsUpdate = true;
    if (opts.rotX) geom.rotateX(opts.rotX);
    if (opts.rotZ) geom.rotateZ(opts.rotZ);
    if (opts.rotY) geom.rotateY(opts.rotY);
    geom.translate(x, y + (opts.rotX || opts.rotZ ? 0 : h / 2), z);
    this._batched(mat, geom);
    if (opts.collider) {
      const r = Math.max(rTop, rBot);
      this.colliders.push(new AABB(x - r, x + r, z - r, z + r, y, y + (opts.rotX || opts.rotZ ? r * 2 : h), { tag: opts.tag || null, noAI: !!opts.noAI }));
    }
    return this;
  }

  addMeshBox(x, y, z, w, h, d, matName, opts = {}) {
    const mat = this.mat(matName, opts.matOpts);
    const geom = new THREE.BoxGeometry(w, h, d);
    adjustBoxUV(geom, w, h, d, opts.tile ?? 1.5);
    const m = new THREE.Mesh(geom, mat);
    m.position.set(x, y + h / 2, z);
    if (opts.rotY) m.rotation.y = opts.rotY;
    if (opts.rotX) m.rotation.x = opts.rotX;
    if (opts.rotZ) m.rotation.z = opts.rotZ;
    m.castShadow = opts.cast !== false; m.receiveShadow = true;
    this.group.add(m);
    if (opts.collider) this.addPhysBox(x, y, z, w, h, d, { rotY: opts.rotY, tag: opts.tag, noAI: opts.noAI });
    return m;
  }

  addMesh(geom, matName, opts = {}) {
    const mat = this.mat(matName, opts.matOpts);
    const m = new THREE.Mesh(geom, mat);
    if (opts.pos) m.position.set(opts.pos[0], opts.pos[1], opts.pos[2]);
    if (opts.rot) m.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
    m.castShadow = opts.cast !== false; m.receiveShadow = true;
    this.group.add(m);
    return m;
  }

  // ------------------------------------------------------------------ labels / decals
  addLabel(text, x, y, z, w, h, rotY = 0, opts = {}) {
    const src = this.mats.label(text, opts);
    let m = this.labelMats.get(src.uuid);
    if (!m) {
      m = new THREE.MeshBasicMaterial({ map: src.map, transparent: true, toneMapped: false, color: opts.tint || 0xb8b2a2, depthWrite: false });
      this.labelMats.set(src.uuid, m);
    }
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    mesh.position.set(x, y, z); mesh.rotation.y = rotY;
    mesh.renderOrder = 2;
    this.group.add(mesh);
    return mesh;
  }

  addDecal(name, x, z, w, d, rotY = 0, y = 0.018, opts = {}) {
    const mat = this.mats.get(name, { transparent: true, opacity: opts.opacity ?? 0.9, depthWrite: false, roughness: 0.7 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    mesh.rotation.x = -Math.PI / 2; mesh.rotation.z = rotY;
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true; mesh.renderOrder = 1;
    this.group.add(mesh);
    return mesh;
  }

  addPuddle(x, z, rx, rz, rotY = 0) {
    const mat = this.mats.get('asphalt', { roughness: 0.06, metalness: 0.85, color: 0x5f6a72, envMapIntensity: 1.2, repeat: [1, 1] });
    const g = new THREE.CircleGeometry(1, 18);
    const m = new THREE.Mesh(g, mat);
    m.scale.set(rx, rz, 1);
    m.rotation.x = -Math.PI / 2; m.rotation.z = rotY;
    m.position.set(x, 0.022, z);
    m.receiveShadow = true;
    this.group.add(m);
    return m;
  }

  // ------------------------------------------------------------------ lights
  addPointLight(x, y, z, color = 0xffcf8f, intensity = 14, distance = 12, opts = {}) {
    const light = new THREE.PointLight(color, intensity, distance, opts.decay ?? 2);
    light.position.set(x, y, z);
    if (opts.shadow) {
      light.castShadow = true;
      light.shadow.mapSize.set(opts.shadowSize || 512, opts.shadowSize || 512);
      light.shadow.bias = -0.002;
      light.shadow.camera.near = 0.2; light.shadow.camera.far = distance;
    }
    this.group.add(light);
    this.lights.push(light);
    const entry = { light, base: intensity, x, y, z };
    if (opts.flicker) {
      this.flickers.push({
        light, base: intensity, phase: opts.phase ?? Math.random() * 10, speed: opts.speed ?? 9,
        amount: opts.amount ?? 0.55, mode: opts.mode || 'buzz', fixtureMat: opts.fixtureMat || null, fixtureBase: opts.fixtureBase ?? 1.6,
        dead: 0
      });
    }
    return entry;
  }

  addHemi(sky = 0x5a6f86, ground = 0x1b1d1a, intensity = 0.35) {
    const h = new THREE.HemisphereLight(sky, ground, intensity);
    this.group.add(h);
    this.hemi = h;
    return h;
  }

  addMoon(color = 0x9db7d6, intensity = 0.55, shadow = true, dir = [-0.4, -1, -0.3]) {
    const d = new THREE.DirectionalLight(color, intensity);
    d.position.set(-dir[0] * 40, -dir[1] * 40, -dir[2] * 40);
    d.target.position.set(0, 0, 0);
    if (shadow) {
      d.castShadow = true;
      d.shadow.mapSize.set(2048, 2048);
      const s = this.env.sunExtent || 45;
      d.shadow.camera.left = -s; d.shadow.camera.right = s; d.shadow.camera.top = s; d.shadow.camera.bottom = -s;
      d.shadow.camera.near = 1; d.shadow.camera.far = 120;
      d.shadow.bias = -0.0006;
    }
    this.group.add(d); this.group.add(d.target);
    this.moon = d;
    return d;
  }

  flickerFixture(mat, base) { return mat; }
  hangingLamp(...args) { return this.props.hangingLamp(...args); }
  wallLamp(...args) { return this.props.wallLamp(...args); }


  // ------------------------------------------------------------------ walls / rooms
  _wall(side, x, z, w, d, h, y0, t, mat, opts, gaps) {
    // builds wall along side with gaps [{offset,width}]
    const wallOpts = { collider: true, tile: opts.wallTile ?? 2.4, matOpts: opts.wallMatOpts, tag: 'wall' };
    let start, end, fixed, horizontal;
    if (side === 'n' || side === 's') {
      horizontal = true; fixed = side === 'n' ? z - d / 2 : z + d / 2;
      start = x - w / 2; end = x + w / 2;
    } else {
      horizontal = false; fixed = side === 'w' ? x - w / 2 : x + w / 2;
      start = z - d / 2; end = z + d / 2;
    }
    const segs = [];
    let cursor = start;
    const sorted = [...gaps].sort((a, b) => a.pos - b.pos);
    for (const g of sorted) {
      const g0 = g.pos - g.width / 2, g1 = g.pos + g.width / 2;
      if (g0 > cursor + 0.01) segs.push([cursor, g0]);
      cursor = Math.max(cursor, g1);
      // header above door
      if (h > 2.18) {
        if (horizontal) this.addBox(g.pos, y0 + 2.16, fixed, g.width, h - 2.16, t, mat, { tile: wallOpts.tile, collider: true, colliderY: y0 + 2.16, tag: 'wall' });
        else this.addBox(fixed, y0 + 2.16, g.pos, t, h - 2.16, g.width, mat, { tile: wallOpts.tile, collider: true, tag: 'wall' });
      }
    }
    if (cursor < end - 0.01) segs.push([cursor, end]);
    for (const [a, b] of segs) {
      const len = b - a, mid = (a + b) / 2;
      if (horizontal) this.addBox(mid, y0, fixed, len, h, t, mat, { tile: wallOpts.tile, collider: true, tag: 'wall' });
      else this.addBox(fixed, y0, mid, t, h, len, mat, { tile: wallOpts.tile, collider: true, tag: 'wall' });
    }
  }

  room(cfg) {
    const { x, z, w, d, h = 3.1 } = cfg;
    const y0 = cfg.y0 ?? 0;
    const t = cfg.wallThickness ?? 0.24;
    const floorMat = cfg.floor || 'wood_floor';
    const wallMat = cfg.wall || 'drywall';
    const ceilMat = cfg.ceil || 'ceiling';
    this.addBox(x, y0 - 0.14, z, w + 0.04, 0.14, d + 0.04, floorMat, { tile: cfg.floorTile ?? 2.2, matOpts: cfg.floorMatOpts });
    if (!cfg.noCeil) this.addBox(x, y0 + h, z, w + t, 0.12, d + t, ceilMat, { tile: cfg.ceilTile ?? 2.4 });
    const doors = cfg.doors || [];
    const gapsBySide = { n: [], s: [], w: [], e: [] };
    for (const dc of doors) {
      let offset = dc.offset || 0;
      let pos, side = dc.side;
      if (side === 'n' || side === 's') pos = x + offset; else pos = z + offset;
      gapsBySide[side].push({ pos, width: dc.width ?? 1.6 });
    }
    for (const side of ['n', 's', 'w', 'e']) {
      if (cfg.openSides && cfg.openSides.includes(side)) continue;
      this._wall(side, x, z, w, d, h, y0, t, wallMat, cfg, gapsBySide[side]);
    }
    // create doors
    for (const dc of doors) {
      const side = dc.side; const width = dc.width ?? 1.6;
      const offset = dc.offset || 0;
      let dx, dz, orient, swing;
      if (side === 'n') { dx = x + offset; dz = z - d / 2; orient = 'x'; swing = 1; }
      else if (side === 's') { dx = x + offset; dz = z + d / 2; orient = 'x'; swing = -1; }
      else if (side === 'w') { dx = x - w / 2; dz = z + offset; orient = 'z'; swing = 1; }
      else { dx = x + w / 2; dz = z + offset; orient = 'z'; swing = -1; }
      this.addDoor({ ...dc, x: dx, z: dz, width, orient, swing: dc.swing ?? swing, y0 });
    }
    // door frames around gaps (cosmetic)
    for (const dc of doors) {
      const side = dc.side, width = dc.width ?? 1.6, offset = dc.offset || 0;
      let cx, cz, orient;
      if (side === 'n' || side === 's') { cx = x + offset; cz = side === 'n' ? z - d / 2 : z + d / 2; orient = 'x'; }
      else { cz = z + offset; cx = side === 'w' ? x - w / 2 : x + w / 2; orient = 'z'; }
      const frameMat = this.simple(0x1a1b1a, { roughness: 0.6, metalness: 0.4 });
      if (orient === 'x') {
        this.addBox(cx - width / 2 - 0.05, y0, cz, 0.1, 2.2, t + 0.06, frameMat, { tile: 1 });
        this.addBox(cx + width / 2 + 0.05, y0, cz, 0.1, 2.2, t + 0.06, frameMat, { tile: 1 });
        this.addBox(cx, y0 + 2.16, cz, width + 0.2, 0.1, t + 0.06, frameMat, { tile: 1 });
      } else {
        this.addBox(cx, y0, cz - width / 2 - 0.05, t + 0.06, 2.2, 0.1, frameMat, { tile: 1 });
        this.addBox(cx, y0, cz + width / 2 + 0.05, t + 0.06, 2.2, 0.1, frameMat, { tile: 1 });
        this.addBox(cx, y0 + 2.16, cz, t + 0.06, 0.1, width + 0.2, frameMat, { tile: 1 });
      }
    }
    if (cfg.walk !== false) this.walkRects.push({ x, z, w: w - 0.15, d: d - 0.15 });
    this.mapRect(x, z, w, d, cfg.mapColor || '#2c3230', cfg.name || '');
    if (cfg.name) this.mapLabel(x, z, cfg.name);
    return { x, z, w, d, h, y0 };
  }

  corridor(cfg) {
    const { x1, z1, x2, z2, width = 2.2, h = 2.8 } = cfg;
    const y0 = cfg.y0 ?? 0; const t = cfg.wallThickness ?? 0.24;
    const floorMat = cfg.floor || 'concrete_dark'; const wallMat = cfg.wall || 'concrete_dark'; const ceilMat = cfg.ceil || 'ceiling';
    const horizontal = Math.abs(x2 - x1) >= Math.abs(z2 - z1);
    const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    const len = horizontal ? Math.abs(x2 - x1) : Math.abs(z2 - z1);
    if (horizontal) {
      this.addBox(cx, y0 - 0.14, cz, len + width, 0.14, width, floorMat, { tile: cfg.floorTile ?? 2.0 });
      if (!cfg.noCeil) this.addBox(cx, y0 + h, cz, len + width, 0.12, width + t * 2, ceilMat, { tile: 2.0 });
      if (cfg.walls !== false) {
        for (const s of [-1, 1]) {
          if (cfg.sides && cfg.sides[horizontal ? (s < 0 ? 'n' : 's') : (s < 0 ? 'w' : 'e')] === 'open') continue;
          this.addBox(cx, y0, cz + s * (width / 2 + t / 2), len + width, h, t, wallMat, { tile: cfg.wallTile ?? 2.2, collider: true, tag: 'wall' });
        }
      }
      this.walkRects.push({ x: cx, z: cz, w: len + width * 0.8, d: width - 0.1 });
    } else {
      this.addBox(cx, y0 - 0.14, cz, width, 0.14, len + width, floorMat, { tile: cfg.floorTile ?? 2.0 });
      if (!cfg.noCeil) this.addBox(cx, y0 + h, cz, width + t * 2, 0.12, len + width, ceilMat, { tile: 2.0 });
      if (cfg.walls !== false) {
        for (const s of [-1, 1]) {
          this.addBox(cx + s * (width / 2 + t / 2), y0, cz, t, h, len + width, wallMat, { tile: cfg.wallTile ?? 2.2, collider: true, tag: 'wall' });
        }
      }
      this.walkRects.push({ x: cx, z: cz, w: width - 0.1, d: len + width * 0.8 });
    }
    this.mapRect(cx, cz, horizontal ? len + width : width, horizontal ? width : len + width, cfg.mapColor || '#1f2323', cfg.name || '');
    return { x: cx, z: cz };
  }

  // ------------------------------------------------------------------ doors
  addDoor(cfg) {
    const { id, x, z, width = 1.6, orient = 'x', height = 2.1 } = cfg;
    const y0 = cfg.y0 ?? 0;
    const kind = cfg.kind || 'wood';
    const panelMat = kind === 'metal' || kind === 'blue' || kind === 'glass'
      ? this.simple(kind === 'blue' ? 0x25435e : kind === 'glass' ? 0x6e8288 : 0x4d5356, { roughness: kind === 'glass' ? 0.15 : 0.55, metalness: kind === 'glass' ? 0.2 : 0.75, transparent: kind === 'glass', opacity: 0.55 })
      : this.mats.get('wood', { roughness: 0.8, repeat: [1, 1] });
    const pivot = new THREE.Group();
    let hingeX, hingeZ, panelOffset;
    if (orient === 'x') { hingeX = x - width / 2 + 0.03; hingeZ = z; panelOffset = width / 2 - 0.03; }
    else { hingeX = x; hingeZ = z - width / 2 + 0.03; panelOffset = width / 2 - 0.03; }
    pivot.position.set(hingeX, y0, hingeZ);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(orient === 'x' ? width - 0.08 : 0.07, height, orient === 'x' ? 0.07 : width - 0.08), panelMat);
    panel.castShadow = true; panel.receiveShadow = true;
    if (orient === 'x') panel.position.set(panelOffset, height / 2, 0); else panel.position.set(0, height / 2, panelOffset);
    pivot.add(panel);
    // handle
    const handleMat = this.simple(0xb59a63, { roughness: 0.3, metalness: 0.9 });
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.12), handleMat);
    if (orient === 'x') handle.position.set(width - 0.28, 1.05, orient === 'x' ? 0.07 : 0); else handle.position.set(0.07, 1.05, width - 0.28);
    pivot.add(handle);
    // small window on some doors
    if (cfg.window || kind === 'blue' || kind === 'glass') {
      const win = new THREE.Mesh(new THREE.BoxGeometry(orient === 'x' ? 0.36 : 0.09, 0.5, orient === 'x' ? 0.09 : 0.36), this.simple(0x0b1418, { roughness: 0.15, metalness: 0.5 }));
      if (orient === 'x') win.position.set(panelOffset, 1.55, 0); else win.position.set(0, 1.55, panelOffset);
      pivot.add(win);
    }
    this.group.add(pivot);
    const colW = orient === 'x' ? width - 0.08 : 0.22, colD = orient === 'x' ? 0.22 : width - 0.08;
    const collider = new AABB(x - colW / 2, x + colW / 2, z - colD / 2, z + colD / 2, y0, y0 + height, { door: true, id });
    this.colliders.push(collider);
    const savedOpen = this.game?.state?.doors?.[id];
    const open = savedOpen !== undefined ? !!savedOpen : !!cfg.open;
    const d = {
      id, x, z, width, orient, y0, kind, pivot, panel, collider, open, angle: 0,
      targetAngle: 0, swing: cfg.swing ?? 1, locked: !!cfg.locked, puzzle: cfg.puzzle || null,
      requiresItem: cfg.requiresItem || null, requiresFlag: cfg.requiresFlag || null,
      lockedText: cfg.lockedText || 'It’s locked.', name: cfg.name || null, opening: false
    };
    const closedAngle = 0;
    const openAngle = (-d.swing) * (orient === 'x' ? 1 : 1) * 1.62 * (orient === 'x' ? 1 : 1);
    // orient 'x': negative rotation swings toward +Z; swing=+1 means open toward +Z.
    d.openAngle = orient === 'x' ? -d.swing * 1.56 : d.swing * 1.56;
    d.angle = open ? d.openAngle : 0; d.targetAngle = d.angle;
    pivot.rotation.y = d.angle;
    collider.active = !open;
    panel.userData.interact = { type: 'door', id };
    this.interactMeshes.push(panel);
    this.doors.set(id, d);
    return d;
  }

  setDoorOpen(id, open, opts = {}) {
    const d = this.doors.get(id);
    if (!d) return;
    if (d.open === open && !opts.force) { return; }
    d.open = open;
    d.targetAngle = open ? d.openAngle : 0;
    d.collider.active = !open;
    if (opts.instant) { d.angle = d.targetAngle; d.pivot.rotation.y = d.angle; }
    if (this.game && !opts.noSave) this.game.state.doors[id] = open;
    if (!opts.silent && this.game?.audio) {
      if (open) this.game.audio.play3D('door_open', { x: d.x, y: 1.2, z: d.z }, { volume: 0.55, refDistance: 2, maxDistance: 22 });
      else this.game.audio.play3D('door_close', { x: d.x, y: 1.2, z: d.z }, { volume: 0.6, refDistance: 2, maxDistance: 22 });
    }
  }
  unlockDoor(id, open = true) {
    const d = this.doors.get(id); if (!d) return;
    d.locked = false; d.puzzle = null; d.requiresItem = null; d.requiresFlag = null;
    if (open) this.setDoorOpen(id, true, { force: true });
  }

  // ------------------------------------------------------------------ pickups & interactables
  addPickup(cfg) {
    const { id, kind, ref, count = 1, x, y, z, rotY = 0 } = cfg;
    const group = new THREE.Group(); group.position.set(x, y, z); group.rotation.y = rotY;
    let mesh, prompt;
    if (kind === 'doc') {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.24), this.simple(0xd8cdb4, { roughness: 0.9, emissive: 0x3a3524, emissiveIntensity: 0.35 }));
      prompt = cfg.prompt || 'Read document';
    } else if (kind === 'recording') {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.17), this.simple(0x22211f, { roughness: 0.6, metalness: 0.3 }));
      const lab = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.003, 0.09), this.simple(0xc7b07a, { roughness: 0.8, emissive: 0x40361f, emissiveIntensity: 0.4 }));
      lab.position.y = 0.033; group.add(lab);
      prompt = cfg.prompt || 'Take recording';
    } else if (kind === 'key') {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 0.13), this.simple(ref?.startsWith('keycard') ? 0xcfd6d6 : 0xc2a35f, { roughness: 0.35, metalness: 0.65, emissive: 0x2b2414, emissiveIntensity: 0.3 }));
      prompt = cfg.prompt || 'Take item';
    } else {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.18), this.simple(cfg.color || 0x8d8062, { roughness: 0.5, metalness: 0.4, emissive: cfg.emissive || 0x241d10, emissiveIntensity: 0.5 }));
      prompt = cfg.prompt || 'Pick up';
    }
    mesh.castShadow = true; mesh.receiveShadow = true;
    group.add(mesh);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 }));
    sprite.scale.set(0.8, 0.8, 0.8); sprite.position.y = 0.12; group.add(sprite);
    mesh.userData.interact = { type: 'pickup', id };
    this.group.add(group);
    const entry = { id, kind, ref, count, x, y, z, group, mesh, sprite, prompt, taken: false };
    mesh.userData.pickupEntry = entry;
    this.interactMeshes.push(mesh);
    this.pickups.set(id, entry);
    if (this.game?.state?.pickups?.[id]) this.setPickupTaken(id, true);
    return entry;
  }
  setPickupTaken(id, taken) {
    const p = this.pickups.get(id); if (!p) return;
    p.taken = taken;
    p.group.visible = !taken;
    const i = this.interactMeshes.indexOf(p.mesh);
    if (taken && i >= 0) this.interactMeshes.splice(i, 1);
    if (!taken && i < 0) this.interactMeshes.push(p.mesh);
  }

  addInteract(cfg) {
    // cfg: id, x,y,z (y center), w,h,d, mat, matOpts, rotY, prompt (string|fn), onInteract, condition, collider, mesh
    let mesh = cfg.mesh;
    if (!mesh) {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(cfg.w || 0.5, cfg.h || 0.3, cfg.d || 0.3), this.mat(cfg.mat || 'metal', cfg.matOpts));
      mesh.position.set(cfg.x, cfg.y, cfg.z);
      if (cfg.rotY) mesh.rotation.y = cfg.rotY;
      mesh.castShadow = true; mesh.receiveShadow = true;
      this.group.add(mesh);
    }
    if (cfg.collider) this.addPhysBox(cfg.x, cfg.y - (cfg.h || 0.3) / 2, cfg.z, cfg.w || 0.5, cfg.h || 0.3, cfg.d || 0.3, { rotY: cfg.rotY || 0, tag: cfg.tag });
    mesh.userData.interact = { type: 'action', id: cfg.id };
    const entry = { id: cfg.id, mesh, prompt: cfg.prompt || 'Interact', onInteract: cfg.onInteract, condition: cfg.condition, type: cfg.type || 'action', puzzle: cfg.puzzle || null };
    this.interactables.set(cfg.id, entry);
    this.interactMeshes.push(mesh);
    return entry;
  }

  addPuzzleObject(cfg) {
    // puzzle object: {id, puzzle, x,y,z (center), w,h,d, mat, rotY, prompt, mesh}
    return this.addInteract({ ...cfg, type: 'puzzle', onInteract: null });
  }

  addHideSpot(cfg) {
    const { id, x, z, rotY = 0, kind = 'locker' } = cfg;
    const bodyMat = kind === 'wardrobe' ? this.mats.get('wood', { roughness: 0.8 }) : this.mats.get('metal', { roughness: 0.55, metalness: 0.6, color: 0x7d8588 });
    const w = 0.95, h = 2.05, d = 0.65;
    // body (back, sides, top, bottom) rotated around Y; build as group boxes in world by rotating offsets
    const cos = Math.cos(rotY), sin = Math.sin(rotY);
    const local = (lx, lz) => ({ x: x + lx * cos + lz * sin, z: z - lx * sin + lz * cos });
    const addLocal = (lx, ly, lz, bw, bh, bd, mat, opts = {}) => {
      const p = local(lx, lz);
      this.addBox(p.x, ly, p.z, bw, bh, bd, mat, { rotY, tile: 1.2, ...opts });
    };
    // sides & top (skip front +Z face)
    addLocal(-w / 2 + 0.03, 0, 0, 0.06, h, d, bodyMat, { collider: false });
    addLocal(w / 2 - 0.03, 0, 0, 0.06, h, d, bodyMat, { collider: false });
    addLocal(0, h - 0.06, 0, w, 0.06, d, bodyMat, { collider: false });
    addLocal(0, 0, 0, w, 0.08, d, bodyMat, { collider: false });
    addLocal(0, 0, -d / 2 + 0.03, w, h, 0.06, bodyMat, { collider: false });
    // physically block walking through
    this.addPhysBox(x, 0, z, w, h, d, { rotY, tag: 'furniture' });
    // door panel
    const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, h - 0.12, 0.05), this.simple(kind === 'wardrobe' ? 0x493726 : 0x5c6265, { roughness: 0.6, metalness: 0.55 }));
    const dp = local(0, d / 2 + 0.02);
    doorMesh.position.set(dp.x, h / 2, dp.z); doorMesh.rotation.y = rotY;
    doorMesh.castShadow = true; this.group.add(doorMesh);
    // slats/vents
    for (let i = 0; i < 4; i++) {
      const v = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, 0.025, 0.06), this.simple(0x0c0d0d, { roughness: 0.8 }));
      const vp = local(0, d / 2 + 0.055);
      v.position.set(vp.x, 1.45 + i * 0.07, vp.z); v.rotation.y = rotY; this.group.add(v);
    }
    doorMesh.userData.interact = { type: 'hide', id };
    this.interactMeshes.push(doorMesh);
    // front position for exiting
    const front = { x: x + Math.sin(rotY) * 1.05, z: z + Math.cos(rotY) * 1.05 };
    const spot = { id, x, z, rotY, kind, doorMesh, front, lookYaw: rotY, insideY: 1.32 };
    this.hideSpots.set(id, spot);
    return spot;
  }

  // ------------------------------------------------------------------ zones
  addZone(cfg) {
    // {id,x,z,w,d,onEnter,onExit,once=true,condition,emit=true}
    const z = { once: true, emit: true, ...cfg };
    this.zones.push(z);
    return z;
  }

  // ------------------------------------------------------------------ map
  setMapBounds(minX, maxX, minZ, maxZ) { this.mapInfo.bounds = { minX, maxX, minZ, maxZ }; }

  // ------------------------------------------------------------------ finalize
  finalize() {
    for (const [mat, geoms] of this.batches) {
      if (!geoms.length) continue;
      for (const g of geoms) normalizeGeometry(g);
      let merged;
      try { merged = mergeGeometries(geoms, false); } catch (e) { console.warn('merge failed', mat.name, e); merged = null; }
      if (merged) {
        const mesh = new THREE.Mesh(merged, mat);
        mesh.castShadow = !(mat.transparent);
        mesh.receiveShadow = true;
        mesh.frustumCulled = true;
        this.group.add(mesh);
      } else {
        for (const g of geoms) {
          const mesh = new THREE.Mesh(g, mat); mesh.castShadow = true; mesh.receiveShadow = true; this.group.add(mesh);
        }
      }
      for (const g of geoms) g.dispose?.();
    }
    this.batches.clear();
    // navigation grid
    try {
      this.nav = new NavGrid({ walkRects: this.walkRects, blockers: this.colliders, cell: this.navCell, noAIRects: this.noAIRects, margin: this.navMargin ?? 0.26 });
    } catch (e) { console.error('Nav build failed', e); this.nav = null; }
  }

  update(dt, time, game) {
    // door animation
    for (const d of this.doors.values()) {
      if (Math.abs(d.angle - d.targetAngle) > 0.002) {
        d.angle += (d.targetAngle - d.angle) * Math.min(1, dt * 6.5);
        if (Math.abs(d.angle - d.targetAngle) < 0.01) d.angle = d.targetAngle;
        d.pivot.rotation.y = d.angle;
      }
    }
    // flicker lights
    for (const f of this.flickers) {
      let k = 1;
      if (f.mode === 'pulse') k = 0.7 + 0.3 * Math.sin(time * f.speed + f.phase);
      else if (f.mode === 'dying') {
        const s = Math.sin(time * f.speed + f.phase) * Math.sin(time * f.speed * 0.37 + f.phase * 2);
        k = s > 0.1 ? 1 : (Math.sin(time * 57 + f.phase) > 0.6 ? 0.55 : 0.06);
      } else {
        k = 1 - f.amount * (0.5 + 0.5 * Math.sin(time * f.speed + f.phase)) * (Math.random() < 0.06 ? Math.random() * 1.8 : 0.35);
      }
      f.light.intensity = f.base * Math.max(0.02, k);
      if (f.fixtureMat) f.fixtureMat.emissiveIntensity = f.fixtureBase * Math.max(0.05, k);
    }
    // zones
    const p = game.player?.pos;
    if (p) {
      for (const z of this.zones) {
        const inside = Math.abs(p.x - z.x) <= z.w / 2 && Math.abs(p.z - z.z) <= z.d / 2;
        if (inside && !z._inside) {
          z._inside = true;
          if (z.condition && !z.condition(game)) continue;
          if (z.once && game.state.zones[z.id]) continue;
          if (z.once) game.state.zones[z.id] = true;
          if (z.emit !== false && z.id) game.emitEvent('zone:' + z.id);
          z.onEnter?.(game);
        } else if (!inside && z._inside) {
          z._inside = false;
          z.onExit?.(game);
        }
      }
    }
    for (const fn of this.updaters) fn(dt, time, game);
  }

  dispose() {
    this.group.traverse(o => {
      if (o.isMesh) { o.geometry?.dispose?.(); }
    });
    if (this.group.parent) this.group.parent.remove(this.group);
  }
}

// helper used by areas to create rooms with doors referencing common defaults
export function doorCfg(side, offset, id, extra = {}) {
  return { side, offset, id, width: 1.6, ...extra };
}
