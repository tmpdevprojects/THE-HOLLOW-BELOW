import * as THREE from 'three';

const TAU = Math.PI * 2;
let seed = 1337;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
export function setSeed(s) { seed = s >>> 0; }
export function rnd(a = 0, b = 1) { return a + (b - a) * rand(); }
export function rndi(a, b) { return Math.floor(rnd(a, b + 1)); }
export function pick(arr) { return arr[Math.floor(rand() * arr.length)]; }

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function fillNoise(ctx, w, h, base, amp = 18, alpha = 1) {
  const img = ctx.createImageData(w, h);
  const [r, g, b] = hexToRgb(base);
  for (let i = 0; i < w * h; i++) {
    const n = (rand() - 0.5) * amp;
    const n2 = (rand() - 0.5) * amp * 0.5;
    img.data[i * 4] = Math.max(0, Math.min(255, r + n));
    img.data[i * 4 + 1] = Math.max(0, Math.min(255, g + n + n2));
    img.data[i * 4 + 2] = Math.max(0, Math.min(255, b + n2));
    img.data[i * 4 + 3] = 255 * alpha;
  }
  ctx.putImageData(img, 0, 0);
}

function grunge(ctx, w, h, count = 120, color = 'rgba(0,0,0,0.18)') {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = rand() * w, y = rand() * h;
    const r = 2 + rand() * (w * 0.06);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function streaks(ctx, w, h, count = 30, color = 'rgba(10,12,10,0.13)') {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h * 0.35;
    const len = h * (0.15 + rand() * 0.65);
    const ww = 1 + rand() * 6;
    const g = ctx.createLinearGradient(0, y, 0, y + len);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, ww, len);
  }
  ctx.restore();
}

