import * as THREE from 'three';

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s += 0x6D2B79F5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function valleyHeight(x, z, opts) {
  const floorEdge = opts.floorEdge ?? 29;
  const peakAt = opts.peakAt ?? 76;
  const height = opts.maxHeight ?? opts.height ?? 39;
  const centerZ = opts.centerZ ?? -10;
  const side = Math.abs(x);
  const t = smooth(floorEdge, peakAt, side);
  const localZ = z - centerZ;
  const ridge = 0.78 + 0.13 * Math.sin(localZ * 0.095 + Math.sign(x) * 1.3) + 0.09 * Math.sin(localZ * 0.22 + side * 0.045);
  const undulation = Math.max(0, Math.sin(localZ * 0.035 + side * 0.052)) * t * 2.6;
  return -0.06 + Math.max(0, height * t * ridge + undulation);
}

export function valleyHeightAt(x, z, opts = {}) {
  return valleyHeight(x, z, opts);
}

/** Background-only, triangulated valley slopes. The playable ground stays flat. */
export function addValleySides(W, opts = {}) {
  const maxX = opts.maxX ?? 72;
  const halfLength = opts.halfLength ?? 70;
  const floorEdge = opts.floorEdge ?? 16;
  const peakAt = opts.peakAt ?? maxX * 0.76;
  const height = opts.height ?? 28;
  const centerZ = opts.centerZ ?? 0;
  const nx = opts.segmentsX ?? 80, nz = opts.segmentsZ ?? 48;
  const vertices = new Float32Array((nx + 1) * (nz + 1) * 3);
  const uvs = new Float32Array((nx + 1) * (nz + 1) * 2);
  const indices = [];
  for (let j = 0; j <= nz; j++) {
    const z = centerZ - halfLength + (j / nz) * halfLength * 2;
    for (let i = 0; i <= nx; i++) {
      const x = -maxX + (i / nx) * maxX * 2;
      const y = valleyHeight(x, z, { floorEdge, peakAt, height, centerZ });
      const v = j * (nx + 1) + i, p = v * 3, uv = v * 2;
      vertices[p] = x; vertices[p + 1] = y; vertices[p + 2] = z;
      uvs[uv] = x / 18; uvs[uv + 1] = z / 18;
    }
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    indices.push(a, c, b, b, c, d);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const mat = W.mats.get('rock', {
    color: opts.color ?? 0x4a5149,
    roughness: 1,
    normalScale: 0.8,
    repeat: [1, 1]
  });
  return W.addMesh(geometry, mat, { cast: false });
}

/** Instanced conifers follow the triangulated valley slopes without touching the play space. */
export function addPineRidge(W, opts = {}) {
  const count = opts.count ?? 100;
  const random = rng(opts.seed ?? 53111);
  const floorEdge = opts.floorEdge ?? 29, peakAt = opts.peakAt ?? 76;
  const minZ = opts.minZ ?? -61, maxZ = opts.maxZ ?? 41, centerZ = opts.centerZ ?? -10;
  const heightOpts = { floorEdge, peakAt, maxHeight: opts.maxHeight ?? 39, centerZ };
  const trees = [];
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (floorEdge + 3.4 + random() * Math.max(1, peakAt - floorEdge - 10));
    const z = minZ + 2 + random() * (maxZ - minZ - 4);
    const h = 6.8 + random() * 5.8;
    trees.push({ x, z, y: valleyHeight(x, z, heightOpts) + 0.04, h, s: 0.76 + random() * 0.56, color: Math.floor(random() * 3) });
  }
  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.17, 1, 7);
  trunkGeo.translate(0, 0.5, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3d3026, roughness: 1 });
  const trunk = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const castShadow = opts.castShadow ?? true;
  trunk.castShadow = castShadow; trunk.receiveShadow = castShadow;
  const trunkScale = new THREE.Vector3(), position = new THREE.Vector3(), quaternion = new THREE.Quaternion(), matrix = new THREE.Matrix4(), instanceColor = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const t = trees[i]; position.set(t.x, t.y, t.z); trunkScale.set(1, t.h * 0.58, 1);
    matrix.compose(position, quaternion, trunkScale); trunk.setMatrixAt(i, matrix);
  }
  trunk.instanceMatrix.needsUpdate = true; trunk.computeBoundingSphere(); W.group.add(trunk);
  const cone = new THREE.ConeGeometry(1, 1, 7, 1);
  const palette = [0x2a4232, 0x35513b, 0x405b42];
  const tiers = [
    { r: 0.57, cy: 0.42, hy: 0.56 }, { r: 0.46, cy: 0.61, hy: 0.50 },
    { r: 0.35, cy: 0.78, hy: 0.43 }, { r: 0.25, cy: 0.92, hy: 0.36 }
  ];
  for (let tier = 0; tier < tiers.length; tier++) {
    const mesh = new THREE.InstancedMesh(cone, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.97 }), count);
    mesh.castShadow = castShadow; mesh.receiveShadow = castShadow;
    const cfg = tiers[tier];
    for (let i = 0; i < count; i++) {
      const t = trees[i]; position.set(t.x, t.y + t.h * cfg.cy, t.z);
      const scale = t.h * cfg.hy; trunkScale.set(t.s * cfg.r, scale, t.s * cfg.r);
      matrix.compose(position, quaternion, trunkScale); mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, instanceColor.setHex(palette[(t.color + tier) % palette.length]));
    }
    mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); W.group.add(mesh);
  }
  return trees.length;
}

