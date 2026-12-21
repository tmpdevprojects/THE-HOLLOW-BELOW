import * as THREE from 'three';

// Procedural prop library. Everything is assembled from primitives and merged
// into the area's static batches for draw-call efficiency.
export class Props {
  constructor(w) { this.w = w; this.c = {}; }

  _local(x, z, rotY) {
    // helper returning a placement function for local coordinates relative to (x,z,rotY)
    const c = Math.cos(rotY), s = Math.sin(rotY);
    return (lx, lz) => ({ x: x + lx * c + lz * s, z: z - lx * s + lz * c });
  }

  _batchGeo(geom, matName, opts = {}) {
    const w = this.w; const mat = w.mat(matName, opts.matOpts);
    if (opts.rotX) geom.rotateX(opts.rotX); if (opts.rotZ) geom.rotateZ(opts.rotZ); if (opts.rotY) geom.rotateY(opts.rotY);
    geom.translate(opts.x || 0, opts.y || 0, opts.z || 0);
    w._batched(mat, geom);
  }

  crate(x, z, s = 0.7, rotY = 0, mat = 'wood', y0 = 0, collider = true) {
    this.w.addBox(x, y0, z, s, s, s, mat, { rotY, tile: 1.0, collider });
    // corner braces
    this.w.addBox(x, y0 + s - 0.06, z, s + 0.04, 0.06, s + 0.04, 'wood', { rotY, tile: 0.8 });
  }
  crateStack(x, z, rotY = 0, seed = 0) {
    this.crate(x, z, 0.85, rotY, 'wood');
    this.crate(x + 0.35, z + 0.2, 0.6, rotY + 0.4, 'wood', 0.0);
    this.crate(x - 0.1, z + 0.05, 0.55, rotY - 0.3, 'wood', 0.85, false);
    if (seed % 2 === 0) this.crate(x + 1.0, z - 0.3, 0.7, rotY + 0.2, 'wood');
  }
  barrel(x, z, mat = 'rust', rot = 0) {
    this.w.addCyl(x, 0, z, 0.31, 0.33, 0.95, mat, { collider: true, segments: 12, tile: 1.2 });
    this.w.addCyl(x, 0.28, z, 0.335, 0.335, 0.04, 'metal', { segments: 12, tile: 0.8 });
    this.w.addCyl(x, 0.62, z, 0.335, 0.335, 0.04, 'metal', { segments: 12, tile: 0.8 });
  }
  shelf(x, z, w = 1.8, d = 0.5, rotY = 0, h = 2.0, opts = {}) {
    const ww = this.w; const L = this._local(x, z, rotY);
    const frame = opts.mat || 'metal';
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const p = L(sx * (w / 2 - 0.03), sz * (d / 2 - 0.03));
      ww.addBox(p.x, 0, p.z, 0.05, h, 0.05, frame, { rotY, tile: 0.8 });
    }
    const levels = [0.08, 0.55, 1.05, 1.55, h - 0.03];
    for (const ly of levels) {
      const p = L(0, 0);
      ww.addBox(p.x, ly, p.z, w, 0.04, d, opts.shelfMat || 'wood', { rotY, tile: 1.0 });
    }
    if (opts.items !== false) {
      for (let i = 0; i < (opts.count ?? 7); i++) {
        const sx = (Math.sin(i * 12.9898 + x) * 0.5 + 0.5 - 0.5) * (w - 0.4);
        const lz = (Math.sin(i * 7.233 + z) * 0.5) * (d - 0.25);
        const ly = levels[1 + (i % 3)];
        const p = L(sx, lz);
        const cw = 0.12 + ((i * 37) % 10) / 70, ch = 0.16 + ((i * 17) % 10) / 60;
        ww.addBox(p.x, ly + 0.04, p.z, cw, ch, 0.16, i % 3 === 0 ? 'paper' : (i % 3 === 1 ? 'metal' : 'wood'), { rotY: rotY + (i % 2 ? 0.15 : -0.1), tile: 0.7 });
      }
    }
    ww.addPhysBox(x, 0, z, w, h, d, { rotY, tag: 'furniture' });
  }
  desk(x, z, w = 1.6, d = 0.75, rotY = 0, opts = {}) {
    const ww = this.w; const L = this._local(x, z, rotY);
    const top = opts.mat || 'wood';
    ww.addBox(x, 0.74, z, w, 0.06, d, top, { rotY, tile: 1.2 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const p = L(sx * (w / 2 - 0.08), sz * (d / 2 - 0.08));
      ww.addBox(p.x, 0, p.z, 0.07, 0.74, 0.07, 'metal', { rotY, tile: 0.8 });
    }
    // drawer pedestal
    const pd = L(w / 2 - 0.3, 0);
    ww.addBox(pd.x, 0.08, pd.z, 0.5, 0.62, d - 0.12, top, { rotY, tile: 1.0 });
    ww.addBox(pd.x, 0.28, pd.z, 0.46, 0.02, d - 0.1, 'metal', { rotY, tile: 0.7 });
    ww.addBox(pd.x, 0.46, pd.z, 0.46, 0.02, d - 0.1, 'metal', { rotY, tile: 0.7 });
    ww.addPhysBox(x, 0, z, w, 0.82, d, { rotY, tag: 'furniture' });
    if (opts.papers !== false) {
      for (let i = 0; i < (opts.paperCount ?? 4); i++) {
        const p = L(-w / 3 + (i % 3) * 0.32, (i % 2 ? 0.1 : -0.06));
        ww.addBox(p.x, 0.805 + i * 0.004, p.z, 0.28, 0.012, 0.2, 'paper', { rotY: rotY + 0.3 * i, tile: 0.6 });
      }
    }
  }
  table(x, z, w = 1.8, d = 0.9, rotY = 0, h = 0.77, mat = 'wood', opts = {}) {
    const ww = this.w; const L = this._local(x, z, rotY);
    ww.addBox(x, h - 0.06, z, w, 0.06, d, mat, { rotY, tile: 1.2 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const p = L(sx * (w / 2 - 0.08), sz * (d / 2 - 0.08));
      ww.addBox(p.x, 0, p.z, 0.08, h - 0.06, 0.08, mat, { rotY, tile: 1.0 });
    }
    ww.addPhysBox(x, 0, z, w, h, d, { rotY, tag: 'furniture' });
  }
  chair(x, z, rotY = 0, mat = 'wood', metal = false) {
    const ww = this.w; const L = this._local(x, z, rotY);
    ww.addBox(x, 0.44, z, 0.44, 0.05, 0.44, mat, { rotY, tile: 0.9 });
    const p = L(0, -0.2);
    ww.addBox(p.x, 0.49, p.z, 0.44, 0.48, 0.05, mat, { rotY, tile: 0.9 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const lp = L(sx * 0.18, sz * 0.18);
      ww.addBox(lp.x, 0, lp.z, 0.04, 0.44, 0.04, metal ? 'metal' : mat, { rotY, tile: 0.7 });
    }
  }
  bed(x, z, rotY = 0, opts = {}) {
    const ww = this.w; const L = this._local(x, z, rotY);
    const w = opts.w || 1.0, len = opts.len || 2.05;
    ww.addBox(x, 0.18, z, w, 0.24, len, opts.frame || 'wood', { rotY, tile: 1.2 });
    ww.addBox(x, 0.42, z, w - 0.1, 0.2, len - 0.1, opts.sheet || 'fabric', { rotY, tile: 1.1, matOpts: { color: opts.sheetColor || 0x9a968a } });
    const hp = L(0, -len / 2 + 0.28);
    ww.addBox(hp.x, 0.6, hp.z, w - 0.28, 0.1, 0.38, 'paper', { rotY, tile: 0.8, matOpts: { color: 0xbdb8a8 } });
    const bp = L(0, 0.45);
    ww.addBox(bp.x, 0.60, bp.z, w - 0.04, 0.06, len * 0.5, 'fabric', { rotY, tile: 1.2, matOpts: { color: opts.blanket || 0x4a4438 } });
    const hb = L(0, -len / 2);
    ww.addBox(hb.x, 0.18, hb.z, w, 0.75, 0.08, opts.frame || 'wood', { rotY, tile: 1.0 });
    ww.addPhysBox(x, 0, z, w, 0.65, len, { rotY, tag: 'furniture' });
  }
  gurney(x, z, rotY = 0, opts = {}) {
    const ww = this.w; const L = this._local(x, z, rotY);
    ww.addBox(x, 0.68, z, 0.72, 0.06, 1.9, 'metal', { rotY, tile: 0.9 });
    ww.addBox(x, 0.74, z, 0.66, 0.12, 1.8, opts.cover || 'fabric', { rotY, tile: 1.0, matOpts: { color: opts.coverColor || 0xa5a59a } });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const p = L(sx * 0.3, sz * 0.75);
      ww.addBox(p.x, 0.1, p.z, 0.04, 0.58, 0.04, 'metal', { rotY, tile: 0.7 });
      ww.addCyl(p.x, 0, p.z, 0.07, 0.07, 0.05, 'simple:#0c0d0d', { rotX: Math.PI / 2, rotY, tile: 0.5 });
    }
    ww.addPhysBox(x, 0, z, 0.72, 0.85, 1.9, { rotY, tag: 'furniture' });
  }
  cabinet(x, z, w = 1.2, h = 0.9, d = 0.5, rotY = 0, mat = 'metal') {
    this.w.addBox(x, 0, z, w, h, d, mat, { rotY, tile: 1.1, collider: true, tag: 'furniture' });
    const L = this._local(x, z, rotY);
    for (const sx of [-1, 1]) {
      const p = L(sx * w * 0.25, d / 2 + 0.01);
      this.w.addBox(p.x, h * 0.1, p.z, w * 0.44, h * 0.8, 0.02, 'metal', { rotY, tile: 0.9, matOpts: { color: 0x8b9092 } });
      const hp = L(sx * w * 0.08, d / 2 + 0.03);
      this.w.addBox(hp.x, h * 0.48, hp.z, 0.03, 0.14, 0.03, 'metal', { rotY, tile: 0.5 });
    }
  }
  tallCabinet(x, z, rotY = 0, opts = {}) {
    const w = opts.w || 0.9, h = opts.h || 1.95, d = opts.d || 0.5;
    this.w.addBox(x, 0, z, w, h, d, opts.mat || 'metal', { rotY, tile: 1.2, collider: true, tag: 'furniture' });
    const L = this._local(x, z, rotY);
    const p = L(0, d / 2 + 0.015);
    this.w.addBox(p.x, 0.08, p.z, w - 0.1, h - 0.16, 0.025, 'metal', { rotY, tile: 1.0, matOpts: { color: opts.doorColor || 0x7b8285 } });
    const hp = L(w * 0.32, d / 2 + 0.045);
    this.w.addBox(hp.x, h * 0.48, hp.z, 0.035, 0.18, 0.035, 'metal', { rotY, tile: 0.5 });
  }
  lockers(x, z, count = 4, rotY = 0, opts = {}) {
    const L = this._local(x, z, rotY);
    const cw = 0.48, h = 1.95, d = 0.55;
    const total = count * cw;
    for (let i = 0; i < count; i++) {
      const lx = -total / 2 + cw / 2 + i * cw;
      const p = L(lx, 0);
      this.w.addBox(p.x, 0, p.z, cw - 0.02, h, d, opts.mat || 'metal', { rotY, tile: 1.2, matOpts: { color: opts.color || 0x667078 } });
      const dp = L(lx, d / 2 + 0.012);
      for (let v = 0; v < 3; v++) this.w.addBox(dp.x, 1.45 + v * 0.06, dp.z, cw - 0.16, 0.025, 0.03, 'simple:#0b0d0d', { rotY, tile: 0.5 });
      const hp = L(lx + cw * 0.3, d / 2 + 0.04);
      this.w.addBox(hp.x, 0.95, hp.z, 0.03, 0.14, 0.03, 'metal', { rotY, tile: 0.5 });
    }
    this.w.addPhysBox(x, 0, z, total, h, d, { rotY, tag: 'furniture' });
  }
  fridge(x, z, rotY = 0, opts = {}) {
    const w = opts.w || 0.85, h = opts.h || 1.9, d = opts.d || 0.75;
    this.w.addBox(x, 0, z, w, h, d, 'metal', { rotY, tile: 1.4, matOpts: { color: opts.color || 0xb9bdbd }, collider: true, tag: 'furniture' });
    const L = this._local(x, z, rotY);
    const p = L(0, d / 2 + 0.02);
    this.w.addBox(p.x, h * 0.52, p.z, w - 0.08, h * 0.44, 0.03, 'metal', { rotY, tile: 1.2, matOpts: { color: 0xcfd3d3 } });
    this.w.addBox(p.x, 0.08, p.z, w - 0.08, h * 0.42, 0.03, 'metal', { rotY, tile: 1.2, matOpts: { color: 0xc4c8c8 } });
    const hp = L(-w / 2 + 0.12, d / 2 + 0.06);
    this.w.addBox(hp.x, h * 0.55, hp.z, 0.035, 0.5, 0.04, 'metal', { rotY, tile: 0.5 });
  }
  counter(x, z, w = 2.4, d = 0.7, h = 0.98, rotY = 0, mat = 'wood') {
    this.w.addBox(x, 0, z, w, h - 0.05, d, mat, { rotY, tile: 1.2, collider: true, tag: 'furniture' });
    this.w.addBox(x, h - 0.05, z, w + 0.06, 0.05, d + 0.06, 'concrete', { rotY, tile: 1.0, matOpts: { color: 0x8d8d84 } });
  }
  terminal(x, y, z, rotY = 0, screenColor = 0x59c08a, w = 0.46) {
    const ww = this.w; const L = this._local(x, z, rotY);
    // monitor housing
    ww.addBox(x, y, z, 0.56, 0.4, 0.08, 'metal', { rotY, tile: 0.6, matOpts: { color: 0x25292a } });
    // stand
    const base = L(0, 0.05);
    ww.addBox(base.x, y - 0.12, base.z, 0.24, 0.12, 0.2, 'metal', { rotY, tile: 0.5 });
    // screen (interactive mesh)
    const screenMat = ww.simple(screenColor, { emissive: screenColor, emissiveIntensity: 1.6, roughness: 0.25 });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.3), screenMat);
    const sp = L(0, 0.045);
    screen.position.set(sp.x, y + 0.2, sp.z);
    screen.rotation.y = rotY;
    ww.group.add(screen);
    // keyboard
    const kb = L(0, 0.28);
    ww.addBox(kb.x, y - 0.21, kb.z, 0.55, 0.04, 0.18, 'metal', { rotY, tile: 0.5, matOpts: { color: 0x2c3031 } });
    return screen;
  }
  pipes(x, z, len, rotY = 0, heights = [2.35, 2.52], mat = 'metal', r = 0.075) {
    const L = this._local(x, z, rotY);
    for (let i = 0; i < heights.length; i++) {
      const y = heights[i];
      this.w.addCyl(x, y, z, r, r, len, mat, { rotZ: Math.PI / 2, rotY, segments: 8, tile: 1.4 });
      for (const t of [-len * 0.3, len * 0.3]) {
        const p = L(t, 0);
        this.w.addBox(p.x, y - 0.09, p.z, 0.06, 0.18, 0.24, 'metal', { rotY, tile: 0.5 });
      }
    }
  }
  verticalPipe(x, z, h, y0 = 0, mat = 'metal', r = 0.07) {
    this.w.addCyl(x, y0, z, r, r, h, mat, { segments: 8, tile: 1.4 });
  }
  car(x, z, rotY = 0, color = 0x4a1d1a, opts = {}) {
    const ww = this.w; const L = this._local(x, z, rotY);
    if (opts.modelOnly) {
      ww.addPhysBox(x, 0, z, 1.9, 1.45, 4.2, { rotY, tag: 'furniture' });
      return { x, z, rotY, color };
    }
    const bodyMat = ww.simple(color, { roughness: 0.35, metalness: 0.55, envMapIntensity: 0.8 });
    const dark = ww.simple(0x0d1012, { roughness: 0.2, metalness: 0.5 });
    const add = (lx, ly, lz, bw, bh, bd, mat, opt = {}) => {
      const p = L(lx, lz);
      ww.addBox(p.x, ly, p.z, bw, bh, bd, mat, { rotY, tile: 1.0, ...opt });
    };
    add(0, 0.38, 0, 1.78, 0.55, 4.15, bodyMat);
    add(0, 0.93, -0.2, 1.6, 0.5, 2.1, bodyMat);
    add(0, 1.05, 0.87, 1.5, 0.34, 0.04, dark);
    add(0, 1.05, -1.27, 1.5, 0.34, 0.04, dark);
    for (const sx of [-1, 1]) {
      add(sx * 0.81, 1.05, -0.2, 0.03, 0.34, 1.9, dark);
      for (const sz of [-1.3, 1.3]) add(sx * 0.85, 0.05, sz, 0.24, 0.62, 0.62, 'simple:#0b0b0b');
      add(sx * 0.62, 0.74, 2.06, 0.28, 0.16, 0.06, ww.simple(opts.lightColor || 0xc9c0a0, { emissive: opts.lightsOn ? (opts.lightColor || 0xffe2a8) : 0x1a1810, emissiveIntensity: opts.lightsOn ? 2.2 : 0.2 }));
      add(sx * 0.62, 0.74, -2.08, 0.28, 0.16, 0.06, ww.simple(0x641b15, { emissive: 0x160403, emissiveIntensity: 0.4 }));
    }
    add(0, 0.24, 2.1, 1.86, 0.16, 0.14, 'metal');
    add(0, 0.24, -2.1, 1.86, 0.16, 0.14, 'metal');
    ww.addPhysBox(x, 0, z, 1.9, 1.45, 4.2, { rotY, tag: 'furniture' });
    if (opts.lightsOn) {
      for (const sx of [-0.62, 0.62]) {
        const p = L(sx, 2.35);
        ww.addPointLight(p.x, 0.75, p.z, opts.lightColor || 0xffe2a8, 9, 12, { flicker: false });
      }
    }
  }
  weatheredFacade(cfg) {
    const W = this.w;
    const eastFacing = cfg.x < 0;
    const faceX = cfg.x + (eastFacing ? cfg.w / 2 + 0.11 : -cfg.w / 2 - 0.11);
    const frameMat = W.simple(0x322f28, { roughness: 0.92 });
    const glassMat = W.simple(0x17201f, { roughness: 0.23, metalness: 0.22, envMapIntensity: 0.32 });
    const sillMat = W.simple(0x7d7868, { roughness: 1 });
    W.addBox(cfg.x, cfg.h + 0.1, cfg.z, cfg.w + 0.42, 0.2, cfg.d + 0.42, 'roof', { tile: 2.8, matOpts: { color: 0x55524a, roughness: 0.96 } });
    for (const end of [-1, 1]) {
      const z = cfg.z + end * (cfg.d / 2 - 0.17);
      W.addBox(faceX, 0, z, 0.18, 0.42, 0.34, 'concrete_dark', { tile: 0.8, matOpts: { color: 0x444643 } });
      W.addBox(faceX, 0.38, z, 0.1, Math.max(1.7, cfg.h - 0.65), 0.09, 'rust', { tile: 1.3, matOpts: { color: 0x514a40 } });
    }
    const count = Math.max(2, Math.min(5, Math.floor(cfg.d / 3.2)));
    const frontSide = eastFacing ? 'e' : 'w';
    const frontDoor = cfg.doors?.find(d => d.side === frontSide);
    const doorOffset = frontDoor ? (frontDoor.offset || 0) : null;
    for (let i = 0; i < count; i++) {
      const z = cfg.z - cfg.d / 2 + (i + 0.5) * cfg.d / count;
      if (doorOffset !== null && Math.abs(z - (cfg.z + doorOffset)) < 1.35) continue;
      const winW = Math.min(1.18, cfg.d / count * 0.62), y = Math.min(2.42, cfg.h - 0.75), winH = Math.min(1.08, cfg.h - 1.05);
      W.addBox(faceX, y, z, 0.055, winH, winW, glassMat, { tile: 0.9 });
      for (const dz of [-winW / 2 - 0.055, winW / 2 + 0.055]) W.addBox(faceX + (eastFacing ? 0.025 : -0.025), y, z + dz, 0.095, winH + 0.12, 0.11, frameMat, { tile: 0.8 });
      for (const yy of [y - winH / 2 - 0.055, y + winH / 2 + 0.055]) W.addBox(faceX + (eastFacing ? 0.025 : -0.025), yy, z, 0.095, 0.11, winW + 0.2, sillMat, { tile: 0.8 });
      if ((i + Math.round(cfg.x * 3)) % 2 === 0) W.addBox(faceX + (eastFacing ? 0.025 : -0.025), y, z, 0.055, winH * 0.86, 0.055, frameMat, { tile: 0.6 });
      if (i % 3 === 1) {
        W.addBox(faceX + (eastFacing ? 0.06 : -0.06), y, z, 0.065, winH * 0.67, 0.052, 'wood', { rotX: 0.62, tile: 0.7, matOpts: { color: 0x574736 } });
        W.addBox(faceX + (eastFacing ? 0.06 : -0.06), y - 0.1, z, 0.065, winH * 0.55, 0.046, 'wood', { rotX: -0.7, tile: 0.7, matOpts: { color: 0x574736 } });
      }
    }
    W.addBox(faceX, cfg.h + 0.22, cfg.z, 0.1, 0.1, cfg.d + 0.55, 'metal', { tile: 1.8, matOpts: { color: 0x4a4c49, roughness: 0.8, metalness: 0.35 } });
    const pipeZ = cfg.z + (eastFacing ? 1 : -1) * (cfg.d / 2 - 0.42);
    W.addCyl(faceX + (eastFacing ? 0.14 : -0.14), 0, pipeZ, 0.045, 0.045, cfg.h + 0.08, 'rust', { segments: 8, tile: 1.3 });
    for (let i = 0; i < 5; i++) {
      const z = cfg.z - cfg.d * 0.42 + i * cfg.d * 0.205;
      W.addBox(faceX + (eastFacing ? 0.07 : -0.07), 2.55 + (i % 2) * 0.1, z, 0.045, 0.38 + (i % 3) * 0.1, 0.035, 'concrete_dark', { tile: 0.7, matOpts: { color: 0x4d514b } });
    }
  }

  streetlight(x, z, rotY = 0, opts = {}) {
    const ww = this.w; const L = this._local(x, z, rotY);
    ww.addCyl(x, 0, z, 0.09, 0.13, 6.2, 'metal', { collider: true, segments: 8, tile: 1.5 });
    const arm = L(0, 1.0);
    ww.addBox(arm.x, 6.05, arm.z, 0.1, 0.1, 2.0, 'metal', { rotY, tile: 0.8 });
    const lp = L(0, 1.9);
    ww.addBox(lp.x, 5.95, lp.z, 0.34, 0.12, 0.55, 'metal', { rotY, tile: 0.6, matOpts: { color: 0x2d3132 } });
    if (opts.lit) {
      const em = ww.simple(opts.color || 0xffcf8f, { emissive: opts.color || 0xffcf8f, emissiveIntensity: 2.4 });
      ww.addBox(lp.x, 5.9, lp.z, 0.24, 0.03, 0.42, em, { rotY, tile: 0.4 });
      ww.addPointLight(lp.x, 5.6, lp.z, opts.color || 0xffcf8f, opts.intensity ?? 26, 19, { flicker: opts.flicker, mode: opts.mode, speed: opts.speed, phase: opts.phase });
    }
  }
  hangingLamp(x, z, y = 2.8, opts = {}) {
    const ww = this.w;
    const color = opts.color ?? 0xffe3b8;
    // fixture housing
    ww.addBox(x, y + 0.06, z, opts.w ?? 1.1, 0.07, opts.d ?? 0.24, 'metal', { tile: 0.6, matOpts: { color: 0x4a5050 } });
    const emMat = ww.simple(color, { emissive: color, emissiveIntensity: opts.baseEmissive ?? 2.2, roughness: 0.4 }).clone();
    ww.addBox(x, y - 0.01, z, (opts.w ?? 1.1) - 0.12, 0.05, (opts.d ?? 0.24) - 0.06, emMat, { tile: 0.5 });
    const entry = ww.addPointLight(x, y - 0.12, z, color, opts.intensity ?? 14, opts.distance ?? 12, { flicker: !!opts.flicker, mode: opts.mode, speed: opts.speed, phase: opts.phase, fixtureMat: opts.flicker ? emMat : null, fixtureBase: opts.baseEmissive ?? 2.2, shadow: opts.shadow });
    return entry;
  }
  wallLamp(x, y, z, rotY = 0, opts = {}) {
    const ww = this.w;
    const color = opts.color ?? 0xffb46a;
    const L = this._local(x, z, rotY);
    ww.addBox(x, y - 0.12, z, 0.22, 0.3, 0.1, 'metal', { rotY, tile: 0.5, matOpts: { color: 0x2d3030 } });
    const emMat = ww.simple(color, { emissive: color, emissiveIntensity: 2.0 }).clone();
    const p = L(0, 0.06);
    ww.addBox(p.x, y - 0.05, p.z, 0.14, 0.16, 0.04, emMat, { rotY, tile: 0.4 });
    const lp = L(0, 0.4);
    ww.addPointLight(lp.x, y, lp.z, color, opts.intensity ?? 8, opts.distance ?? 9, { flicker: !!opts.flicker, mode: opts.mode, speed: opts.speed, fixtureMat: opts.flicker ? emMat : null, fixtureBase: 2.0 });
  }
  tree(x, z, s = 1, kind = 0, opts = {}) {
    const ww = this.w;
    const h = (6.5 + (kind % 3) * 1.3) * s;
    // trunk (tapered cylinder)
    ww.addCyl(x, 0, z, 0.14 * s, 0.28 * s, h * 0.78, 'bark', { segments: 7, tile: 1.2 });
    // conifer tiers
    const leafMat = opts.mat || 'bark';
    const tiers = 4;
    for (let i = 0; i < tiers; i++) {
      const r = (1.9 - i * 0.36) * s, th = (2.6 - i * 0.25) * s;
      const g = new THREE.ConeGeometry(r, th, 8, 1, false);
      const mat = ww.mats.get(i % 2 ? 'bark' : 'bark', { color: 0x22331f, roughness: 0.95, repeat: [1, 1], envMapIntensity: 0.05 });
      // use a cached foliage material instead of bark texture
      const tone = Math.abs(Math.floor(Number(kind) + x * 0.71 + z * 0.13)) % 4;
      const fol = this._foliageMat(tone);
      g.rotateY((i * 1.3 + x) % 6.28);
      g.translate(x, h * 0.34 + i * (h * 0.145), z);
      ww._batched(fol, g);
    }
    if (opts.collider !== false) {
      const rr = 0.36 * s;
      ww.colliders.push(new AABBsimple(x - rr, x + rr, z - rr, z + rr));
    }
  }
  _foliageMat(variant = 0) {
    if (!this._foliageMats) this._foliageMats = [0x283d2b, 0x31482f, 0x3a5135, 0x425a3b].map(color => this.w.mats.simple(color, { roughness: 0.95, envMapIntensity: 0.04 }));
    return this._foliageMats[((Math.floor(variant) % this._foliageMats.length) + this._foliageMats.length) % this._foliageMats.length];
  }
  bush(x, z, s = 1) {
    const ww = this.w;
    for (let i = 0; i < 3; i++) {
      const g = new THREE.IcosahedronGeometry(0.55 * s * (0.7 + i * 0.12), 1);
      g.scale(1.2, 0.8, 1.1);
      g.translate(x + (i - 1) * 0.3 * s, 0.35 * s + i * 0.05, z + (i % 2) * 0.25 * s);
      ww._batched(this._foliageMat(), g);
    }
  }
  rocks(x, z, s = 1, n = 3) {
    const ww = this.w;
    for (let i = 0; i < n; i++) {
      const g = new THREE.DodecahedronGeometry((0.45 + (i % 2) * 0.25) * s, 0);
      g.scale(1, 0.7, 1.1);
      g.rotateY(i * 1.7 + x);
      g.translate(x + (i - 1) * 0.55 * s, 0.24 * s, z + (i % 2 ? 0.3 : -0.25) * s);
      ww._batched(ww.mats.get('rock', { roughness: 0.9 }), g);
    }
    if (s > 0.8) ww.addPhysBox(x, 0, z, 1.6 * s, 0.9 * s, 1.3 * s, { tag: 'rock' });
  }
  signPost(x, z, rotY, text, opts = {}) {
    const ww = this.w; const L = this._local(x, z, rotY);
    const h = opts.h ?? 2.3;
    ww.addBox(x, 0, z, 0.1, h, 0.1, 'wood', { rotY, tile: 0.8, collider: true, tag: 'post' });
    const w = opts.w ?? 1.8, bh = opts.boardH ?? 0.55;
    const p = L(0, 0.08);
    ww.addBox(p.x, h - bh - 0.15, p.z, w, bh, 0.07, 'wood', { rotY, tile: 1.0, matOpts: { color: 0x6a5b46 } });
    const lp = L(0, 0.13);
    ww.addLabel(text, lp.x, h - bh / 2 - 0.15, lp.z, w * 0.92, bh * 0.9, rotY, { bg: false, size: opts.size ?? 44, w: 512, h: 160, color: opts.color || '#d8cdb2' });
  }
  pew(x, z, rotY = 0, w = 2.2) {
    const ww = this.w; const L = this._local(x, z, rotY);
    ww.addBox(x, 0.42, z, w, 0.08, 0.5, 'wood', { rotY, tile: 1.2 });
    const bp = L(0, -0.24);
    ww.addBox(bp.x, 0.5, bp.z, w, 0.62, 0.07, 'wood', { rotY, tile: 1.2 });
    for (const sx of [-1, 1]) { const p = L(sx * (w / 2 - 0.08), 0); ww.addBox(p.x, 0, p.z, 0.1, 0.9, 0.5, 'wood', { rotY, tile: 1.0 }); }
    ww.addPhysBox(x, 0, z, w, 0.9, 0.5, { rotY, tag: 'furniture' });
  }
  altar(x, z, rotY = 0) {
    const ww = this.w;
    ww.addBox(x, 0, z, 2.4, 1.0, 0.9, 'concrete', { rotY, tile: 1.0, matOpts: { color: 0x9a968c }, collider: true, tag: 'furniture' });
    ww.addBox(x, 1.0, z, 2.6, 0.08, 1.05, 'concrete', { rotY, tile: 1.0, matOpts: { color: 0xb5b0a2 } });
  }
  serverRack(x, z, rotY = 0, opts = {}) {
    const ww = this.w; const L = this._local(x, z, rotY);
    const w = 0.72, h = 2.05, d = 0.85;
    ww.addBox(x, 0, z, w, h, d, 'metal', { rotY, tile: 1.2, matOpts: { color: 0x2a2e30 }, collider: true, tag: 'furniture' });
    const front = L(0, d / 2 + 0.015);
    for (let i = 0; i < 11; i++) {
      const y = 0.22 + i * 0.155;
      ww.addBox(front.x, y, front.z, w - 0.12, 0.09, 0.02, 'metal', { rotY, tile: 0.5, matOpts: { color: 0x3a4043 } });
      const colors = [0x48d17c, 0xffb148, 0x4aa3df];
      for (let k = 0; k < 3; k++) {
        const lp = L(-0.2 + k * 0.08, d / 2 + 0.035);
        const c = ((i * 3 + k + (opts.seed || 0)) % 5 === 0) ? colors[1] : colors[0];
        ww.addBox(lp.x, y + 0.025, lp.z, 0.025, 0.025, 0.02, ww.simple(c, { emissive: c, emissiveIntensity: 2.2 }), { rotY, tile: 0.3 });
      }
    }
  }
  generator(x, z, rotY = 0, opts = {}) {
    const ww = this.w;
    ww.addBox(x, 0, z, 1.6, 1.25, 0.95, 'rust', { rotY, tile: 1.2, collider: true, tag: 'machinery' });
    const L = this._local(x, z, rotY);
    const p = L(0, 0.5);
    ww.addBox(p.x, 1.25, p.z, 1.7, 0.08, 1.0, 'metal', { rotY, tile: 0.8 });
    ww.addCyl(x, 1.3, z, 0.12, 0.12, 0.8, 'metal', { segments: 8, tile: 0.8 });
    ww.addCyl(x, 2.05, z, 0.22, 0.22, 0.12, 'metal', { segments: 10, tile: 0.8 });
    for (let i = 0; i < 5; i++) {
      const lp = L(-0.5 + i * 0.25, 0.52);
      ww.addBox(lp.x, 0.95, lp.z, 0.12, 0.25, 0.03, 'simple:#101313', { rotY, tile: 0.4 });
      const c = i < 2 ? 0xffa84a : 0x65d68c;
      ww.addBox(lp.x, 1.02, lp.z + 0.02, 0.04, 0.04, 0.03, ww.simple(c, { emissive: c, emissiveIntensity: 2 }), { rotY, tile: 0.3 });
    }
  }
  tent(x, z, rotY = 0) {
    const ww = this.w;
    // triangular prism using cylinder with 3 sides
    const g = new THREE.CylinderGeometry(1.35, 1.35, 2.4, 3, 1, false);
    g.rotateZ(Math.PI / 2); g.rotateY(rotY + Math.PI / 6); g.translate(x, 0.68, z);
    ww._batched(ww.mats.get('fabric', { color: 0x6a5c46, repeat: [2, 2] }), g);
    const L = this._local(x, z, rotY);
    const door = L(0, -1.21);
    ww.addBox(door.x, 0, door.z, 0.9, 1.05, 0.05, 'simple:#1a1610', { rotY, tile: 0.5 });
    ww.addPhysBox(x, 0, z, 2.2, 1.4, 2.4, { rotY, tag: 'tent' });
  }
  campfire(x, z, lit = false) {
    const ww = this.w;
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2;
      ww.addBox(x + Math.cos(a) * 0.48, 0, z + Math.sin(a) * 0.48, 0.2, 0.14, 0.18, 'rock', { rotY: a, tile: 0.6 });
    }
    for (let i = 0; i < 4; i++) {
      ww.addCyl(x + (i - 1.5) * 0.05, 0.05, z, 0.06, 0.07, 0.75, 'bark', { rotZ: Math.PI / 2 - 0.25 + i * 0.15, rotY: i * 0.8, segments: 6, tile: 0.7 });
    }
    if (lit) {
      const em = ww.simple(0xff7a2a, { emissive: 0xff7a2a, emissiveIntensity: 2.5 });
      ww.addBox(x, 0.1, z, 0.22, 0.3, 0.22, em, { rotY: 0.5, tile: 0.4 });
      ww.addPointLight(x, 0.6, z, 0xff8a3a, 7, 8, { flicker: true, mode: 'buzz', amount: 0.25, speed: 11 });
    }
  }
  bench(x, z, rotY = 0) {
    const ww = this.w; const L = this._local(x, z, rotY);
    ww.addBox(x, 0.42, z, 1.8, 0.06, 0.45, 'wood', { rotY, tile: 1.1 });
    const p = L(0, -0.22);
    ww.addBox(p.x, 0.5, p.z, 1.8, 0.4, 0.06, 'wood', { rotY, tile: 1.1 });
    for (const sx of [-1, 1]) { const lp = L(sx * 0.75, 0); ww.addBox(lp.x, 0, lp.z, 0.08, 0.42, 0.45, 'metal', { rotY, tile: 0.7 }); }
  }
  sandbags(x, z, rotY = 0, n = 3) {
    const L = this._local(x, z, rotY);
    for (let i = 0; i < n; i++) {
      const p = L((i - (n - 1) / 2) * 0.65, 0);
      this.w.addBox(p.x, 0, p.z, 0.62, 0.32, 0.4, 'fabric', { rotY: rotY + 0.05 * i, tile: 0.7, matOpts: { color: 0x71664e }, collider: true, tag: 'cover' });
    }
  }
  dumpster(x, z, rotY = 0) {
    this.w.addBox(x, 0, z, 2.0, 1.2, 1.1, 'rust', { rotY, tile: 1.2, matOpts: { color: 0x4f6653 }, collider: true, tag: 'furniture' });
    this.w.addBox(x, 1.2, z, 2.08, 0.08, 1.18, 'metal', { rotY, tile: 1.0, matOpts: { color: 0x45564a } });
  }
  fence(x, z, len, rotY = 0, opts = {}) {
    const L = this._local(x, z, rotY);
    const posts = Math.max(2, Math.round(len / 2));
    for (let i = 0; i < posts; i++) {
      const p = L(-len / 2 + i * len / (posts - 1), 0);
      this.w.addBox(p.x, 0, p.z, 0.1, 1.25, 0.1, 'wood', { rotY, tile: 0.8 });
    }
    for (const y of [0.45, 0.95]) {
      const p = L(0, 0);
      this.w.addBox(p.x, y, p.z, len, 0.09, 0.05, 'wood', { rotY, tile: 1.1 });
    }
    if (opts.collider) this.w.addPhysBox(x, 0, z, len, 1.2, 0.2, { rotY, tag: 'fence' });
  }
  medicalBed(x, z, rotY = 0) {
    const ww = this.w; const L = this._local(x, z, rotY);
    ww.addBox(x, 0.5, z, 0.95, 0.1, 2.0, 'metal', { rotY, tile: 0.9, matOpts: { color: 0x858e8d } });
    ww.addBox(x, 0.6, z, 0.85, 0.16, 1.9, 'fabric', { rotY, tile: 1.0, matOpts: { color: 0xa9b2a8 } });
    const hp = L(0, -0.75);
    ww.addBox(hp.x, 0.72, hp.z, 0.62, 0.08, 0.34, 'paper', { rotY, tile: 0.7, matOpts: { color: 0xc9c9bc } });
    for (const sx of [-1, 1]) for (const sz of [-0.95, 0.95]) {
      const p = L(sx * 0.44, sz);
      ww.addBox(p.x, 0, p.z, 0.05, 0.5, 0.05, 'metal', { rotY, tile: 0.6 });
      const rp = L(sx * 0.5, sz);
      ww.addBox(rp.x, 0.7, rp.z, 0.04, 0.3, 0.7, 'metal', { rotY, tile: 0.6 });
    }
    ww.addPhysBox(x, 0, z, 0.98, 0.78, 2.0, { rotY, tag: 'furniture' });
  }
  scannerBed(x, z, rotY = 0) {
    const ww = this.w; const L = this._local(x, z, rotY);
    ww.addBox(x, 0, z, 1.7, 0.45, 2.3, 'metal', { rotY, tile: 1.2, matOpts: { color: 0x394144 }, collider: true, tag: 'machinery' });
    ww.addBox(x, 0.45, z, 0.9, 0.18, 2.0, 'fabric', { rotY, tile: 1.0, matOpts: { color: 0x8a9698 } });
    // overhead arch
    const p1 = L(-0.85, -0.4), p2 = L(0.85, -0.4), p3 = L(0, -0.4);
    ww.addBox(p1.x, 0.45, p1.z, 0.16, 1.8, 0.35, 'metal', { rotY, tile: 1.0, matOpts: { color: 0x4d5659 } });
    ww.addBox(p2.x, 0.45, p2.z, 0.16, 1.8, 0.35, 'metal', { rotY, tile: 1.0, matOpts: { color: 0x4d5659 } });
    ww.addBox(p3.x, 2.15, p3.z, 1.9, 0.22, 0.42, 'metal', { rotY, tile: 1.0, matOpts: { color: 0x525c5f } });
    const em = ww.simple(0x57c6d8, { emissive: 0x57c6d8, emissiveIntensity: 2.0 });
    const lp = L(0, -0.18);
    ww.addBox(lp.x, 2.15, lp.z, 1.3, 0.04, 0.08, em, { rotY, tile: 0.4 });
  }
}

class AABBsimple {
  constructor(minX, maxX, minZ, maxZ) {
    this.minX = minX; this.maxX = maxX; this.minZ = minZ; this.maxZ = maxZ; this.minY = 0; this.maxY = 4; this.active = true; this.door = false; this.tag = 'tree'; this.noAI = false;
  }
  intersectsCircle(x, z, r) { const cx = Math.max(this.minX, Math.min(x, this.maxX)), cz = Math.max(this.minZ, Math.min(z, this.maxZ)); return (x - cx) ** 2 + (z - cz) ** 2 < r * r; }
}
