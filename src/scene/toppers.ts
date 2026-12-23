import * as THREE from 'three';

export type TopperKind =
  | 'star'
  | 'nailong'
  | 'omnitrix'
  | 'bikini'
  | 'wish_ring'
  | 'wish_car'
  | 'wish_wealth'
  | 'custom';

export type BuiltinTopperId = 'star' | 'nailong' | 'omnitrix' | 'bikini';

export interface TopperMeta {
  id: BuiltinTopperId;
  label: string;
  accent: string;
  theme: 'classic' | 'nailong' | 'omnitrix' | 'bikini';
}

export const TOPPER_META: TopperMeta[] = [
  { id: 'star', label: '經典星星', accent: '#FBBC04', theme: 'classic' },
  { id: 'nailong', label: '奶龍風格', accent: '#FACC15', theme: 'nailong' },
  { id: 'omnitrix', label: '外星英雄', accent: '#22C55E', theme: 'omnitrix' },
  { id: 'bikini', label: '比奇堡風', accent: '#38BDF8', theme: 'bikini' },
];

export interface CustomThemePalette {
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  inkPrimary: string;
  inkSecondary: string;
  inkMuted: string;
  surface: string;
  surfaceSubtle: string;
  surfaceHover: string;
  hairline: string;
  glowInner: string;
  glowMid: string;
  glowOuter: string;
  btnActiveBg: string;
  btnActiveFg: string;
  accentBg: string;
  accentFg: string;
  wireColor: string;
  bulbs: string[];
  bulbsHex: number[];
  baublesHex: number[];
  fogHex: number;
  haloInner: string;
  haloOuter: string;
  ringHex: number;
  garlandHex: number;
  starLightHex: number;
  snowHex: number;
  treeTint: [number, number, number];
  isDark: boolean;
}

function hslToHex(h: number, s: number, l: number): string {
  const c = new THREE.Color().setHSL(((h % 1) + 1) % 1, Math.min(1, Math.max(0, s)), Math.min(1, Math.max(0, l)));
  return `#${c.getHexString()}`;
}

function hexToNum(hex: string): number {
  return parseInt(hex.replace('#', ''), 16);
}

/**
 * Extracts a harmonious light/dark theme palette locally from an uploaded character image.
 * Never uploads the image anywhere.
 */
