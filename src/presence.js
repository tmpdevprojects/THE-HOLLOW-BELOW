import * as THREE from 'three';
import { clamp, wrapAngle, angleLerp, lineBlocked, resolveCollisions } from './util.js';

let _mat = null;
function presenceMat() {
  if (!_mat) _mat = new THREE.MeshStandardMaterial({
    color: 0x0a0d10, roughness: 0.82, metalness: 0.25, emissive: 0x0b141a, emissiveIntensity: 0.7
  });
  return _mat;
}

function buildFigure() {
  const mat = presenceMat();
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);
  rig.position.y = 0;
  rig.rotation.x = 0.08;
  const add = (parent, w, h, d, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
  };
  // torso — elongated, slightly tapered by stacked boxes
  const torso = new THREE.Group(); rig.add(torso);
  add(torso, 0.56, 0.5, 0.3, 0, 1.72, 0);
  add(torso, 0.48, 0.42, 0.26, 0, 1.36, 0.01);
  add(torso, 0.62, 0.16, 0.32, 0, 1.98, 0);
  add(torso, 0.36, 0.2, 0.22, 0, 2.1, 0.02);
  // neck & head
  const head = new THREE.Group(); head.position.set(0, 2.36, -0.02); rig.add(head);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.36, 0.3), mat); skull.position.y = 0.1; skull.castShadow = true; head.add(skull);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.24), mat); jaw.position.set(0, -0.08, 0.02); head.add(jaw);
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.05, 0.09), mat); brow.position.set(0, 0.2, -0.15); head.add(brow);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xcfe6ef, emissive: 0xbfe0ee, emissiveIntensity: 2.8, roughness: 0.3 });
  for (const sx of [-0.07, 0.07]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
    e.position.set(sx, 0.13, -0.155); head.add(e);
  }
  // arms — too long
  const mkArm = (sx) => {
    const g = new THREE.Group(); g.position.set(sx * 0.37, 2.0, 0); rig.add(g);
    add(g, 0.13, 0.6, 0.15, 0, -0.3, 0);
    add(g, 0.11, 0.55, 0.12, 0, -0.82, -0.02);
    const hand = add(g, 0.1, 0.26, 0.08, 0, -1.2, -0.03);
    add(g, 0.025, 0.22, 0.03, -0.04, -1.36, -0.03);
    add(g, 0.025, 0.24, 0.03, 0, -1.39, -0.03);
    add(g, 0.025, 0.2, 0.03, 0.045, -1.34, -0.03);
    return g;
  };
  const armL = mkArm(-1), armR = mkArm(1);
  armL.rotation.z = -0.06; armR.rotation.z = 0.06;
  // legs
  const mkLeg = (sx) => {
    const g = new THREE.Group(); g.position.set(sx * 0.16, 1.16, 0); rig.add(g);
    add(g, 0.17, 0.62, 0.2, 0, -0.31, 0);
    add(g, 0.14, 0.5, 0.16, 0, -0.84, 0.01);
    add(g, 0.16, 0.09, 0.32, 0, -1.1, -0.06);
    return g;
  };
  const legL = mkLeg(-1), legR = mkLeg(1);
  // faint aura particles
  const count = 26;
  const geo = new THREE.BufferGeometry();
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) { const a = Math.random() * 6.28, r = 0.35 + Math.random() * 0.5; arr[i * 3] = Math.cos(a) * r; arr[i * 3 + 1] = 0.2 + Math.random() * 2.2; arr[i * 3 + 2] = Math.sin(a) * r; }
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const aura = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x8aa4b4, size: 0.035, transparent: true, opacity: 0.3, depthWrite: false }));
  root.add(aura);
  return { root, rig, torso, head, armL, armR, legL, legR, aura, eyeMat };
}

