export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => (v - a) / (b - a);
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const wrapAngle = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
export const angleLerp = (a, b, t) => a + wrapAngle(b - a) * t;
export const deg = (d) => d * Math.PI / 180;

let rngState = 918273645;
export function seedRng(s) { rngState = s >>> 0; }
export function rand() {
  rngState = (rngState * 1664525 + 1013904223) >>> 0;
  return rngState / 4294967296;
}
export const rrange = (a, b) => a + (b - a) * rand();
export const rint = (a, b) => Math.floor(a + (b - a + 1) * rand());
export const choice = (arr) => arr[Math.floor(rand() * arr.length)];
export const chance = (p) => rand() < p;

export function formatTime(sec) {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return (h ? h + ':' : '') + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}
export function formatDate(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) + ' · ' +
    d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}
export function formatPlaytime(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  return h ? `${h}h ${m}m` : `${m}m`;
}

export class AABB {
  constructor(minX, maxX, minZ, maxZ, minY = 0, maxY = 3, opts = {}) {
    this.minX = minX; this.maxX = maxX; this.minZ = minZ; this.maxZ = maxZ;
    this.minY = minY; this.maxY = maxY;
    this.door = !!opts.door;
    this.id = opts.id || null;
    this.tag = opts.tag || null;
    this.active = opts.active !== false;
  }
  contains(x, z, pad = 0) {
    return x >= this.minX - pad && x <= this.maxX + pad && z >= this.minZ - pad && z <= this.maxZ + pad;
  }
  intersectsCircle(x, z, r) {
    const cx = clamp(x, this.minX, this.maxX);
    const cz = clamp(z, this.minZ, this.maxZ);
    const dx = x - cx, dz = z - cz;
    return dx * dx + dz * dz < r * r;
  }
  static fromBox(x, z, w, d, h = 3, y0 = 0, opts = {}) {
    return new AABB(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y0, y0 + h, opts);
  }
}

// Resolve a circle against axis-aligned boxes, sliding along surfaces.
export function resolveCollisions(pos, radius, colliders, height = 1.7) {
  let hit = false;
  for (let iter = 0; iter < 3; iter++) {
    let moved = false;
    for (const c of colliders) {
      if (!c.active) continue;
      if (c.minY >= height || c.maxY <= 0.05) continue;
      if (!c.intersectsCircle(pos.x, pos.z, radius)) continue;
      const cx = clamp(pos.x, c.minX, c.maxX);
      const cz = clamp(pos.z, c.minZ, c.maxZ);
      let dx = pos.x - cx, dz = pos.z - cz;
      let d = Math.hypot(dx, dz);
      if (d < 1e-6) {
        // center inside box: push toward nearest edge
        const l = pos.x - c.minX, r = c.maxX - pos.x, t = pos.z - c.minZ, b = c.maxZ - pos.z;
        const m = Math.min(l, r, t, b);
        if (m === l) { pos.x = c.minX - radius; }
        else if (m === r) { pos.x = c.maxX + radius; }
        else if (m === t) { pos.z = c.minZ - radius; }
        else { pos.z = c.maxZ + radius; }
        moved = true; hit = true;
        continue;
      }
      const push = radius - d;
      if (push > 0) {
        pos.x += (dx / d) * push;
        pos.z += (dz / d) * push;
        moved = true; hit = true;
      }
    }
    if (!moved) break;
  }
  return hit;
}

// 2D segment vs AABB (slab method)
export function segmentAABB(x1, z1, x2, z2, c, pad = 0) {
  const minX = c.minX - pad, maxX = c.maxX + pad, minZ = c.minZ - pad, maxZ = c.maxZ + pad;
  let tmin = 0, tmax = 1;
  const dx = x2 - x1, dz = z2 - z1;
  if (Math.abs(dx) < 1e-9) {
    if (x1 < minX || x1 > maxX) return false;
  } else {
    let t1 = (minX - x1) / dx, t2 = (maxX - x1) / dx;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }
  if (Math.abs(dz) < 1e-9) {
    if (z1 < minZ || z1 > maxZ) return false;
  } else {
    let t1 = (minZ - z1) / dz, t2 = (maxZ - z1) / dz;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }
  return true;
}

export function lineBlocked(x1, z1, x2, z2, colliders, eyeHeight = 1.6) {
  for (const c of colliders) {
    if (!c.active) continue;
    if (c.maxY < 0.4 || c.minY > eyeHeight) continue;
    if (segmentAABB(x1, z1, x2, z2, c, 0.02)) return true;
  }
  return false;
}

export function pointInRects(x, z, rects) {
  for (const r of rects) {
    if (x >= r.x - r.w / 2 && x <= r.x + r.w / 2 && z >= r.z - r.d / 2 && z <= r.z + r.d / 2) return true;
  }
  return false;
}

export class EventBus {
  constructor() { this.map = new Map(); }
  on(name, fn) { if (!this.map.has(name)) this.map.set(name, new Set()); this.map.get(name).add(fn); return () => this.map.get(name).delete(fn); }
  emit(name, data) {
    const s = this.map.get(name);
    if (s) for (const fn of [...s]) { try { fn(data); } catch (e) { console.error('event', name, e); } }
    const a = this.map.get('*');
    if (a) for (const fn of [...a]) { try { fn({ name, data }); } catch (e) { console.error(e); } }
  }
}

export function weightedPick(entries) {
  const total = entries.reduce((s, e) => s + e.w, 0);
  let r = rand() * total;
  for (const e of entries) { r -= e.w; if (r <= 0) return e.v; }
  return entries[entries.length - 1].v;
}

export function disposeObject(obj) {
  obj.traverse?.(o => {
    if (o.geometry) o.geometry.dispose?.();
  });
}