export async function extractPaletteFromImage(dataUrl: string): Promise<CustomThemePalette> {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('無法讀取圖片'));
    img.src = dataUrl;
  });

  const size = 40;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, size, size);
  const pixels = ctx.getImageData(0, 0, size, size).data;

  // Bucket dominant hues weighted by saturation
  const buckets = new Float64Array(36);
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;
  const hsl = { h: 0, s: 0, l: 0 };
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pixels.length; i += 4) {
    const a = pixels[i + 3];
    if (a < 120) continue;
    const r = pixels[i] / 255;
    const g = pixels[i + 1] / 255;
    const b = pixels[i + 2] / 255;
    rSum += r;
    gSum += g;
    bSum += b;
    count++;

    tmpColor.setRGB(r, g, b);
    tmpColor.getHSL(hsl);
    if (hsl.s > 0.14 && hsl.l > 0.12 && hsl.l < 0.9) {
      const idx = Math.floor(hsl.h * 36) % 36;
      buckets[idx] += hsl.s * (1 - Math.abs(hsl.l - 0.5) * 0.9);
    }
  }

  let bestBucket = 20; // Default cheerful sky blue
  let bestScore = -1;
  for (let i = 0; i < 36; i++) {
    if (buckets[i] > bestScore) {
      bestScore = buckets[i];
      bestBucket = i;
    }
  }
  const primaryHue = (bestBucket + 0.5) / 36;
  const avgLum = count > 0 ? (0.299 * rSum + 0.587 * gSum + 0.114 * bSum) / count : 0.6;
  const isDark = avgLum < 0.34;

  const bulb1 = hslToHex(primaryHue, 0.78, isDark ? 0.62 : 0.52);
  const bulb2 = hslToHex(primaryHue + 0.08, 0.85, isDark ? 0.72 : 0.6);
  const bulb3 = hslToHex(primaryHue - 0.09, 0.76, isDark ? 0.65 : 0.56);
  const bulb4 = hslToHex(primaryHue + 0.5, 0.72, isDark ? 0.7 : 0.6);
  const bulbs = [bulb1, bulb2, bulb3, bulb4];

  const bgTop = isDark ? hslToHex(primaryHue, 0.42, 0.09) : hslToHex(primaryHue, 0.65, 0.985);
  const bgMid = isDark ? hslToHex(primaryHue, 0.4, 0.14) : hslToHex(primaryHue, 0.58, 0.92);
  const bgBottom = isDark ? hslToHex(primaryHue + 0.03, 0.46, 0.2) : hslToHex(primaryHue + 0.02, 0.55, 0.83);
  const accentHex = hslToHex(primaryHue, 0.72, isDark ? 0.62 : 0.36);
  const glowColor = new THREE.Color(bulb1);

  return {
    bgTop,
    bgMid,
    bgBottom,
    inkPrimary: isDark ? '#f1f7ff' : hslToHex(primaryHue, 0.42, 0.16),
    inkSecondary: isDark ? '#c2d7ef' : hslToHex(primaryHue, 0.3, 0.32),
    inkMuted: isDark ? '#92b0d4' : hslToHex(primaryHue, 0.22, 0.46),
    surface: isDark ? 'rgba(14, 24, 38, 0.88)' : 'rgba(255, 255, 255, 0.92)',
    surfaceSubtle: isDark ? 'rgba(34, 52, 76, 0.72)' : hslToHex(primaryHue, 0.45, 0.95),
    surfaceHover: isDark ? 'rgba(48, 70, 98, 0.84)' : hslToHex(primaryHue, 0.48, 0.9),
    hairline: isDark ? 'rgba(210, 232, 255, 0.16)' : 'rgba(16, 35, 61, 0.1)',
    glowInner: isDark
      ? `rgba(${Math.round(glowColor.r * 255)}, ${Math.round(glowColor.g * 255)}, ${Math.round(glowColor.b * 255)}, 0.32)`
      : 'rgba(255, 255, 255, 0.96)',
    glowMid: `rgba(${Math.round(glowColor.r * 255)}, ${Math.round(glowColor.g * 255)}, ${Math.round(glowColor.b * 255)}, ${isDark ? 0.16 : 0.22})`,
    glowOuter: 'rgba(255, 255, 255, 0)',
    btnActiveBg: isDark ? bulb1 : hslToHex(primaryHue, 0.45, 0.2),
    btnActiveFg: isDark ? '#071320' : '#ffffff',
    accentBg: isDark
      ? `rgba(${Math.round(glowColor.r * 255)}, ${Math.round(glowColor.g * 255)}, ${Math.round(glowColor.b * 255)}, 0.22)`
      : hslToHex(primaryHue, 0.75, 0.93),
    accentFg: accentHex,
    wireColor: isDark ? 'rgba(210, 232, 255, 0.24)' : 'rgba(16, 35, 61, 0.16)',
    bulbs,
    bulbsHex: bulbs.map(hexToNum),
    baublesHex: [...bulbs.map(hexToNum), 0xfef3c7],
    fogHex: hexToNum(bgMid),
    haloInner: 'rgba(255, 255, 255, 0.92)',
    haloOuter: `rgba(${Math.round(glowColor.r * 255)}, ${Math.round(glowColor.g * 255)}, ${Math.round(glowColor.b * 255)}, 0.46)`,
    ringHex: hexToNum(bulb1),
    garlandHex: hexToNum(bulb2),
    starLightHex: hexToNum(bulb2),
    snowHex: isDark ? 0xeef6ff : 0xffffff,
    treeTint: isDark ? [0.95, 1.05, 1.08] : [1.0, 1.0, 1.0],
    isDark,
  };
}

