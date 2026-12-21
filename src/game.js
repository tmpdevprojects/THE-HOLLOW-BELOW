import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  ITEMS, COMBINES, DOCUMENTS, RECORDINGS, PUZZLES, OBJECTIVES, OBJECTIVE_MAP, MAIN_MISSIONS,
  CINEMATICS, RAY_DIALOGUE, CHOICES, ENDINGS, AREA_NAMES
} from './content.js';
import { clamp, formatPlaytime } from './util.js';
import { FOREST } from './areas/forest.js';
import { TOWN } from './areas/town.js';
import { FACILITY } from './areas/facility.js';
import { LOWER } from './areas/lower.js';
import { markSolved } from './areas/common.js';
import { World } from './world.js';
import { Presence } from './presence.js';
import { Player } from './player.js';
import { PuzzleUI } from './puzzle_ui.js';
import { UI } from './ui.js';
import { AudioSystem } from './audio.js';

export const AREA_DEFS = { forest: FOREST, town: TOWN, facility: FACILITY, lower: LOWER };
export const SLOT_IDS = ['auto', 'slot1', 'slot2', 'slot3'];
export const PACK_CAP = 12;

// ---------------------------------------------------------------------------- state
export function createState(area = 'forest') {
  return {
    version: 1,
    area,
    player: { x: 0, z: 0, yaw: 0, pitch: 0, health: 100, battery: 100, flashlightOn: true },
    inv: { items: { flashlight: 1 }, keys: {}, evidence: {} },
    docs: {}, recs: {}, objectives: {}, puzzles: {}, doors: {}, pickups: {}, zones: {}, flags: {},
    playtime: 0,
    stats: { hits: 0, escapes: 0, deaths: 0 },
    ending: null,
    cinematics: {},
    history: [],
    lastCheckpoint: null
  };
}

export function normalizeState(raw) {
  const s = createState((raw && raw.area) || 'forest');
  if (!raw || typeof raw !== 'object') return s;
  if (raw.player && typeof raw.player === 'object') s.player = { ...s.player, ...raw.player };
  if (!(Number(s.player.health) > 0)) s.player.health = 100;
  s.player.health = clamp(Number(s.player.health) || 100, 1, 100);
  s.player.battery = clamp(Number(s.player.battery ?? 100), 0, 100);
  if (raw.inv && typeof raw.inv === 'object') {
    s.inv.items = { ...(raw.inv.items || {}) };
    s.inv.keys = { ...(raw.inv.keys || {}) };
    s.inv.evidence = { ...(raw.inv.evidence || {}) };
  }
  if (!(Number(s.inv.items.flashlight) > 0)) {
    s.inv.items.flashlight = 1;
    s.player.flashlightOn = true;
  }
  for (const k of ['docs', 'recs', 'objectives', 'puzzles', 'doors', 'pickups', 'zones', 'flags', 'cinematics']) {
    s[k] = (raw[k] && typeof raw[k] === 'object') ? { ...raw[k] } : {};
  }
  for (const id of Object.keys(s.inv.items)) if (!(s.inv.items[id] > 0)) delete s.inv.items[id];
  s.playtime = Number.isFinite(raw.playtime) ? raw.playtime : 0;
  s.stats = { hits: 0, escapes: 0, deaths: 0, ...(raw.stats || {}) };
  s.ending = raw.ending ?? null;
  s.history = Array.isArray(raw.history) ? raw.history.slice(-500) : [];
  s.lastCheckpoint = raw.lastCheckpoint && AREA_DEFS[raw.lastCheckpoint.area] ? { ...raw.lastCheckpoint } : null;
  return s;
}

const MENU_TREES = [
  [-8.5, -4, 1.2], [8.2, -3, 1.0], [-11, -9, 1.35], [10.5, -8, 1.1], [-5.2, -6.5, 0.95], [5.6, -6, 1.15],
  [-13.5, -15, 1.3], [13, -13, 1.2], [-9.4, -18.5, 1.05], [9.5, -19, 1.3], [-15, -24, 1.4], [15.5, -22, 1.25],
  [-6.5, -25, 1.1], [7.2, -26, 1.15], [-2.6, -12.5, 0.9], [3.2, -14, 1.0], [-18, -6, 1.3], [17.5, -6, 1.2],
  [-10.5, -30, 1.3], [10.8, -32, 1.35], [-4, 3.5, 1.15], [3.8, 4.5, 1.05], [-9.5, 3, 1.3], [9.8, 2.5, 1.2],
  [-14, -36, 1.4], [14.5, -37, 1.3], [1.8, -22.5, 0.95], [-1.6, -33, 1.05]
];

// ---------------------------------------------------------------------------- game
export class Game {
  constructor(opts = {}) {
    this.opts = opts;
    this.renderer = opts.renderer;
    this.scene = opts.scene;
    this.camera = opts.camera;
    this.canvas = opts.canvas || opts.renderer?.domElement;
    this.audio = opts.audio || new AudioSystem();
    this.ui = opts.ui || new UI();
    this.puzzleUI = opts.puzzleUI || new PuzzleUI();
    this.materials = opts.materials || null;
    this.player = null;
    this.world = null;
    this.areaDef = null;
    this.presence = null;
    this.keys = new Set();
    this.time = 0;
    this.mode = 'boot';
    this.settings = this.ui.settings;
    this.state = createState('menu');
    this.stats = this.state.stats;
    this.transitioning = false;
    this._busy = false;
    this.cine = null;
    this._pendingCine = null;
    this._rayBusy = false;
    this._needAutosave = false;
    this._saveTimer = 0;
    this.periodicSaveT = 0;
    this._detState = '';
    this._target = null;
    this.extraGroup = null;
    this.rain = null;
    this.menuT = 0;
    this._menuLight = null;
    this._areaSerial = 0;
    this._audioInitStarted = false;
    this.vehicleModel = null;
    this.houseModel = null;
    this.deadTreeModel = null;
    this.pineTreeModel = null;
    this._vehiclePromise = null;
    this.lastBuildError = null;
    // input callbacks installed by main.js (safe no-ops for headless use)
    this.requestLock = () => {};
    this.exitLock = () => {};
    // debug / automation facade (also exposed as window.HB by main.js)
    this.debug = this._makeDebugHooks();
  }

  // ========================================================================== boot
  async boot() {
    this.ui.init(this);
    this.puzzleUI.setSfx({
      click: () => this.audio.ui('click'),
      success: () => this.audio.sfx('success', { volume: 0.7 }),
      error: () => this.audio.sfx('error', { volume: 0.6 })
    });
    this.player = new Player(this, this.camera);
    if (this.camera && !this.camera.parent) this.scene.add(this.camera);
    this.player.reset({ x: 0, z: 0, yaw: 0, pitch: 0 });
    this.applySettings();
    this.ui.setLoading(0.04, 'Waking the valley…');
    this._audioInitStarted = true;
    try {
      await this.audio.init((p) => this.ui.setLoading(0.04 + p * 0.86, `Loading audio — ${Math.round(p * 100)}%`));
    } catch (e) { console.warn('Audio unavailable', e); }
    try { this.audio.setVolumes(this._volumes()); } catch (e) {}
    this._preloadVehicleModel();
    this._preloadEnvironmentModels();
    this.ui.setLoading(0.96, 'Entering Blackridge Valley…');
    this.enterMenu();
    setTimeout(() => {
      this.ui.setLoading(1, 'Ready');
      this.ui.hideLoading();
    }, 200);
    return true;
  }

  _volumes() {
    const s = this.settings;
    return { master: s.master, sfx: s.sfx, music: s.music, ambience: s.ambience, voice: s.voice };
  }

  ensureAudio() {
    if (!this.audio) return;
    if (!this.audio.ready && !this._audioInitStarted) {
      this._audioInitStarted = true;
      this.audio.init().then(() => {
        if (this.audio.ready) { this.audio.setVolumes(this._volumes()); this._refreshAudioScene(); }
      }).catch(() => {});
    }
    if (this.audio.ready) { try { this.audio.resume(); } catch (e) {} }
  }

  _refreshAudioScene() {
    if (!this.audio || !this.audio.ready) return;
    if (this.mode === 'menu' || this.mode === 'boot') {
      this.audio.setAmbience('amb_rain'); this.audio.setMusic('music_menu', 2.0);
    } else if (this.mode === 'ending') {
      this.audio.setMusic('music_ending', 1.5); this.audio.setAmbience(null);
    } else if (this.areaDef) {
      const env = this.areaDef.env || {};
      this.audio.setAmbience(env.ambience || null); this.audio.setMusic(env.music || 'music_tension', 2.0);
    }
  }

  applySettings() {
    const s = this.settings = this.ui.settings;
    try {
      this.renderer.toneMappingExposure = Number(s.brightness) || 1.15;
      const basePR = Math.min(window.devicePixelRatio || 1, 2);
      const pr = clamp(basePR * (Number(s.renderScale) || 1), 0.35, 3);
      this.renderer.setPixelRatio(pr);
      if (this.renderer.domElement) {
        this.renderer.setSize(window.innerWidth, window.innerHeight, false);
      }
      if (this.camera) { this.camera.fov = Number(s.fov) || 68; this.camera.updateProjectionMatrix(); }
      const shadows = !!s.shadows;
      if (this.renderer.shadowMap && this.renderer.shadowMap.enabled !== shadows) {
        this.renderer.shadowMap.enabled = shadows;
        this.renderer.shadowMap.needsUpdate = true;
      }
    } catch (e) { console.warn('applySettings (renderer)', e); }
    try { this.audio.setVolumes(this._volumes()); } catch (e) {}
    try { this.ui.applySettingsToDom(); } catch (e) {}
  }

  presenceTuning() {
    const d = this.settings.difficulty;
    if (d === 'story') return { sight: 0.8, detect: 0.78, speed: 0.88, damage: 0.7 };
    if (d === 'nightmare') return { sight: 1.2, detect: 1.22, speed: 1.1, damage: 1.25 };
    return { sight: 1, detect: 1, speed: 1, damage: 1 };
  }