/** Instanced broadleaf canopy clusters add a second tree silhouette on valley slopes. */
export function addBroadleafRidge(W, opts = {}) {
  const count = Math.max(0, Math.floor(opts.count ?? 90));
  if (!count) return 0;
  const random = rng(opts.seed ?? 91827);
  const floorEdge = opts.floorEdge ?? 29, peakAt = opts.peakAt ?? 76;
  const minZ = opts.minZ ?? -61, maxZ = opts.maxZ ?? 41, centerZ = opts.centerZ ?? -10;
  const heightOpts = { floorEdge, peakAt, maxHeight: opts.maxHeight ?? 39, centerZ };
  const trees = [];
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (floorEdge + 2.8 + random() * Math.max(1, peakAt - floorEdge - 11));
    const z = minZ + 2 + random() * (maxZ - minZ - 4);
    const h = 5.6 + random() * 3.8;
    trees.push({ x, z, y: Math.max(0, valleyHeight(x, z, heightOpts)), h, s: 0.78 + random() * 0.48, color: Math.floor(random() * 4) });
  }
  const castShadow = opts.castShadow ?? false;
  const trunkGeo = new THREE.CylinderGeometry(0.1, 0.17, 1, 7);
  trunkGeo.translate(0, 0.5, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x443429, roughness: 1 });
  const trunk = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  trunk.castShadow = castShadow; trunk.receiveShadow = castShadow;
  const scaleV = new THREE.Vector3(), position = new THREE.Vector3(), quaternion = new THREE.Quaternion(), matrix = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const t = trees[i]; position.set(t.x, t.y, t.z); scaleV.set(1, t.h * 0.62, 1);
    matrix.compose(position, quaternion, scaleV); trunk.setMatrixAt(i, matrix);
  }
  trunk.instanceMatrix.needsUpdate = true; trunk.computeBoundingSphere(); W.group.add(trunk);

  const canopyGeo = new THREE.IcosahedronGeometry(1, 1);
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.98 });
  const palette = [0x2d4633, 0x38513a, 0x435c3e, 0x4e6544];
  const axis = new THREE.Vector3(0, 1, 0), instanceColor = new THREE.Color();
  const clusters = [
    { x: 0, z: 0, cy: 0.68, sx: 0.34, sy: 0.34, sz: 0.32 },
    { x: -0.24, z: 0.04, cy: 0.58, sx: 0.29, sy: 0.25, sz: 0.28 },
    { x: 0.25, z: 0.02, cy: 0.59, sx: 0.29, sy: 0.26, sz: 0.28 },
    { x: 0.02, z: -0.2, cy: 0.61, sx: 0.27, sy: 0.25, sz: 0.29 },
    { x: 0.02, z: 0.2, cy: 0.62, sx: 0.27, sy: 0.25, sz: 0.29 }
  ];
  for (let cluster = 0; cluster < clusters.length; cluster++) {
    const cfg = clusters[cluster];
    const mesh = new THREE.InstancedMesh(canopyGeo, canopyMat, count);
    mesh.castShadow = castShadow; mesh.receiveShadow = castShadow;
    for (let i = 0; i < count; i++) {
      const t = trees[i];
      position.set(t.x + cfg.x * t.h * t.s, t.y + t.h * cfg.cy, t.z + cfg.z * t.h * t.s);
      quaternion.setFromAxisAngle(axis, (i * 1.618 + cluster * 0.73) % (Math.PI * 2));
      scaleV.set(t.h * cfg.sx * t.s, t.h * cfg.sy * t.s, t.h * cfg.sz * t.s);
      matrix.compose(position, quaternion, scaleV); mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, instanceColor.setHex(palette[(t.color + cluster) % palette.length]));
    }
    mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); W.group.add(mesh);
  }
  return trees.length;
}