export class Presence {
  constructor(game, world, cfg = {}) {
    this.game = game; this.world = world; this.cfg = cfg;
    this.nav = world.nav;
    this.parts = buildFigure();
    this.group = this.parts.root;
    this.group.visible = false;
    world.group.add(this.group);
    this.active = cfg.active !== false;
    this.state = 'patrol';
    this.detection = 0; this.x = 0; this.z = 0; this.yaw = 0;
    this.vx = 0; this.vz = 0;
    this.path = null; this.pathT = 0; this.target = null;
    this.patrolIdx = 0; this.waitT = 0; this.searchT = 0; this.coolT = 0;
    this.lostT = 0; this.hideFind = 0; this.attackCd = 0; this.attackAnim = 0;
    this.lastKnown = null; this.scanBase = 0; this.phase = 0; this.moveAmt = 0;
    this.stuckT = 0; this.whisperT = 6; this.hbT = 0; this.losNow = false;
    this.scriptT = 0; this.scriptLook = null; this.scriptCb = null; this.scriptFade = 0;
    this.retreat = null; this.searchCount = 0; this.loop = null; this.hideTime = 0;
    this._placeInitial();
  }

  get routes() { return this.cfg.routes || (this.cfg.patrol ? [this.cfg.patrol] : [[]]); }
  _route() { const r = this.routes; return r[this.patrolRoute ?? 0] || r[0] || []; }

  _placeInitial() {
    const st = this.cfg.start || this._route()[0] || { x: 0, z: 0 };
    const p = this.nav ? (this.nav.nearestWalkable(st.x, st.z, 16) || st) : st;
    this.x = p.x; this.z = p.z;
    this.patrolRoute = 0; this.patrolIdx = 0; this.waitT = 1.5;
    this.state = (this.cfg.startState) || 'patrol';
    this.scanBase = this.yaw;
    this.group.position.set(this.x, 0, this.z);
  }

  activate(x, z, state = 'patrol') {
    this.active = true;
    if (x !== undefined) { const p = this.nav?.nearestWalkable(x, z, 16) || { x, z }; this.x = p.x; this.z = p.z; }
    this.state = state; this.detection = 0; this.path = null; this.target = null;
  }
  deactivate() { this.active = false; this.group.visible = false; this._stopLoop(); }

  scripted(x, z, lookAt, dur, onEnd) {
    this.active = true; this.state = 'scripted';
    this.x = x; this.z = z;
    this.yaw = Math.atan2(-(lookAt.x - x), -(lookAt.z - z));
    this.scriptT = dur; this.scriptLook = lookAt; this.scriptCb = onEnd; this.scriptFade = 1;
    this.group.visible = true; this.detection = 0;
    this._stopLoop();
  }

  debugPlace(x, z, state = 'patrol') {
    this.x = x; this.z = z; this.state = state; this.path = null; this.detection = 0;
    this.group.position.set(x, 0, z);
  }

  hearNoise(pos, radius, type) {
    if (!this.active || this.state === 'scripted' || !this.nav) return;
    const d = Math.hypot(pos.x - this.x, pos.z - this.z);
    const mult = type === 'land' ? 1.15 : type === 'step' ? 1.0 : 0.6;
    if (d > radius * mult) return;
    if (this.state === 'chase') { this.lastKnown = { x: pos.x, z: pos.z }; return; }
    if (this.state === 'cooldown') return;
    this.target = { x: pos.x, z: pos.z };
    this.path = null; this.waitT = 0;
    if (this.state !== 'investigate') { this.state = 'investigate'; }
    this.detection = Math.max(this.detection, 0.32);
    this.scanBase = this.yaw;
  }

  _lineOfSight(px, pz) {
    if (!this.losNow) return false;
    return !lineBlocked(this.x, this.z, px, pz, this.world.colliders, 1.62);
  }

  _startChase() {
    if (this.state === 'chase') return;
    this.state = 'chase'; this.detection = 1; this.lostT = 0; this.hideFind = 0;
    const p = this.game.player.pos;
    this.lastKnown = { x: p.x, z: p.z };
    this.path = null; this.repathT = 0;
    this.game.audio.sfx('stinger', { volume: 0.75 });
    this.game.audio.sfx('presence', { volume: 0.55, rate: 0.8 });
    this.game.audio.setMusic('music_chase', 1.0);
    this.game.ui.notify('IT HAS SEEN YOU', 'Break line of sight. Sprint. Hide.', { warn: true, dur: 2.8 });
    this.game.ui.glitch(500);
    this.game.onChaseStart?.();
  }

