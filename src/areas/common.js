import { ITEMS, DOCUMENTS, RECORDINGS } from '../content.js';

// Unique pickup id generator scoped to the world/area.
export function pickId(W, ref) {
  if (!W._pickupSeq) W._pickupSeq = new Map();
  const n = (W._pickupSeq.get(ref) || 0) + 1;
  W._pickupSeq.set(ref, n);
  return `it_${W.areaId}_${ref}_${n}`;
}

export function doc(W, ref, x, y, z, rotY = 0) {
  if (!DOCUMENTS[ref]) console.warn('unknown doc', ref);
  return W.addPickup({ id: 'doc_' + ref, kind: 'doc', ref, x, y, z, rotY, prompt: 'Read ' + (DOCUMENTS[ref]?.title || 'document') });
}

export function rec(W, ref, x, y, z, rotY = 0) {
  if (!RECORDINGS[ref]) console.warn('unknown recording', ref);
  return W.addPickup({ id: 'rec_' + ref, kind: 'recording', ref, x, y, z, rotY, prompt: 'Take recording — ' + (RECORDINGS[ref]?.title || '') });
}

export function item(W, ref, x, y, z, opts = {}) {
  const it = ITEMS[ref] || {};
  let kind = opts.kind;
  if (!kind) kind = (it.type === 'key' || it.type === 'keycard') ? 'key' : it.type === 'evidence' ? 'evidence' : 'item';
  const id = opts.id || pickId(W, ref);
  const colorMap = {
    flashlight: 0x5d5a4a, battery: 0xb08a3a, medkit: 0xd8d8cf, bandage: 0xb9b39f,
    fuse_police: 0x9a8f78, fuse_hospital: 0x9a8f78, fuse_school: 0x9a8f78,
    keycard_l1: 0xb9c0bf, keycard_l2: 0x7a9fc0, keycard_l3: 0xd8d8d8,
    steel_rod: 0x777d80, valve_handle: 0x8b3f34, core_key: 0x2a3038
  };
  return W.addPickup({
    id, kind, ref, count: opts.count || 1, x, y: y + (opts.lift || 0), z, rotY: opts.rotY || 0,
    prompt: opts.prompt || (kind === 'key' ? 'Take ' : 'Pick up ') + (it.name || ref),
    color: opts.color ?? colorMap[ref] ?? 0x8d8062,
    emissive: opts.emissive
  });
}

export function evidence(W, ref, x, y, z, opts = {}) {
  return item(W, ref, x, y, z, { ...opts, kind: 'evidence' });
}

// Create an interactive wall/desk panel wired to a puzzle.
// `rotY` is the facing direction of the panel (0 faces +Z / south, PI faces north, PI/2 faces +X / east, -PI/2 faces west).
export function puzzlePanel(W, puzzle, x, y, z, opts = {}) {
  const rot = opts.rotY || 0;
  const w = opts.w ?? 0.52, h = opts.h ?? 0.38, d = opts.d ?? 0.1;
  const col = opts.color ?? 0x3a3f3e;
  const mesh = new THREE_Mesh(new THREE_Box(w, h, d), W.simple(col, { roughness: 0.5, metalness: 0.55 }));
  mesh.position.set(x, y, z); mesh.rotation.y = rot;
  mesh.castShadow = true; mesh.receiveShadow = true;
  W.group.add(mesh);
  if (opts.screen !== false) {
    // glowing screen strip
    const scr = new THREE_Mesh(new THREE_Plane((opts.sw ?? w * 0.72), (opts.sh ?? h * 0.52)), W.simple(opts.emissive ?? 0x3b6e63, { emissive: opts.emissive ?? 0x49a58e, emissiveIntensity: 1.1, roughness: 0.3 }));
    scr.position.set(x + Math.sin(rot) * (d / 2 + 0.006), y + (opts.sy ?? 0.03), z + Math.cos(rot) * (d / 2 + 0.006));
    scr.rotation.y = rot;
    W._puzzleScreens ??= new Map();
    W._puzzleScreens.set(puzzle, scr);
    W.group.add(scr);
  }
  const entry = W.addInteract({
    id: 'pz_' + puzzle, type: 'puzzle', puzzle, mesh, x, y, z, w, h, d, rotY: rot,
    prompt: opts.prompt || 'Examine ' + (opts.name || 'control panel')
  });
  entry.screen = W._puzzleScreens.get(puzzle);
  return entry;
}

// tiny imports of THREE classes without importing the whole namespace in each area file
import { Mesh as THREE_Mesh, BoxGeometry as THREE_Box, PlaneGeometry as THREE_Plane } from 'three';

// Annotate a solved-puzzle panel so it visibly changes.
export function markSolved(W, puzzle) {
  const scr = W._puzzleScreens?.get(puzzle);
  if (scr) { scr.material = W.simple(0x8fa77e, { emissive: 0x5fae6d, emissiveIntensity: 1.4, roughness: 0.4 }); }
}

// simple two-point helper for facing yaw from (x,z) toward (tx,tz)
export function faceYaw(x, z, tx, tz) { return Math.atan2(-(tx - x), -(tz - z)); }

// distance helper for placement rejection
export function clearOf(list, x, z, r = 2.2) {
  for (const p of list) if (Math.hypot(p.x - x, p.z - z) < r) return false;
  return true;
}