  // ========================================================================== menu / backdrop
  enterMenu() {
    this.mode = 'menu';
    this.transitioning = false; this._busy = false; this._rayBusy = false;
    this.keys.clear(); this.exitLock();
    try { this.ui.stopTape?.(); } catch (e) {}
    try { if (this.puzzleUI.active) this.puzzleUI.close(); } catch (e) {}
    this.cine = null; this._pendingCine = null;
    this.ui.closeAllOverlays();
    this.ui.setPrompt(''); this.ui.setDetection(false); this.ui.clearSubtitle();
    this.ui.el['death-screen']?.classList.add('hidden');
    this.ui.el['ending-screen']?.classList.add('hidden');
    this.ui.el['cinematic-title']?.classList.add('hidden');
    this.ui.el['letterbox']?.classList.remove('on');
    this.ui.el['cinematic-bars']?.classList.add('hidden');
    this.ui.el['subtitle-cinematic']?.classList.add('hidden');
    this.ui.setHudVisible(false);
    this.disposeWorld();
    this.clearExtras();
    this.state = createState('menu');
    this.stats = this.state.stats;
    this._needAutosave = false; this.periodicSaveT = 0; this._saveTimer = 0;
    if (this.player) {
      this.player.hiding = false; this.player.hideSpot = null; this.player.crouching = false;
      this.player.flashOn = false; this.player.spot.intensity = 0; this.player.fill.intensity = 0;
      this.player.spot.visible = false; this.player.shake = 0; this.player.dip = 0;
      this.player.stamina = 100;
    }
    if (this.ui && this.ui.el && this.ui.el['fx-damage']) this.ui.el['fx-damage'].style.opacity = '0';
    this.buildMenuBackdrop();
    this._refreshAudioScene();
    this.ui.showTitle();
    const f = this.ui.el.fade;
    if (f) { f.style.transitionDuration = '0ms'; f.classList.add('on'); }
    this.ui.fadeIn(700);
    if (this.ui.el['btn-continue']) this.ui.el['btn-continue'].disabled = !this.hasAnySave();
  }

  clearExtras() {
    if (this.extraGroup) {
      this.extraGroup.traverse(o => {
        if (o.geometry) o.geometry.dispose?.();
        if (o.material && o.material.__own) o.material.dispose?.();
      });
      this.scene.remove(this.extraGroup);
    }
    this.extraGroup = null; this.rain = null; this._menuLight = null;
  }