  _loseChase() {
    this.state = 'search'; this.searchT = 8.5; this.searchCount = 0; this.path = null; this.target = this.lastKnown ? { ...this.lastKnown } : null;
    this.detection = 0.55; this.hideFind = 0;
    this.game.onChaseEnd?.();
    this.game.emitEvent('enemy:escaped');
    this.game.stats.escapes = (this.game.stats.escapes || 0) + 1;
    this.game.ui.notify('YOU LOST IT', 'It is still searching. Stay quiet.', { dur: 3.2 });
  }

  _perceive(dt) {
    const g = this.game, p = g.player;
    const diff = g.presenceTuning();
    if (!p) return false;
    const px = p.pos.x, pz = p.pos.z;
    const dx = px - this.x, dz = pz - this.z;
    const dist = Math.hypot(dx, dz) || 0.001;

    // hidden player logic
    if (p.hiding) {
      this.losNow = false;
      if (this.state === 'chase' || this.state === 'search') {
        if (dist < 2.0) {
          this.hideFind += dt;
          if (this.hideFind > 1.25) {
            p.exitHide(true);
            this._startChase();
            return true;
          }
        } else this.hideFind = Math.max(0, this.hideFind - dt * 0.5);
      }
      if (this.state === 'chase') {
        this.lostT += dt;
        if (this.lostT > 2.1 && dist > 2.2) { this._loseChase(); return false; }
      }
      if (this.state !== 'chase') this.detection = Math.max(0, this.detection - dt * 0.38);
      else if (dist > 2.4) { this.detection = Math.max(0.55, this.detection - dt * 0.12); }
      return false;
    }
    this.hideFind = 0;

    let range = (this.cfg.sight || 14) * diff.sight;
    if (p.flashOn) range *= 1.5;
    if (p.crouching) range *= 0.8;
    if (this.state === 'chase') range *= 1.4;
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    const dot = (dx * fx + dz * fz) / dist;
    const ang = Math.acos(clamp(dot, -1, 1));
    const inCone = dist < range && (ang < 1.0 || dist < 2.4);
    this.losNow = inCone;
    let los = false;
    if (inCone) los = !lineBlocked(this.x, this.z, px, pz, this.world.colliders, 1.62);
    this._sees = los;

    if (this.state === 'chase') {
      if (los) {
        this.detection = 1; this.lostT = 0;
        this.lastKnown = { x: px, z: pz };
        this.target = { x: px, z: pz };
      } else if (dist < 8 && !p.hiding) {
        // near-miss awareness
        this.lostT += dt * 0.55;
      } else {
        this.lostT += dt;
      }
      return los;
    }

    if (los) {
      const prox = 1 - clamp(dist / range, 0, 1) * 0.72;
      let gain = prox * 0.82 * diff.detect;
      if (ang > 1.0) gain *= 0.55;
      if (p.crouching) gain *= 0.62;
      if (!p.moving) gain *= 0.72;
      if (p.sprinting) gain *= 1.25;
      if (dist < 1.5) gain = Math.max(gain, 2.2);
      if (this.state === 'cooldown') gain *= 0.25;
      this.detection = clamp(this.detection + gain * dt, 0, 1);
      if (this.detection >= 1 && this.state !== 'cooldown' && this.attackCd <= 0) this._startChase();
      // seeing player while investigating/searching sets target
      if (this.state === 'investigate' || this.state === 'search') {
        if (this.detection > 0.4) { this.target = { x: px, z: pz }; this.path = null; }
      }
    } else {
      this.detection = Math.max(0, this.detection - dt * (this.state === 'cooldown' ? 0.3 : 0.24));
    }
    return los;
  }

