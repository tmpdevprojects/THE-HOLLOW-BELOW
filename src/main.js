import * as THREE from 'three';
import { Game } from './game.js';
import { Materials } from './textures.js';
import { AudioSystem } from './audio.js';
import { createMobileControls } from './mobile_controls.js';
import { PUZZLES, OBJECTIVES, DOCUMENTS, RECORDINGS, ITEMS, ENDINGS, CINEMATICS, CHOICES, OBJECTIVE_MAP } from './content.js';

const canvas = document.getElementById('game');
const app = document.getElementById('app');
let bootError = null;

// ------------------------------------------------------------------ renderer
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
} catch (e) {
  bootError = e;
  console.error('WebGL renderer failed', e);
}
if (renderer) {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05080b);
scene.fog = new THREE.FogExp2(0x060a0d, 0.04);

const camera = new THREE.PerspectiveCamera(68, window.innerWidth / Math.max(1, window.innerHeight), 0.08, 140);
camera.rotation.order = 'YXZ';
scene.add(camera);

const audio = new AudioSystem();
let materials = null;
if (renderer) {
  try { materials = new Materials(renderer); } catch (e) { console.warn('Materials init failed', e); }
}

const game = new Game({ renderer, scene, camera, canvas, audio, materials });
const mobileControls = createMobileControls(game, app);

// ------------------------------------------------------------------ debug facade
const HB = game.debug;
HB.ready = false;
HB.frames = 0;
HB.bootError = bootError;
HB.THREE = THREE;
HB.content = { PUZZLES, OBJECTIVES, DOCUMENTS, RECORDINGS, ITEMS, ENDINGS, CINEMATICS, CHOICES, OBJECTIVE_MAP };
HB.forceSolveAll = () => {
  const st = game.state;
  let n = 0;
  for (const id of Object.keys(game.puzzleDefsAll || {})) { /* noop */ }
  return n;
};
window.HB = HB;
window.__game = game;

// ------------------------------------------------------------------ pointer lock
game.requestLock = () => {
  if (!renderer || !canvas.requestPointerLock || game.settings.mobileControls) return;
  if (document.pointerLockElement === canvas) return;
  if (game.mode !== 'playing' || game.ui.anyOpen() || game.puzzleUI.active || game.transitioning) return;
  try {
    const p = canvas.requestPointerLock();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch (e) { /* pointer lock unavailable (headless / iframe) */ }
};
game.exitLock = () => {
  try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
};

document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === canvas;
  if (locked) return;
  game.keys.clear();
  // Esc in a real browser exits pointer lock first; pause if we are actually in play.
  if (game.mode === 'playing' && !game.ui.anyOpen() && !game.puzzleUI.active && !game.transitioning && !game.cine) {
    game.pause();
  }
});
document.addEventListener('pointerlockerror', () => {});

// ------------------------------------------------------------------ mouse
canvas.addEventListener('mousedown', (ev) => {
  game.ensureAudio();
  if (ev.button !== 0) return;
  if (game.mode !== 'playing' || game.ui.anyOpen() || game.puzzleUI.active || game.transitioning) return;
  if (document.pointerLockElement !== canvas) { game.requestLock(); return; }
});
const audioUnlockEvent = window.PointerEvent ? 'pointerdown' : 'touchstart';
app.addEventListener(audioUnlockEvent, () => game.ensureAudio(), { capture: true, passive: true });
app.addEventListener('mousedown', () => game.ensureAudio(), { capture: true, passive: true });
window.addEventListener('mousemove', (ev) => {
  if (document.pointerLockElement !== canvas) return;
  if (game.mode !== 'playing' || game.ui.anyOpen() || game.puzzleUI.active || game.transitioning) return;
  const dx = Number(ev.movementX) || 0, dy = Number(ev.movementY) || 0;
  if (dx || dy) game.player.look(dx, dy);
});