function createStarShape(outerR: number, innerR: number): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5 + Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createSpongeTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffe135';
  ctx.fillRect(0, 0, size, size);

  const pores = [
    [42, 46, 16], [198, 52, 18], [86, 98, 10], [176, 118, 12],
    [36, 166, 14], [214, 178, 15], [128, 34, 9], [148, 212, 11],
    [68, 210, 13], [220, 108, 8], [28, 112, 9],
  ];
  for (const [x, y, r] of pores) {
    ctx.fillStyle = 'rgba(205, 154, 14, 0.55)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.85, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 130, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.15, y - r * 0.15, r * 0.55, r * 0.45, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createOmnitrixDialTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#0e1712';
  ctx.fillRect(0, 0, size, size);

  // Subtle green radial rim
  const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 118);
  grad.addColorStop(0, '#bbf7d0');
  grad.addColorStop(0.55, '#4ade80');
  grad.addColorStop(0.95, '#16a34a');
  grad.addColorStop(1, '#0d1912');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 112, 0, Math.PI * 2);
  ctx.fill();

  // Iconic hourglass dark side wedges
  ctx.fillStyle = '#0f1712';
  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.lineTo(cx - 22, cy);
  ctx.lineTo(0, size - 26);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(size, 26);
  ctx.lineTo(cx + 22, cy);
  ctx.lineTo(size, size - 26);
  ctx.closePath();
  ctx.fill();

  // Crisp glowing rim line
  ctx.strokeStyle = '#86efac';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 112, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBadgeTexture(
  text: string,
  bgColor: string,
  borderColor: string,
  textColor: string,
  fontSize = 84,
): THREE.CanvasTexture {
  const w = 256;
  const h = 112;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(8, 8, w - 16, h - 16, 28);
  ctx.fill();

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 7;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = `900 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWealthCoinTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx - 24, cy - 28, 12, cx, cy, 124);
  grad.addColorStop(0, '#fef08a');
  grad.addColorStop(0.55, '#fbbf24');
  grad.addColorStop(1, '#b45309');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#fef9c3';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#064e3b';
  ctx.beginPath();
  ctx.arc(cx, cy, 82, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 82, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#fde047';
  ctx.font = '900 92px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('¥', cx, cy + 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface TopperBuildResult {
  group: THREE.Group;
  starMat?: THREE.MeshPhysicalMaterial;
  starAccentMat?: THREE.MeshPhysicalMaterial;
  orbitRing?: THREE.Mesh;
  ringMat?: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function buildTopperMesh(
  kind: TopperKind,
  customImageUrl: string | null,
  customAccentHex = 0x4285f4,
): TopperBuildResult {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  if (kind === 'nailong') {
    // Stylized chubby golden-cream baby dragon topper (奶龍風格)
    const bodyMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xffd53d,
        emissive: 0xd97706,
        emissiveIntensity: 0.08,
        roughness: 0.34,
        metalness: 0.02,
        clearcoat: 0.45,
        clearcoatRoughness: 0.35,
      }),
    );
    const bellyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff5cf, roughness: 0.55 }));
    const cheekMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xff8b7b, roughness: 0.6 }));
    const eyeMat = trackMat(new THREE.MeshPhysicalMaterial({ color: 0x1e1812, roughness: 0.08, clearcoat: 1 }));
    const glintMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const hornMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffefc1, roughness: 0.4 }));
    const pedestalMat = trackMat(new THREE.MeshPhysicalMaterial({ color: 0xf6c43e, metalness: 0.65, roughness: 0.25 }));

    const pedestal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.1, 0.18, 18)), pedestalMat);
    pedestal.position.y = -0.36;
    group.add(pedestal);

    // Plump pear-shaped chubby belly body
    const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 24, 20)), bodyMat);
    body.scale.set(1.06, 0.96, 0.98);
    body.position.y = -0.05;
    group.add(body);

    // Cream belly patch
    const belly = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 20, 16)), bellyMat);
    belly.scale.set(0.84, 0.88, 0.55);
    belly.position.set(0, -0.08, 0.19);
    group.add(belly);

    // Round cheerful head
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 24, 20)), bodyMat);
    head.scale.set(1.08, 0.94, 0.98);
    head.position.set(0, 0.29, 0.02);
    group.add(head);

    // Cute rounded snout
    const snout = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 16, 12)), bellyMat);
    snout.scale.set(1.25, 0.72, 0.85);
    snout.position.set(0, 0.24, 0.23);
    group.add(snout);

    // Big glossy eyes + white catchlights
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.052, 14, 12)), eyeMat);
      eye.position.set(side * 0.115, 0.34, 0.235);
      group.add(eye);

      const glint = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.017, 8, 8)), glintMat);
      glint.position.set(side * 0.115 + 0.015, 0.355, 0.278);
      group.add(glint);

      const cheek = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.052, 12, 10)), cheekMat);
      cheek.scale.set(1.15, 0.65, 0.4);
      cheek.position.set(side * 0.185, 0.25, 0.215);
      group.add(cheek);

      const arm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.068, 0.14, 6, 10)), bodyMat);
      arm.position.set(side * 0.33, 0.02, 0.08);
      arm.rotation.z = side * -0.95;
      arm.rotation.x = -0.35;
      group.add(arm);

      const horn = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.052, 0.13, 12)), hornMat);
      horn.position.set(side * 0.14, 0.54, -0.02);
      horn.rotation.z = side * -0.34;
      group.add(horn);
    }

    // Happy little smile arc
    const smile = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.055, 0.012, 8, 16, Math.PI)), eyeMat);
    smile.position.set(0, 0.24, 0.31);
    smile.rotation.z = Math.PI;
    group.add(smile);

    // Cute rounded dorsal tail bump behind
    const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.12, 0.28, 14)), bodyMat);
    tail.position.set(0, -0.14, -0.29);
    tail.rotation.x = -Math.PI * 0.58;
    group.add(tail);

    group.scale.setScalar(1.12);
    return { group, dispose: () => { geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); texs.forEach((t) => t.dispose()); } };
  }

  if (kind === 'omnitrix') {
    // Stylized sci-fi alien hero energy dial topper (外星英雄風格)
    const bezelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x161f1b, roughness: 0.28, metalness: 0.85 }));
    const trimMat = trackMat(new THREE.MeshPhysicalMaterial({ color: 0xd9e8e0, roughness: 0.22, metalness: 0.9, clearcoat: 0.8 }));
    const dialTex = trackTex(createOmnitrixDialTexture());
    const dialMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: dialTex,
        emissiveMap: dialTex,
        emissive: new THREE.Color(0x4ade80),
        emissiveIntensity: 0.85,
        roughness: 0.18,
        metalness: 0.15,
      }),
    );
    const ringMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x4ade80,
        emissive: 0x22c55e,
        emissiveIntensity: 0.8,
        roughness: 0.2,
        metalness: 0.5,
        transparent: true,
        opacity: 0.82,
      }),
    );

    const mount = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 0.22, 16)), bezelMat);
    mount.position.y = -0.44;
    group.add(mount);

    // Outer hexagonal/chamfered dark casing
    const casing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.4, 0.4, 0.18, 28)), bezelMat);
    casing.rotation.x = Math.PI / 2;
    group.add(casing);

    // Beveled metallic outer rim
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.39, 0.042, 12, 42)), trimMat);
    group.add(rim);

    // Double-sided glowing hourglass hero faces
    const faceGeo = trackGeo(new THREE.CircleGeometry(0.335, 32));
    const frontFace = new THREE.Mesh(faceGeo, dialMat);
    frontFace.position.z = 0.095;
    const backFace = new THREE.Mesh(faceGeo, dialMat);
    backFace.position.z = -0.095;
    backFace.rotation.y = Math.PI;
    group.add(frontFace, backFace);

    // 4 hero mechanical bezel notches
    const notchGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.09, 0.22));
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const notch = new THREE.Mesh(notchGeo, trimMat);
      notch.position.set(Math.cos(ang) * 0.41, Math.sin(ang) * 0.41, 0);
      notch.rotation.z = ang;
      group.add(notch);
    }

    const orbitRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.58, 0.015, 8, 56)), ringMat);
    orbitRing.rotation.x = Math.PI * 0.34;
    orbitRing.rotation.y = Math.PI * 0.16;
    group.add(orbitRing);

    group.scale.setScalar(1.06);
    return {
      group,
      orbitRing,
      ringMat,
      dispose: () => { geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); texs.forEach((t) => t.dispose()); },
    };
  }

  if (kind === 'bikini') {
    // Stylized cheerful sea-sponge & pineapple-crown inspired topper (比奇堡風格)
    const spongeTex = trackTex(createSpongeTexture());
    const spongeMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: spongeTex,
        emissive: 0xfacc15,
        emissiveIntensity: 0.1,
        roughness: 0.72,
      }),
    );
    const shirtMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }));
    const pantsMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.72 }));
    const tieMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 }));
    const irisMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.25 }));
    const pupilMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x0f172a }));
    const leafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.5 }));
    const cheekMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.55 }));

    // Sponge body block
    const block = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.54, 0.32)), spongeMat);
    block.position.y = 0.08;
    group.add(block);

    // Shirt & cute brown pants base
    const shirt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.59, 0.12, 0.33)), shirtMat);
    shirt.position.y = -0.22;
    const pants = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.59, 0.14, 0.33)), pantsMat);
    pants.position.y = -0.34;
    const tie = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.06, 0.15, 4)), tieMat);
    tie.position.set(0, -0.25, 0.175);
    tie.rotation.z = Math.PI;
    tie.rotation.y = Math.PI / 4;
    group.add(shirt, pants, tie);

    // Expressive eyes, rosy cheeks, cheerful nose & buck-tooth grin
    for (const side of [-1, 1]) {
      const eyeWhite = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 16, 14)), shirtMat);
      eyeWhite.scale.set(1, 1, 0.65);
      eyeWhite.position.set(side * 0.12, 0.16, 0.145);
      const iris = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.056, 16)), irisMat);
      iris.position.set(side * 0.12, 0.16, 0.218);
      const pupil = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.028, 12)), pupilMat);
      pupil.position.set(side * 0.12, 0.16, 0.22);
      const cheek = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 10, 10)), cheekMat);
      cheek.scale.set(1.1, 0.65, 0.45);
      cheek.position.set(side * 0.21, 0.04, 0.158);
      const tooth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.062, 0.02)), shirtMat);
      tooth.position.set(side * 0.036, -0.05, 0.17);
      group.add(eyeWhite, iris, pupil, cheek, tooth);
    }

    const nose = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.035, 0.09, 6, 10)), spongeMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 0.075, 0.215);
    group.add(nose);

    const smile = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.12, 0.015, 8, 20, Math.PI)), tieMat);
    smile.position.set(0, 0.01, 0.162);
    smile.rotation.z = Math.PI;
    group.add(smile);

    // Cute tropical pineapple-leaf crown on top!
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const leaf = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.065, 0.24, 6)), leafMat);
      leaf.position.set(Math.cos(ang) * 0.06, 0.44, Math.sin(ang) * 0.05);
      leaf.rotation.z = -Math.cos(ang) * 0.48;
      leaf.rotation.x = Math.sin(ang) * 0.48;
      group.add(leaf);
    }

    const orbitRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.58, 0.013, 8, 48)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.45, transparent: true, opacity: 0.65 })),
    );
    orbitRing.rotation.x = Math.PI * 0.4;
    group.add(orbitRing);

    group.scale.setScalar(1.06);
    return { group, orbitRing, dispose: () => { geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); texs.forEach((t) => t.dispose()); } };
  }

  if (kind === 'custom' && customImageUrl) {
    // Gleaming 3D double-sided circular medallion displaying user-uploaded cartoon image
    const rimMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: customAccentHex,
        emissive: customAccentHex,
        emissiveIntensity: 0.25,
        metalness: 0.72,
        roughness: 0.2,
        clearcoat: 1.0,
      }),
    );
    const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 40)), rimMat);
    body.rotation.x = Math.PI / 2;
    group.add(body);

    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.455, 0.036, 12, 48)), rimMat);
    group.add(rim);

    const mount = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.095, 0.24, 12)), rimMat);
    mount.position.y = -0.5;
    group.add(mount);

    const loader = new THREE.TextureLoader();
    const imgTex = loader.load(customImageUrl);
    imgTex.colorSpace = THREE.SRGBColorSpace;
    trackTex(imgTex);

    const picMat = trackMat(new THREE.MeshBasicMaterial({ map: imgTex }));
    const discGeo = trackGeo(new THREE.CircleGeometry(0.42, 40));
    const front = new THREE.Mesh(discGeo, picMat);
    front.position.z = 0.044;
    const back = new THREE.Mesh(discGeo, picMat);
    back.position.z = -0.044;
    back.rotation.y = Math.PI;
    group.add(front, back);

    const ringMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: customAccentHex,
        emissive: customAccentHex,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.65,
      }),
    );
    const orbitRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.6, 0.013, 8, 52)), ringMat);
    orbitRing.rotation.x = Math.PI * 0.36;
    orbitRing.rotation.y = Math.PI * 0.14;
    group.add(orbitRing);

    group.scale.setScalar(1.06);
    return {
      group,
      orbitRing,
      ringMat,
      dispose: () => { geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); texs.forEach((t) => t.dispose()); },
    };
  }

  if (kind === 'wish_ring') {
    // Luxury rose-gold diamond ring & sparkling heart-crown topper
    const roseGoldMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xf4a9a8,
        emissive: 0xbe185d,
        emissiveIntensity: 0.16,
        metalness: 0.88,
        roughness: 0.18,
        clearcoat: 1.0,
      }),
    );
    const goldAccentMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xfde08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.22,
        metalness: 0.88,
        roughness: 0.16,
      }),
    );
    const diamondMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        emissive: 0xe0f2fe,
        emissiveIntensity: 0.58,
        metalness: 0.15,
        roughness: 0.04,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.94,
      }),
    );
    const pinkGemMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xf472b6,
        emissive: 0xec4899,
        emissiveIntensity: 0.72,
        roughness: 0.12,
        metalness: 0.25,
      }),
    );

    const mount = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.07, 0.2, 16)), roseGoldMat);
    mount.position.y = -0.44;
    group.add(mount);

    const ringTilt = new THREE.Group();
    ringTilt.rotation.x = -0.18;
    ringTilt.rotation.y = 0.25;
    ringTilt.position.y = -0.02;

    const shank = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.056, 16, 48)), roseGoldMat);
    ringTilt.add(shank);

    const innerBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.02, 10, 40)), goldAccentMat);
    innerBand.scale.set(1.04, 1.04, 1.8);
    ringTilt.add(innerBand);

    // Setting crown + 4 prongs
    const setting = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.07, 0.14, 12)), goldAccentMat);
    setting.position.y = 0.36;
    ringTilt.add(setting);

    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const prong = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.022, 0.18, 8)), goldAccentMat);
      prong.position.set(Math.cos(ang) * 0.115, 0.46, Math.sin(ang) * 0.115);
      prong.rotation.z = -Math.cos(ang) * 0.28;
      prong.rotation.x = Math.sin(ang) * 0.28;
      ringTilt.add(prong);
    }

    // Multi-faceted brilliant diamond
    const crown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.125, 0.21, 0.11, 8)), diamondMat);
    crown.position.y = 0.54;
    const pavilion = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.21, 0.19, 8)), diamondMat);
    pavilion.rotation.x = Math.PI;
    pavilion.position.y = 0.39;
    const sparkCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.1, 0)), pinkGemMat);
    sparkCore.position.y = 0.5;
    ringTilt.add(crown, pavilion, sparkCore);

    // Tiny crown jewel accents flanking the shank
    for (const side of [-1, 1]) {
      const sideGem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.055, 0)), pinkGemMat);
      sideGem.position.set(side * 0.26, 0.29, 0.02);
      ringTilt.add(sideGem);
    }

    group.add(ringTilt);

    const ringMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf472b6,
        emissive: 0xf472b6,
        emissiveIntensity: 0.55,
        roughness: 0.2,
        metalness: 0.7,
        transparent: true,
        opacity: 0.72,
      }),
    );
    const orbitRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.6, 0.013, 8, 52)), ringMat);
    orbitRing.rotation.x = Math.PI * 0.37;
    orbitRing.rotation.y = Math.PI * 0.14;
    group.add(orbitRing);

    group.scale.setScalar(1.06);
    return {
      group,
      orbitRing,
      ringMat,
      dispose: () => { geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); texs.forEach((t) => t.dispose()); },
    };
  }

  if (kind === 'wish_car') {
    // Sleek miniature 718-style sports car coupe on a glowing turntable ring
    const bodyMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xe2e8f0,
        emissive: 0x334155,
        emissiveIntensity: 0.12,
        metalness: 0.78,
        roughness: 0.18,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
      }),
    );
    const stripeMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xef4444,
        emissive: 0xb91c1c,
        emissiveIntensity: 0.35,
        metalness: 0.5,
        roughness: 0.22,
        clearcoat: 1.0,
      }),
    );
    const glassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0f172a,
        roughness: 0.06,
        metalness: 0.45,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.88,
      }),
    );
    const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 }));
    const rimMetalMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.2 }));
    const headlightMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    const taillightMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff2d2d }));

    const carGroup = new THREE.Group();
    carGroup.position.y = -0.02;
    carGroup.rotation.y = -0.45;
    carGroup.rotation.x = 0.08;

    // Extruded coupe side profile along X, centered
    const profile = new THREE.Shape();
    profile.moveTo(-0.48, -0.06);
    profile.lineTo(0.46, -0.06);
    profile.quadraticCurveTo(0.54, -0.02, 0.52, 0.06); // sleek front nose
    profile.quadraticCurveTo(0.42, 0.12, 0.2, 0.14); // sculpted hood
    profile.quadraticCurveTo(0.06, 0.29, -0.14, 0.27); // aerodynamic roof
    profile.quadraticCurveTo(-0.34, 0.23, -0.46, 0.11); // fastback slope
    profile.lineTo(-0.5, 0.06);
    profile.quadraticCurveTo(-0.52, -0.03, -0.48, -0.06);

    const chassisGeo = trackGeo(
      new THREE.ExtrudeGeometry(profile, {
        depth: 0.42,
        bevelEnabled: true,
        bevelThickness: 0.035,
        bevelSize: 0.028,
        bevelSegments: 3,
      }),
    );
    chassisGeo.center();
    const chassis = new THREE.Mesh(chassisGeo, bodyMat);
    chassis.position.y = 0.06;
    carGroup.add(chassis);

    // Center racing red accent stripe
    const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.015, 0.09)), stripeMat);
    stripe.position.set(0.02, 0.17, 0);
    stripe.rotation.z = -0.06;
    carGroup.add(stripe);

    // Dark tinted cockpit greenhouse
    const canopy = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 18, 12)), glassMat);
    canopy.scale.set(1.22, 0.56, 0.88);
    canopy.position.set(-0.04, 0.17, 0);
    carGroup.add(canopy);

    // Rear sport spoiler wing + twin struts
    const wing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.025, 0.44)), stripeMat);
    wing.position.set(-0.46, 0.22, 0);
    wing.rotation.z = 0.12;
    carGroup.add(wing);
    for (const sz of [-0.14, 0.14]) {
      const strut = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.1, 0.025)), tireMat);
      strut.position.set(-0.45, 0.16, sz);
      carGroup.add(strut);
    }

    // 4 sport wheels with metallic rims
    const tireGeo = trackGeo(new THREE.CylinderGeometry(0.105, 0.105, 0.085, 20));
    const hubGeo = trackGeo(new THREE.CylinderGeometry(0.062, 0.062, 0.095, 14));
    const wheelPositions: [number, number, number][] = [
      [0.3, -0.05, 0.225],
      [0.3, -0.05, -0.225],
      [-0.3, -0.05, 0.225],
      [-0.3, -0.05, -0.225],
    ];
    for (const [wx, wy, wz] of wheelPositions) {
      const wheel = new THREE.Mesh(tireGeo, tireMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, wy, wz);
      const hub = new THREE.Mesh(hubGeo, rimMetalMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(wx, wy, wz);
      carGroup.add(wheel, hub);
    }

    // Glowing headlights & full-width taillight bar
    for (const side of [-1, 1]) {
      const lamp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 12, 10)), headlightMat);
      lamp.scale.set(1.1, 0.65, 1.0);
      lamp.position.set(0.49, 0.03, side * 0.155);
      carGroup.add(lamp);
    }
    const tailBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.035, 0.38)), taillightMat);
    tailBar.position.set(-0.515, 0.075, 0);
    carGroup.add(tailBar);

    group.add(carGroup);

    // Floating crisp double-sided "718" badge beneath the sports car
    const badgeTex = trackTex(createBadgeTexture('718', '#0f172a', '#ef4444', '#f8fafc', 78));
    const badgeMat = trackMat(new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true }));
    const plateGeo = trackGeo(new THREE.PlaneGeometry(0.56, 0.24));
    const frontPlate = new THREE.Mesh(plateGeo, badgeMat);
    frontPlate.position.set(0, -0.32, 0.14);
    const backPlate = new THREE.Mesh(plateGeo, badgeMat);
    backPlate.position.set(0, -0.32, -0.14);
    backPlate.rotation.y = Math.PI;
    group.add(frontPlate, backPlate);

    const ringMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 0.72,
        roughness: 0.22,
        metalness: 0.7,
        transparent: true,
        opacity: 0.8,
      }),
    );
    const orbitRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.62, 0.015, 8, 56)), ringMat);
    orbitRing.rotation.x = Math.PI * 0.44;
    orbitRing.position.y = -0.18;
    group.add(orbitRing);

    group.scale.setScalar(1.08);
    return {
      group,
      orbitRing,
      ringMat,
      dispose: () => { geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); texs.forEach((t) => t.dispose()); },
    };
  }

  if (kind === 'wish_wealth') {
    // Spinning 3D gold wealth coin + emerald system ring + floating ×10000 badge
    const goldMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.35,
        metalness: 0.9,
        roughness: 0.16,
        clearcoat: 1.0,
      }),
    );
    const coinTex = trackTex(createWealthCoinTexture());
    const faceMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: coinTex,
        emissiveMap: coinTex,
        emissive: new THREE.Color(0xfbbf24),
        emissiveIntensity: 0.45,
        metalness: 0.45,
        roughness: 0.2,
      }),
    );
    const emeraldRingMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x10b981,
        emissiveIntensity: 0.75,
        metalness: 0.45,
        roughness: 0.2,
        transparent: true,
        opacity: 0.84,
      }),
    );

    const mount = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 0.2, 16)), goldMat);
    mount.position.y = -0.46;
    group.add(mount);

    const coinBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.085, 36)), goldMat);
    coinBody.rotation.x = Math.PI / 2;
    coinBody.position.y = 0.08;
    group.add(coinBody);

    const coinRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.38, 0.032, 12, 42)), goldMat);
    coinRim.position.y = 0.08;
    group.add(coinRim);

    const faceGeo = trackGeo(new THREE.CircleGeometry(0.34, 32));
    const front = new THREE.Mesh(faceGeo, faceMat);
    front.position.set(0, 0.08, 0.046);
    const back = new THREE.Mesh(faceGeo, faceMat);
    back.position.set(0, 0.08, -0.046);
    back.rotation.y = Math.PI;
    group.add(front, back);

    // Floating holographic "×10000" badge plate below the coin
    const badgeTex = trackTex(createBadgeTexture('×10000', '#064e3b', '#fbbf24', '#fef08a', 54));
    const badgeMat = trackMat(new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true }));
    const plateGeo = trackGeo(new THREE.PlaneGeometry(0.68, 0.26));
    const plateFront = new THREE.Mesh(plateGeo, badgeMat);
    plateFront.position.set(0, -0.3, 0.16);
    const plateBack = new THREE.Mesh(plateGeo, badgeMat);
    plateBack.position.set(0, -0.3, -0.16);
    plateBack.rotation.y = Math.PI;
    group.add(plateFront, plateBack);

    const orbitRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.6, 0.015, 8, 56)), emeraldRingMat);
    orbitRing.rotation.x = Math.PI * 0.34;
    orbitRing.rotation.y = Math.PI * 0.16;
    orbitRing.position.y = 0.06;

    // 4 tiny orbiting gold sparkle gems attached to the rotating orbitRing
    const miniCoinGeo = trackGeo(new THREE.OctahedronGeometry(0.055, 0));
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2;
      const gem = new THREE.Mesh(miniCoinGeo, goldMat);
      gem.position.set(Math.cos(ang) * 0.6, Math.sin(ang) * 0.6, 0);
      orbitRing.add(gem);
    }
    group.add(orbitRing);

    group.scale.setScalar(1.06);
    return {
      group,
      orbitRing,
      ringMat: emeraldRingMat,
      dispose: () => { geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); texs.forEach((t) => t.dispose()); },
    };
  }

  // Default: Classic beveled 5-point glowing star
  const starMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xfdc526,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.72,
      roughness: 0.18,
      metalness: 0.85,
      clearcoat: 1.0,
    }),
  );
  const starAccentMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xfff3b0,
      emissive: 0xfbbc04,
      emissiveIntensity: 1.05,
      roughness: 0.12,
      metalness: 0.5,
    }),
  );

  const starGeo = trackGeo(
    new THREE.ExtrudeGeometry(createStarShape(0.42, 0.18), {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.065,
      bevelSize: 0.032,
      bevelSegments: 3,
    }),
  );
  starGeo.center();
  group.add(new THREE.Mesh(starGeo, starMat));

  const starCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.18, 0)), starAccentMat);
  starCore.scale.set(0.82, 1.05, 0.82);
  group.add(starCore);

  const finial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.095, 0.26, 12)), starMat);
  finial.position.y = -0.34;
  group.add(finial);

  const ringMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4285f4,
      emissive: 0x4285f4,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.6,
      transparent: true,
      opacity: 0.65,
    }),
  );
  const orbitRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.56, 0.012, 8, 48)), ringMat);
  orbitRing.rotation.x = Math.PI * 0.36;
  orbitRing.rotation.y = Math.PI * 0.14;
  group.add(orbitRing);

  return {
    group,
    starMat,
    starAccentMat,
    orbitRing,
    ringMat,
    dispose: () => { geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); texs.forEach((t) => t.dispose()); },
  };
}