function heightToNormal(heightCanvas, strength = 1.4) {
  const w = heightCanvas.width, h = heightCanvas.height;
  const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;
  const out = canvas(w, h);
  const octx = out.getContext('2d');
  const img = octx.createImageData(w, h);
  const lum = (x, y) => {
    x = (x + w) % w; y = (y + h) % h;
    const i = (y * w + x) * 4;
    return src[i] * 0.299 + src[i + 1] * 0.587 + src[i + 2] * 0.114;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (lum(x + 1, y) - lum(x - 1, y)) / 255 * strength;
      const dy = (lum(x, y + 1) - lum(x, y - 1)) / 255 * strength;
      const i = (y * w + x) * 4;
      img.data[i] = Math.max(0, Math.min(255, 128 + dx * 127));
      img.data[i + 1] = Math.max(0, Math.min(255, 128 + dy * 127));
      img.data[i + 2] = 255;
      img.data[i + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  return out;
}

function texFromCanvas(c, repeat = [1, 1], srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------------------------------------------------------------------
// Individual surface painters
// ---------------------------------------------------------------------------
const painters = {
  asphalt(ctx, w, h) {
    fillNoise(ctx, w, h, '#1b1c1e', 22);
    ctx.globalAlpha = 0.25;
    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = rand() > 0.5 ? '#2c2e31' : '#101112';
      const s = 1 + rand() * 3;
      ctx.fillRect(rand() * w, rand() * h, s, s);
    }
    ctx.globalAlpha = 1;
    grunge(ctx, w, h, 40, 'rgba(0,0,0,0.3)');
    // cracks
    ctx.strokeStyle = 'rgba(5,5,6,0.65)'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      let x = rand() * w, y = rand() * h;
      ctx.moveTo(x, y);
      for (let j = 0; j < 8; j++) { x += (rand() - 0.5) * 40; y += (rand() - 0.5) * 40; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  },
  concrete(ctx, w, h) {
    fillNoise(ctx, w, h, '#6b6a64', 24);
    grunge(ctx, w, h, 80, 'rgba(20,20,18,0.16)');
    streaks(ctx, w, h, 24);
    ctx.strokeStyle = 'rgba(40,40,38,0.25)'; ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); const x = rand() * w, y = rand() * h;
      ctx.moveTo(x, y); ctx.lineTo(x + (rand() - 0.5) * 90, y + (rand() - 0.5) * 90); ctx.stroke();
    }
  },
  concrete_dark(ctx, w, h) {
    fillNoise(ctx, w, h, '#3d3f3d', 16);
    grunge(ctx, w, h, 90, 'rgba(0,0,0,0.25)');
    streaks(ctx, w, h, 40, 'rgba(0,0,0,0.2)');
    ctx.globalAlpha = 0.2; ctx.fillStyle = '#777';
    for (let i = 0; i < 30; i++) ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2);
    ctx.globalAlpha = 1;
  },
  drywall(ctx, w, h) {
    fillNoise(ctx, w, h, '#9a9385', 10);
    grunge(ctx, w, h, 45, 'rgba(55,45,35,0.12)');
    streaks(ctx, w, h, 14, 'rgba(60,50,30,0.1)');
    // peeling patches
    ctx.globalAlpha = 0.15; ctx.fillStyle = '#5b5145';
    for (let i = 0; i < 12; i++) {
      const x = rand() * w, y = rand() * h;
      ctx.beginPath(); ctx.ellipse(x, y, 4 + rand() * 14, 2 + rand() * 8, rand() * TAU, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  },
  brick(ctx, w, h) {
    ctx.fillStyle = '#3b3430'; ctx.fillRect(0, 0, w, h);
    const bw = w / 8, bh = h / 16;
    for (let row = 0; row < 16; row++) {
      const off = (row % 2) * bw * 0.5;
      for (let col = -1; col < 9; col++) {
        const x = col * bw + off, y = row * bh;
        const v = 0.65 + rand() * 0.4;
        ctx.fillStyle = `rgb(${Math.floor(78 * v)},${Math.floor(55 * v)},${Math.floor(45 * v)})`;
        ctx.fillRect(x + 1, y + 1, bw - 2, bh - 2);
      }
    }
    grunge(ctx, w, h, 100, 'rgba(10,8,5,0.22)');
  },
  wood_floor(ctx, w, h) {
    ctx.fillStyle = '#4a3524'; ctx.fillRect(0, 0, w, h);
    const ph = h / 8;
    for (let row = 0; row < 8; row++) {
      const y = row * ph;
      const shade = 0.75 + rand() * 0.4;
      ctx.fillStyle = `rgb(${Math.floor(73 * shade)},${Math.floor(52 * shade)},${Math.floor(35 * shade)})`;
      ctx.fillRect(0, y + 1, w, ph - 2);
      ctx.strokeStyle = 'rgba(15,10,6,0.5)'; ctx.lineWidth = 1;
      for (let i = 0; i < 20; i++) {
        ctx.beginPath();
        const yy = y + rand() * ph;
        ctx.moveTo(0, yy);
        ctx.bezierCurveTo(w * 0.3, yy + (rand() - 0.5) * 5, w * 0.6, yy + (rand() - 0.5) * 5, w, yy + (rand() - 0.5) * 3);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(15,10,6,0.4)';
      ctx.fillRect(rand() * w, y, 1.5, ph);
    }
    grunge(ctx, w, h, 60, 'rgba(0,0,0,0.2)');
  },
  wood(ctx, w, h) {
    fillNoise(ctx, w, h, '#5a4029', 18);
    ctx.strokeStyle = 'rgba(30,20,10,0.35)'; ctx.lineWidth = 1;
    for (let i = 0; i < 80; i++) {
      const y = rand() * h;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(w * 0.3, y + (rand() - 0.5) * 8, w * 0.7, y + (rand() - 0.5) * 8, w, y); ctx.stroke();
    }
    grunge(ctx, w, h, 35, 'rgba(0,0,0,0.18)');
  },
  metal(ctx, w, h) {
    fillNoise(ctx, w, h, '#5a5d60', 12);
    ctx.globalAlpha = 0.2; ctx.fillStyle = '#a9adb0';
    for (let i = 0; i < 400; i++) ctx.fillRect(0, rand() * h, w, 0.5);
    ctx.globalAlpha = 1;
    grunge(ctx, w, h, 40, 'rgba(0,0,0,0.16)');
  },
  rust(ctx, w, h) {
    fillNoise(ctx, w, h, '#4e4a44', 18);
    for (let i = 0; i < 70; i++) {
      const x = rand() * w, y = rand() * h, r = 4 + rand() * 28;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${110 + rand() * 40},${55 + rand() * 20},${25 + rand() * 15},0.55)`);
      g.addColorStop(1, 'rgba(80,40,20,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
    grunge(ctx, w, h, 50, 'rgba(0,0,0,0.2)');
  },
  grass(ctx, w, h) {
    fillNoise(ctx, w, h, '#26301f', 22);
    for (let i = 0; i < 2600; i++) {
      const x = rand() * w, y = rand() * h;
      const g = 35 + rand() * 45;
      ctx.strokeStyle = `rgba(${Math.floor(g * 0.6)},${Math.floor(g)},${Math.floor(g * 0.45)},0.55)`;
      ctx.lineWidth = 0.7 + rand();
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rand() - 0.5) * 3, y - 2 - rand() * 7); ctx.stroke();
    }
    grunge(ctx, w, h, 50, 'rgba(0,0,0,0.22)');
  },
  dirt(ctx, w, h) {
    fillNoise(ctx, w, h, '#40372b', 26);
    grunge(ctx, w, h, 100, 'rgba(0,0,0,0.18)');
    ctx.globalAlpha = 0.3;
    for (let i = 0; i < 200; i++) {
      ctx.fillStyle = rand() > 0.5 ? '#5a4d3a' : '#2b241b';
      const s = 1 + rand() * 4;
      ctx.fillRect(rand() * w, rand() * h, s, s);
    }
    ctx.globalAlpha = 1;
  },
  bark(ctx, w, h) {
    fillNoise(ctx, w, h, '#3a2d22', 20);
    ctx.strokeStyle = 'rgba(12,8,5,0.6)'; ctx.lineWidth = 2;
    for (let i = 0; i < 45; i++) {
      const x = rand() * w;
      ctx.beginPath(); ctx.moveTo(x, 0);
      for (let y = 0; y < h; y += 12) ctx.lineTo(x + (rand() - 0.5) * 8, y);
      ctx.stroke();
    }
    grunge(ctx, w, h, 30, 'rgba(20,30,10,0.2)');
  },
  roof(ctx, w, h) {
    ctx.fillStyle = '#2d2c2b'; ctx.fillRect(0, 0, w, h);
    const rh = h / 10;
    for (let r = 0; r < 10; r++) {
      const off = (r % 2) * (w / 14);
      for (let c = -1; c < 8; c++) {
        const x = c * (w / 7) + off;
        const v = 0.7 + rand() * 0.35;
        ctx.fillStyle = `rgb(${Math.floor(45 * v)},${Math.floor(44 * v)},${Math.floor(42 * v)})`;
        ctx.fillRect(x + 1, r * rh, w / 7 - 2, rh - 1);
      }
    }
    grunge(ctx, w, h, 80, 'rgba(0,0,0,0.25)');
  },
  tile(ctx, w, h) {
    ctx.fillStyle = '#3d3a35'; ctx.fillRect(0, 0, w, h);
    const n = 8, s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = 0.72 + rand() * 0.2;
      ctx.fillStyle = `rgb(${Math.floor(185 * v)},${Math.floor(180 * v)},${Math.floor(166 * v)})`;
      ctx.fillRect(x * s + 1.5, y * s + 1.5, s - 3, s - 3);
    }
    grunge(ctx, w, h, 50, 'rgba(40,35,25,0.18)');
  },
  ceiling(ctx, w, h) {
    fillNoise(ctx, w, h, '#77746a', 12);
    const n = 4, s = w / n;
    ctx.strokeStyle = 'rgba(40,40,35,0.55)'; ctx.lineWidth = 2;
    for (let i = 0; i <= n; i++) { ctx.beginPath(); ctx.moveTo(i * s, 0); ctx.lineTo(i * s, h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * s); ctx.lineTo(w, i * s); ctx.stroke(); }
    grunge(ctx, w, h, 70, 'rgba(80,60,30,0.22)');
    ctx.globalAlpha = 0.2; ctx.fillStyle = '#6a5a35';
    for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.ellipse(rand() * w, rand() * h, 5 + rand() * 20, 3 + rand() * 10, rand() * TAU, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
  },
  carpet(ctx, w, h) {
    fillNoise(ctx, w, h, '#3d2d2c', 16);
    ctx.globalAlpha = 0.18;
    for (let i = 0; i < 700; i++) { ctx.fillStyle = rand() > 0.5 ? '#5a3d38' : '#241a19'; ctx.fillRect(rand() * w, rand() * h, 2, 2); }
    ctx.globalAlpha = 1;
    grunge(ctx, w, h, 50, 'rgba(0,0,0,0.2)');
  },
  fabric(ctx, w, h) {
    fillNoise(ctx, w, h, '#4c4942', 10);
    ctx.globalAlpha = 0.12; ctx.strokeStyle = '#aaa';
    for (let i = 0; i < h; i += 3) { ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke(); }
    ctx.globalAlpha = 1;
  },
  hospital(ctx, w, h) {
    ctx.fillStyle = '#9ba39a'; ctx.fillRect(0, 0, w, h);
    const s = w / 8;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const v = 0.9 + rand() * 0.12;
      ctx.fillStyle = `rgb(${Math.floor(155 * v)},${Math.floor(166 * v)},${Math.floor(155 * v)})`;
      ctx.fillRect(x * s + 1, y * s + 1, s - 2, s - 2);
    }
    grunge(ctx, w, h, 50, 'rgba(40,55,40,0.18)');
    streaks(ctx, w, h, 20, 'rgba(30,35,25,0.13)');
  },
  lab(ctx, w, h) {
    ctx.fillStyle = '#5d6664'; ctx.fillRect(0, 0, w, h);
    const pw = w / 4, ph = h / 4;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const v = 0.92 + rand() * 0.1;
      ctx.fillStyle = `rgb(${Math.floor(90 * v)},${Math.floor(100 * v)},${Math.floor(98 * v)})`;
      ctx.fillRect(x * pw + 2, y * ph + 2, pw - 4, ph - 4);
    }
    grunge(ctx, w, h, 40, 'rgba(20,25,22,0.2)');
  },
  rock(ctx, w, h) {
    fillNoise(ctx, w, h, '#3c3c3a', 28);
    ctx.strokeStyle = 'rgba(12,12,12,0.55)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 35; i++) {
      let x = rand() * w, y = rand() * h;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let j = 0; j < 5; j++) { x += (rand() - 0.5) * 45; y += (rand() - 0.5) * 45; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    grunge(ctx, w, h, 80, 'rgba(0,0,0,0.25)');
  },
  grate(ctx, w, h) {
    ctx.fillStyle = '#1b1c1c'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#4a4d4e';
    const n = 8, s = w / n;
    for (let i = 0; i < n; i++) { ctx.fillRect(i * s, 0, s * 0.4, h); ctx.fillRect(0, i * s, w, s * 0.4); }
    grunge(ctx, w, h, 30, 'rgba(0,0,0,0.3)');
  },
  paper(ctx, w, h) {
    fillNoise(ctx, w, h, '#c8bea8', 10);
    grunge(ctx, w, h, 30, 'rgba(100,80,50,0.08)');
    ctx.strokeStyle = 'rgba(70,60,40,0.18)'; ctx.lineWidth = 1;
    for (let i = 0; i < 20; i++) { const x = rand() * w; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + (rand() - 0.5) * 20, h); ctx.stroke(); }
  },
  blood(ctx, w, h) {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) {
      const x = rand() * w, y = rand() * h, r = 5 + rand() * 30;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(72,8,8,0.85)');
      g.addColorStop(0.6, 'rgba(48,4,4,0.55)');
      g.addColorStop(1, 'rgba(20,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
  }
};

export class Materials {
  constructor(renderer) {
    this.renderer = renderer;
    this.cache = new Map();
    this.texCache = new Map();
    this.pbrCache = new Map();
    this.pbrTextureCache = new Map();
    this.envMap = this.makeEnvMap();
    this.list = {};
    this._loadPbrAssets();
  }

  _loadPbrAssets() {
    const loader = new THREE.TextureLoader();
    const assets = {
      forest: 'forrest_ground_01',
      concrete: 'concrete_wall_007',
      asphalt: 'asphalt_01'
    };
    const load = (path) => new Promise(resolve => loader.load(path, resolve, undefined, () => resolve(null)));
    for (const [surface, asset] of Object.entries(assets)) {
      Promise.all([
        load(`assets/textures/${asset}_diff_1k.jpg`),
        load(`assets/textures/${asset}_nor_gl_1k.jpg`),
        load(`assets/textures/${asset}_rough_1k.jpg`)
      ]).then(([map, normal, roughness]) => {
        if (!map || !normal || !roughness) return;
        map.colorSpace = THREE.SRGBColorSpace;
        normal.colorSpace = THREE.NoColorSpace;
        roughness.colorSpace = THREE.NoColorSpace;
        this.pbrCache.set(surface, { map, normal, roughness });
        for (const material of this.cache.values()) {
          if (material.userData?.pbrSurface === surface) this._applyPbr(material, surface, material.userData.pbrRepeat);
        }
      });
    }
  }

  _applyPbr(material, surface, repeat = [1, 1]) {
    const source = this.pbrCache.get(surface);
    if (!source) return;
    const key = `${surface}:${repeat[0]}:${repeat[1]}`;
    let maps = this.pbrTextureCache.get(key);
    if (!maps) {
      const copy = (texture) => {
        const result = texture.clone();
        result.wrapS = result.wrapT = THREE.RepeatWrapping;
        result.repeat.set(repeat[0], repeat[1]);
        result.anisotropy = Math.min(8, this.renderer?.capabilities?.getMaxAnisotropy?.() || 8);
        result.needsUpdate = true;
        return result;
      };
      maps = { map: copy(source.map), normal: copy(source.normal), roughness: copy(source.roughness) };
      this.pbrTextureCache.set(key, maps);
    }
    material.map = maps.map;
    material.normalMap = maps.normal;
    material.roughnessMap = maps.roughness;
    material.needsUpdate = true;
  }

  makeEnvMap() {
    const faces = [];
    for (let i = 0; i < 6; i++) {
      const c = canvas(128, 128);
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, i === 2 ? '#29323d' : '#0a0c10');
      g.addColorStop(1, '#020203');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
      if (i === 2) {
        const rg = ctx.createRadialGradient(64, 40, 0, 64, 40, 50);
        rg.addColorStop(0, 'rgba(160,175,190,0.8)'); rg.addColorStop(1, 'rgba(30,40,50,0)');
        ctx.fillStyle = rg; ctx.fillRect(0, 0, 128, 128);
      }
      faces.push(c);
    }
    const cube = new THREE.CubeTexture(faces);
    cube.needsUpdate = true;
    cube.colorSpace = THREE.SRGBColorSpace;
    return cube;
  }

  texture(name, repeat = [1, 1], normalStrength = 1.2) {
    const key = name + repeat.join(',');
    if (this.texCache.has(key)) return this.texCache.get(key);
    const size = (name === 'asphalt' || name === 'grass' || name === 'concrete' || name === 'rock') ? 512 : 256;
    const c = canvas(size, size);
    const ctx = c.getContext('2d');
    (painters[name] || painters.concrete)(ctx, size, size);
    const map = texFromCanvas(c, repeat);
    const normal = texFromCanvas(heightToNormal(c, normalStrength), repeat, false);
    const entry = { map, normal };
    this.texCache.set(key, entry);
    return entry;
  }

  get(name, opts = {}) {
    if (typeof name === 'string' && name.startsWith('simple:')) {
      const hex = name.slice(7);
      const color = /^#[0-9a-fA-F]{6}$/.test(hex) ? parseInt(hex.slice(1), 16) : 0x808080;
      return this.simple(color, opts);
    }
    const key = name + JSON.stringify(opts);
    if (this.cache.has(key)) return this.cache.get(key);
    const repeat = opts.repeat || [1, 1];
    const { map, normal } = this.texture(name, repeat, opts.normalStrength ?? 1.2);
    let mat;
    const base = {
      map,
      normalMap: normal,
      normalScale: new THREE.Vector2(opts.normalScale ?? 0.55, opts.normalScale ?? 0.55),
      roughness: opts.roughness ?? 0.85,
      metalness: opts.metalness ?? 0.0,
      color: opts.color ?? 0xffffff,
      envMap: this.envMap,
      envMapIntensity: opts.envMapIntensity ?? 0.35
    };
    if (opts.transparent) {
      mat = new THREE.MeshStandardMaterial({ ...base, transparent: true, opacity: opts.opacity ?? 1, depthWrite: opts.depthWrite ?? false, alphaTest: opts.alphaTest ?? 0 });
    } else {
      mat = new THREE.MeshStandardMaterial(base);
    }
    if (opts.emissive) { mat.emissive = new THREE.Color(opts.emissive); mat.emissiveIntensity = opts.emissiveIntensity ?? 1; }
    if (opts.side) mat.side = opts.side;
    mat.name = name;
    const pbrSurface = name === 'asphalt' ? 'asphalt' : (name === 'dirt' || name === 'grass') ? 'forest' : name.startsWith('concrete') ? 'concrete' : null;
    if (pbrSurface) {
      mat.userData.pbrSurface = pbrSurface;
      mat.userData.pbrRepeat = repeat;
      this._applyPbr(mat, pbrSurface, repeat);
    }
    this.cache.set(key, mat);
    return mat;
  }

  simple(color, opts = {}) {
    const key = 'simple' + color + JSON.stringify(opts);
    if (this.cache.has(key)) return this.cache.get(key);
    const m = new THREE.MeshStandardMaterial({
      color, roughness: opts.roughness ?? 0.7, metalness: opts.metalness ?? 0,
      emissive: opts.emissive ?? 0x000000, emissiveIntensity: opts.emissiveIntensity ?? 1,
      transparent: opts.transparent ?? false, opacity: opts.opacity ?? 1,
      envMap: this.envMap, envMapIntensity: opts.envMapIntensity ?? 0.25,
      side: opts.side ?? THREE.FrontSide
    });
    this.cache.set(key, m);
    return m;
  }

  label(text, opts = {}) {
    const w = opts.w ?? 512, h = opts.h ?? 128;
    const key = 'label:' + text + JSON.stringify(opts);
    if (this.cache.has(key)) return this.cache.get(key);
    const c = canvas(w, h);
    const ctx = c.getContext('2d');
    if (opts.bg !== false) {
      ctx.fillStyle = opts.bg || '#1b1d1c'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(180,170,140,0.4)'; ctx.lineWidth = 3; ctx.strokeRect(5, 5, w - 10, h - 10);
    } else ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = opts.color || '#c8c2ae';
    ctx.font = `${opts.weight || 500} ${opts.size || 44}px ${opts.font || 'Inter, sans-serif'}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const lines = text.split('\n');
    lines.forEach((line, i) => ctx.fillText(line, w / 2, h / 2 + (i - (lines.length - 1) / 2) * (opts.size || 44) * 1.25));
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.8, metalness: 0.1, envMap: this.envMap, envMapIntensity: 0.2 });
    this.cache.set(key, m);
    return m;
  }
}

export { canvas, heightToNormal, texFromCanvas };