/** Low-poly grass tufts grouped into a handful of materials for efficient rendering. */
export function addGrassFields(W, regions, opts = {}) {
  const random = rng(opts.seed ?? 78123);
  const palette = opts.palette ?? [0x46543b, 0x536145, 0x3c4a35, 0x60664b];
  const buckets = palette.map(() => []);
  const total = opts.tufts ?? 280;
  const eligible = regions.filter(r => (r.tufts ?? 1) > 0);
  const weight = eligible.reduce((s, r) => s + (r.tufts ?? 1), 0) || 1;
  for (let i = 0; i < total; i++) {
    let pick = random() * weight, region = eligible[0];
    for (const r of eligible) { pick -= r.tufts ?? 1; if (pick <= 0) { region = r; break; } }
    if (!region) continue;
    const x = region.x + (random() - 0.5) * region.w;
    const z = region.z + (random() - 0.5) * region.d;
    if (region.keepOut?.(x, z)) continue;
    const groundY = region.heightAt ? region.heightAt(x, z) : 0;
    const group = Math.floor(random() * palette.length);
    const blades = 4 + Math.floor(random() * 5);
    const scale = region.scale ?? 1;
    const verts = buckets[group];
    for (let b = 0; b < blades; b++) {
      const a = random() * Math.PI * 2;
      const len = (0.13 + random() * 0.22) * scale;
      const width = (0.025 + random() * 0.026) * scale;
      const ox = (random() - 0.5) * 0.25 * scale;
      const oz = (random() - 0.5) * 0.25 * scale;
      const dx = Math.cos(a), dz = Math.sin(a), lean = (random() - 0.5) * 0.14 * scale;
      const bx = x + ox, bz = z + oz;
      verts.push(
        bx - dz * width, groundY + 0.012, bz + dx * width,
        bx + dx * lean, groundY + 0.012 + len, bz + dz * lean,
        bx + dz * width, groundY + 0.012, bz - dx * width
      );
    }
  }
  for (let i = 0; i < buckets.length; i++) {
    const values = buckets[i];
    if (!values.length) continue;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(values, 3));
    geometry.computeVertexNormals();
    const mat = W.simple(palette[i], { roughness: 1, side: THREE.DoubleSide, envMapIntensity: 0.05 });
    W._batched(mat, geometry);
  }
}

/** Road ribbon through control points, kept as visual-only scenery. */
export function addRoadRibbon(W, points, width = 4.2, opts = {}) {
  if (points.length < 2) return null;
  const verts = [], uvs = [], indices = [];
  for (let i = 0; i < points.length; i++) {
    const prev = points[Math.max(0, i - 1)], next = points[Math.min(points.length - 1, i + 1)];
    const dx = next.x - prev.x, dz = next.z - prev.z;
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len, nz = dx / len;
    const p = points[i];
    verts.push(p.x + nx * width / 2, 0.014, p.z + nz * width / 2, p.x - nx * width / 2, 0.014, p.z - nz * width / 2);
    uvs.push(0, i * 0.8, 1, i * 0.8);
    if (i < points.length - 1) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return W.addMesh(geometry, W.mats.get('asphalt', { color: opts.color ?? 0x45494a, roughness: 0.92, metalness: 0.05, repeat: [1, 1] }), { cast: false });
}
