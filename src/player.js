import * as THREE from 'three';
import { clamp, wrapAngle, segmentAABB } from './util.js';

const EYE_STAND = 1.68;
const EYE_CROUCH = 1.06;
const EYE_HIDE = 1.4;
const WALK = 2.75, SPRINT = 4.65, CROUCH_SPEED = 1.4;

export class Player {
  constructor(game, camera) {
    this.game = game;
    this.camera = camera;
    this.pos = new THREE.Vector3(0, 0, 0);
    this.yaw = 0; this.pitch = 0;
    this.vel = new THREE.Vector2(0, 0);
    this.vy = 0; this.grounded = true;
    this.crouching = false;
    this.eye = EYE_STAND; this.eyeTarget = EYE_STAND;
    this.stamina = 100;
    this.sprintLock = false;
    this.hiding = false; this.hideSpot = null; this.hideBaseYaw = 0;
    this.bobT = 0; this.bobAmt = 0; this.stepTimer = 0;
    this.shake = 0; this.dip = 0; this.leanRoll = 0;
    this.invuln = 0; this.hurtFlash = 0;
    this.moving = false; this.sprinting = false;
    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = 3.0;
    this.inWater = false;
    this.lastStepSurface = 'concrete';
    this.noisePulse = 0;
    this.inVehicle = false;
    this.vehicleExit = null;
    this.cockpit = this._makeCockpit();
    this.cockpit.visible = false;
    camera.add(this.cockpit);

    // flashlight rig
    this.spot = new THREE.SpotLight(0xffe4bd, 0, 32, 0.56, 0.62, 1.25);
    this.spot.position.set(0.2, -0.16, 0.05);
    this.spot.castShadow = true;
    this.spot.shadow.mapSize.set(1024, 1024);
    this.spot.shadow.bias = -0.0012;
    this.spot.shadow.camera.near = 0.25;
    this.spot.shadow.camera.far = 30;
    this.spot.visible = false;
    this.spotTarget = new THREE.Object3D();
    this.spotTarget.position.set(0, -0.12, -6);
    camera.add(this.spot);
    camera.add(this.spotTarget);
    this.spot.target = this.spotTarget;
    this.fill = new THREE.PointLight(0xffd9b4, 0, 3.6, 1.6);
    this.fill.position.set(0, -0.25, 0.1);
    camera.add(this.fill);
    this.flashOn = false;
    this.flicker = 0;
  }

