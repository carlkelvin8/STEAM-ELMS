import * as THREE from 'three';

export type PbrSurfaceKind =
  | 'concrete'
  | 'brick'
  | 'timber'
  | 'grass'
  | 'paver'
  | 'asphalt'
  | 'glass-facade'
  | 'solar';

interface PbrTextureBundle {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

const textureCache = new Map<string, PbrTextureBundle>();

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  return [c, ctx];
}

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function configureRepeat(tex: THREE.CanvasTexture, repeatX: number, repeatY: number, isColor: boolean) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.userData = { ...(tex.userData ?? {}), sharedTexture: true };
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
}

export function getPbrTextures(
  kind: PbrSurfaceKind,
  repeatX = 1,
  repeatY = 1
): PbrTextureBundle | null {
  const key = `${kind}:${repeatX}:${repeatY}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const colPair = makeCanvas(512);
  const bumpPair = makeCanvas(512);
  if (!colPair || !bumpPair) return null;

  const [colCanvas, ctx] = colPair;
  const [bumpCanvas, bctx] = bumpPair;
  const rand = seededRand(kind.length * 997 + 1337);

  if (kind === 'concrete') {
    ctx.fillStyle = '#d4d4d0';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 512, 512);

    // Subtle aggregate grain
    for (let i = 0; i < 6500; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const v = Math.floor(195 + (rand() - 0.5) * 34);
      ctx.fillStyle = `rgba(${v},${v},${v - 2},0.35)`;
      ctx.fillRect(x, y, 2, 2);
      const bv = Math.floor(128 + (rand() - 0.5) * 36);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x, y, 2, 2);
    }

    // Architectural precast panel seams & tie holes
    ctx.strokeStyle = 'rgba(90,90,88,0.45)';
    ctx.lineWidth = 3;
    bctx.strokeStyle = '#303030';
    bctx.lineWidth = 4;
    for (let y = 128; y < 512; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
      bctx.beginPath();
      bctx.moveTo(0, y);
      bctx.lineTo(512, y);
      bctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(256, 0);
    ctx.lineTo(256, 512);
    ctx.stroke();
    bctx.beginPath();
    bctx.moveTo(256, 0);
    bctx.lineTo(256, 512);
    bctx.stroke();
  } else if (kind === 'brick') {
    // Warm Australian sandstone / terracotta masonry
    ctx.fillStyle = '#c8bfb3'; // mortar
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#2a2a2a';
    bctx.fillRect(0, 0, 512, 512);

    const rows = 12;
    const cols = 6;
    const rowH = 512 / rows;
    const colW = 512 / cols;
    const mortar = 3.5;

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * colW + offset;
        const by = r * rowH;
        const shade = Math.floor((rand() - 0.5) * 26);
        const R = Math.min(255, Math.max(120, 178 + shade));
        const G = Math.min(230, Math.max(95, 118 + Math.floor(shade * 0.7)));
        const B = Math.min(200, Math.max(70, 92 + Math.floor(shade * 0.5)));
        ctx.fillStyle = `rgb(${R},${G},${B})`;
        ctx.fillRect(bx + mortar, by + mortar, colW - mortar * 2, rowH - mortar * 2);

        const bv = Math.floor(200 + (rand() - 0.5) * 35);
        bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bctx.fillRect(bx + mortar, by + mortar, colW - mortar * 2, rowH - mortar * 2);
      }
    }
  } else if (kind === 'timber') {
    // Warm Australian eucalyptus / spotted gum architectural timber
    ctx.fillStyle = '#9c6b43';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#909090';
    bctx.fillRect(0, 0, 512, 512);

    const planks = 8;
    const pw = 512 / planks;
    for (let p = 0; p < planks; p++) {
      const x = p * pw;
      const tone = (rand() - 0.5) * 24;
      ctx.fillStyle = `rgb(${Math.round(158 + tone)},${Math.round(108 + tone * 0.7)},${Math.round(68 + tone * 0.5)})`;
      ctx.fillRect(x + 2, 0, pw - 4, 512);

      // Wood grain streaks
      for (let g = 0; g < 35; g++) {
        const gx = x + 3 + rand() * (pw - 6);
        ctx.fillStyle = `rgba(62,36,18,${0.08 + rand() * 0.14})`;
        ctx.fillRect(gx, 0, 1 + rand() * 2, 512);
        bctx.fillStyle = `rgba(160,160,160,${0.25 + rand() * 0.25})`;
        bctx.fillRect(gx, 0, 1.5, 512);
      }
      // Plank groove
      ctx.fillStyle = 'rgba(35,20,10,0.55)';
      ctx.fillRect(x, 0, 2, 512);
      bctx.fillStyle = '#202020';
      bctx.fillRect(x, 0, 3, 512);
    }
  } else if (kind === 'grass') {
    ctx.fillStyle = '#4f7a3e';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#707070';
    bctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 16000; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const g = Math.floor(98 + rand() * 54);
      const r = Math.floor(g * (0.58 + rand() * 0.18));
      const b = Math.floor(g * (0.38 + rand() * 0.12));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, 2, 4 + rand() * 4);
      const bv = Math.floor(90 + rand() * 110);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x, y, 2, 4);
    }
  } else if (kind === 'paver') {
    // Sandstone plaza pavers
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#252525';
    bctx.fillRect(0, 0, 512, 512);

    const grid = 6;
    const cell = 512 / grid;
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        const v = Math.floor((rand() - 0.5) * 20);
        ctx.fillStyle = `rgb(${214 + v},${205 + v},${190 + v})`;
        ctx.fillRect(c * cell + 3, r * cell + 3, cell - 6, cell - 6);
        bctx.fillStyle = `rgb(${205 + v},${205 + v},${205 + v})`;
        bctx.fillRect(c * cell + 3, r * cell + 3, cell - 6, cell - 6);
      }
    }
  } else if (kind === 'asphalt') {
    ctx.fillStyle = '#333942';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const v = Math.floor(40 + rand() * 48);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ctx.fillRect(x, y, 2, 2);
      const bv = Math.floor(80 + rand() * 95);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x, y, 2, 2);
    }
  } else if (kind === 'glass-facade') {
    // Architectural curtain-wall glass with interior depth & aluminum mullions
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#93c5fd');
    grad.addColorStop(0.45, '#3b82f6');
    grad.addColorStop(0.55, '#1e3a5f');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    bctx.fillStyle = '#d0d0d0';
    bctx.fillRect(0, 0, 512, 512);

    // Subtle interior warm room bands
    ctx.fillStyle = 'rgba(254, 243, 199, 0.22)';
    ctx.fillRect(0, 145, 512, 85);
    ctx.fillRect(0, 395, 512, 85);

    // Dark anodized aluminum mullions
    ctx.fillStyle = '#1e293b';
    bctx.fillStyle = '#ffffff';
    for (let x = 0; x <= 512; x += 128) {
      ctx.fillRect(x - 5, 0, 10, 512);
      bctx.fillRect(x - 5, 0, 10, 512);
    }
    for (let y = 0; y <= 512; y += 256) {
      ctx.fillRect(0, y - 10, 512, 20);
      bctx.fillRect(0, y - 10, 512, 20);
    }
  } else if (kind === 'solar') {
    ctx.fillStyle = '#0f2544';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#b0b0b0';
    bctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    for (let x = 0; x <= 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(colCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  configureRepeat(map, repeatX, repeatY, true);
  configureRepeat(bumpMap, repeatX, repeatY, false);

  const bundle = { map, bumpMap };
  textureCache.set(key, bundle);
  return bundle;
}

export function createArchMaterial(
  kind: PbrSurfaceKind,
  opts?: { repeatX?: number; repeatY?: number; tint?: string; roughness?: number; metalness?: number }
): THREE.MeshStandardMaterial {
  const rx = opts?.repeatX ?? 1;
  const ry = opts?.repeatY ?? 1;
  const tex = getPbrTextures(kind, rx, ry);

  const defaults: Record<PbrSurfaceKind, { roughness: number; metalness: number; bumpScale: number }> = {
    concrete: { roughness: 0.78, metalness: 0.04, bumpScale: 0.04 },
    brick: { roughness: 0.84, metalness: 0.02, bumpScale: 0.08 },
    timber: { roughness: 0.62, metalness: 0.04, bumpScale: 0.05 },
    grass: { roughness: 0.94, metalness: 0.0, bumpScale: 0.06 },
    paver: { roughness: 0.74, metalness: 0.03, bumpScale: 0.06 },
    asphalt: { roughness: 0.88, metalness: 0.04, bumpScale: 0.05 },
    'glass-facade': { roughness: 0.1, metalness: 0.72, bumpScale: 0.03 },
    solar: { roughness: 0.16, metalness: 0.68, bumpScale: 0.02 }
  };

  const d = defaults[kind];
  return new THREE.MeshStandardMaterial({
    color: opts?.tint ? new THREE.Color(opts.tint) : new THREE.Color('#ffffff'),
    map: tex?.map ?? null,
    bumpMap: tex?.bumpMap ?? null,
    bumpScale: d.bumpScale,
    roughness: opts?.roughness ?? d.roughness,
    metalness: opts?.metalness ?? d.metalness
  });
}
