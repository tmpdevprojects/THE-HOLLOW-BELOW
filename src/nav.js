// Grid navigation mesh used by the Presence AI. Built automatically from
// walkable rectangles and collider boxes at the end of each area build.
export class NavGrid {
  constructor({ walkRects, blockers, cell = 0.5, margin = 0.28, noAIRects = [], bounds = null }) {
    this.cell = cell;
    this.walkRects = walkRects;
    this.noAIRects = noAIRects;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const r of walkRects) {
      minX = Math.min(minX, r.x - r.w / 2); maxX = Math.max(maxX, r.x + r.w / 2);
      minZ = Math.min(minZ, r.z - r.d / 2); maxZ = Math.max(maxZ, r.z + r.d / 2);
    }
    if (bounds) { minX = bounds.minX; maxX = bounds.maxX; minZ = bounds.minZ; maxZ = bounds.maxZ; }
    if (!isFinite(minX)) { minX = -10; maxX = 10; minZ = -10; maxZ = 10; }
    this.minX = minX; this.minZ = minZ;
    this.W = Math.ceil((maxX - minX) / cell) + 1;
    this.H = Math.ceil((maxZ - minZ) / cell) + 1;
    const n = this.W * this.H;
    this.rectMask = new Uint8Array(n);
    this.blocked = new Uint8Array(n);
    this.walkable = new Uint8Array(n);
    // rasterize walk rects
    for (const r of walkRects) this._raster(r, this.rectMask, 1, 0, false);
    // rasterize no-AI rects into blocked
    for (const r of noAIRects) this._raster(r, this.blocked, 1, 0, false);
    // rasterize colliders
    for (const c of blockers) {
      if (!c.active) continue;
      if (c.door) continue;
      if (c.noAI) continue;
      if (c.maxY < 0.55) continue;
      const r = { x: (c.minX + c.maxX) / 2, z: (c.minZ + c.maxZ) / 2, w: c.maxX - c.minX + margin * 2, d: c.maxZ - c.minZ + margin * 2 };
      this._raster(r, this.blocked, 1, 0, false);
    }
    for (let i = 0; i < n; i++) this.walkable[i] = (this.rectMask[i] && !this.blocked[i]) ? 1 : 0;
  }

  _raster(r, arr, val, pad, isBlock) {
    const c = this.cell;
    const x0 = Math.max(0, Math.floor((r.x - r.w / 2 - this.minX) / c));
    const x1 = Math.min(this.W - 1, Math.ceil((r.x + r.w / 2 - this.minX) / c));
    const z0 = Math.max(0, Math.floor((r.z - r.d / 2 - this.minZ) / c));
    const z1 = Math.min(this.H - 1, Math.ceil((r.z + r.d / 2 - this.minZ) / c));
    for (let zi = z0; zi <= z1; zi++) {
      const wz = this.minZ + zi * c;
      if (wz < r.z - r.d / 2 || wz > r.z + r.d / 2) continue;
      for (let xi = x0; xi <= x1; xi++) {
        const wx = this.minX + xi * c;
        if (wx < r.x - r.w / 2 || wx > r.x + r.w / 2) continue;
        arr[zi * this.W + xi] = val;
      }
    }
  }

  inBounds(x, z) {
    const xi = Math.floor((x - this.minX) / this.cell), zi = Math.floor((z - this.minZ) / this.cell);
    return xi >= 0 && zi >= 0 && xi < this.W && zi < this.H;
  }
  idxAt(x, z) {
    const xi = Math.floor((x - this.minX) / this.cell), zi = Math.floor((z - this.minZ) / this.cell);
    if (xi < 0 || zi < 0 || xi >= this.W || zi >= this.H) return -1;
    return zi * this.W + xi;
  }
  isWalkable(x, z) {
    const i = this.idxAt(x, z);
    return i >= 0 && this.walkable[i] === 1;
  }
  cellCenter(i) {
    const xi = i % this.W, zi = (i / this.W) | 0;
    return { x: this.minX + (xi + 0.5) * this.cell, z: this.minZ + (zi + 0.5) * this.cell };
  }
  nearestWalkable(x, z, maxRadius = 24) {
    let start = this.idxAt(x, z);
    if (start >= 0 && this.walkable[start]) return this.cellCenter(start);
    // spiral search in cells
    const cx = Math.floor((x - this.minX) / this.cell), cz = Math.floor((z - this.minZ) / this.cell);
    for (let r = 1; r <= maxRadius; r++) {
      let best = null, bestD = Infinity;
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const xi = cx + dx, zi = cz + dz;
          if (xi < 0 || zi < 0 || xi >= this.W || zi >= this.H) continue;
          if (this.walkable[zi * this.W + xi]) {
            const p = this.cellCenter(zi * this.W + xi);
            const d = (p.x - x) ** 2 + (p.z - z) ** 2;
            if (d < bestD) { bestD = d; best = p; }
          }
        }
      }
      if (best) return best;
    }
    return null;
  }

  lineClear(x1, z1, x2, z2) {
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const steps = Math.max(2, Math.ceil(dist / (this.cell * 0.5)));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      if (!this.isWalkable(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t)) return false;
    }
    return true;
  }

  findPath(sx, sz, tx, tz, maxIter = 16000) {
    let s = this.nearestWalkable(sx, sz, 12);
    let t = this.nearestWalkable(tx, tz, 30);
    if (!s || !t) return null;
    const start = this.idxAt(s.x, s.z), goal = this.idxAt(t.x, t.z);
    if (start < 0 || goal < 0) return null;
    if (start === goal) return [t];
    const W = this.W, H = this.H;
    const n = W * H;
    // A* with binary heap
    const gScore = new Float32Array(n).fill(Infinity);
    const fScore = new Float32Array(n).fill(Infinity);
    const came = new Int32Array(n).fill(-1);
    const closed = new Uint8Array(n);
    const heap = [];
    const gx = goal % W, gz = (goal / W) | 0;
    const h = (i) => {
      const x = i % W, z = (i / W) | 0;
      const dx = Math.abs(x - gx), dz = Math.abs(z - gz);
      return (dx + dz) + (Math.SQRT2 - 2) * Math.min(dx, dz);
    };
    const push = (i, f) => {
      heap.push([f, i]);
      let c = heap.length - 1;
      while (c > 0) {
        const p = (c - 1) >> 1;
        if (heap[p][0] <= heap[c][0]) break;
        [heap[p], heap[c]] = [heap[c], heap[p]]; c = p;
      }
    };
    const pop = () => {
      const top = heap[0]; const last = heap.pop();
      if (heap.length) {
        heap[0] = last; let p = 0;
        while (true) {
          let l = p * 2 + 1, r = l + 1, m = p;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === p) break;
          [heap[p], heap[m]] = [heap[m], heap[p]]; p = m;
        }
      }
      return top;
    };
    gScore[start] = 0; fScore[start] = h(start); push(start, fScore[start]);
    const dirs = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
    let iter = 0;
    while (heap.length && iter++ < maxIter) {
      const [, cur] = pop();
      if (closed[cur]) continue;
      closed[cur] = 1;
      if (cur === goal) break;
      const cx = cur % W, cz = (cur / W) | 0;
      for (const [dx, dz, cost] of dirs) {
        const nx = cx + dx, nz = cz + dz;
        if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
        const ni = nz * W + nx;
        if (!this.walkable[ni] || closed[ni]) continue;
        if (dx !== 0 && dz !== 0) {
          // prevent cutting diagonals through blocked corners
          if (!this.walkable[cz * W + nx] || !this.walkable[nz * W + cx]) continue;
        }
        const ng = gScore[cur] + cost;
        if (ng < gScore[ni]) {
          gScore[ni] = ng; came[ni] = cur;
          const f = ng + h(ni);
          fScore[ni] = f; push(ni, f);
        }
      }
    }
    if (came[goal] === -1 && goal !== start) return null;
    // reconstruct
    const path = [];
    let cur = goal, guard = 0;
    while (cur !== -1 && guard++ < 5000) {
      path.push(this.cellCenter(cur));
      if (cur === start) break;
      cur = came[cur];
    }
    path.reverse();
    // smooth path using walkable line-of-sight checks
    if (path.length > 2) {
      const out = [path[0]];
      let anchor = 0;
      while (anchor < path.length - 1) {
        let far = path.length - 1;
        while (far > anchor + 1 && !this.lineClear(path[anchor].x, path[anchor].z, path[far].x, path[far].z)) far--;
        out.push(path[far]);
        anchor = far;
      }
      return out;
    }
    return path;
  }
}