  _makeCockpit() {
    const group = new THREE.Group();
    group.name = 'opening-car-cockpit';
    const trim = new THREE.MeshStandardMaterial({ color: 0x121514, roughness: 0.82, metalness: 0.12 });
    const rubber = new THREE.MeshStandardMaterial({ color: 0x090c0c, roughness: 0.94 });
    const glass = new THREE.MeshBasicMaterial({ color: 0x91aab3, transparent: true, opacity: 0.085, depthWrite: false, side: THREE.DoubleSide });
    const box = (w, h, d, mat, x, y, z, rz = 0) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, y, z); mesh.rotation.z = rz; mesh.renderOrder = 4; group.add(mesh);
      return mesh;
    };
    box(1.92, 0.32, 0.52, trim, 0, -0.48, -0.78);
    box(1.52, 0.08, 0.34, rubber, 0, -0.275, -0.88);
    // Windshield surround and lightly rain-streaked glass sit below the view centre.
    box(0.075, 0.82, 0.09, rubber, -0.78, 0.12, -1.18, -0.10);
    box(0.075, 0.82, 0.09, rubber, 0.78, 0.12, -1.18, 0.10);
    box(1.58, 0.075, 0.09, rubber, 0, 0.55, -1.18);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.66), glass);
    pane.position.set(0, 0.12, -1.15); group.add(pane);
    box(0.52, 0.12, 0.22, rubber, 0, 0.69, -0.94);
    box(0.42, 0.16, 0.13, rubber, 0, -0.355, -0.495);
    box(0.32, 0.075, 0.018, trim, 0, -0.355, -0.422);
    box(0.22, 0.018, 0.02, rubber, 0, -0.33, -0.405);
    const ledMat = new THREE.MeshStandardMaterial({ color: 0x9c1e13, emissive: 0xf12c15, emissiveIntensity: 2.4, roughness: 0.25 });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), ledMat);
    led.position.set(0.15, -0.355, -0.402); group.add(led);
    const ledGlow = new THREE.PointLight(0xff2a17, 0.22, 0.48, 2);
    ledGlow.position.set(0.15, -0.355, -0.36); group.add(ledGlow);
    const rainPositions = [];
    for (let i = 0; i < 38; i++) {
      const x = -0.66 + ((i * 37) % 100) / 100 * 1.32;
      const y = -0.14 + ((i * 61) % 100) / 100 * 0.55;
      const l = 0.025 + (i % 4) * 0.012;
      rainPositions.push(x, y + l / 2, -1.135, x - 0.008, y - l / 2, -1.135);
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.Float32BufferAttribute(rainPositions, 3));
    const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xaebfc0, transparent: true, opacity: 0.32, depthWrite: false }));
    rain.renderOrder = 5; group.add(rain);
    return group;
  }

  get state() { return this.game.state; }
  get pstate() { return this.game.state.player; }
  hasFlashlight() { return this.game.hasItem('flashlight'); }
  get battery() { return this.pstate.battery; }
  set battery(v) { this.pstate.battery = clamp(v, 0, 100); }
  get health() { return this.pstate.health; }
  set health(v) { this.pstate.health = clamp(v, 0, 100); }
  get radius() { return this.crouching ? 0.3 : 0.34; }
  get bodyHeight() { return this.crouching ? 1.3 : 1.72; }
  get speed() { return Math.hypot(this.vel.x, this.vel.y); }
  get eyePos() { return new THREE.Vector3(this.pos.x, this.eye + this.pos.y, this.pos.z); }

  reset(sp = {}) {
    this.inVehicle = false; this.vehicleExit = null;
    if (this.cockpit) this.cockpit.visible = false;
    this.pos.set(sp.x ?? 0, 0, sp.z ?? 0);
    this.yaw = sp.yaw ?? 0; this.pitch = sp.pitch ?? 0;
    this.vel.set(0, 0); this.vy = 0; this.grounded = true;
    this.crouching = false; this.eye = EYE_STAND; this.eyeTarget = EYE_STAND;
    this.stamina = 100; this.sprintLock = false;
    this.hiding = false; this.hideSpot = null;
    this.bobT = 0; this.shake = 0; this.dip = 0; this.invuln = 0; this.hurtFlash = 0;
    const p = this.pstate;
    if (!p) return;
    if (p.flashlightOn === undefined) p.flashlightOn = false;
    if (p.battery === undefined) p.battery = 100;
    if (p.health === undefined) p.health = 100;
    this.flashOn = !!p.flashlightOn && this.hasFlashlight() && p.battery > 0;
    this._applyCamera(0);
  }

  setPos(x, z, yaw = this.yaw, pitch = this.pitch) {
    if (this.inVehicle) this.exitVehicle(true);
    this.pos.x = x; this.pos.z = z; this.yaw = yaw; this.pitch = pitch;
    this.vel.set(0, 0); this.pos.y = 0; this.vy = 0;
    if (this.hiding) this.exitHide(true);
    this._applyCamera(0);
  }

  enterVehicle(opts = {}) {
    this.inVehicle = true;
    this.vehicleExit = { x: opts.exitX ?? this.pos.x - 1.8, z: opts.exitZ ?? this.pos.z, yaw: opts.exitYaw ?? this.yaw };
    this.pos.set(opts.x ?? this.pos.x, 0, opts.z ?? this.pos.z);
    this.yaw = opts.yaw ?? this.yaw; this.pitch = opts.pitch ?? 0;
    this.eye = this.eyeTarget = opts.eye ?? 1.12;
    this.vel.set(0, 0); this.vy = 0; this.grounded = true;
    this.crouching = false; this.hiding = false; this.hideSpot = null;
    this.flashOn = false;
    this.spot.intensity = 0; this.fill.intensity = 0; this.spot.visible = false;
    this.cockpit.visible = true;
    this._applyCamera(0);
    return true;
  }

  exitVehicle(silent = false) {
    if (!this.inVehicle) return false;
    const point = this.vehicleExit || { x: this.pos.x - 1.8, z: this.pos.z, yaw: this.yaw };
    this.inVehicle = false; this.cockpit.visible = false;
    this.pos.set(point.x, 0, point.z); this.yaw = point.yaw; this.pitch = 0;
    this.eyeTarget = EYE_STAND; this.eye = Math.min(this.eye, 1.3);
    this.vel.set(0, 0); this.vy = 0; this.grounded = true;
    this.vehicleExit = null;
    this.flashOn = !!this.pstate?.flashlightOn && this.hasFlashlight() && this.battery > 0;
    this._applyCamera(0);
    if (this.game.world) this.game.resolvePlayerCollisions(this.radius, this.bodyHeight);
    if (!silent) {
      this.game.audio.sfx('door_open', { volume: 0.45 });
      this.game.ui.toast('You step out into the rain.');
    }
    return true;
  }

  toggleCrouch() {
    if (this.inVehicle) return;
    if (this.hiding) return;
    this.crouching = !this.crouching;
    this.eyeTarget = this.crouching ? EYE_CROUCH : EYE_STAND;
    this.game.audio.sfx('click', { volume: 0.25, rate: 0.8 });
  }

  toggleFlashlight() {
    if (this.inVehicle) return;
    if (!this.hasFlashlight()) { this.game.ui.toast('You have no light source.'); return; }
    if (this.battery <= 0) { this.game.audio.sfx('error', { volume: 0.4 }); this.game.ui.toast('The flashlight is dead. You need a battery.'); return; }
    this.flashOn = !this.flashOn;
    this.pstate.flashlightOn = this.flashOn;
    this.game.audio.sfx('flashlight', { volume: 0.55 });
    if (this.flashOn) this.game.makeNoise(this.pos, 1.5, 'click');
  }

  tryJump() {
    if (this.inVehicle) return;
    if (this.hiding) { this.exitHide(); return; }
    if (!this.grounded || this.crouching) return;
    if (this.stamina < 6) return;
    // Stronger jump to hurdle crates and obstacles
    // vy^2/(2g) with g=17: vy=9.5 -> ~2.66m max height, clears 1.5m crates
    this.vy = 9.5; this.grounded = false;
    this.stamina = Math.max(0, this.stamina - 6);
    this.game.audio.sfx('step_concrete_1', { volume: 0.3, rate: 0.8 });
  }

  look(dx, dy) {
    const s = this.game.settings.sensitivity * 0.0021;
    const inv = this.game.settings.invertY ? -1 : 1;
    if (this.hiding) {
      this.yaw = clamp(this.yaw - dx * s, this.hideBaseYaw - 0.6, this.hideBaseYaw + 0.6);
      this.pitch = clamp(this.pitch - dy * s * inv, -0.55, 0.55);
    } else {
      this.yaw = wrapAngle(this.yaw - dx * s);
      this.pitch = clamp(this.pitch - dy * s * inv, -1.38, 1.38);
    }
  }

  enterHide(spot) {
    if (this.hiding || this.crouching) { if (this.crouching && !this.hiding) { this.crouching = false; this.eyeTarget = EYE_STAND; } else return; }
    this.returnX = this.pos.x; this.returnZ = this.pos.z;
    this.hiding = true; this.hideSpot = spot;
    this.pos.x = spot.x; this.pos.z = spot.z; this.pos.y = 0; this.vy = 0;
    this.yaw = spot.rotY + Math.PI; this.pitch = 0;
    this.hideBaseYaw = this.yaw;
    this.vel.set(0, 0);
    this.game.audio.sfx('locker', { volume: 0.65 });
    this.game.makeNoise(this.pos, 1.6, 'hide');
    this.game.emitEvent('hide:enter');
    this.game.ui.toast('Hidden. Press E to step out.');
  }
  exitHide(silent = false) {
    if (!this.hiding) return;
    const spot = this.hideSpot;
    this.hiding = false; this.hideSpot = null;
    this.pos.x = spot.front.x; this.pos.z = spot.front.z; this.pos.y = 0;
    this.yaw = spot.rotY + Math.PI; this.pitch = 0;
    if (!silent) { this.game.audio.sfx('locker', { volume: 0.55 }); this.game.makeNoise(this.pos, 1.8, 'hide'); }
  }

  hurt(amount, source = null) {
    if (this.invuln > 0 || this.game.state.ending) return;
    const dmg = Math.round(amount);
    this.health -= dmg;
    this.invuln = 0.7;
    this.shake = Math.min(1, this.shake + 0.55 + dmg / 80);
    // knockback
    if (source) {
      const dx = this.pos.x - source.x, dz = this.pos.z - source.z;
      const d = Math.hypot(dx, dz) || 1;
      this.vel.x += (dx / d) * 3.2; this.vel.y += (dz / d) * 3.2;
    }
    this.game.audio.sfx('damage', { volume: 0.8 });
    this.game.ui.flashDamage();
    this.game.ui.glitch(220);
    this.game.stats.hits = (this.game.stats.hits || 0) + 1;
    if (this.health <= 0) {
      this.health = 0;
      this.game.onPlayerDeath(source ? 'The Presence caught you in the dark.' : 'The valley took what was left.');
    } else if (this.health < 32) {
      this.game.ui.subtitle('DANIEL', 'I can’t take much more of this…', 2.6);
    }
  }

  heal(amount) {
    this.health += amount;
    this.eyeTarget = this.crouching ? EYE_CROUCH : EYE_STAND;
  }

  update(dt) {
    const g = this.game, keys = g.keys;
    const canControl = g.mode === 'playing' && !g.ui.anyOpen() && !this.inVehicle;
    this.invuln = Math.max(0, this.invuln - dt);
    this.shake = Math.max(0, this.shake - dt * 2.4);
    this.dip = Math.max(0, this.dip - dt * 3.5);
    if (this.hurtFlash > 0) { this.hurtFlash -= dt; g.ui.setHurtPulse(clamp(this.hurtFlash, 0, 1) * 0.7); }

    // flashlight availability
    const has = this.hasFlashlight();
    if (!has && this.flashOn) { this.flashOn = false; this.pstate.flashlightOn = false; }

    let mx = 0, mz = 0;
    if (canControl && !this.hiding) {
      const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
      const s = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      mz = f; mx = s;
    }
    const len = Math.hypot(mx, mz);
    if (len > 0) { mx /= len; mz /= len; }
    const inputLen = Math.min(1, len);
    const wantSprint = canControl && !this.hiding && (keys.has('ShiftLeft') || keys.has('ShiftRight')) && mz > 0.2 && !this.crouching && this.grounded && !this.sprintLock;
    this.sprinting = wantSprint && inputLen > 0;
    const maxSpeed = this.crouching ? CROUCH_SPEED : (this.sprinting ? SPRINT : WALK);
    // world direction
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const fwdx = -sy, fwdz = -cy, rightx = cy, rightz = -sy;
    let wishX = (fwdx * mz + rightx * mx) * maxSpeed;
    let wishZ = (fwdz * mz + rightz * mx) * maxSpeed;

    // stamina
    if (this.sprinting && inputLen > 0) {
      this.stamina = Math.max(0, this.stamina - 13.5 * dt);
      this.regenDelay = 0.9;
      if (this.stamina <= 0) { this.sprintLock = true; }
    } else {
      this.regenDelay = Math.max(0, (this.regenDelay || 0) - dt);
      if (this.regenDelay <= 0) this.stamina = Math.min(100, this.stamina + (this.crouching ? 17 : 11) * dt);
      if (this.sprintLock && this.stamina > 22) this.sprintLock = false;
    }

    // acceleration
    const accel = this.grounded ? 12 : 3;
    this.vel.x += (wishX - this.vel.x) * Math.min(1, dt * accel);
    this.vel.y += (wishZ - this.vel.y) * Math.min(1, dt * accel);
    if (inputLen === 0 && this.grounded) { this.vel.x *= Math.max(0, 1 - dt * 10); this.vel.y *= Math.max(0, 1 - dt * 10); }

    // move + collide
    const p = this.pos;
    const oldX = p.x, oldZ = p.z;
    p.x += this.vel.x * dt; p.z += this.vel.y * dt;
    if (g.world && !this.hiding && !this.inVehicle) g.resolvePlayerCollisions(this.radius, this.bodyHeight);
    // keep inside world bounds if any
    if (!this.hiding) {
      const moved = Math.hypot(p.x - oldX, p.z - oldZ);
      if (moved < Math.hypot(this.vel.x, this.vel.y) * dt * 0.25 && inputLen > 0) {
        // pushed against wall
      }
    }

    // Vertical support follows the outdoor valley surface; other areas remain flat at y=0.
    if (!this.hiding && !this.inVehicle) {
      const floorY = g.world?.groundHeightAt ? Math.max(0, g.world.groundHeightAt(p.x, p.z)) : 0;
      if (!this.grounded || this.vy > 0) {
        this.vy -= 17 * dt; p.y += this.vy * dt;
        if (p.y <= floorY) {
          if (this.vy < -1.5) { this.dip = Math.min(0.16, -this.vy * 0.022); g.makeNoise(p, 5.2, 'land'); g.audio.sfx('step_concrete_1', { volume: 0.5, rate: 0.7 }); }
          p.y = floorY; this.vy = 0; this.grounded = true;
        }
      } else if (floorY < p.y - 0.45) {
        this.grounded = false; this.vy = 0;
      } else {
        p.y = floorY; this.vy = 0; this.grounded = true;
      }
    }

    const realSpeed = Math.hypot(this.vel.x, this.vel.y);
    this.moving = realSpeed > 0.4 && inputLen > 0;
    if (this.moving && !this.hiding) {
      this.stepTimer -= dt * (this.sprinting ? 1.55 : this.crouching ? 0.72 : 1.0);
      if (this.stepTimer <= 0) {
        this.stepTimer = 0.5;
        const surf = g.footstepSurface();
        g.audio.footstep(surf);
        const radius = this.sprinting ? 8.2 : this.crouching ? 1.4 : 4.2;
        g.makeNoise(p, radius, 'step');
        this.bobAmt = this.sprinting ? 1 : this.crouching ? 0.5 : 0.75;
      }
    } else this.stepTimer = Math.min(this.stepTimer, 0.12);

    // eye height
    const targetEye = this.inVehicle ? 1.12 : this.hiding ? EYE_HIDE : (this.crouching ? EYE_CROUCH : EYE_STAND);
    this.eye += (targetEye - this.eye) * Math.min(1, dt * 10);

    // flashlight
    this.updateFlashlight(dt, has);

    // camera
    this._applyCamera(dt);
  }

  updateFlashlight(dt, has) {
    const g = this.game;
    if (this.flashOn && has) {
      const drain = 0.26 * (g.settings.difficulty === 'story' ? 0.75 : g.settings.difficulty === 'nightmare' ? 1.15 : 1);
      this.battery -= drain * dt;
      if (this.battery <= 0) {
        this.battery = 0; this.flashOn = false; this.pstate.flashlightOn = false;
        g.audio.sfx('flashlight', { volume: 0.5, rate: 0.7 });
        g.ui.notify('FLASHLIGHT DEAD', 'The cell is exhausted. Find a battery.', { warn: true });
        g.makeNoise(this.pos, 2, 'click');
      }
    }
    let intensity = 0, fill = 0;
    if (this.flashOn && has && this.battery > 0) {
      let k = 1;
      const b = this.battery;
      this.flicker -= dt;
      if (b < 14) {
        if (this.flicker <= 0) { this.flicker = 0.05 + Math.random() * (b < 6 ? 0.5 : 0.22); }
        k = Math.sin(g.time * 47 + this.flicker * 91) > (b < 6 ? -0.1 : 0.35) ? 1 : (b < 6 ? 0.12 : 0.45);
      }
      // subtle breathing sway
      intensity = 46 * k; fill = 0.55 * k;
    }
    this.spot.intensity += (intensity - this.spot.intensity) * Math.min(1, dt * 18);
    this.fill.intensity += (fill - this.fill.intensity) * Math.min(1, dt * 18);
    this.spot.visible = this.spot.intensity > 0.4;
    this.spot.castShadow = this.spot.visible && this.game.settings.shadows;
  }

  _applyCamera(dt) {
    const cam = this.camera;
    let eyeY = this.eye + this.pos.y;
    if (this.hiding && this.hideSpot) {
      cam.position.set(this.hideSpot.x, EYE_HIDE, this.hideSpot.z);
    } else {
      // bob
      let bobY = 0, roll = 0;
      const bobOn = this.game.settings.headBob && this.moving && this.grounded && !this.hiding;
      if (bobOn) {
        this.bobT += dt * (this.sprinting ? 12.5 : this.crouching ? 7 : 9.2);
        const amp = this.sprinting ? 0.055 : this.crouching ? 0.022 : 0.034;
        bobY = Math.sin(this.bobT * 2) * amp;
        roll = Math.cos(this.bobT) * 0.006 * (this.sprinting ? 1.5 : 0.8);
        const strafe = (this.game.keys?.has('KeyD') ? 1 : 0) - (this.game.keys?.has('KeyA') ? 1 : 0);
        roll += -strafe * 0.008;
      }
      const sh = this.shake;
      const shX = (Math.random() - 0.5) * 0.12 * sh;
      const shY = (Math.random() - 0.5) * 0.1 * sh;
      cam.position.set(this.pos.x + Math.cos(this.yaw) * shX, eyeY + bobY - this.dip + shY, this.pos.z - Math.sin(this.yaw) * shX);
      cam.rotation.set(this.pitch + (Math.random() - 0.5) * 0.03 * sh, this.yaw, roll + (Math.random() - 0.5) * 0.04 * sh, 'YXZ');
    }
  }

  raycastTarget(world) {
    if (!world || this.hiding) return null;
    this.camera.updateMatrixWorld();
    this.raycaster.setFromCamera({ x: 0, y: 0 }, this.camera);
    const hits = this.raycaster.intersectObjects(world.interactMeshes, false);
    const origin = this.camera.position;
    for (const hit of hits) {
      if (hit.distance > 2.9) break;
      const t = hit.object.userData.interact;
      if (!t) continue;
      const entry = t.type === 'door' ? world.doors.get(t.id) : t.type === 'pickup' ? world.pickups.get(t.id) : t.type === 'hide' ? world.hideSpots.get(t.id) : world.interactables.get(t.id);
      if (!entry) continue;
      if (t.type === 'pickup' && entry.taken) continue;
      if (t.type === 'action' || t.type === 'puzzle') { if (entry.condition && !entry.condition(this.game)) continue; }
      // occlusion test against walls and closed other doors
      let blocked = false;
      const hx = hit.point.x, hz = hit.point.z;
      for (const c of world.colliders) {
        if (!c.active) continue;
        const isTargetDoor = t.type === 'door' && c.id === t.id;
        if (isTargetDoor) continue;
        if (!(c.tag === 'wall' || c.door)) continue;
        if (c.minY > 1.7) continue;
        if (segmentAABB(origin.x, origin.z, hx, hz, c, 0.0)) {
          // ignore if target lies essentially on this collider's surface (mounted panel)
          const near = hx >= c.minX - 0.35 && hx <= c.maxX + 0.35 && hz >= c.minZ - 0.35 && hz <= c.maxZ + 0.35;
          if (!near) { blocked = true; break; }
        }
      }
      if (blocked) continue;
      return { hit, interact: t, entry, distance: hit.distance };
    }
    return null;
  }
}