  _pathStep(tx, tz, speed, dt) {
    const nav = this.nav;
    if (!nav) return;
    this.pathT -= dt;
    let goal = null;
    const directClear = nav.lineClear(this.x, this.z, tx, tz);
    if (directClear) { goal = { x: tx, z: tz }; this.path = null; }
    else {
      if (!this.path || this.pathT <= 0) {
        this.path = nav.findPath(this.x, this.z, tx, tz) || null;
        this.pathT = 0.6;
      }
      if (this.path && this.path.length) {
        while (this.path.length > 1 && Math.hypot(this.path[0].x - this.x, this.path[0].z - this.z) < 0.45) this.path.shift();
        goal = this.path[0];
      } else goal = { x: tx, z: tz };
    }
    const dx = goal.x - this.x, dz = goal.z - this.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.04) { this.vx *= 0.8; this.vz *= 0.8; return; }
    const dirx = dx / d, dirz = dz / d;
    const k = Math.min(1, dt * 7);
    this.vx += (dirx * speed - this.vx) * k;
    this.vz += (dirz * speed - this.vz) * k;
    const ox = this.x, oz = this.z;
    const pos = { x: this.x + this.vx * dt, z: this.z + this.vz * dt };
    // collide with world ignoring doors (the Presence passes through doors)
    for (let i = 0; i < 2; i++) {
      for (const c of this.world.colliders) {
        if (!c.active || c.door) continue;
        const cx2 = clamp(pos.x, c.minX, c.maxX), cz2 = clamp(pos.z, c.minZ, c.maxZ);
        const ddx = pos.x - cx2, ddz = pos.z - cz2;
        const dd = Math.hypot(ddx, ddz);
        if (dd < 0.3) {
          if (dd < 1e-5) { pos.x += 0.3; continue; }
          pos.x += (ddx / dd) * (0.3 - dd); pos.z += (ddz / dd) * (0.3 - dd);
        }
      }
    }
    this.x = pos.x; this.z = pos.z;
    const moved = Math.hypot(this.x - ox, this.z - oz);
    if (moved < speed * dt * 0.2) { this.stuckT += dt; if (this.stuckT > 1.6) { const w = nav.nearestWalkable(this.x + dirx * 0.8, this.z + dirz * 0.8, 10); if (w) { this.x = w.x; this.z = w.z; } this.path = null; this.stuckT = 0; } }
    else this.stuckT = 0;
    // push open any door we pass through
    this._doors();
  }

  _doors() {
    if ((this._doorT = (this._doorT || 0) - 0.016) > 0) return;
    this._doorT = 0.35;
    for (const d of this.world.doors.values()) {
      if (d.open || d.locked) continue;
      if (Math.hypot(d.x - this.x, d.z - this.z) < 1.3) {
        this.world.setDoorOpen(d.id, true, { silent: false });
      }
    }
  }

  _face(dx, dz, dt, rate = 6) {
    if (Math.hypot(dx, dz) < 0.001) return;
    const want = Math.atan2(-dx, -dz);
    this.yaw = angleLerp(this.yaw, want, Math.min(1, dt * rate));
  }

  _arrived(tx, tz, r = 0.75) { return Math.hypot(tx - this.x, tz - this.z) < r; }

  _nearestPoint(x, z, radius) {
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2, r = radius * (0.35 + Math.random() * 0.65);
      const w = this.nav.nearestWalkable(x + Math.cos(a) * r, z + Math.sin(a) * r, 4);
      if (w) return w;
    }
    return null;
  }

  update(dt) {
    if (!this.active) { this.group.visible = false; return; }
    const g = this.game;
    if (this.state === 'scripted') {
      this.scriptT -= dt;
      const speed = 4.5;
      const p = g.player.pos;
      this.yaw = angleLerp(this.yaw, Math.atan2(-(p.x - this.x), -(p.z - this.z)), Math.min(1, dt * speed));
      this.parts.rig.position.y = Math.sin(g.time * 1.7) * 0.02;
      this.parts.armL.rotation.x = -0.15 + Math.sin(g.time * 0.9) * 0.04;
      this.parts.armR.rotation.x = -0.15 + Math.cos(g.time * 0.8) * 0.04;
      this.parts.head.rotation.y = Math.sin(g.time * 1.1) * 0.12;
      this.group.position.set(this.x, 0, this.z);
      this.group.rotation.y = this.yaw;
      this.group.visible = true;
      if (this.scriptT <= 0) {
        this.group.visible = false; this.state = 'patrol'; this.detection = 0; this.vx = this.vz = 0;
        const cb = this.scriptCb; this.scriptCb = null; cb?.();
      }
      return;
    }
    if (!this.nav) return;

    const p = g.player;
    this.attackCd = Math.max(0, this.attackCd - dt);
    this.attackAnim = Math.max(0, this.attackAnim - dt);
    const diff = g.presenceTuning();
    const baseSpeed = (this.cfg.speed || 1) * diff.speed;
    const px = p.pos.x, pz = p.pos.z;
    const distP = Math.hypot(px - this.x, pz - this.z);
    let speed = 0, desiredYaw = this.yaw;
    let scanning = false;

    const los = this._perceive(dt);

    switch (this.state) {
      case 'patrol': {
        const route = this._route();
        if (route.length === 0) { scanning = true; break; }
        const wp = route[this.patrolIdx % route.length];
        if (this.waitT > 0) {
          this.waitT -= dt; scanning = true;
          if (this.waitT <= 0) { this.patrolIdx++; this.path = null; }
          break;
        }
        if (this._arrived(wp.x, wp.z, 0.7)) {
          this.waitT = this.cfg.wait ?? 2.4; this.scanBase = this.yaw;
          if (this.cfg.routes && this.cfg.routes.length > 1 && Math.random() < 0.5) { this.patrolRoute = Math.floor(Math.random() * this.cfg.routes.length); this.patrolIdx = 0; }
          break;
        }
        speed = (this.cfg.patrolSpeed || 1.35) * diff.speed;
        this._pathStep(wp.x, wp.z, speed, dt);
        if (Math.hypot(this.vx, this.vz) > 0.1) this._face(this.vx, this.vz, dt, 5);
        break;
      }
      case 'investigate': {
        const t = this.target;
        if (!t) { this.state = 'search'; this.searchT = 5; this.searchCount = 0; break; }
        if (this._arrived(t.x, t.z, 1.0)) {
          if (this.waitT <= 0) { this.waitT = 2.6; this.scanBase = this.yaw; }
          this.waitT -= dt; scanning = true;
          if (this.waitT <= 0) { this._beginSearch(t.x, t.z, 5.5, 4); }
          break;
        }
        speed = (this.cfg.investigateSpeed || 2.1) * diff.speed;
        this._pathStep(t.x, t.z, speed, dt);
        if (Math.hypot(this.vx, this.vz) > 0.1) this._face(this.vx, this.vz, dt, 6);
        else if (!this.vx && !this.vz) { this.waitT -= dt; if (this.waitT < -1.5) this._beginSearch(t.x, t.z, 5, 3); }
        break;
      }
      case 'search': {
        const t = this.target;
        if (!t) { this.state = 'cooldown'; this.coolT = 2; break; }
        if (this._arrived(t.x, t.z, 0.95)) {
          if (this.waitT <= 0) this.waitT = 1.4 + Math.random() * 1.2;
          this.waitT -= dt; scanning = true;
          if (this.waitT <= 0) {
            if (this.searchCount > 0 || this.searchT > 2) {
              const n = this._nearestPoint(t.x, t.z, 5.5);
              if (n) { this.target = n; this.path = null; this.searchCount--; }
              else this.searchT = 0;
            }
          }
        } else {
          speed = (this.cfg.searchSpeed || 2.25) * diff.speed;
          this._pathStep(t.x, t.z, speed, dt);
          if (Math.hypot(this.vx, this.vz) > 0.1) this._face(this.vx, this.vz, dt, 6);
        }
        this.searchT -= dt;
        if (this.searchT <= 0) {
          this.state = 'patrol'; this.path = null; this.target = null; this.waitT = 1.0;
          this.detection = Math.min(this.detection, 0.25);
          g.onChaseEnd?.();
        }
        break;
      }
      case 'chase': {
        const t = this.lastKnown || { x: px, z: pz };
        speed = (this.cfg.chaseSpeed || 3.3) * diff.speed;
        this._pathStep(t.x, t.z, speed, dt);
        if (Math.hypot(this.vx, this.vz) > 0.1) this._face(this.vx, this.vz, dt, 9);
        if (!los && this.lostT > 2.4 && !p.hiding) {
          this._loseChase();
          break;
        }
        if (!los && p.hiding && this._arrived(p.pos.x, p.pos.z, 0.7)) {
          // wandering around the hiding spot
          scanning = true;
          this.searchT -= dt;
          if (this.searchT < 5.5) { this._loseChase(); break; }
        } else this.searchT = 8.5;
        const d = Math.hypot(p.pos.x - this.x, p.pos.z - this.z);
        if (!p.hiding && d < 1.25 && this.attackCd <= 0 && Math.abs(p.pos.y) < 1.3) {
          this.attackAnim = 0.4; this.attackCd = 1.3;
          p.hurt((this.cfg.damage || 34) * diff.damage, { x: this.x, z: this.z });
          g.emitEvent('enemy:hit');
          this.detection = 0.35;
          if (p.health > 0) {
            this.state = 'cooldown'; this.coolT = 3.4;
            const diffx = p.pos.x - this.x, diffz = p.pos.z - this.z;
            const dd = Math.hypot(diffx, diffz) || 1;
            const rp = this.nav.nearestWalkable(this.x - (diffx / dd) * 4.5, this.z - (diffz / dd) * 4.5, 8);
            this.retreat = rp || { x: this.x - (diffx / dd) * 3, z: this.z - (diffz / dd) * 3 };
            this.path = null;
          }
        }
        break;
      }
      case 'cooldown': {
        this.coolT -= dt;
        this.detection = Math.min(this.detection, 0.42);
        if (this.retreat && !this._arrived(this.retreat.x, this.retreat.z, 0.8)) {
          speed = 1.7 * diff.speed;
          this._pathStep(this.retreat.x, this.retreat.z, speed, dt);
          this._face(this.vx, this.vz, dt, 5);
        } else { scanning = true; }
        if (this.coolT <= 0) {
          this.retreat = null; this.path = null;
          if (this.lastKnown && Math.hypot(px - this.x, pz - this.z) < 16) { this._beginSearch(this.lastKnown.x, this.lastKnown.z, 6, 3); this.searchT = 6.5; }
          else { this.state = 'patrol'; this.waitT = 2.0; g.onChaseEnd?.(); }
        }
        break;
      }
      default: this.state = 'patrol';
    }

    if (scanning) {
      // sweep gaze while stationary
      this.vx *= Math.max(0, 1 - dt * 8); this.vz *= Math.max(0, 1 - dt * 8);
      if (this.state === 'patrol' || this.state === 'investigate') {
        const want = this.scanBase + Math.sin(g.time * 1.15) * 0.95;
        this.yaw = angleLerp(this.yaw, want, Math.min(1, dt * 2.6));
      } else if (this.state === 'search' || this.state === 'cooldown') {
        const want = (this.scanBase || (this.scanBase = this.yaw)) + Math.sin(g.time * 1.6) * 1.2;
        this.yaw = angleLerp(this.yaw, want, Math.min(1, dt * 2.8));
      } else if (this.state === 'chase' && this.losNow && p && !p.hiding) {
        this.yaw = angleLerp(this.yaw, Math.atan2(-(px - this.x), -(pz - this.z)), Math.min(1, dt * 6));
      }
    }
    if (this.state === 'chase' && this.losNow && !p.hiding) {
      const wantYaw = Math.atan2(-(px - this.x), -(pz - this.z));
      this.yaw = angleLerp(this.yaw, wantYaw, Math.min(1, dt * 5));
    }

    // position + animation
    const spd = Math.hypot(this.vx, this.vz);
    this.moveAmt += ((spd > 0.15 ? 1 : 0) - this.moveAmt) * Math.min(1, dt * 7);
    this.phase += dt * (2.4 + spd * 2.4 + (this.state === 'chase' ? 2.2 : 0)) * (0.35 + 0.65 * this.moveAmt);
    this._animate(dt, spd);
    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.yaw;

    // audio
    this._updateAudio(dt, distP);
  }

  _beginSearch(x, z, radius, count) {
    this.state = 'search'; this.searchT = 7.5; this.searchCount = count;
    const n = this._nearestPoint(x, z, radius) || { x, z };
    this.target = n; this.path = null; this.waitT = 0;
    if (this.game.onChaseEnd) this.game.onChaseEnd();
  }

  _animate(dt, spd) {
    const P = this.parts; const chase = this.state === 'chase';
    const swing = Math.sin(this.phase) * Math.min(1, spd / 2) * (chase ? 0.85 : 0.5);
    P.legL.rotation.x = swing; P.legR.rotation.x = -swing;
    const armBase = chase ? -0.95 : -0.08;
    P.armL.rotation.x = armBase + (chase ? Math.sin(this.phase * 1.1) * 0.15 : -swing * 0.7);
    P.armR.rotation.x = armBase + (chase ? Math.cos(this.phase * 1.1) * 0.15 : swing * 0.7);
    if (this.attackAnim > 0) { const k = this.attackAnim / 0.4; P.armL.rotation.x = -1.9 * k; P.armR.rotation.x = -1.9 * k; }
    // arms reach forward in chase
    P.armL.rotation.z = -0.06 - (chase ? 0.03 : 0);
    P.armR.rotation.z = 0.06 + (chase ? 0.03 : 0);
    P.rig.rotation.x = 0.08 + (chase ? 0.22 : 0) + Math.sin(this.phase * 2) * 0.025 * this.moveAmt;
    P.rig.position.y = Math.abs(Math.sin(this.phase)) * 0.045 * this.moveAmt;
    P.torso.rotation.z = Math.sin(this.phase) * 0.035 * this.moveAmt;
    // head scanning
    if (this.state === 'patrol' || this.state === 'investigate' || this.state === 'search' || this.state === 'cooldown') {
      P.head.rotation.y = Math.sin(this.game.time * 1.3 + 1) * 0.28;
      P.head.rotation.z = Math.sin(this.game.time * 0.8) * 0.06;
    } else {
      P.head.rotation.y *= Math.max(0, 1 - dt * 6); P.head.rotation.z = Math.sin(this.game.time * 5.5) * 0.03;
    }
    // aura swirl
    P.aura.rotation.y += dt * 0.6;
    P.aura.position.y = Math.sin(this.game.time * 1.5) * 0.05;
    P.aura.material.opacity = 0.18 + 0.2 * this.detection;
    P.eyeMat.emissiveIntensity = 2.2 + (chase ? 2.6 : 0.6) * (0.6 + 0.4 * Math.sin(this.game.time * 3));
  }

  _updateAudio(dt, distP) {
    const g = this.game;
    if (!g.audio.ready) return;
    if (!this.loop) {
      if (distP < 34) {
        this.loop = g.audio.play3D('presence', { x: this.x, y: 1.8, z: this.z }, { loop: true, volume: 0, refDistance: 2.4, maxDistance: 28, rolloff: 1.7 });
      }
    }
    if (this.loop) {
      this.loop.setPosition({ x: this.x, y: 1.8, z: this.z });
      const loud = this.state === 'chase' ? 0.85 : this.state === 'search' || this.state === 'investigate' ? 0.6 : 0.42;
      this.loop.setVolume(distP < 34 ? loud : 0);
    }
    // whispers / breathing when close or detected
    this.whisperT -= dt;
    if (this.whisperT <= 0) {
      const near = distP < 13 || this.detection > 0.45;
      this.whisperT = this.state === 'chase' ? 2.6 + Math.random() * 2 : 6 + Math.random() * 6;
      if (near) g.audio.sfx(Math.random() < 0.6 ? 'whisper' : 'breath', { volume: clamp(0.55 - distP / 34, 0.18, 0.55), rate: this.state === 'chase' ? 0.9 : 0.75 + Math.random() * 0.2 });
    }
    // heartbeat when hunted
    if (this.detection > 0.42 || this.state === 'chase') {
      this.hbT -= dt;
      if (this.hbT <= 0) { this.hbT = this.state === 'chase' ? 0.62 : 1.15 - this.detection * 0.35; g.audio.sfx('heartbeat', { volume: 0.42 + this.detection * 0.25 }); }
    } else this.hbT = 0;
  }

  _stopLoop() { if (this.loop) { try { this.loop.stop(0.2); } catch {} this.loop = null; } }
  dispose() { this._stopLoop(); }
}