// ------------------------------------------------------------------ keyboard
const MOVE_CODES = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight']);
const PREVENT = new Set(['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

window.addEventListener('keydown', (ev) => {
  game.ensureAudio();
  const code = ev.code;
  if (PREVENT.has(code)) ev.preventDefault();
  if (ev.repeat) return;
  const ui = game.ui, mode = game.mode;

  // cinematic skip
  if (mode === 'cinematic') {
    if (code === 'Space' || code === 'KeyE' || code === 'Enter' || code === 'Escape') { ev.preventDefault(); game.skipCinematic(); }
    return;
  }

  if (code === 'Escape') {
    ev.preventDefault();
    game.handleEscape();
    return;
  }
  if (code === 'KeyP') {
    if (ui.open.has('pause-modal')) game.resume();
    else if (mode === 'playing' && !ui.anyOpen() && !game.puzzleUI.active && !game.transitioning) game.pause();
    return;
  }

  // overlays that own the keyboard
  if (game.puzzleUI.active) return;
  const pausedOverlay = ui.open.has('pause-modal') || ui.open.has('confirm-modal') || ui.open.has('modal-root') ||
    ui.open.has('settings-modal') || ui.open.has('slots-modal') || ui.open.has('reader-modal');
  if (pausedOverlay) return;

  if (ui.open.has('inventory-modal')) {
    if (code === 'Tab' || code === 'KeyI') { game.exitLock(); ui.closeOverlay('inventory-modal'); }
    return;
  }
  if (ui.open.has('journal-modal')) {
    if (code === 'KeyJ') { try { ui.stopTape?.(); } catch (e) {} game.exitLock(); ui.closeOverlay('journal-modal'); }
    return;
  }

  if (mode !== 'playing' || game.transitioning) return;

  if (MOVE_CODES.has(code)) { game.keys.add(code); return; }

  switch (code) {
    case 'Tab': {
      ev.preventDefault();
      game.keys.clear();
      ui.openInventory();
      break;
    }
    case 'KeyJ': {
      game.keys.clear();
      ui.openJournal('objectives');
      break;
    }
    case 'KeyE': {
      game.onInteract();
      break;
    }
    case 'KeyF': {
      if (game.player) game.player.toggleFlashlight();
      break;
    }
    case 'KeyC':
    case 'ControlLeft':
    case 'ControlRight': {
      if (game.player) game.player.toggleCrouch();
      break;
    }
    case 'Space': {
      if (game.player) game.player.tryJump();
      break;
    }
    default: break;
  }
}, { passive: false });

window.addEventListener('keyup', (ev) => {
  game.keys.delete(ev.code);
});
window.addEventListener('blur', () => { game.keys.clear(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    game.keys.clear();
    if (game.mode === 'playing' && !game.ui.anyOpen() && !game.puzzleUI.active && !game.transitioning) game.pause();
  }
});

// ------------------------------------------------------------------ resize
function onResize() {
  const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
  if (renderer) renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', onResize);

// ------------------------------------------------------------------ main loop
let last = performance.now();
let errLogged = 0;
let running = true;

function frame(now) {
  if (!running) return;
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (!renderer) return;
  try {
    game.update(dt);
    mobileControls.update();
  } catch (e) {
    if (errLogged < 8) { errLogged++; console.error('frame update error', e); }
  }
  try {
    renderer.render(scene, camera);
  } catch (e) {
    if (errLogged < 8) { errLogged++; console.error('render error', e); }
  }
  HB.frames++;
  if (!HB.ready) HB.ready = true;
}

async function start() {
  if (bootError || !renderer) {
    const lt = document.getElementById('load-text');
    if (lt) lt.textContent = 'WebGL is unavailable in this browser. Enable hardware acceleration or try Chrome / Edge / Firefox.';
    HB.ready = true;
    return;
  }
  try {
    await game.boot();
  } catch (e) {
    console.error('boot failed', e);
    HB.bootError = e;
    const lt = document.getElementById('load-text');
    if (lt) lt.textContent = 'Failed to start: ' + (e && e.message ? e.message : e);
  }
  last = performance.now();
  requestAnimationFrame(frame);
}

// expose a way to stop the loop (tests)
HB.stopLoop = () => { running = false; };
HB.startLoop = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };

start();