  buildMenuBackdrop() {
    this.scene.background = new THREE.Color(0x05080b);
    this.scene.fog = new THREE.FogExp2(0x070c10, 0.042);
    const g = new THREE.Group(); g.name = 'menu-backdrop';
    this.extraGroup = g; this.scene.add(g); this.menuT = 0;
    const own = (m) => { m.__own = true; return m; };
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), own(new THREE.MeshStandardMaterial({ color: 0x0b100d, roughness: 1, metalness: 0 })));
    ground.rotation.x = -Math.PI / 2; g.add(ground);
    g.add(new THREE.HemisphereLight(0x37495e, 0x070908, 0.55));
    const moon = new THREE.DirectionalLight(0x8fa9c4, 0.38); moon.position.set(5, 11, 7); g.add(moon);
    // distant cabin silhouette with one warm window
    const cabinMat = own(new THREE.MeshStandardMaterial({ color: 0x0d0c0b, roughness: 0.95 }));
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.4, 4.2), cabinMat);
    cabin.position.set(-4.4, 1.7, -19.2); g.add(cabin);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.9, 2.0, 4), own(new THREE.MeshStandardMaterial({ color: 0x080909, roughness: 0.95 })));
    roof.position.set(-4.4, 4.35, -19.2); roof.rotation.y = Math.PI / 4; g.add(roof);
    const winMat = own(new THREE.MeshBasicMaterial({ color: 0xffb268 }));
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.95), winMat);
    win.position.set(-3.4, 2.15, -17.07); g.add(win);
    const win2 = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.95), winMat);
    win2.position.set(-5.4, 2.15, -17.07); g.add(win2);
    const light = new THREE.PointLight(0xffb066, 20, 30, 1.7); light.position.set(-4.4, 2.6, -16.2); g.add(light);
    this._menuLight = light;
    const trunkGeo = new THREE.CylinderGeometry(0.08, 0.2, 8, 6);
    const trunkMat = own(new THREE.MeshStandardMaterial({ color: 0x0a0d0c, roughness: 0.95 }));
    for (const [x, z, s] of MENU_TREES) {
      const m = new THREE.Mesh(trunkGeo, trunkMat);
      m.position.set(x, 4 * s, z); m.scale.set(s, s, s); g.add(m);
    }
    // distant amber marker lamp on the right (path lantern)
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), own(new THREE.MeshBasicMaterial({ color: 0xffc27a })));
    lamp.position.set(3.1, 1.15, -9.5); g.add(lamp);
    const lampLight = new THREE.PointLight(0xffb066, 4.5, 11, 1.8); lampLight.position.set(3.1, 1.35, -9.3); g.add(lampLight);
    this._menuLamp = lampLight;
    this.camera.position.set(0, 1.72, 8.5);
    this.camera.rotation.set(-0.03, 0, 0, 'YXZ');
    this.setupRain(0.8);
  }

  updateMenu(dt) {
    if (this.mode !== 'menu' || !this.extraGroup) return;
    this.menuT += dt;
    const t = this.menuT;
    this.camera.position.set(Math.sin(t * 0.06) * 0.9, 1.72 + Math.sin(t * 0.13) * 0.035, 8.5);
    this.camera.rotation.set(-0.035 + Math.sin(t * 0.09) * 0.012, Math.sin(t * 0.05) * 0.15, 0, 'YXZ');
    if (this._menuLight) this._menuLight.intensity = 19 + Math.sin(t * 7.3) * 2.2 + Math.sin(t * 13.7) * 1.2;
    if (this._menuLamp) this._menuLamp.intensity = 4.2 + Math.sin(t * 5.1 + 1) * 0.7;
  }

  // ========================================================================== rain
  setupRain(amount = 0) {
    if (!(amount > 0) || !this.extraGroup) return;
    const count = Math.round(1150 * clamp(amount, 0.3, 1.25));
    const pos = new Float32Array(count * 6);
    const drops = new Float32Array(count * 3);
    const speed = new Float32Array(count);
    const len = new Float32Array(count);
    const cam = this.camera.position;
    for (let i = 0; i < count; i++) {
      drops[i * 3] = cam.x + (Math.random() * 28 - 14);
      drops[i * 3 + 1] = Math.random() * 15;
      drops[i * 3 + 2] = cam.z + (Math.random() * 28 - 14);
      speed[i] = 15 + Math.random() * 9;
      len[i] = 0.28 + Math.random() * 0.3;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.LineBasicMaterial({ color: 0xa9c0cf, transparent: true, opacity: 0.24 * clamp(amount, 0.4, 1.1), depthWrite: false, fog: true });
    mat.__own = true;
    const lines = new THREE.LineSegments(geo, mat);
    lines.frustumCulled = false; lines.renderOrder = 3;
    this.extraGroup.add(lines);
    this.rain = { lines, geo, pos, drops, speed, len, count, amount, wind: 1.5 };
    this.updateRain(0.016);
  }

  updateRain(dt) {
    const r = this.rain; if (!r) return;
    const cam = this.camera.position;
    const wind = r.wind, pos = r.pos, drops = r.drops, speed = r.speed, len = r.len;
    for (let i = 0; i < r.count; i++) {
      const i3 = i * 3;
      let x = drops[i3], y = drops[i3 + 1], z = drops[i3 + 2];
      y -= speed[i] * dt; x += wind * dt;
      if (y < 0.05) { y += 13.5 + Math.random() * 2.5; x = cam.x + (Math.random() * 28 - 14); z = cam.z + (Math.random() * 28 - 14); }
      if (x - cam.x > 16) x -= 32; else if (x - cam.x < -16) x += 32;
      if (z - cam.z > 16) z -= 32; else if (z - cam.z < -16) z += 32;
      drops[i3] = x; drops[i3 + 1] = y; drops[i3 + 2] = z;
      const p = i * 6;
      pos[p] = x; pos[p + 1] = y; pos[p + 2] = z;
      pos[p + 3] = x - 0.055; pos[p + 4] = y + len[i] + speed[i] * 0.012; pos[p + 5] = z - 0.03;
    }
    r.geo.attributes.position.needsUpdate = true;
  }

  _preloadEnvironmentModels() {
    if (this.houseModel && this.deadTreeModel && this.pineTreeModel) return Promise.resolve();
    const loader = new GLTFLoader();
    return Promise.all([
      loader.loadAsync(new URL('assets/models/abandoned_house.glb', document.baseURI).href).then(g => { this.houseModel = g.scene; }).catch(() => {}),
      loader.loadAsync(new URL('assets/models/dead_tree.glb', document.baseURI).href).then(g => { this.deadTreeModel = g.scene; }).catch(() => {}),
      loader.loadAsync(new URL('assets/models/dark_pine.glb', document.baseURI).href).then(g => { this.pineTreeModel = g.scene; }).catch(() => {})
    ]);
  }

  // ========================================================================== world lifecycle
  _preloadVehicleModel() {
    if (this.vehicleModel) return Promise.resolve(this.vehicleModel);
    if (this._vehiclePromise) return this._vehiclePromise;
    const loader = new GLTFLoader();
    const url = new URL('assets/models/abandoned_car.glb', document.baseURI).href;
    this._vehiclePromise = loader.loadAsync(url).then(gltf => {
      this.vehicleModel = gltf.scene;
      this.vehicleModel.updateMatrixWorld(true);
      return this.vehicleModel;
    }).catch(error => {
      console.warn('Vehicle model unavailable; fallback to 1990s-family-sedan.glb', error);
      const fallbackUrl = new URL('assets/models/1990s-family-sedan.glb', document.baseURI).href;
      return loader.loadAsync(fallbackUrl).then(gltf => {
        this.vehicleModel = gltf.scene;
        this.vehicleModel.updateMatrixWorld(true);
        return this.vehicleModel;
      });
    }).catch(err => {
      console.warn('All vehicle models unavailable.', err);
      this._vehiclePromise = null;
      return null;
    });
    return this._vehiclePromise;
  }

  _mountVehicleModels(W, vehicles = []) {
    if (!vehicles.length) return;
    if (!this.vehicleModel) {
      this._preloadVehicleModel().then(() => {
        if (this.vehicleModel && this.world === W) this._mountVehicleModels(W, vehicles);
      });
      return;
    }
    const bounds = new THREE.Box3().setFromObject(this.vehicleModel);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const scale = Math.min(4.15 / Math.max(size.z, 0.01), 1.9 / Math.max(size.x, 0.01));
    for (const cfg of vehicles) {
      const root = new THREE.Group();
      root.name = `vehicle-${cfg.puzzle || cfg.opening || 'town-car'}`;
      root.position.set(cfg.x, 0, cfg.z);
      root.rotation.y = cfg.yaw || 0;
      const car = this.vehicleModel.clone(true);
      car.scale.setScalar(scale);
      car.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
      car.traverse(object => {
        if (!object.isMesh) return;
        object.castShadow = true; object.receiveShadow = true;
        const tint = cfg.color || 0xffffff;
        const adjust = material => {
          const base = material.clone();
          if (base.color && tint !== 0xffffff) base.color.lerp(new THREE.Color(tint), 0.27);
          base.roughness = Math.max(0.3, Math.min(0.74, (base.roughness ?? 0.72) * 0.68));
          base.metalness = Math.min(0.32, (base.metalness ?? 0) * 0.24);
          base.envMapIntensity = 1.25;
          return base;
        };
        object.material = Array.isArray(object.material) ? object.material.map(adjust) : adjust(object.material);
      });
      root.add(car);
      if (cfg.headlights) {
        for (const side of [-1, 1]) {
          const target = new THREE.Object3D();
          target.position.set(side * 0.55, 0.12, 11.5);
          const lamp = new THREE.SpotLight(0xffdca7, 32, 30, Math.PI / 7, 0.72, 1.25);
          lamp.position.set(side * 0.39, 0.52, 1.66); lamp.target = target;
          root.add(lamp, target);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe4b2 }));
          bulb.position.copy(lamp.position); root.add(bulb);
        }
      }
      W.group.add(root);
    }
  }

  disposeWorld() {
    if (this.presence) { try { this.presence.dispose(); } catch (e) {} this.presence = null; }
    if (this.world) {
      const W = this.world; this.world = null;
      try { this.scene.remove(W.group); } catch (e) {}
      try { W.dispose(); } catch (e) { console.warn('world dispose', e); }
    }
    this.areaDef = null;
    this._target = null;
  }

  loadArea(areaId, opts = {}) {
    const def = AREA_DEFS[areaId];
    if (!def) throw new Error('Unknown area: ' + areaId);
    this.disposeWorld();
    this.clearExtras();
    const st = this.state;
    st.area = areaId;
    this.areaDef = def;
    const W = new World(this, areaId, this.materials);
    this.world = W;
    let res = null;
    try { res = def.build(W, this) || {}; } catch (e) { console.error('Failed to build area', areaId, e); this.lastBuildError = e; }
    try { W.finalize(); } catch (e) { console.error('World finalize failed', e); this.lastBuildError = e; }
    this.scene.add(W.group);
    this._mountVehicleModels(W, def.vehicles || []);
    const env = W.env = { ...(W.env || {}), ...(def.env || {}) };
    this.scene.background = new THREE.Color(env.sky ?? 0x050708);
    this.scene.fog = new THREE.FogExp2(env.fog ?? 0x050708, env.fogDensity ?? 0.03);
    try {
      if (env.hemi) W.addHemi(env.hemi.sky, env.hemi.ground, env.hemi.intensity);
      if (env.moon) { W.env.sunExtent = env.moon.shadowExtent || 45; W.addMoon(env.moon.color, env.moon.intensity, true, env.moon.dir); }
    } catch (e) { console.warn('env lights', e); }
    this.extraGroup = new THREE.Group(); this.extraGroup.name = 'extras-' + areaId; this.scene.add(this.extraGroup);
    this.setupRain(env.rain || 0);

    // reconcile locks with persistent progress (world.addDoor already restored open/closed state)
    for (const d of W.doors.values()) {
      if (d.requiresFlag && st.flags[d.requiresFlag]) { d.requiresFlag = null; d.locked = false; }
      if (d.puzzle && st.puzzles[d.puzzle]) {
        d.puzzle = null; d.locked = false;
        if (st.doors[d.id] === undefined) W.setDoorOpen(d.id, true, { instant: true, silent: true });
      }
      if (d.requiresItem && this.hasItem(d.requiresItem)) { d.requiresItem = null; d.locked = false; }
    }
    for (const pid of (W._puzzleScreens ? [...W._puzzleScreens.keys()] : [])) {
      if (st.puzzles[pid]) { try { markSolved(W, pid); } catch (e) {} }
    }

    this.presence = new Presence(this, W, def.presence || { active: false });
    try { def.sync?.(W, this); } catch (e) { console.warn('area sync failed', e); }

    const sp = opts.player || res?.spawn || def.spawn || { x: 0, z: 0, yaw: 0 };
    const spState = st.player;
    spState.x = Number.isFinite(sp.x) ? sp.x : 0;
    spState.z = Number.isFinite(sp.z) ? sp.z : 0;
    spState.yaw = Number.isFinite(sp.yaw) ? sp.yaw : 0;
    spState.pitch = Number.isFinite(sp.pitch) ? sp.pitch : 0;
    if (!(spState.health > 0)) spState.health = 100;
    this.player.reset({ x: spState.x, z: spState.z, yaw: spState.yaw, pitch: spState.pitch });
    this.player.pos.x = spState.x; this.player.pos.z = spState.z;
    if (sp.vehicle) this.player.enterVehicle(sp.vehicle);

    this.ui.setHudVisible(true);
    this.ui.setPrompt(''); this.ui.setDetection(false); this._detState = '';
    this.ui.clearSubtitle();
    try { this.audio.setAmbience(env.ambience || null); this.audio.setMusic(env.music || 'music_tension', 3.0); } catch (e) {}
    this.periodicSaveT = 0;
    this._areaSerial++;
    return W;
  }

  async transitionTo(areaId, opts = {}) {
    if (!AREA_DEFS[areaId]) return false;
    if (this.transitioning) return false;
    if (this.world && areaId === this.state.area && !opts.force) return false;
    this.transitioning = true;
    this.mode = 'transition';
    this.keys.clear(); this.exitLock();
    this.ui.setPrompt(''); this._detState = ''; this.ui.setDetection(false);
    try {
      await this.ui.fadeOut(opts.fast ? 180 : 480);
      this.loadArea(areaId, opts);
      this.mode = 'playing';
      this.ui.setHudVisible(true);
      this.ui.areaTitle(this.areaDef.kicker, this.areaDef.name);
      this.state.lastCheckpoint = { area: areaId, x: +this.player.pos.x.toFixed(2), z: +this.player.pos.z.toFixed(2), yaw: +this.player.yaw.toFixed(3) };
      this.emitEvent('area:' + areaId);
      this.updateObjectiveHud();
      this.writeSlot('auto');
      this.ui.fadeIn(650);
      if (this.mode === 'playing') this.requestLock();
    } catch (e) {
      console.error('transition failed', areaId, e);
      this.lastBuildError = e;
      if (this.mode === 'transition') this.mode = 'playing';
    }
    this.transitioning = false;
    return true;
  }

  // ========================================================================== new game / load / save
  async newGame() {
    if (this.transitioning || this._busy) return;
    this.ensureAudio();
    this._busy = true;
    try {
      this.ui.stopTape?.();
      if (this.puzzleUI.active) this.puzzleUI.close();
      this.ui.closeAllOverlays();
      this.ui.hideTitle();
      this.ui.el['ending-screen']?.classList.add('hidden');
      this.ui.el['death-screen']?.classList.add('hidden');
      this.ui.clearSubtitle(); this.ui.setPrompt(''); this.ui.setDetection(false); this.ui.setHudVisible(false);
      this.keys.clear(); this.exitLock();
      this.cine = null; this._pendingCine = null; this._rayBusy = false;
      this.disposeWorld(); this.clearExtras();
      this.state = createState('forest'); this.stats = this.state.stats;
      this.loadArea('forest', { fresh: true, player: {
        x: 0.36, z: 27.2, yaw: 0, pitch: 0,
        vehicle: { x: 0.36, z: 27.2, yaw: 0, eye: 1.12, exitX: -1.9, exitZ: 27.2, exitYaw: 0 }
      } });
      this.mode = 'playing';
      this.ui.setHudVisible(false);
      this.ui.setPrompt('');
      const f = this.ui.el.fade;
      if (f) { f.style.transitionDuration = '0ms'; f.classList.remove('on'); }
      this._busy = false;
      this._runCinematic('intro', CINEMATICS.intro.lines, CINEMATICS.intro.titles || [], () => {
        this.ui.setHudVisible(true);
        if (this.player?.inVehicle) this.player.exitVehicle();
        this.ui.areaTitle(this.areaDef.kicker, this.areaDef.name);
        this.state.lastCheckpoint = { area: 'forest', x: -1.9, z: 27.2, yaw: 0 };
        this.emitEvent('area:forest');
        this.updateObjectiveHud();
        this.ui.fadeIn(650);
        this.requestLock();
      }, { worldless: false, mark: 'intro', tail: 0.9 });
    } catch (e) {
      console.error('newGame failed', e);
      this._busy = false;
    }
  }

  async continueGame() {
    if (this.mode !== 'menu' && this.mode !== 'boot') return;
    this.ensureAudio();
    let best = null, bestT = -1;
    for (const id of SLOT_IDS) {
      const m = this.getSlot(id);
      if (m && (m.savedAt || 0) > bestT) { bestT = m.savedAt || 0; best = id; }
    }
    if (!best) { this.ui.toast('No saved game found.'); return; }
    await this.loadFromSlot(best);
  }

  async loadFromSlot(id) {
    let data = null;
    try {
      const raw = localStorage.getItem('hb_save_' + id);
      if (!raw) { this.ui.toast('That save slot is empty.'); return false; }
      data = JSON.parse(raw);
    } catch (e) { console.warn('loadFromSlot read', e); return false; }
    if (!data || !data.state || !AREA_DEFS[data.state.area]) { this.ui.toast('That save could not be read.'); return false; }
    this.ensureAudio();
    this.transitioning = false; this._busy = false; this._rayBusy = false;
    const f = this.ui.el.fade;
    if (f) { f.style.transitionDuration = '0ms'; f.classList.add('on'); }
    try { this.ui.stopTape?.(); } catch (e) {}
    try { if (this.puzzleUI.active) this.puzzleUI.close(); } catch (e) {}
    this.cine = null; this._pendingCine = null;
    this.keys.clear(); this.exitLock();
    this.ui.closeAllOverlays(); this.ui.hideTitle();
    this.ui.el['death-screen']?.classList.add('hidden');
    this.ui.el['ending-screen']?.classList.add('hidden');
    this.ui.el['cinematic-title']?.classList.add('hidden');
    this.ui.el['letterbox']?.classList.remove('on');
    this.ui.el['subtitle-cinematic']?.classList.add('hidden');
    this.ui.clearSubtitle();
    if (this.ui.el['fx-damage']) this.ui.el['fx-damage'].style.opacity = '0';
    this.state = normalizeState(data.state);
    this.stats = this.state.stats;
    try {
      this.loadArea(this.state.area, { player: { x: this.state.player.x, z: this.state.player.z, yaw: this.state.player.yaw, pitch: this.state.player.pitch } });
    } catch (e) { console.error('load failed', e); this.enterMenu(); return false; }
    this.mode = 'playing';
    this.ui.setHudVisible(true);
    this.ui.areaTitle(this.areaDef.kicker, this.areaDef.name);
    this.updateObjectiveHud();
    this.evaluateObjectives(true);
    this.ui.fadeIn(650);
    this.requestLock();
    return true;
  }

  async retryCheckpoint() {
    const st = this.state;
    const cp = st.lastCheckpoint && AREA_DEFS[st.lastCheckpoint.area] ? st.lastCheckpoint : null;
    const area = cp ? cp.area : (AREA_DEFS[st.area] ? st.area : 'forest');
    const def = AREA_DEFS[area];
    const pos = cp ? { x: cp.x, z: cp.z, yaw: cp.yaw ?? def.spawn.yaw ?? 0, pitch: 0 } : { ...def.spawn };
    const f = this.ui.el.fade;
    if (f) { f.style.transitionDuration = '0ms'; f.classList.add('on'); }
    try { this.ui.stopTape?.(); } catch (e) {}
    try { if (this.puzzleUI.active) this.puzzleUI.close(); } catch (e) {}
    this.keys.clear(); this.exitLock();
    this.ui.closeAllOverlays(); this.ui.hideTitle();
    this.ui.el['death-screen']?.classList.add('hidden');
    this.ui.el['ending-screen']?.classList.add('hidden');
    this.ui.el['cinematic-title']?.classList.add('hidden');
    this.ui.el['letterbox']?.classList.remove('on');
    this.ui.el['subtitle-cinematic']?.classList.add('hidden');
    this.ui.clearSubtitle();
    if (this.ui.el['fx-damage']) this.ui.el['fx-damage'].style.opacity = '0';
    this.cine = null; this._pendingCine = null; this._rayBusy = false; this.transitioning = false;
    st.player.health = 100; st.player.flashlightOn = !!(st.inv.items.flashlight > 0 && st.player.battery > 0);
    st.area = area;
    try {
      this.loadArea(area, { player: pos, fromCheckpoint: true });
    } catch (e) { console.error('retry failed', e); this.enterMenu(); return; }
    this.mode = 'playing';
    this.ui.setHudVisible(true);
    this.ui.areaTitle(def.kicker, def.name);
    this.updateObjectiveHud();
    this.ui.fadeIn(650);
    this.requestLock();
  }

  abandonToMenu(force = false) {
    if (this.mode === 'menu' || this.mode === 'boot') return;
    if (!force && this.world && this.player && this.mode === 'playing') {
      try { this.autoSave(); } catch (e) {}
    }
    this.enterMenu();
  }

  snapshotState() {
    const p = this.player, sp = this.state.player;
    if (p) {
      const hx = p.inVehicle ? p.vehicleExit?.x ?? p.pos.x : p.hiding ? (p.returnX ?? p.pos.x) : p.pos.x;
      const hz = p.inVehicle ? p.vehicleExit?.z ?? p.pos.z : p.hiding ? (p.returnZ ?? p.pos.z) : p.pos.z;
      sp.x = Math.round(hx * 1000) / 1000; sp.z = Math.round(hz * 1000) / 1000;
      sp.yaw = Math.round(((p.inVehicle ? p.vehicleExit?.yaw : p.yaw) || 0) * 10000) / 10000;
      sp.pitch = p.inVehicle ? 0 : Math.round((p.pitch || 0) * 10000) / 10000;
      sp.flashlightOn = p.inVehicle ? !!sp.flashlightOn : !!(p.flashOn && p.hasFlashlight());
    }
    this.state.version = 1;
    this.state.playtime = Math.round((this.state.playtime || 0) * 100) / 100;
    return JSON.parse(JSON.stringify(this.state));
  }

  _currentMainMission() {
    const done = this.state.objectives;
    return MAIN_MISSIONS.find(m => !done[m.id]) || null;
  }

  writeSlot(id) {
    if (!id) return null;
    const snap = this.snapshotState();
    const next = this._currentMainMission();
    const meta = {
      areaName: AREA_NAMES[snap.area] || snap.area,
      objective: snap.ending && ENDINGS[snap.ending] ? `Ending — ${ENDINGS[snap.ending].title}` : (next ? next.title : 'The Core'),
      playtime: Math.round(snap.playtime),
      objectivesDone: Object.keys(snap.objectives).length,
      savedAt: Date.now()
    };
    try {
      localStorage.setItem('hb_save_' + id, JSON.stringify({ meta, state: snap }));
      return meta;
    } catch (e) { console.warn('writeSlot failed', e); return null; }
  }

  autoSave() {
    if (!this.world || !this.player || !this.areaDef) return null;
    if (this.mode === 'menu' || this.mode === 'boot' || this.mode === 'dead') return null;
    if (this.mode === 'playing' || this.mode === 'paused' || this.mode === 'transition') {
      this.state.lastCheckpoint = {
        area: this.state.area,
        x: Math.round(this.player.pos.x * 100) / 100,
        z: Math.round(this.player.pos.z * 100) / 100,
        yaw: Math.round(this.player.yaw * 1000) / 1000
      };
    }
    return this.writeSlot('auto');
  }

  queueSave(delay = 0.8) {
    this._needAutosave = true;
    this._saveTimer = Math.min(this._saveTimer > 0 ? this._saveTimer : 999, delay);
  }

  saveToSlot(id) {
    if (!this.world || !this.player || this.mode === 'menu' || this.mode === 'boot') return false;
    if (!SLOT_IDS.includes(id) || id === 'auto') return false;
    const meta = this.writeSlot(id);
    if (meta) {
      try { this.audio.sfx('save', { volume: 0.5 }); } catch (e) {}
      this.ui.toast(`Game saved — ${meta.areaName}`);
    }
    return !!meta;
  }

  getSlot(id) {
    try {
      const raw = localStorage.getItem('hb_save_' + id);
      if (!raw) return null;
      const data = JSON.parse(raw);
      return data && data.meta ? data.meta : null;
    } catch (e) { return null; }
  }

  deleteSlot(id) {
    try { localStorage.removeItem('hb_save_' + id); } catch (e) {}
    if (this.ui.el && this.ui.el['btn-continue']) this.ui.el['btn-continue'].disabled = !this.hasAnySave();
    return true;
  }

  hasAnySave() {
    return SLOT_IDS.some(id => !!this.getSlot(id));
  }

  // ========================================================================== pause / escape
  statsHtml() {
    const st = this.state;
    const done = OBJECTIVES.filter(o => st.objectives[o.id]).length;
    const row = (k, v) => `<div style="display:flex;justify-content:space-between;gap:18px;padding:3px 0;border-bottom:1px solid rgba(217,211,195,.07)"><span style="color:#7d7b71;letter-spacing:.18em;font-size:8px">${k}</span><b style="color:#d9d3c3;font-weight:400;letter-spacing:.06em">${v}</b></div>`;
    return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:0 26px;text-align:left">
      ${row('AREA', AREA_NAMES[st.area] || st.area)}${row('PLAY TIME', formatPlaytime(st.playtime))}
      ${row('OBJECTIVES', `${done} / ${OBJECTIVES.length}`)}${row('LOCKS SOLVED', `${Object.keys(st.puzzles).length} / ${Object.keys(PUZZLES).length}`)}
      ${row('DOCUMENTS', `${Object.keys(st.docs).length} / ${Object.keys(DOCUMENTS).length}`)}${row('RECORDINGS', `${Object.keys(st.recs).length} / ${Object.keys(RECORDINGS).length}`)}
      ${row('DEATHS', String(st.stats.deaths || 0))}${row('ESCAPES', String(st.stats.escapes || 0))}
    </div>`;
  }

  pause() {
    if (this.mode !== 'playing' || this.puzzleUI.active) return;
    if (this.ui.anyOpen()) return;
    this.mode = 'paused';
    this.keys.clear(); this.exitLock();
    this.ui.setPrompt(''); this._detState = ''; this.ui.setDetection(false);
    this.ui.showPause(this.statsHtml());
    try { this.audio.ui('click'); } catch (e) {}
  }

  resume() {
    if (this.mode !== 'paused') return;
    this.ui.closeOverlay('pause-modal');
    for (const id of ['settings-modal', 'slots-modal', 'confirm-modal', 'modal-root']) {
      if (this.ui.open.has(id)) this.ui.closeOverlay(id);
    }
    this.ui._confirmCb = null;
    this.mode = 'playing';
    this.ensureAudio();
    this.requestLock();
  }

  handleEscape() {
    if (this.mode === 'cinematic') { this.skipCinematic(); return; }
    if (this.puzzleUI.active) { try { this.puzzleUI.close(); } catch (e) {} return; }
    if (this.ui.open.has('confirm-modal')) {
      this.ui.closeOverlay('confirm-modal'); this.ui._confirmCb = null; return;
    }
    if (this.ui.open.has('modal-root')) { this.ui.closeOverlay('modal-root'); return; }
    for (const id of ['settings-modal', 'slots-modal']) {
      if (this.ui.open.has(id)) { this.ui.closeOverlay(id); return; }
    }
    if (this.ui.open.has('reader-modal')) { this.ui.closeReader(); return; }
    if (this.ui.open.has('inventory-modal')) { this.ui.closeOverlay('inventory-modal'); this.requestLock(); return; }
    if (this.ui.open.has('journal-modal')) {
      try { if (this.ui.tape) this.ui.stopTape(); } catch (e) {}
      this.ui.closeOverlay('journal-modal'); this.requestLock(); return;
    }
    if (this.ui.open.has('pause-modal')) { this.resume(); return; }
    if (this.mode === 'playing') { this.pause(); return; }
  }

  // ========================================================================== inventory
  inventoryStats() {
    const inv = this.state.inv;
    let slots = 0, weight = 0;
    for (const [id, c] of Object.entries(inv.items)) {
      if (!(c > 0)) continue;
      slots++;
      weight += (ITEMS[id]?.weight || 0) * c;
    }
    for (const bag of [inv.keys, inv.evidence]) {
      for (const [id, has] of Object.entries(bag)) if (has) weight += ITEMS[id]?.weight || 0;
    }
    return { slots, cap: PACK_CAP, weight };
  }

  hasItem(id) {
    if (!id) return false;
    const inv = this.state.inv;
    return !!(inv.keys[id] || inv.evidence[id] || (inv.items[id] > 0));
  }

  giveItem(id, count = 1, opts = {}) {
    const it = ITEMS[id];
    if (!it) { console.warn('giveItem: unknown item', id); return false; }
    const inv = this.state.inv;
    count = Math.max(1, count | 0 || 1);
    if (it.type === 'key' || it.type === 'keycard') {
      inv.keys[id] = true;
      return true;
    }
    if (it.type === 'evidence') {
      inv.evidence[id] = 1;
      return true;
    }
    const cur = inv.items[id] || 0;
    if (cur <= 0) {
      if (!opts.force && this.inventoryStats().slots >= PACK_CAP) {
        this.ui.toast('Pack is full.');
        try { this.audio.sfx('error', { volume: 0.4 }); } catch (e) {}
        return false;
      }
    }
    inv.items[id] = cur + count;
    return true;
  }

  removeItem(id, count = 1) {
    const inv = this.state.inv;
    if (inv.items[id] > 0) {
      inv.items[id] -= count;
      if (inv.items[id] <= 0) delete inv.items[id];
      return true;
    }
    return false;
  }

  useItem(id) {
    const it = ITEMS[id];
    const inv = this.state.inv.items;
    if (!it || !(inv[id] > 0) || this.mode === 'dead' || this.mode === 'menu') return false;
    const sp = this.state.player;
    if (id === 'battery') {
      if (sp.battery >= 100) { this.ui.toast('The cell is already full.'); return false; }
      sp.battery = Math.min(100, sp.battery + 60);
      if (!this.hasItem('flashlight')) { /* still charges the spare cell in the torch slot */ }
      this.removeItem(id, 1);
      try { this.audio.sfx('flashlight', { volume: 0.5, rate: 0.9 }); } catch (e) {}
      this.ui.toast('Battery replaced. Cell at ' + Math.round(sp.battery) + '%.');
      this.emitEvent('use:battery');
      this.queueSave(0.8);
      return true;
    }
    if (id === 'medkit' || id === 'bandage') {
      if (sp.health >= 100) { this.ui.toast('You are not hurt.'); return false; }
      const gain = id === 'medkit' ? 55 : 22;
      sp.health = Math.min(100, sp.health + gain);
      this.removeItem(id, 1);
      try { this.audio.sfx('pickup', { volume: 0.45, rate: 0.8 }); } catch (e) {}
      this.ui.toast(id === 'medkit' ? 'Wounds dressed. You feel steadier.' : 'Bandaged the worst of it.');
      this.emitEvent('use:' + id);
      this.queueSave(0.8);
      return true;
    }
    if (it.usable) { this.ui.toast('Nothing happens.'); return false; }
    this.ui.toast('That is not something you can use directly.');
    return false;
  }

  combineItems(a, b) {
    if (!a || !b || a === b) return null;
    const inv = this.state.inv.items;
    if (!(inv[a] > 0) || !(inv[b] > 0)) return null;
    for (const c of COMBINES) {
      if ((c.a === a && c.b === b) || (c.a === b && c.b === a)) {
        const before = { ...inv };
        inv[a] -= 1; if (inv[a] <= 0) delete inv[a];
        inv[b] -= 1; if (inv[b] <= 0) delete inv[b];
        const ok = this.giveItem(c.result, 1, { force: true });
        if (!ok) { this.state.inv.items = before; return null; }
        try { this.audio.sfx('success', { volume: 0.5, rate: 1.05 }); } catch (e) {}
        this.ui.toast(c.message || 'Combined.');
        this.emitEvent('combine:' + c.result);
        this.queueSave(0.8);
        return c.result;
      }
    }
    this.ui.toast('Those do not fit together.');
    try { this.audio.sfx('error', { volume: 0.35 }); } catch (e) {}
    return null;
  }

  // ========================================================================== documents / recordings
  giveDoc(ref, opts = {}) {
    if (!DOCUMENTS[ref]) { console.warn('giveDoc: unknown document', ref); return false; }
    const st = this.state;
    if (!st.docs[ref]) st.docs[ref] = Date.now();
    if (opts.emit !== false) this.emitEvent('read:' + ref);
    return true;
  }

  giveRec(ref) {
    if (!RECORDINGS[ref]) { console.warn('giveRec: unknown recording', ref); return false; }
    this.state.recs[ref] = true;
    return true;
  }

  // ========================================================================== events / objectives
  emitEvent(evt) {
    if (!evt || typeof evt !== 'string') return;
    const st = this.state;
    st.history.push(evt);
    if (st.history.length > 600) st.history.splice(0, st.history.length - 500);
    if (evt.startsWith('cinematic:')) {
      const name = evt.slice('cinematic:'.length);
      if (CINEMATICS[name] && !st.cinematics[name] && this.mode === 'playing' && !this.transitioning) {
        this.startCinematic(name);
      }
    }
    this.evaluateObjectives();
  }

  setFlag(name, value = true) {
    if (!name) return;
    this.state.flags[name] = value;
    if (value) this.emitEvent('flag:' + name);
    this.queueSave(0.8);
  }

  evaluateObjectives(silent = false) {
    const st = this.state; if (!st) return;
    const hist = st.history;
    const has = (e) => hist.includes(e);
    const push = (e) => { if (!has(e)) hist.push(e); };
    if (Object.keys(st.docs).length >= 20) push('docs:20');
    if (Object.keys(st.recs).length >= 10) push('recs:10');
    const pc = Object.keys(st.puzzles).length;
    if (pc >= 30) push('puzzles:30');
    if (pc >= 44) push('puzzles:44');
    let changed = true;
    while (changed) {
      changed = false;
      for (const o of OBJECTIVES) {
        if (st.objectives[o.id]) continue;
        if (!o.prereq.every(p => st.objectives[p])) continue;
        if (!has(o.event)) continue;
        st.objectives[o.id] = true; changed = true;
        if (!silent) {
          this.ui.notify('OBJECTIVE COMPLETE', `${o.id} — ${o.title}`, { dur: 4.2 });
          try { this.audio.ui('click', { volume: 0.5 }); } catch (e) {}
        }
      }
    }
    this.updateObjectiveHud();
    if (changed) this.queueSave(1.0);
  }

  updateObjectiveHud() {
    if (!this.ui || !this.ui.el) return;
    const st = this.state;
    const next = MAIN_MISSIONS.find(m => !st.objectives[m.id]);
    if (next) this.ui.setObjective(next.title, next.desc);
    else this.ui.setObjective('The Core', 'Make your final choice at the Core.');
  }

  activeObjectives() {
    const st = this.state;
    const first = MAIN_MISSIONS.find(m => !st.objectives[m.id]);
    const main = first ? [first.id] : [];
    const optional = OBJECTIVES.filter(o =>
      o.type === 'optional' && !st.objectives[o.id] &&
      o.prereq.every(p => st.objectives[p]) &&
      (o.area === 'any' || o.area === st.area)
    );
    return { main, optional };
  }

  // ========================================================================== pickups / doors / interactions
  handlePickup(entry) {
    const p = entry; if (!p || p.taken || !this.world) return;
    const st = this.state;
    if (p.kind === 'doc') {
      this.world.setPickupTaken(p.id, true); st.pickups[p.id] = true;
      try { this.audio.sfx('pickup', { volume: 0.5 }); } catch (e) {}
      this.giveDoc(p.ref);
      this.queueSave(0.8);
      this.ui.openDoc(p.ref);
    } else if (p.kind === 'recording') {
      this.world.setPickupTaken(p.id, true); st.pickups[p.id] = true;
      try { this.audio.sfx('pickup', { volume: 0.5 }); } catch (e) {}
      this.giveRec(p.ref);
      this.emitEvent('pickup:' + p.ref);
      this.queueSave(0.8);
      this.ui.openJournal('recordings');
      try { this.ui.playTape(p.ref); } catch (e) { console.warn('tape play failed', e); }
    } else {
      const ok = this.giveItem(p.ref, p.count || 1);
      if (!ok) return;
      this.world.setPickupTaken(p.id, true); st.pickups[p.id] = true;
      try { this.audio.sfx('pickup', { volume: 0.62 }); } catch (e) {}
      this.ui.toast(`Acquired: ${ITEMS[p.ref]?.name || p.ref}`);
      this.emitEvent('pickup:' + p.ref);
      this.queueSave(0.8);
    }
  }

  doorPrompt(d) {
    if (!d) return '';
    if (d.id === 'holding_cell_door' && !this.state.flags.ray_saved) return 'Holding cell — someone is inside';
    if (d.requiresFlag && !this.state.flags[d.requiresFlag]) return `Locked — ${d.name || 'door'}`;
    if (d.requiresItem) {
      const it = ITEMS[d.requiresItem];
      return this.hasItem(d.requiresItem) ? `Unlock with ${it ? it.name : 'item'}` : `Locked — needs ${it ? it.name : 'item'}`;
    }
    if (d.locked) return `Locked — ${d.name || 'door'}`;
    return (d.open ? 'Close ' : 'Open ') + (d.name || 'door');
  }

  onDoorInteract(d) {
    if (!d || !this.world) return;
    const st = this.state;
    if (d.id === 'holding_cell_door' && !st.flags.ray_saved) { this.rayEncounter(); return; }
    if (d.requiresFlag && !st.flags[d.requiresFlag]) {
      try { this.audio.sfx('door_locked', { volume: 0.6 }); } catch (e) {}
      this.ui.toast(d.lockedText || 'It’s locked.'); return;
    }
    if (d.requiresItem) {
      if (this.hasItem(d.requiresItem)) {
        const itName = ITEMS[d.requiresItem]?.name || 'key';
        this.world.unlockDoor(d.id, true);
        try { this.audio.sfx('success', { volume: 0.35, rate: 1.2 }); } catch (e) {}
        this.ui.toast(`Unlocked with ${itName}.`);
        this.makeNoise(this.player.pos, 3.5, 'door');
        this.emitEvent('door:unlock:' + d.id);
        this.queueSave(0.8);
        return;
      }
      try { this.audio.sfx('door_locked', { volume: 0.6 }); } catch (e) {}
      this.ui.toast(d.lockedText || 'It’s locked.');
      return;
    }
    if (d.locked) {
      try { this.audio.sfx('door_locked', { volume: 0.6 }); } catch (e) {}
      if (d.puzzle && !st.puzzles[d.puzzle]) {
        const def = PUZZLES[d.puzzle];
        this.ui.notify('LOCK ENGAGED', `Find the control for: ${def ? def.title : (d.name || 'the lock')}.`, { dur: 3.4 });
        this.ui.toast(`Locked. The ${def ? def.title : 'release'} must be engaged first.`);
      } else {
        this.ui.toast(d.lockedText || 'It’s locked.');
      }
      return;
    }
    const open = !d.open;
    this.world.setDoorOpen(d.id, open);
    this.makeNoise(this.player.pos, open ? 4.6 : 3.0, 'door');
  }

  rayEncounter() {
    if (this._rayBusy || this.mode !== 'playing' || this.ui.anyOpen() || this.puzzleUI.active) return;
    this._rayBusy = true;
    const lines = RAY_DIALOGUE.lines.map((l, i) => ({ t: 0.25 + i * 3.9, d: 3.7, speaker: l.speaker, text: l.text }));
    this._runCinematic('__ray', lines, [], () => {
      this._rayBusy = false;
      if (this.state.area !== 'facility' || this.mode !== 'playing' || this.state.flags.ray_saved) return;
      this.ui.confirm(CHOICES.ray.title, CHOICES.ray.prompt, () => this.acceptRay(), { yes: CHOICES.ray.accept, no: CHOICES.ray.decline });
    }, { worldless: false, mark: null, tail: 0.3 });
  }

  acceptRay() {
    const st = this.state, W = this.world;
    if (st.flags.ray_saved || !W) return;
    st.flags.ray_saved = true;
    st.doors.holding_cell_door = true;
    for (const d of W.doors.values()) {
      if (d.id === 'holding_cell_door') { d.locked = false; d.requiresFlag = null; d.puzzle = null; d.requiresItem = null; d.open = true; d.targetAngle = d.openAngle; d.angle = d.openAngle; d.pivot.rotation.y = d.angle; d.collider.active = false; }
    }
    if (W._rayGroup) W._rayGroup.visible = false;
    try { this.audio.sfx('success', { volume: 0.5 }); } catch (e) {}
    this.ui.notify('RAY OKONKWO FREED', 'He steps out of the holding cell, shielding his eyes from the dark.');
    this.ui.subtitle('RAY OKONKWO', 'I’ll find a way up. You go on — the descent lift is past the restricted wing.', 5.2);
    this.emitEvent('flag:ray_saved');
    this.queueSave(0.6);
  }

  handleInteraction(interact, entry) {
    if (!interact) return;
    if (interact.type === 'door') { this.onDoorInteract(entry); return; }
    if (interact.type === 'pickup') { this.handlePickup(entry); return; }
    if (interact.type === 'hide') { this.player.enterHide(entry); return; }
    if (interact.type === 'action' || interact.type === 'puzzle') {
      if (!entry) return;
      if (entry.type === 'puzzle' || entry.puzzle) { this.openPuzzle(entry.puzzle); return; }
      if (typeof entry.onInteract === 'function') {
        try { entry.onInteract(this, entry); } catch (e) { console.error('interact failed', e); }
      }
    }
  }

  onInteract() {
    if (this.mode !== 'playing' || this.ui.anyOpen() || this.puzzleUI.active || this.transitioning) return;
    const p = this.player;
    if (p.inVehicle) { p.exitVehicle(); return; }
    if (p.hiding) { p.exitHide(); return; }
    const t = p.raycastTarget(this.world);
    if (!t) return;
    this._target = t;
    this.handleInteraction(t.interact, t.entry);
  }

  makeNoise(pos, radius, type = 'step') {
    if (!this.presence || !this.presence.active) return;
    let r = radius;
    const diff = this.settings.difficulty;
    if (diff === 'story') r *= 0.85; else if (diff === 'nightmare') r *= 1.12;
    try { this.presence.hearNoise(pos, r, type); } catch (e) {}
  }

  resolvePlayerCollisions(radius, bodyHeight) {
    const W = this.world; if (!W || !W.colliders) return;
    const p = this.player.pos;
    const cols = W.colliders;
    // Same solver as util.resolveCollisions, inlined over active colliders only.
    for (let iter = 0; iter < 3; iter++) {
      let moved = false;
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i];
        if (!c.active) continue;
        if (c.minY >= p.y + bodyHeight || c.maxY <= p.y + 0.05) continue;
        if (!c.intersectsCircle(p.x, p.z, radius)) continue;
        const cx = clamp(p.x, c.minX, c.maxX), cz = clamp(p.z, c.minZ, c.maxZ);
        let dx = p.x - cx, dz = p.z - cz;
        let d = Math.hypot(dx, dz);
        if (d < 1e-6) {
          const l = p.x - c.minX, r = c.maxX - p.x, t = p.z - c.minZ, b = c.maxZ - p.z;
          const m = Math.min(l, r, t, b);
          if (m === l) p.x = c.minX - radius; else if (m === r) p.x = c.maxX + radius;
          else if (m === t) p.z = c.minZ - radius; else p.z = c.maxZ + radius;
          moved = true; continue;
        }
        const push = radius - d;
        if (push > 0) { p.x += (dx / d) * push; p.z += (dz / d) * push; moved = true; }
      }
      if (!moved) break;
    }
  }

  footstepSurface() {
    const def = this.areaDef;
    return (def && def.surface) || 'concrete';
  }

  onChaseStart() {
    this.ui.glitch(320);
  }

  onChaseEnd() {
    if (this.mode === 'menu' || this.mode === 'dead' || this.mode === 'ending') return;
    const name = (this.areaDef && this.areaDef.env && this.areaDef.env.music) || 'music_tension';
    try { this.audio.setMusic(name, 2.5); } catch (e) {}
  }

  onPlayerDeath(line) {
    if (this.mode === 'dead' || this.mode === 'ending' || this.mode === 'menu') return;
    this.mode = 'dead';
    this.stats.deaths = (this.stats.deaths || 0) + 1;
    this.keys.clear(); this.exitLock();
    this.ui.setPrompt(''); this._detState = '';
    if (this._detState !== 'off') { this._detState = 'off'; this.ui.setDetection(false); }
    if (this.puzzleUI.active) { try { this.puzzleUI.close(); } catch (e) {} }
    try { if (this.presence) this.presence.deactivate(); } catch (e) {}
    try { this.audio.stopSpeech(); this.audio.setMusic(null, 1.0); this.audio.sfx('stinger', { volume: 0.55, rate: 0.7 }); } catch (e) {}
    this.ui.showDeath(line);
  }

  // ========================================================================== puzzles
  openPuzzle(id) {
    const def = PUZZLES[id];
    if (!def || !this.world) return;
    if (this.mode !== 'playing' || this.puzzleUI.active) return;
    if (this.state.puzzles[id]) { this.ui.toast('That lock has already been released.'); return; }
    if (def.requiresItem && !this.hasItem(def.requiresItem)) {
      const it = ITEMS[def.requiresItem];
      try { this.audio.sfx('error', { volume: 0.4 }); } catch (e) {}
      this.ui.notify('ITEM REQUIRED', it ? `You need a ${it.name}.` : `You need: ${def.requiresItem}`, { warn: true });
      this.ui.toast(it ? `You need: ${it.name}.` : 'Something is missing.');
      return;
    }
    this.keys.clear(); this.exitLock();
    this.ui.setPrompt('');
    this.puzzleUI.open(def, {
      onSolved: (p) => { this.onPuzzleSolved(p.id); },
      onClose: () => { /* stepping away leaves the lock engaged */ }
    });
  }

  onPuzzleSolved(id) {
    const def = PUZZLES[id];
    const st = this.state;
    if (!def) return false;
    if (st.puzzles[id]) return false;
    st.puzzles[id] = true;
    const rw = def.reward || {};
    if (rw.items) {
      for (const [iid, n] of Object.entries(rw.items)) this.giveItem(iid, n || 1, { force: true });
    }
    if (rw.recordings) {
      for (const rid of rw.recordings) { this.giveRec(rid); this.emitEvent('pickup:' + rid); }
    }
    if (rw.docs) {
      for (const did of rw.docs) this.giveDoc(did);
    }
    if (rw.flags) {
      for (const f of rw.flags) this.setFlag(f, true);
    }
    if (id === 'p_archive_photo' && !st.docs.d_archive_photo) {
      this.giveDoc('d_archive_photo');
    }
    const W = this.world;
    if (W) {
      for (const d of [...W.doors.values()]) {
        if (d.puzzle === id) { try { W.unlockDoor(d.id, true); } catch (e) { console.warn('unlock failed', d.id, e); } }
      }
      try { this.areaDef?.onSolve?.(id, this, W); } catch (e) { console.error('area onSolve failed', id, e); }
      try { markSolved(W, id); } catch (e) {}
    }
    this.emitEvent('puzzle:' + id);
    try { this.audio.sfx('success', { volume: 0.6 }); } catch (e) {}
    this.ui.notify('LOCK RELEASED', def.title, { dur: 4.0 });
    this.queueSave(0.8);
    return true;
  }

  // ========================================================================== finale / endings
  coreFinale() {
    if (this.mode !== 'playing' && this.mode !== 'paused') return;
    if (this.ui.open.has('modal-root')) return;
    const ch = CHOICES.finale, st = this.state;
    const sealOk = !!st.flags.charges_armed;
    const bcOk = !!st.flags.antenna_aligned;
    const btn = (id, idx, label, enabled, hint) => `
      <div style="margin-top:10px">
        <button class="menu-btn${enabled ? ' primary' : ''}" id="${id}" ${enabled ? '' : 'disabled'} style="width:100%;${enabled ? '' : 'opacity:.32;cursor:not-allowed'}"><span class="idx">${idx}</span>${label}</button>
        <div style="font-size:9px;letter-spacing:.06em;color:${enabled ? '#8b8779' : '#b06a5f'};margin:4px 0 0 38px">${hint}</div>
      </div>`;
    this.ui.openInfo(`
      <div class="panel-kicker">THE CORE — FINAL CHOICE</div>
      <h2 style="font-family:var(--serif);font-weight:400;font-size:36px;margin:6px 0 10px">${ch.title}</h2>
      <p style="font-family:var(--serif);font-style:italic;font-size:16px;line-height:1.6;color:#b6b0a1;max-width:560px">${ch.prompt}</p>
      <div style="margin-top:18px;max-width:560px">
        ${btn('fin-seal', '01', ch.seal, sealOk, sealOk ? 'Containment charges are armed. The Hollow can be put to sleep.' : 'Requires the Containment Charges to be armed on the lower level.')}
        ${btn('fin-descend', '02', ch.descend, true, 'Take Emily’s place. The valley will let you forget.')}
        ${btn('fin-broadcast', '03', ch.broadcast, bcOk, bcOk ? 'The surface antenna array is aligned and ready to transmit.' : 'Requires the Surface Antenna Array to be aligned on the lower level.')}
      </div>`);
    const wire = (id, key) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', () => { try { this.audio.ui('click'); } catch (e) {} this.finishGame(key); });
    };
    wire('fin-seal', 'seal'); wire('fin-descend', 'descend'); wire('fin-broadcast', 'broadcast');
  }

  finishGame(key) {
    if (!ENDINGS[key] || this.mode === 'ending') return false;
    const st = this.state;
    st.ending = key;
    try {
      const prev = JSON.parse(localStorage.getItem('hb_endings') || '{}') || {};
      prev[key] = { at: Date.now(), title: ENDINGS[key].title, playtime: Math.round(st.playtime || 0) };
      localStorage.setItem('hb_endings', JSON.stringify(prev));
    } catch (e) {}
    try { this.scene && this.scene.exists !== undefined; } catch (e) {}
    this.mode = 'ending';
    this.keys.clear(); this.exitLock();
    if (this.puzzleUI.active) { try { this.puzzleUI.close(); } catch (e) {} }
    try { this.presence?.deactivate(); } catch (e) {}
    try { this.audio.stopSpeech(); this.audio.setMusic('music_ending', 1.5); } catch (e) {}
    for (const id of [...this.ui.open]) { try { this.ui.closeOverlay(id); } catch (e) {} }
    this.ui._confirmCb = null;
    try { this.audio.sfx('stinger', { volume: 0.35, rate: 0.55 }); } catch (e) {}
    this.ui.setPrompt(''); this._detState = ''; this.ui.setDetection(false);
    this.emitEvent('ending:any');
    this.ui.setHudVisible(false);
    this.ui.showEnding(key);
    this.writeSlot('auto');
    this._needAutosave = false;
    return true;
  }

  // ========================================================================== cinematics
  startCinematic(name, opts = {}) {
    const def = CINEMATICS[name];
    if (!def) { opts.onDone?.(); return false; }
    if (opts.skipIfSeen !== false && this.state.cinematics[name]) { opts.onDone?.(); return false; }
    const req = { name, opts };
    if (this.mode === 'cinematic') { this._pendingCine = req; return true; }
    const worldless = opts.worldless ?? !this.world;
    this._runCinematic(name, def.lines || [], def.titles || [], opts.onDone, {
      worldless, mark: name, tail: opts.tail ?? 0.8
    });
    return true;
  }

  _runCinematic(name, lines, titles, onDone, opts = {}) {
    const worldless = !!opts.worldless;
    const ends = [...lines.map(l => l.t + l.d + 0.35), ...titles.map(x => x.t + x.d), 0];
    this.cine = {
      name, lines, titles, onDone, worldless, mark: opts.mark ?? null,
      t: 0, dur: Math.max(...ends) + (opts.tail ?? 0.7), curLine: -1, curTitle: -1,
      prevMode: this.mode
    };
    this.mode = 'cinematic';
    this.keys.clear(); this.exitLock();
    this.ui.setPrompt(''); this._detState = ''; this.ui.setDetection(false);
    this.ui.clearSubtitle();
    try { this.audio.stopSpeech(); } catch (e) {}
    this.ui.el['letterbox']?.classList.add('on');
    this.ui.el['cinematic-title']?.classList.add('hidden');
    this.ui.el['subtitle-cinematic']?.classList.add('hidden');
    this.ui.el['subtitle-cinematic']?.querySelector('.speaker')?.replaceChildren();
  }

  updateCinematic(dt) {
    const c = this.cine;
    if (!c) { this.mode = this.world ? 'playing' : 'menu'; return; }
    c.t += dt;
    let cur = -1;
    for (let i = 0; i < c.lines.length; i++) {
      const l = c.lines[i];
      if (c.t >= l.t && c.t < l.t + l.d + 0.35) { cur = i; break; }
    }
    if (cur !== c.curLine) {
      c.curLine = cur;
      const subC = this.ui.el['subtitle-cinematic'];
      if (cur < 0) {
        if (c.worldless && subC) subC.classList.add('hidden');
      } else {
        const l = c.lines[cur];
        if (c.worldless && subC) {
          const sp = subC.querySelector('.speaker'), tx = subC.querySelector('.text');
          if (sp) sp.textContent = l.speaker || '';
          if (tx) tx.textContent = l.text || '';
          subC.classList.remove('hidden');
        } else {
          this.ui.subtitle(l.speaker, l.text, Math.max(1.6, l.d + 0.45));
        }
        this._speakCineLine(l);
      }
    }
    let curT = -1;
    for (let i = 0; i < c.titles.length; i++) {
      const tt = c.titles[i];
      if (c.t >= tt.t && c.t < tt.t + tt.d) { curT = i; break; }
    }
    if (curT !== c.curTitle) {
      c.curTitle = curT;
      const el = this.ui.el['cinematic-title'];
      if (el) {
        if (curT < 0) el.classList.add('hidden');
        else {
          const tt = c.titles[curT];
          const k = el.querySelector('.cine-kicker'), m = el.querySelector('.cine-main'), s = el.querySelector('.cine-sub');
          if (k) k.textContent = tt.kicker || '';
          if (m) m.textContent = tt.main || '';
          if (s) s.textContent = tt.sub || '';
          el.classList.remove('hidden');
        }
      }
    }
    if (c.t >= c.dur) this.endCinematic();
  }

  skipCinematic() {
    if (this.mode === 'cinematic' && this.cine) this.endCinematic();
  }

  endCinematic() {
    const c = this.cine; if (!c) return;
    this.cine = null;
    this.ui.el['letterbox']?.classList.remove('on');
    this.ui.el['cinematic-title']?.classList.add('hidden');
    this.ui.el['subtitle-cinematic']?.classList.add('hidden');
    this.ui.clearSubtitle();
    try { this.audio.stopSpeech(); } catch (e) {}
    if (c.mark) this.state.cinematics[c.mark] = true;
    this.mode = this.world ? 'playing' : (c.worldless ? 'loading' : 'menu');
    const cb = c.onDone;
    if (typeof cb === 'function') {
      try { cb(); } catch (e) { console.error('cinematic callback failed', e); }
    }
    if (this.mode === 'playing' && this.world && !this.transitioning && !this.puzzleUI.active && !this.ui.anyOpen()) {
      this.queueSave(1.2);
    }
  }

  _speakCineLine(l) {
    if (!l || !l.text) return;
    try { if (typeof navigator !== 'undefined' && navigator.webdriver) return; } catch (e) {}
    const sp = l.speaker || '';
    let pitch = 0.82, rate = 0.9;
    if (/EMILY/.test(sp)) { pitch = 1.07; rate = 0.92; }
    else if (/KESSLER/.test(sp)) { pitch = 0.58; rate = 0.84; }
    else if (/RAY/.test(sp)) { pitch = 0.72; rate = 0.9; }
    else if (/RECORDING|INTERCOM|CORE/.test(sp)) { pitch = 0.74; rate = 0.86; }
    try { this.audio.speak(l.text, { pitch, rate }); } catch (e) {}
  }

  // ========================================================================== per-frame
  update(dt) {
    dt = clamp(Number(dt) || 0.016, 0.0001, 0.05);
    this.time += dt;
    const mode = this.mode;
    if (mode === 'cinematic') {
      this.updateCinematic(dt);
      this.updateRainVisual(dt);
      this.ui.update(dt);
      return;
    }
    if (mode === 'menu' || mode === 'boot') {
      this.updateMenu(dt);
      this.updateRainVisual(dt);
      this.ui.update(dt);
      return;
    }
    if (!this.world || !this.player) { this.ui.update(dt); return; }
    const paused = mode !== 'playing' || this.ui.anyOpen() || !!this.puzzleUI.active || this.transitioning;
    if (!paused) {
      this.state.playtime += dt;
      this.player.update(dt);
      if (this.world) this.world.update(dt, this.time, this);
      if (this.mode === 'playing' && !this.transitioning && this.world && !this.ui.anyOpen()) {
        if (this.presence) this.presence.update(dt);
        if (this.mode === 'playing' && !this.transitioning) this.afterSim(dt);
      }
    } else {
      this.ui.setPrompt('');
      if (this._detState !== 'off') { this._detState = 'off'; this.ui.setDetection(false); }
    }
    if (this.mode === 'playing' || this.mode === 'paused' || this.mode === 'transition') this.updateHud();
    this.updateRainVisual(dt);
    this.ui.update(dt);
    try { this.audio.updateListener(this.camera); } catch (e) {}
    if (this._needAutosave) {
      this._saveTimer -= dt;
      if (this._saveTimer <= 0) {
        this._needAutosave = false; this._saveTimer = 0;
        if (this.mode === 'playing' || this.mode === 'ending' || this.mode === 'paused' || this.mode === 'transition') this.autoSave();
      }
    }
    if (this.mode === 'playing' && !paused) {
      this.periodicSaveT += dt;
      if (this.periodicSaveT >= 20) {
        this.periodicSaveT = 0;
        if (!this.ui.anyOpen() && !this.puzzleUI.active && !this.transitioning) this.autoSave();
      }
    }
  }

  updateHud() {
    const p = this.player, ui = this.ui;
    if (!p || !ui) return;
    ui.updateVitals(p.health, p.stamina, p.battery, p.hasFlashlight(), p.flashOn && p.hasFlashlight(), p.crouching, p.battery < 15);
    ui.updateCompass(p.yaw);
  }

  afterSim(dt) {
    const p = this.player, W = this.world, ui = this.ui;
    let prompt = '';
    if (p.hiding) {
      prompt = 'Step out of hiding';
      this._target = null;
    } else {
      const t = p.raycastTarget(W);
      this._target = t;
      if (t) {
        const it = t.interact, e = t.entry;
        if (it.type === 'door') prompt = this.doorPrompt(e);
        else if (it.type === 'hide') prompt = e.kind === 'wardrobe' ? 'Hide in wardrobe' : 'Hide inside';
        else if (it.type === 'pickup') prompt = e.prompt || 'Pick up';
        else prompt = typeof e.prompt === 'function' ? e.prompt(this) : (e.prompt || 'Interact');
      }
    }
    ui.setPrompt(prompt);
    const pr = this.presence;
    const on = !!pr && pr.active && (pr.state === 'chase' || pr.detection > 0.45);
    const text = pr && pr.state === 'chase' ? 'IT SEES YOU' : 'IT IS LISTENING';
    const key = on ? 'on|' + text : 'off';
    if (this._detState !== key) {
      this._detState = key;
      ui.setDetection(on, text);
    }
  }

  // ========================================================================== debug / automation facade
  _makeDebugHooks() {
    const g = this;
    return {
      get game() { return g; },
      start(area = 'forest') { return g.debugStart(area); },
      newGame() { return g.newGame(); },
      continueGame() { return g.continueGame(); },
      skipCinematic() { g.skipCinematic(); return true; },
      startCinematic(name) { return g.startCinematic(name); },
      ending(key) { return g.finishGame(key); },
      finale() { g.coreFinale(); return true; },
      ray() { g.rayEncounter(); return true; },
      transition(area) { return g.transitionTo(area, { force: true }); },
      teleport(x, z, yaw) {
        if (!g.player) return null;
        const y = Number.isFinite(yaw) ? yaw : g.player.yaw;
        g.player.setPos(x, z, y);
        g.state.player.x = x; g.state.player.z = z; g.state.player.yaw = y;
        return { x, z, yaw: y };
      },
      lookAt(x, z, pitch) {
        if (!g.player) return null;
        const p = g.player;
        const yaw = Math.atan2(-(x - p.pos.x), -(z - p.pos.z));
        p.setPos(p.pos.x, p.pos.z, yaw, Number.isFinite(pitch) ? pitch : p.pitch);
        return yaw;
      },
      look(dx, dy) { g.player?.look(dx, dy); return g.player ? { yaw: g.player.yaw, pitch: g.player.pitch } : null; },
      give(id, count = 1) { return g.giveItem(id, count, { force: true }); },
      solve(id) { return g.onPuzzleSolved(id); },
      openPuzzle(id) { g.openPuzzle(id); return !!g.puzzleUI.active; },
      emit(evt) { g.emitEvent(evt); return g.state.history.length; },
      state() { return g.state; },
      stats() { return g.inventoryStats(); },
      presence() { return g.presence; },
      ui() { return g.ui; },
      world() { return g.world; },
      rayTarget() { return g.player && g.world ? g.player.raycastTarget(g.world) : null; },
      interactFirst() { g.onInteract(); return true; },
      pause() { g.pause(); return g.mode; },
      resume() { g.resume(); return g.mode; },
      menu() { g.abandonToMenu(true); return g.mode; },
      tick(dt = 1 / 60, steps = 1) {
        for (let i = 0; i < steps; i++) g.update(dt);
        if (g.renderer && g.scene && g.camera) { try { g.renderer.render(g.scene, g.camera); } catch (e) {} }
        return { time: g.time, mode: g.mode };
      },
      find(id) {
        const W = g.world; if (!W) return null;
        const d = W.doors.get(id); if (d) return { type: 'door', id, x: d.x, z: d.z, open: d.open, locked: d.locked, puzzle: d.puzzle, requiresItem: d.requiresItem, requiresFlag: d.requiresFlag };
        const p = W.pickups.get(id); if (p) return { type: 'pickup', id, x: p.x, y: p.y, z: p.z, taken: p.taken, kind: p.kind, ref: p.ref };
        const it = W.interactables.get(id); if (it) return { type: 'interactable', id, x: it.mesh.position.x, y: it.mesh.position.y, z: it.mesh.position.z, kind: it.type, puzzle: it.puzzle };
        const h = W.hideSpots.get(id); if (h) return { type: 'hide', id, x: h.x, z: h.z, rotY: h.rotY };
        const z = W.zones.find(zz => zz.id === id); if (z) return { type: 'zone', id, x: z.x, z: z.z, w: z.w, d: z.d };
        return null;
      },
      listPickups() { return g.world ? [...g.world.pickups.values()].map(p => ({ id: p.id, kind: p.kind, ref: p.ref, x: p.x, z: p.z, taken: p.taken })) : []; },
      listDoors() { return g.world ? [...g.world.doors.values()].map(d => ({ id: d.id, x: d.x, z: d.z, open: d.open, locked: d.locked, puzzle: d.puzzle, requiresItem: d.requiresItem, requiresFlag: d.requiresFlag })) : []; },
      listInteractables() { return g.world ? [...g.world.interactables.values()].map(e => ({ id: e.id, type: e.type, puzzle: e.puzzle, x: e.mesh.position.x, z: e.mesh.position.z })) : []; },
      slots() { return SLOT_IDS.map(id => ({ id, meta: g.getSlot(id) })); }
    };
  }

  debugStart(area = 'forest') {
    if (!AREA_DEFS[area]) return false;
    this.ensureAudio();
    this._busy = false; this.transitioning = false; this._rayBusy = false;
    try { this.ui.stopTape?.(); } catch (e) {}
    try { if (this.puzzleUI.active) this.puzzleUI.close(); } catch (e) {}
    this.keys.clear(); this.exitLock();
    this.ui.closeAllOverlays(); this.ui.hideTitle();
    this.ui.el['death-screen']?.classList.add('hidden');
    this.ui.el['ending-screen']?.classList.add('hidden');
    this.ui.el['cinematic-title']?.classList.add('hidden');
    this.ui.el['letterbox']?.classList.remove('on');
    this.ui.el['subtitle-cinematic']?.classList.add('hidden');
    this.ui.clearSubtitle();
    if (this.ui.el['fx-damage']) this.ui.el['fx-damage'].style.opacity = '0';
    const f = this.ui.el.fade;
    if (f) { f.style.transitionDuration = '0ms'; f.classList.remove('on'); }
    this.cine = null; this._pendingCine = null;
    this.disposeWorld();
    this.state = createState(area); this.stats = this.state.stats;
    this.mode = 'playing';
    this.loadArea(area, { fresh: true });
    this.mode = 'playing';
    this.ui.setHudVisible(true);
    this.ui.areaTitle(this.areaDef.kicker, this.areaDef.name);
    this.emitEvent('area:' + area);
    this.updateObjectiveHud();
    this.autoSave();
    return true;
  }
}
