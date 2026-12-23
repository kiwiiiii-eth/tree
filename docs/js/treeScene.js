import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createContactShadowTexture,
  createGiftPaperTexture,
  createGlowTexture,
  createSnowSurfaceTexture,
  createSnowflakeTexture,
} from './textures.js';
import { createOrnamentFactory, MAX_ORNAMENTS } from './ornaments.js';
import { buildTopperMesh } from './toppers.js';
import { createEasterEggSystem } from './easterEggs.js';

const GDG_COLORS = [0x4285f4, 0xea4335, 0xfbbc04, 0x34a853];

const THEME_SPECS = {
  classic: {
    bulbs: GDG_COLORS,
    baubles: [...GDG_COLORS, 0xf5d061, 0xe8f1fa],
    starColor: 0xfdc526,
    starEmissive: 0xf59e0b,
    starLight: 0xffcf40,
    ringColor: 0x4285f4,
    garlandColor: 0xf0c954,
    fogColor: 0xeaf3fc,
    treeTint: [1.0, 1.0, 1.0],
    snowTint: 0xffffff,
  },
  champagne: {
    bulbs: [0xf7d070, 0xfff0c2, 0xe6a85c, 0xf5e1a4],
    baubles: [0xf5d061, 0xe9c46a, 0xfff5dc, 0xd4a373, 0xf4a261],
    starColor: 0xffe49e,
    starEmissive: 0xf4b942,
    starLight: 0xffe08a,
    ringColor: 0xe8b954,
    garlandColor: 0xffdf8e,
    fogColor: 0xf7f1e7,
    treeTint: [1.06, 0.99, 0.88],
    snowTint: 0xfff8eb,
  },
  aurora: {
    bulbs: [0x38bdf8, 0x34d399, 0x818cf8, 0xe0f2fe],
    baubles: [0x38bdf8, 0x2dd4bf, 0x818cf8, 0xbae6fd, 0x4285f4],
    starColor: 0xdff6ff,
    starEmissive: 0x60a5fa,
    starLight: 0x93c5fd,
    ringColor: 0x34d399,
    garlandColor: 0x93c5fd,
    fogColor: 0x10213d,
    treeTint: [0.84, 1.06, 1.18],
    snowTint: 0xe0f2fe,
  },
  nailong: {
    bulbs: [0xfacc15, 0xfb923c, 0xfef08a, 0xf472b6],
    baubles: [0xfacc15, 0xfb923c, 0xfef08a, 0xf472b6, 0xfff8dc],
    starColor: 0xffd53d,
    starEmissive: 0xf59e0b,
    starLight: 0xfde047,
    ringColor: 0xfacc15,
    garlandColor: 0xf59e0b,
    fogColor: 0xfff2c4,
    treeTint: [1.06, 1.04, 0.85],
    snowTint: 0xfffdf0,
  },
  omnitrix: {
    bulbs: [0x4ade80, 0x22c55e, 0xbbf7d0, 0x38bdf8],
    baubles: [0x4ade80, 0x22c55e, 0x16a34a, 0xd9f99d, 0x38bdf8],
    starColor: 0x4ade80,
    starEmissive: 0x22c55e,
    starLight: 0x4ade80,
    ringColor: 0x4ade80,
    garlandColor: 0x22c55e,
    fogColor: 0x0c2217,
    treeTint: [0.85, 1.18, 0.94],
    snowTint: 0xd1fae5,
  },
  bikini: {
    bulbs: [0xffe135, 0xfb7185, 0x38bdf8, 0x4ade80],
    baubles: [0xffe135, 0xfb7185, 0x38bdf8, 0x4ade80, 0xf0fdff],
    starColor: 0xffe135,
    starEmissive: 0xfacc15,
    starLight: 0xffe135,
    ringColor: 0x38bdf8,
    garlandColor: 0xfacc15,
    fogColor: 0xc8f3fa,
    treeTint: [0.95, 1.08, 1.02],
    snowTint: 0xf0fdff,
  },
  angry: {
    bulbs: [0xff3b30, 0xff6b4a, 0xdc2626, 0xfbbf24],
    baubles: [0xff3b30, 0xdc2626, 0xef4444, 0xf97316, 0x991b1b],
    starColor: 0xff3b30,
    starEmissive: 0xdc2626,
    starLight: 0xff2e24,
    ringColor: 0xff3b30,
    garlandColor: 0xdc2626,
    fogColor: 0x2d070c,
    treeTint: [1.62, 0.28, 0.24],
    snowTint: 0xffc9c9,
  },
};

const BRIGHTNESS_LEVELS = {
  soft: { emissive: 0.22, halo: 1.32, point: 0.85, bulbScale: 0.86 },
  normal: { emissive: 0.52, halo: 1.82, point: 1.95, bulbScale: 1.0 },
  bright: { emissive: 1.15, halo: 2.48, point: 3.3, bulbScale: 1.18 },
};

const DEFAULT_CAM_POS = new THREE.Vector3(0, 3.05, 9.6);
const DEFAULT_TARGET = new THREE.Vector3(0, 2.25, 0);

const _dummy = new THREE.Object3D();
const _tempColor = new THREE.Color();
const _targetColor = new THREE.Color();
const _targetTint = new THREE.Color();
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();

function seededRandom(seedStart) {
  let seed = seedStart;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

function detectSoftwareWebGL() {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function treeRadiusAt(t, angle) {
  const tiers = 6.0;
  const localTier = (t * tiers) % 1.0;
  const tierFlare = 0.72 + 0.34 * Math.pow(1.0 - localTier, 0.72);
  const branchCount = 7 + Math.floor((1.0 - t) * 4);
  const lobe = 0.88 + 0.14 * Math.sin(angle * branchCount + t * 5.2);
  const taper = Math.pow(1.0 - t, 0.88) * 2.15 + 0.05;
  return taper * tierFlare * lobe;
}

function createStarGeometry(outerR, innerR, depth) {
  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const angle = (i * Math.PI) / points + Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.65,
    bevelSize: outerR * 0.075,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

function createGiftBox(w, h, d, boxHex, stripeHex, ribbonHex, maxAnisotropy) {
  const group = new THREE.Group();
  const paperTex = createGiftPaperTexture(boxHex, stripeHex, maxAnisotropy);
  const boxMat = new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.68, metalness: 0.04 });
  const lidMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(boxHex).multiplyScalar(0.95), roughness: 0.58, metalness: 0.06 });
  const ribbonMat = new THREE.MeshPhysicalMaterial({ color: ribbonHex, roughness: 0.24, metalness: 0.22, clearcoat: 0.85, clearcoatRoughness: 0.2 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const lidH = Math.max(0.065, h * 0.22);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.036, lidH, d + 0.036), lidMat);
  lid.position.y = h - lidH * 0.35;
  lid.castShadow = true;
  lid.receiveShadow = true;
  group.add(lid);

  const topY = h + lidH * 0.15;
  const ribW = Math.min(w, d) * 0.16;
  const ribX = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, h + 0.045, ribW), ribbonMat);
  ribX.position.y = h / 2 + 0.02;
  ribX.castShadow = true;
  group.add(ribX);

  const ribZ = new THREE.Mesh(new THREE.BoxGeometry(ribW, h + 0.045, d + 0.05), ribbonMat);
  ribZ.position.y = h / 2 + 0.02;
  ribZ.castShadow = true;
  group.add(ribZ);

  const loopR = Math.min(w, d) * 0.19;
  const loopGeo = new THREE.TorusGeometry(loopR, loopR * 0.26, 10, 22);
  for (const ang of [Math.PI * 0.25, -Math.PI * 0.25, Math.PI * 0.75, -Math.PI * 0.75]) {
    const loop = new THREE.Mesh(loopGeo, ribbonMat);
    loop.position.set(Math.cos(ang) * loopR * 0.85, topY + loopR * 0.42, Math.sin(ang) * loopR * 0.85);
    loop.rotation.y = -ang + Math.PI / 2;
    loop.rotation.x = Math.PI * 0.34;
    loop.scale.set(1, 0.65, 1);
    loop.castShadow = true;
    group.add(loop);
  }

  const knot = new THREE.Mesh(new THREE.SphereGeometry(loopR * 0.34, 12, 12), ribbonMat);
  knot.position.y = topY + loopR * 0.28;
  knot.scale.set(1.1, 0.72, 1.1);
  group.add(knot);
  return group;
}

export function createTreeScene(container, initialOptions, callbacks = {}) {
  const isSoftwareGl = detectSoftwareWebGL();
  const isCompact = container.clientWidth < 768 || window.innerWidth < 768;
  const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const state = {
    selectedOrnament: null,
    topper: 'star',
    customTopperUrl: null,
    customPalette: null,
    angryMode: false,
    ...initialOptions,
  };

  const resolveThemeSpec = () => {
    if (state.theme === 'custom' && state.customPalette) {
      const p = state.customPalette;
      return {
        bulbs: p.bulbsHex,
        baubles: p.baublesHex,
        starColor: p.starLightHex,
        starEmissive: p.ringHex,
        starLight: p.starLightHex,
        ringColor: p.ringHex,
        garlandColor: p.garlandHex,
        fogColor: p.fogHex,
        treeTint: p.treeTint,
        snowTint: p.snowHex,
      };
    }
    return THEME_SPECS[state.theme] || THEME_SPECS.classic;
  };

  const initialThemeSpec = resolveThemeSpec();
  const initialBrightSpec = BRIGHTNESS_LEVELS[state.brightness];

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(initialThemeSpec.fogColor, 0.015);

  const width = Math.max(container.clientWidth, 1);
  const height = Math.max(container.clientHeight, 1);
  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
  camera.position.copy(DEFAULT_CAM_POS);

  const renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGl, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.touchAction = 'none';
  renderer.domElement.style.cursor = 'grab';
  container.appendChild(renderer.domElement);

  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  pmremGenerator.dispose();

  const hemiLight = new THREE.HemisphereLight(0xf3f8ff, 0xbfd4ec, 0.95);
  hemiLight.position.set(0, 12, 0);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.55);
  keyLight.position.set(5.5, 9.5, 6.5);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 26;
  keyLight.shadow.camera.left = -5.5;
  keyLight.shadow.camera.right = 5.5;
  keyLight.shadow.camera.top = 7.5;
  keyLight.shadow.camera.bottom = -2.5;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xb7d8ff, 0.95);
  rimLight.position.set(-6, 5.5, -5.5);
  scene.add(rimLight);

  const starPointLight = new THREE.PointLight(initialThemeSpec.starLight, initialBrightSpec.point, 7.5, 2);
  starPointLight.position.set(0, 4.95, 0);
  scene.add(starPointLight);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(DEFAULT_TARGET);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.enableZoom = true;
  controls.minDistance = 6.2;
  controls.maxDistance = 14.5;
  controls.minPolarAngle = Math.PI * 0.27;
  controls.maxPolarAngle = Math.PI * 0.515;
  controls.rotateSpeed = 0.72;
  controls.zoomSpeed = 0.75;
  controls.update();

  let userInteracting = false;
  let lastInteractTime = -10;
  let resettingCamera = false;
  let gestureActive = false;
  let gestureCoastVel = 0;
  let gestureCoastDamping = 5.2;
  let elapsed = 0;

  const onControlStart = () => {
    userInteracting = true;
    resettingCamera = false;
    gestureCoastVel = 0;
    renderer.domElement.style.cursor = 'grabbing';
  };
  const onControlEnd = () => {
    userInteracting = false;
    lastInteractTime = elapsed;
    renderer.domElement.style.cursor = state.selectedOrnament ? 'crosshair' : 'grab';
  };
  controls.addEventListener('start', onControlStart);
  controls.addEventListener('end', onControlEnd);

  const treeRoot = new THREE.Group();
  scene.add(treeRoot);

  // Contact shadow & snowy plinth
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 7.2),
    new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, depthWrite: false, opacity: 0.75 }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -0.09;
  treeRoot.add(shadowPlane);

  const plinthMat = new THREE.MeshStandardMaterial({ map: createSnowSurfaceTexture(maxAnisotropy), color: 0xf6faff, roughness: 0.85, metalness: 0.02 });
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 3.02, 0.16, 48), plinthMat);
  plinth.position.y = -0.08;
  plinth.receiveShadow = true;
  treeRoot.add(plinth);

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.82, 0.032, 12, 72),
    new THREE.MeshPhysicalMaterial({ color: 0xd0e4f7, roughness: 0.25, metalness: 0.12, clearcoat: 0.7 }),
  );
  outerRing.rotation.x = Math.PI / 2;
  outerRing.position.y = -0.015;
  treeRoot.add(outerRing);

  const inlayGeo = new THREE.OctahedronGeometry(0.055, 0);
  const inlayMats = GDG_COLORS.map((hex) => new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.22, metalness: 0.15, clearcoat: 0.9 }));
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    const gem = new THREE.Mesh(inlayGeo, inlayMats[i % 4]);
    gem.position.set(Math.cos(ang) * 2.82, 0.01, Math.sin(ang) * 2.82);
    gem.rotation.y = -ang;
    gem.scale.set(1.1, 0.6, 1.1);
    treeRoot.add(gem);
  }

  const snowMound = new THREE.Mesh(new THREE.SphereGeometry(1.18, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), plinthMat);
  snowMound.scale.set(1, 0.19, 1);
  snowMound.receiveShadow = true;
  treeRoot.add(snowMound);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.27, 0.92, 16),
    new THREE.MeshStandardMaterial({ color: 0x6b4731, roughness: 0.92, metalness: 0.02 }),
  );
  trunk.position.y = 0.44;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  treeRoot.add(trunk);

  // Volumetric particle Christmas tree with galaxy morph target
  const rand = seededRandom(20261225);
  const outerCount = isCompact ? 2100 : 4000;
  const innerCount = isCompact ? 760 : 1400;
  const totalCount = outerCount + innerCount;

  const positions = new Float32Array(totalCount * 3);
  const galaxyPositions = new Float32Array(totalCount * 3);
  const colors = new Float32Array(totalCount * 3);
  const sizes = new Float32Array(totalCount);
  const phases = new Float32Array(totalCount);

  const greenPalette = [
    new THREE.Color('#0a4d2c'),
    new THREE.Color('#0f6a3a'),
    new THREE.Color('#188649'),
    new THREE.Color('#279e54'),
    new THREE.Color('#34a853'),
  ];
  const frostTipColor = new THREE.Color('#d8edf9');
  const goldDustColor = new THREE.Color('#f7cf54');
  const baseTreeY = 0.62;
  const treeHeight = 4.18;

  const assignGalaxyPos = (outIdx, seedAngle, heightNorm) => {
    const arm = outIdx % 3;
    const armAngle = (arm * Math.PI * 2) / 3;
    const radius = 1.15 + Math.pow(rand(), 0.78) * (isCompact ? 3.9 : 4.65);
    const spiralTwist = radius * 0.62;
    const ang = armAngle + spiralTwist + (rand() - 0.5) * 0.72 + seedAngle * 0.1;
    const thickness = (1.0 - radius / 6.2) * 1.35 + 0.35;
    const gy = 2.45 + (heightNorm - 0.5) * 2.2 * thickness + (rand() - 0.5) * 0.65;
    const tilt = 0.24;
    const rawX = Math.cos(ang) * radius;
    const rawZ = Math.sin(ang) * radius;
    galaxyPositions[outIdx * 3] = rawX;
    galaxyPositions[outIdx * 3 + 1] = gy + rawZ * Math.sin(tilt);
    galaxyPositions[outIdx * 3 + 2] = rawZ * Math.cos(tilt);
  };

  let idx = 0;
  for (let i = 0; i < outerCount; i++) {
    const t = 1.0 - Math.pow(rand(), 0.72);
    const angle = rand() * Math.PI * 2;
    const radialFactor = 0.58 + 0.46 * Math.pow(rand(), 0.42);
    const r = treeRadiusAt(t, angle) * radialFactor;
    const droop = radialFactor * 0.11 * (1.0 - t);

    positions[idx * 3] = Math.cos(angle) * r;
    positions[idx * 3 + 1] = baseTreeY + t * treeHeight - droop + (rand() - 0.5) * 0.08;
    positions[idx * 3 + 2] = Math.sin(angle) * r;
    assignGalaxyPos(idx, angle, t);

    const pick = rand();
    const c = _tempColor.copy(greenPalette[Math.floor(rand() * greenPalette.length)]);
    if (radialFactor > 0.94 && pick > 0.72) {
      c.lerp(frostTipColor, 0.78);
      sizes[idx] = 0.11 + rand() * 0.07;
    } else if (radialFactor > 0.88 && pick < 0.06) {
      c.copy(goldDustColor);
      sizes[idx] = 0.12 + rand() * 0.06;
    } else {
      c.multiplyScalar(0.85 + t * 0.25 + (radialFactor - 0.6) * 0.22);
      sizes[idx] = 0.13 + rand() * 0.12;
    }

    colors[idx * 3] = c.r;
    colors[idx * 3 + 1] = c.g;
    colors[idx * 3 + 2] = c.b;
    phases[idx] = rand() * Math.PI * 2;
    idx++;
  }

  for (let i = 0; i < innerCount; i++) {
    const t = 1.0 - Math.pow(rand(), 0.68);
    const angle = rand() * Math.PI * 2;
    const r = treeRadiusAt(t, angle) * 0.62 * Math.sqrt(rand());

    positions[idx * 3] = Math.cos(angle) * r;
    positions[idx * 3 + 1] = baseTreeY + t * treeHeight + (rand() - 0.5) * 0.1;
    positions[idx * 3 + 2] = Math.sin(angle) * r;
    assignGalaxyPos(idx, angle, t);

    const c = _tempColor.copy(greenPalette[i % 2]).multiplyScalar(0.76 + t * 0.2);
    colors[idx * 3] = c.r;
    colors[idx * 3 + 1] = c.g;
    colors[idx * 3 + 2] = c.b;
    sizes[idx] = 0.2 + rand() * 0.14;
    phases[idx] = rand() * Math.PI * 2;
    idx++;
  }

  const treeGeo = new THREE.BufferGeometry();
  treeGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  treeGeo.setAttribute('aGalaxyPos', new THREE.BufferAttribute(galaxyPositions, 3));
  treeGeo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  treeGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  treeGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const treeUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: renderer.getPixelRatio() },
    uMotion: { value: prefersReducedMotion ? 0.25 : 1.0 },
    uDisperse: { value: state.formation === 'galaxy' ? 1.0 : 0.0 },
    uTreeTint: { value: new THREE.Color(...initialThemeSpec.treeTint) },
    uGlowBoost: { value: initialBrightSpec.emissive },
  };

  const treeMaterial = new THREE.ShaderMaterial({
    uniforms: treeUniforms,
    vertexShader: `
      attribute vec3 aGalaxyPos;
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uMotion;
      uniform float uDisperse;
      uniform vec3 uTreeTint;
      uniform float uGlowBoost;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float d = smoothstep(0.0, 1.0, uDisperse);
        vec3 basePos = mix(position, aGalaxyPos, d);
        float arcAngle = (sin(d * 3.14159265) * 0.68 + d * uTime * 0.14) * uMotion;
        float ca = cos(arcAngle);
        float sa = sin(arcAngle);
        vec3 pos = vec3(basePos.x * ca - basePos.z * sa, basePos.y, basePos.x * sa + basePos.z * ca);
        float sway = sin(uTime * 1.15 + aPhase + pos.y * 0.9) * (0.018 + d * 0.045) * (pos.y * 0.35) * uMotion;
        pos.x += sway;
        pos.z += cos(uTime * 0.95 + aPhase) * (0.014 + d * 0.04) * (pos.y * 0.3) * uMotion;
        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        float twinkle = 0.9 + (0.14 + d * 0.16) * sin(uTime * 2.4 + aPhase * 3.1) * uMotion;
        float sizeScale = mix(1.0, 1.18, d);
        gl_PointSize = aSize * sizeScale * twinkle * uPixelRatio * (340.0 / max(-mvPosition.z, 1.0));
        gl_Position = projectionMatrix * mvPosition;
        vec3 galaxySparkle = mix(aColor * uTreeTint, vec3(0.45, 0.72, 0.98), step(0.84, fract(aPhase * 7.13)) * 0.45 * d);
        vColor = galaxySparkle * (0.95 + uGlowBoost * 0.12 + 0.08 * sin(uTime * 2.0 + aPhase) * uMotion);
        vAlpha = mix(0.94, 0.88, d);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float dist = length(uv);
        if (dist > 0.5) discard;
        float alpha = smoothstep(0.5, 0.24, dist) * vAlpha;
        float coreLift = smoothstep(0.32, 0.0, dist) * 0.24;
        vec3 finalCol = vColor + vec3(coreLift * 0.72, coreLift * 0.95, coreLift * 0.85);
        gl_FragColor = vec4(finalCol, alpha);
      }
    `,
    transparent: true,
    depthWrite: true,
    depthTest: true,
  });

  const treePoints = new THREE.Points(treeGeo, treeMaterial);
  treePoints.renderOrder = 1;
  treeRoot.add(treePoints);

  const coreConeMat = new THREE.MeshStandardMaterial({ color: 0x0b4c2c, roughness: 0.92, transparent: true, opacity: 0.62 });
  const coreCone = new THREE.Mesh(new THREE.ConeGeometry(1.38, 3.65, 24, 1), coreConeMat);
  coreCone.position.y = 2.48;
  coreCone.castShadow = true;
  treeRoot.add(coreCone);

  const makeSpiralCurve = (turns, phaseOffset, radiusPush) => {
    const pts = [];
    for (let i = 0; i <= 110; i++) {
      const t = i / 110;
      const angle = t * turns * Math.PI * 2 + phaseOffset;
      const r = treeRadiusAt(t * 0.94, angle) + radiusPush;
      pts.push(new THREE.Vector3(Math.cos(angle) * r, baseTreeY + 0.14 + t * (treeHeight - 0.34), Math.sin(angle) * r));
    }
    return new THREE.CatmullRomCurve3(pts);
  };

  const primarySpiral = makeSpiralCurve(5.2, 0, 0.09);
  const secondarySpiral = makeSpiralCurve(4.6, Math.PI * 0.95, 0.11);

  const garlandWireMat = new THREE.MeshPhysicalMaterial({ color: initialThemeSpec.garlandColor, roughness: 0.25, metalness: 0.72, clearcoat: 0.7, transparent: true, opacity: 1 });
  const garlandWire = new THREE.Mesh(new THREE.TubeGeometry(primarySpiral, 160, 0.018, 6, false), garlandWireMat);
  treeRoot.add(garlandWire);

  // Bulbs
  const bulbCountPrimary = 62;
  const bulbCountSecondary = 34;
  const totalBulbs = bulbCountPrimary + bulbCountSecondary;
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18, metalness: 0.1, emissive: 0xffffff, emissiveIntensity: initialBrightSpec.emissive });
  const bulbMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.068, 12, 12), bulbMat, totalBulbs);
  bulbMesh.frustumCulled = false;

  const bulbPositions = [];
  const bulbGalaxyPositions = [];
  const bulbCurrentColors = [];
  const bulbPhases = [];
  const bulbBaseScales = [];

  for (let i = 0; i < totalBulbs; i++) {
    const isFirst = i < bulbCountPrimary;
    const localIdx = isFirst ? i : i - bulbCountPrimary;
    const localTotal = isFirst ? bulbCountPrimary : bulbCountSecondary;
    const u = THREE.MathUtils.clamp((localIdx + 0.5) / localTotal, 0.02, 0.98);
    const pos = (isFirst ? primarySpiral : secondarySpiral).getPointAt(u);
    bulbPositions.push(pos);
    const gAng = (i / totalBulbs) * Math.PI * 6 + rand() * 0.4;
    const gRad = 1.6 + rand() * (isCompact ? 2.8 : 3.6);
    bulbGalaxyPositions.push(new THREE.Vector3(Math.cos(gAng) * gRad, 1.85 + rand() * 2.2, Math.sin(gAng) * gRad));
    const initHex = initialThemeSpec.bulbs[i % initialThemeSpec.bulbs.length];
    bulbCurrentColors.push(new THREE.Color(initHex));
    bulbPhases.push(rand() * Math.PI * 2);
    bulbBaseScales.push(isFirst ? 0.92 + rand() * 0.34 : 0.76 + rand() * 0.28);

    _dummy.position.copy(pos);
    _dummy.scale.setScalar(bulbBaseScales[i]);
    _dummy.updateMatrix();
    bulbMesh.setMatrixAt(i, _dummy.matrix);
    bulbMesh.setColorAt(i, _tempColor.setHex(initHex));
  }
  bulbMesh.instanceMatrix.needsUpdate = true;
  if (bulbMesh.instanceColor) bulbMesh.instanceColor.needsUpdate = true;
  bulbMesh.computeBoundingSphere();
  treeRoot.add(bulbMesh);

  // Baubles
  const baubleCount = 30;
  const baubleMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.115, 18, 18),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0.62, clearcoat: 1.0, clearcoatRoughness: 0.1 }),
    baubleCount,
  );
  baubleMesh.frustumCulled = false;

  const baublePositions = [];
  const baubleGalaxyPositions = [];
  const baubleBaseScales = [];
  const baubleCurrentColors = [];

  for (let i = 0; i < baubleCount; i++) {
    const t = 0.08 + (i / baubleCount) * 0.76;
    const angle = i * 2.39996 + rand() * 0.32;
    const r = treeRadiusAt(t, angle) * (0.94 + rand() * 0.08);
    const bPos = new THREE.Vector3(Math.cos(angle) * r, baseTreeY + t * treeHeight, Math.sin(angle) * r);
    baublePositions.push(bPos);
    const gRad = r + 1.45 + rand() * 1.1;
    baubleGalaxyPositions.push(new THREE.Vector3(Math.cos(angle + 1.1) * gRad, 2.0 + (t - 0.5) * 2.4, Math.sin(angle + 1.1) * gRad));
    const s = 0.72 + (1.0 - t) * 0.42 + rand() * 0.14;
    baubleBaseScales.push(s);
    const initColor = initialThemeSpec.baubles[i % initialThemeSpec.baubles.length];
    baubleCurrentColors.push(new THREE.Color(initColor));

    _dummy.position.copy(bPos);
    _dummy.scale.setScalar(s);
    _dummy.updateMatrix();
    baubleMesh.setMatrixAt(i, _dummy.matrix);
    baubleMesh.setColorAt(i, _tempColor.setHex(initColor));
  }
  baubleMesh.instanceMatrix.needsUpdate = true;
  if (baubleMesh.instanceColor) baubleMesh.instanceColor.needsUpdate = true;
  baubleMesh.computeBoundingSphere();
  baubleMesh.castShadow = !isSoftwareGl;
  treeRoot.add(baubleMesh);

  // Swappable 3D topper (star, nailong, omnitrix, bikini, custom uploaded image)
  const starGroup = new THREE.Group();
  starGroup.position.set(0, baseTreeY + treeHeight + 0.24, 0);
  treeRoot.add(starGroup);

  const topperHolder = new THREE.Group();
  starGroup.add(topperHolder);

  let activeTopper = null;
  let currentTopperKind = state.topper || 'star';
  let currentCustomUrl = state.customTopperUrl || null;
  let currentCustomAccent = state.customPalette?.ringHex ?? 0x4285f4;

  const applyTopper = (kind, customUrl, accentHex) => {
    if (activeTopper) {
      topperHolder.remove(activeTopper.group);
      activeTopper.dispose();
      activeTopper = null;
    }
    activeTopper = buildTopperMesh(kind, customUrl, accentHex);
    topperHolder.add(activeTopper.group);
    currentTopperKind = kind;
    currentCustomUrl = customUrl;
    currentCustomAccent = accentHex;
  };

  applyTopper(currentTopperKind, currentCustomUrl, currentCustomAccent);

  const haloMat = new THREE.SpriteMaterial({
    map: createGlowTexture('rgba(255, 255, 255, 0.96)', 'rgba(255, 255, 255, 0.42)'),
    color: new THREE.Color(initialThemeSpec.starLight),
    transparent: true,
    depthWrite: false,
    opacity: 0.82,
  });
  const haloSprite = new THREE.Sprite(haloMat);
  haloSprite.scale.set(initialBrightSpec.halo, initialBrightSpec.halo, 1);
  starGroup.add(haloSprite);

  // Easter-egg system: furious 3D middle finger in galaxy + counting-sheep parade
  const easterEggs = createEasterEggSystem((count) => callbacks?.onSheepCountChange?.(count));
  easterEggs.setAngry(Boolean(state.angryMode));
  scene.add(easterEggs.group);

  // Gifts
  for (const g of [
    { x: 1.02, z: 0.88, rot: 0.42, w: 0.72, h: 0.56, d: 0.66, box: '#4285f4', stripe: '#9cc2fa', ribbon: 0xfbbc04 },
    { x: -1.12, z: 0.78, rot: -0.52, w: 0.66, h: 0.64, d: 0.62, box: '#ea4335', stripe: '#fca5a0', ribbon: 0xfff8e1 },
    { x: 0.08, z: 1.32, rot: 0.14, w: 0.62, h: 0.42, d: 0.56, box: '#fbbc04', stripe: '#ffe58f', ribbon: 0x4285f4 },
    { x: -0.98, z: -0.92, rot: 0.74, w: 0.74, h: 0.52, d: 0.7, box: '#34a853', stripe: '#9be0b0', ribbon: 0xea4335 },
    { x: 1.18, z: -0.58, rot: -0.35, w: 0.58, h: 0.68, d: 0.58, box: '#f2f7fd', stripe: '#bdd6f2', ribbon: 0xea4335 },
    { x: -0.18, z: -1.26, rot: 0.25, w: 0.68, h: 0.46, d: 0.6, box: '#17375e', stripe: '#4285f4', ribbon: 0xfbbc04 },
    { x: 0.66, z: 1.38, rot: 0.85, w: 0.44, h: 0.36, d: 0.44, box: '#e3f0fd', stripe: '#90c2f9', ribbon: 0x34a853 },
  ]) {
    const gift = createGiftBox(g.w, g.h, g.d, g.box, g.stripe, g.ribbon, maxAnisotropy);
    gift.position.set(g.x, 0, g.z);
    gift.rotation.y = g.rot;
    treeRoot.add(gift);
  }

  // Snow
  const snowCount = isCompact ? 110 : 220;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowSpeeds = new Float32Array(snowCount);
  const snowDrifts = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (rand() - 0.5) * 14;
    snowPositions[i * 3 + 1] = rand() * 8.2 + 0.1;
    snowPositions[i * 3 + 2] = (rand() - 0.5) * 14;
    snowSpeeds[i] = 0.28 + rand() * 0.48;
    snowDrifts[i] = rand() * Math.PI * 2;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowMat = new THREE.PointsMaterial({ map: createSnowflakeTexture(), size: isCompact ? 0.24 : 0.22, transparent: true, opacity: state.snowEnabled ? 0.88 : 0, depthWrite: false, color: initialThemeSpec.snowTint });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.renderOrder = 2;
  scene.add(snowPoints);

  if (!isSoftwareGl) renderer.compile(scene, camera);

  let currentDisperse = state.formation === 'galaxy' ? 1.0 : 0.0;
  let currentSnowOpacity = state.snowEnabled ? 0.88 : 0.0;
  let gestureSnowActive = false;
  let targetSnowDensity = 1.0;
  let currentSnowDensity = 1.0;
  let targetWindX = 0.0;
  let currentWindX = 0.0;
  const baseSnowSize = isCompact ? 0.24 : 0.22;
  let currentEmissive = initialBrightSpec.emissive;
  let currentHaloScale = initialBrightSpec.halo;
  let currentPointInt = initialBrightSpec.point;
  let currentBulbScale = initialBrightSpec.bulbScale;
  const currentTreeTint = new THREE.Color(...initialThemeSpec.treeTint);
  const currentFogColor = new THREE.Color(initialThemeSpec.fogColor);
  const currentSnowColor = new THREE.Color(initialThemeSpec.snowTint);
  const currentStarColor = new THREE.Color(initialThemeSpec.starColor);
  const currentStarEmissive = new THREE.Color(initialThemeSpec.starEmissive);
  const currentStarLightColor = new THREE.Color(initialThemeSpec.starLight);
  const currentRingColor = new THREE.Color(initialThemeSpec.ringColor);
  const currentGarlandColor = new THREE.Color(initialThemeSpec.garlandColor);

  const handleResize = () => {
    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    camera.aspect = w / h;
    const aspect = w / h;
    camera.fov = aspect < 0.72 ? 50 : aspect < 1.0 ? 46 : 42;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    treeUniforms.uPixelRatio.value = renderer.getPixelRatio();
  };
  handleResize();
  window.addEventListener('resize', handleResize);

  let disposed = false;
  let frameId = 0;
  let lastFrameTime = performance.now();

  function afterDraw(cb) {
    const gl = renderer.getContext();
    if (!gl || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) frameId = window.setTimeout(poll, 6);
      else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 6);
  }

  function tick() {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
    lastFrameTime = now;
    elapsed += dt;
    treeUniforms.uTime.value = elapsed;

    const motionScale = prefersReducedMotion ? 0.2 : 1.0;
    const themeSpec = resolveThemeSpec();
    const brightSpec = BRIGHTNESS_LEVELS[state.brightness];
    const targetDisperse = state.formation === 'galaxy' ? 1.0 : 0.0;
    const targetSnowOpacity = state.snowEnabled ? 0.88 : 0.0;
    const colorLerpLambda = prefersReducedMotion ? 9.0 : 4.5;
    const morphLambda = prefersReducedMotion ? 6.5 : 3.2;

    currentDisperse = THREE.MathUtils.damp(currentDisperse, targetDisperse, morphLambda, dt);
    currentSnowOpacity = THREE.MathUtils.damp(currentSnowOpacity, targetSnowOpacity, 5.2, dt);
    currentEmissive = THREE.MathUtils.damp(currentEmissive, brightSpec.emissive, 5.0, dt);
    currentHaloScale = THREE.MathUtils.damp(currentHaloScale, brightSpec.halo, 5.0, dt);
    currentPointInt = THREE.MathUtils.damp(currentPointInt, brightSpec.point, 5.0, dt);
    currentBulbScale = THREE.MathUtils.damp(currentBulbScale, brightSpec.bulbScale, 5.0, dt);

    treeUniforms.uDisperse.value = currentDisperse;
    treeUniforms.uGlowBoost.value = currentEmissive;

    const lerpAlpha = 1 - Math.exp(-colorLerpLambda * dt);
    currentTreeTint.lerp(_targetTint.setRGB(themeSpec.treeTint[0], themeSpec.treeTint[1], themeSpec.treeTint[2]), lerpAlpha);
    treeUniforms.uTreeTint.value.copy(currentTreeTint);

    currentFogColor.lerp(_targetColor.setHex(themeSpec.fogColor), lerpAlpha);
    if (scene.fog) scene.fog.color.copy(currentFogColor);

    currentSnowColor.lerp(_targetColor.setHex(themeSpec.snowTint), lerpAlpha);
    snowMat.color.copy(currentSnowColor);
    snowMat.opacity = currentSnowOpacity;
    snowPoints.visible = currentSnowOpacity > 0.01;

    currentStarColor.lerp(_targetColor.setHex(themeSpec.starColor), lerpAlpha);
    currentStarEmissive.lerp(_targetColor.setHex(themeSpec.starEmissive), lerpAlpha);
    currentStarLightColor.lerp(_targetColor.setHex(themeSpec.starLight), lerpAlpha);
    currentRingColor.lerp(_targetColor.setHex(themeSpec.ringColor), lerpAlpha);
    currentGarlandColor.lerp(_targetColor.setHex(themeSpec.garlandColor), lerpAlpha);

    if (activeTopper?.starMat) {
      activeTopper.starMat.color.copy(currentStarColor);
      activeTopper.starMat.emissive.copy(currentStarEmissive);
      activeTopper.starMat.emissiveIntensity = 0.25 + currentEmissive * 0.95;
    }
    if (activeTopper?.starAccentMat) {
      activeTopper.starAccentMat.emissive.copy(currentStarEmissive);
      activeTopper.starAccentMat.emissiveIntensity = 0.45 + currentEmissive * 1.1;
    }
    haloMat.color.copy(currentStarLightColor);
    starPointLight.color.copy(currentStarLightColor);
    if (activeTopper?.ringMat) {
      activeTopper.ringMat.color.copy(currentRingColor);
      activeTopper.ringMat.emissive.copy(currentRingColor);
    }
    garlandWireMat.color.copy(currentGarlandColor);
    garlandWireMat.opacity = Math.max(0, 1 - currentDisperse * 1.25);
    garlandWire.visible = garlandWireMat.opacity > 0.015;
    coreConeMat.opacity = 0.62 * Math.max(0, 1 - currentDisperse * 1.35);
    coreCone.visible = coreConeMat.opacity > 0.015;
    bulbMat.emissiveIntensity = currentEmissive;

    if (!userInteracting && !gestureActive && Math.abs(gestureCoastVel) > 0.004) {
      treeRoot.rotation.y += gestureCoastVel * dt;
      gestureCoastVel = THREE.MathUtils.damp(gestureCoastVel, 0, gestureCoastDamping, dt);
      if (Math.abs(gestureCoastVel) <= 0.004) gestureCoastVel = 0;
      lastInteractTime = elapsed;
    }

    if (
      state.autoRotate &&
      !userInteracting &&
      !gestureActive &&
      !resettingCamera &&
      Math.abs(gestureCoastVel) <= 0.004 &&
      elapsed - lastInteractTime > 2.2
    ) {
      treeRoot.rotation.y += dt * (state.formation === 'galaxy' ? 0.14 : 0.22) * motionScale;
    }

    if (resettingCamera) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, DEFAULT_CAM_POS.x, 5.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, DEFAULT_CAM_POS.y, 5.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, DEFAULT_CAM_POS.z, 5.5, dt);
      controls.target.x = THREE.MathUtils.damp(controls.target.x, DEFAULT_TARGET.x, 5.5, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, DEFAULT_TARGET.y, 5.5, dt);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, DEFAULT_TARGET.z, 5.5, dt);
      if (camera.position.distanceTo(DEFAULT_CAM_POS) < 0.02) resettingCamera = false;
    }

    starGroup.position.y = baseTreeY + treeHeight + 0.24 + currentDisperse * 0.42 + Math.sin(elapsed * 1.6) * 0.05 * motionScale;
    starGroup.rotation.y += dt * 0.52 * motionScale;
    starGroup.visible = !state.angryMode;
    if (activeTopper?.orbitRing) {
      activeTopper.orbitRing.rotation.z += dt * 0.38 * motionScale;
    }
    const haloPulse = currentHaloScale + Math.sin(elapsed * 2.1) * 0.12 * motionScale;
    haloSprite.scale.set(haloPulse, haloPulse, 1);
    haloMat.opacity = THREE.MathUtils.clamp(0.45 + currentEmissive * 0.42, 0.35, 0.96);
    starPointLight.intensity = currentPointInt + Math.sin(elapsed * 2.6) * 0.22 * motionScale;

    easterEggs.update(dt, elapsed, motionScale);

    for (let i = 0; i < totalBulbs; i++) {
      _vecA.copy(bulbPositions[i]).lerp(bulbGalaxyPositions[i], currentDisperse);
      if (currentDisperse > 0.01) {
        const ang = currentDisperse * elapsed * 0.18 * motionScale;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const nx = _vecA.x * ca - _vecA.z * sa;
        const nz = _vecA.x * sa + _vecA.z * ca;
        _vecA.x = nx;
        _vecA.z = nz;
      }
      const pulse = 0.9 + Math.sin(elapsed * 3.1 + bulbPhases[i]) * 0.18 * motionScale;
      _dummy.position.copy(_vecA);
      _dummy.scale.setScalar(bulbBaseScales[i] * currentBulbScale * pulse);
      _dummy.updateMatrix();
      bulbMesh.setMatrixAt(i, _dummy.matrix);
      bulbCurrentColors[i].lerp(_targetColor.setHex(themeSpec.bulbs[i % themeSpec.bulbs.length]), lerpAlpha);
      bulbMesh.setColorAt(i, bulbCurrentColors[i]);
    }
    bulbMesh.instanceMatrix.needsUpdate = true;
    if (bulbMesh.instanceColor) bulbMesh.instanceColor.needsUpdate = true;

    for (let i = 0; i < baubleCount; i++) {
      _vecB.copy(baublePositions[i]).lerp(baubleGalaxyPositions[i], currentDisperse);
      _dummy.position.copy(_vecB);
      _dummy.scale.setScalar(baubleBaseScales[i] * (1.0 - currentDisperse * 0.22));
      _dummy.updateMatrix();
      baubleMesh.setMatrixAt(i, _dummy.matrix);
      baubleCurrentColors[i].lerp(_targetColor.setHex(themeSpec.baubles[i % themeSpec.baubles.length]), lerpAlpha);
      baubleMesh.setColorAt(i, baubleCurrentColors[i]);
    }
    baubleMesh.instanceMatrix.needsUpdate = true;
    if (baubleMesh.instanceColor) baubleMesh.instanceColor.needsUpdate = true;

    for (const item of customOrnaments) {
      item.mesh.position.lerpVectors(item.treePos, item.galaxyPos, currentDisperse);
      if (item.popScale < 1) {
        item.popScale = THREE.MathUtils.damp(item.popScale, 1, 10, dt);
      }
      const swing = Math.sin(elapsed * 1.9 + item.phase) * 0.06 * motionScale;
      item.mesh.rotation.z = swing;
      item.mesh.scale.setScalar(1.06 * item.popScale * (1 - currentDisperse * 0.14));
    }

    currentSnowDensity = THREE.MathUtils.damp(currentSnowDensity, gestureSnowActive ? targetSnowDensity : 1.0, 3.6, dt);
    currentWindX = THREE.MathUtils.damp(currentWindX, gestureSnowActive ? targetWindX : 0.0, 3.8, dt);
    const effectiveSnowTarget = gestureSnowActive
      ? THREE.MathUtils.clamp(0.45 + currentSnowDensity * 0.36, 0.38, 0.96)
      : state.snowEnabled
        ? 0.88
        : 0.0;
    currentSnowOpacity = THREE.MathUtils.damp(currentSnowOpacity, effectiveSnowTarget, 4.2, dt);
    snowMat.opacity = currentSnowOpacity;
    snowMat.size = baseSnowSize * (0.85 + currentSnowDensity * 0.28);
    snowPoints.visible = currentSnowOpacity > 0.01;

    if (currentSnowOpacity > 0.01 && motionScale > 0) {
      const posArr = snowGeo.attributes.position.array;
      const speedMult = 0.65 + currentSnowDensity * 0.55;
      for (let i = 0; i < snowCount; i++) {
        const i3 = i * 3;
        posArr[i3 + 1] -= snowSpeeds[i] * speedMult * dt * motionScale;
        posArr[i3] += (Math.sin(elapsed * 0.75 + snowDrifts[i]) * 0.16 + currentWindX) * dt * motionScale;
        if (posArr[i3] > 7.4) posArr[i3] = -7.4;
        if (posArr[i3] < -7.4) posArr[i3] = 7.4;
        if (posArr[i3 + 1] < -0.1) {
          posArr[i3 + 1] = 8.1;
          posArr[i3] = Math.sin(i * 12.9898 + elapsed) * 6.8;
          posArr[i3 + 2] = Math.cos(i * 78.233 + elapsed) * 6.8;
        }
      }
      snowGeo.attributes.position.needsUpdate = true;
    }

    controls.update();
    renderer.render(scene, camera);
    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);
  }

  // Custom user ornaments (attached inside treeRoot so they rotate with the tree)
  const ornamentFactory = createOrnamentFactory();
  const customOrnamentsGroup = new THREE.Group();
  treeRoot.add(customOrnamentsGroup);
  const customOrnaments = [];

  // Invisible conical raycast proxy matching the tree body
  const hitCone = new THREE.Mesh(
    new THREE.ConeGeometry(2.22, treeHeight + 0.1, 20),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitCone.position.y = baseTreeY + treeHeight / 2;
  treeRoot.add(hitCone);

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let autoPlaceSeed = 0;

  const addCustomOrnamentLocal = (kind, localPos) => {
    if (customOrnaments.length >= MAX_ORNAMENTS) {
      callbacks.onOrnamentLimitReached?.();
      return false;
    }
    const mesh = ornamentFactory.create(kind, customOrnaments.length);
    mesh.position.copy(localPos);
    mesh.rotation.y = Math.atan2(localPos.x, localPos.z);
    mesh.scale.setScalar(0.01);
    customOrnamentsGroup.add(mesh);

    const ang = Math.atan2(localPos.z, localPos.x);
    const outR = Math.hypot(localPos.x, localPos.z) + 1.55 + Math.random() * 0.9;
    const galaxyPos = new THREE.Vector3(
      Math.cos(ang + 0.85) * outR,
      Math.max(1.4, localPos.y + (Math.random() - 0.5) * 1.1),
      Math.sin(ang + 0.85) * outR,
    );

    customOrnaments.push({
      mesh,
      treePos: localPos.clone(),
      galaxyPos,
      phase: Math.random() * Math.PI * 2,
      popScale: 0.05,
    });
    callbacks.onOrnamentCountChange?.(customOrnaments.length);
    return true;
  };

  const autoPlaceOrnament = (kind) => {
    if (customOrnaments.length >= MAX_ORNAMENTS) {
      callbacks.onOrnamentLimitReached?.();
      return false;
    }
    let bestPos = new THREE.Vector3(0.8, 2.2, 0.8);
    for (let attempt = 0; attempt < 24; attempt++) {
      const k = autoPlaceSeed + attempt;
      const t = 0.14 + ((k * 0.31) % 0.72);
      const angle = k * 2.399963 + 0.4;
      const r = treeRadiusAt(t, angle) * 1.04;
      const candidate = new THREE.Vector3(
        Math.cos(angle) * r,
        baseTreeY + t * treeHeight,
        Math.sin(angle) * r,
      );
      const tooClose = customOrnaments.some((o) => o.treePos.distanceTo(candidate) < 0.52);
      if (!tooClose) {
        bestPos = candidate;
        autoPlaceSeed = k + 1;
        break;
      }
      bestPos = candidate;
    }
    return addCustomOrnamentLocal(kind, bestPos);
  };

  const clearOrnaments = () => {
    for (const item of customOrnaments) {
      customOrnamentsGroup.remove(item.mesh);
    }
    customOrnaments.length = 0;
    autoPlaceSeed = 0;
    callbacks.onOrnamentCountChange?.(0);
  };

  // Distinguish tap/click (hang ornament) vs drag (orbit rotation)
  let downX = 0;
  let downY = 0;
  const onCanvasPointerDown = (e) => {
    downX = e.clientX;
    downY = e.clientY;
  };
  const onCanvasPointerUp = (e) => {
    if (!state.selectedOrnament || state.formation !== 'tree') return;
    const moveDist = Math.hypot(e.clientX - downX, e.clientY - downY);
    if (moveDist > 8) return;

    const rect = renderer.domElement.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    treeRoot.updateMatrixWorld(true);
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObject(hitCone, false);
    if (hits.length > 0) {
      const localPoint = treeRoot.worldToLocal(hits[0].point.clone());
      const t = THREE.MathUtils.clamp((localPoint.y - baseTreeY) / treeHeight, 0.08, 0.9);
      const ang = Math.atan2(localPoint.z, localPoint.x);
      const snapR = treeRadiusAt(t, ang) * 1.05;
      localPoint.set(Math.cos(ang) * snapR, baseTreeY + t * treeHeight, Math.sin(ang) * snapR);
      addCustomOrnamentLocal(state.selectedOrnament, localPoint);
    }
  };
  renderer.domElement.addEventListener('pointerdown', onCanvasPointerDown);
  renderer.domElement.addEventListener('pointerup', onCanvasPointerUp);

  // Pinch-drag floating ornament preview & glowing branch snap target ring
  const pinchPreviewGroup = new THREE.Group();
  pinchPreviewGroup.visible = false;
  scene.add(pinchPreviewGroup);
  let pinchPreviewMesh = null;
  let pinchPreviewKind = null;

  const snapRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.032, 10, 28),
    new THREE.MeshBasicMaterial({ color: 0xfbbc04, transparent: true, opacity: 0.9 }),
  );
  snapRing.visible = false;
  treeRoot.add(snapRing);

  const pinchPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -2.2);
  const pinchWorldPt = new THREE.Vector3();

  const resolveNearestBranchLocal = (normX, normY) => {
    pointerNdc.x = THREE.MathUtils.clamp(normX, 0.04, 0.96) * 2 - 1;
    pointerNdc.y = -(THREE.MathUtils.clamp(normY, 0.04, 0.96) * 2 - 1);
    treeRoot.updateMatrixWorld(true);
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObject(hitCone, false);
    if (hits.length > 0) {
      const localPoint = treeRoot.worldToLocal(hits[0].point.clone());
      const t = THREE.MathUtils.clamp((localPoint.y - baseTreeY) / treeHeight, 0.08, 0.9);
      const ang = Math.atan2(localPoint.z, localPoint.x);
      const snapR = treeRadiusAt(t, ang) * 1.05;
      return new THREE.Vector3(Math.cos(ang) * snapR, baseTreeY + t * treeHeight, Math.sin(ang) * snapR);
    }
    raycaster.ray.intersectPlane(pinchPlane, pinchWorldPt);
    const camLocal = treeRoot.worldToLocal(camera.position.clone());
    const frontAng = Math.atan2(camLocal.z, camLocal.x);
    const t = THREE.MathUtils.clamp((pinchWorldPt.y - baseTreeY) / treeHeight, 0.12, 0.86);
    const sideOffset = THREE.MathUtils.clamp(pinchWorldPt.x / 2.2, -1, 1) * 0.85;
    const ang = frontAng + sideOffset;
    const snapR = treeRadiusAt(t, ang) * 1.05;
    return new THREE.Vector3(Math.cos(ang) * snapR, baseTreeY + t * treeHeight, Math.sin(ang) * snapR);
  };

  tick();

  return {
    setOptions(next) {
      if (next.theme !== undefined) state.theme = next.theme;
      if (next.brightness !== undefined) state.brightness = next.brightness;
      if (next.formation !== undefined) state.formation = next.formation;
      if (next.autoRotate !== undefined) state.autoRotate = next.autoRotate;
      if (next.snowEnabled !== undefined) state.snowEnabled = next.snowEnabled;
      if (next.angryMode !== undefined) {
        state.angryMode = next.angryMode;
        easterEggs.setAngry(Boolean(next.angryMode));
      }
      if (next.customPalette !== undefined) state.customPalette = next.customPalette;
      if (next.topper !== undefined) state.topper = next.topper;
      if (next.customTopperUrl !== undefined) state.customTopperUrl = next.customTopperUrl;
      const desiredTopper = state.topper || 'star';
      const desiredUrl = state.customTopperUrl || null;
      const desiredAccent = state.customPalette?.ringHex ?? 0x4285f4;
      if (
        desiredTopper !== currentTopperKind ||
        desiredUrl !== currentCustomUrl ||
        (desiredTopper === 'custom' && desiredAccent !== currentCustomAccent)
      ) {
        applyTopper(desiredTopper, desiredUrl, desiredAccent);
      }
      if (next.selectedOrnament !== undefined) {
        state.selectedOrnament = next.selectedOrnament;
        renderer.domElement.style.cursor = next.selectedOrnament ? 'crosshair' : 'grab';
      }
    },
    rotateBy(deltaRadians) {
      treeRoot.rotation.y += deltaRadians;
      lastInteractTime = elapsed;
    },
    setGestureRotationState(active, coastVelocity = 0, coastDamping = 5.2) {
      const wasActive = gestureActive;
      gestureActive = active;
      gestureCoastDamping = Math.max(1.5, coastDamping);
      if (active) {
        gestureCoastVel = 0;
        lastInteractTime = elapsed;
      } else if (wasActive) {
        gestureCoastVel = THREE.MathUtils.clamp(coastVelocity, -5.5, 5.5);
        lastInteractTime = elapsed;
      }
    },
    autoPlaceOrnament,
    clearOrnaments,
    getOrnamentCount() {
      return customOrnaments.length;
    },
    triggerSheepParade() {
      easterEggs.triggerSheepParade();
    },
    triggerXFlash() {
      easterEggs.triggerXFlash();
    },
    setPinchPreview(active, kind, normX, normY) {
      if (!active || state.formation !== 'tree') {
        pinchPreviewGroup.visible = false;
        snapRing.visible = false;
        return;
      }
      if (pinchPreviewKind !== kind || !pinchPreviewMesh) {
        if (pinchPreviewMesh) pinchPreviewGroup.remove(pinchPreviewMesh);
        pinchPreviewMesh = ornamentFactory.create(kind, customOrnaments.length);
        pinchPreviewMesh.scale.setScalar(1.38);
        pinchPreviewGroup.add(pinchPreviewMesh);
        pinchPreviewKind = kind;
      }
      pointerNdc.x = THREE.MathUtils.clamp(normX, 0.04, 0.96) * 2 - 1;
      pointerNdc.y = -(THREE.MathUtils.clamp(normY, 0.04, 0.96) * 2 - 1);
      raycaster.setFromCamera(pointerNdc, camera);
      if (raycaster.ray.intersectPlane(pinchPlane, pinchWorldPt)) {
        pinchPreviewGroup.position.copy(pinchWorldPt);
      }
      pinchPreviewGroup.visible = true;
      pinchPreviewGroup.rotation.y = elapsed * 2.2;

      const branchLocal = resolveNearestBranchLocal(normX, normY);
      snapRing.position.copy(branchLocal);
      snapRing.lookAt(camera.position);
      snapRing.scale.setScalar(0.95 + Math.sin(elapsed * 8) * 0.14);
      snapRing.visible = true;
    },
    commitPinchOrnament(kind, normX, normY) {
      pinchPreviewGroup.visible = false;
      snapRing.visible = false;
      if (state.formation !== 'tree') {
        state.formation = 'tree';
      }
      const branchLocal = resolveNearestBranchLocal(normX, normY);
      return addCustomOrnamentLocal(kind, branchLocal);
    },
    setSnowWind(active, density, windX) {
      gestureSnowActive = active;
      targetSnowDensity = THREE.MathUtils.clamp(density, 0.25, 1.9);
      targetWindX = THREE.MathUtils.clamp(windX, -3.2, 3.2);
    },
    captureTreeDataUrl() {
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL('image/png');
    },
    resetScene() {
      state.theme = 'classic';
      state.brightness = 'normal';
      state.formation = 'tree';
      state.autoRotate = true;
      state.snowEnabled = true;
      state.angryMode = false;
      easterEggs.setAngry(false);
      gestureSnowActive = false;
      targetSnowDensity = 1.0;
      targetWindX = 0.0;
      pinchPreviewGroup.visible = false;
      snapRing.visible = false;
      state.topper = 'star';
      state.customTopperUrl = null;
      state.customPalette = null;
      applyTopper('star', null, 0x4285f4);
      resettingCamera = true;
      treeRoot.rotation.y = treeRoot.rotation.y % (Math.PI * 2);
    },
    resetCamera() {
      resettingCamera = true;
      treeRoot.rotation.y = treeRoot.rotation.y % (Math.PI * 2);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      renderer.domElement.removeEventListener('pointerdown', onCanvasPointerDown);
      renderer.domElement.removeEventListener('pointerup', onCanvasPointerUp);
      controls.dispose();
      ornamentFactory.dispose();
      easterEggs.dispose();
      if (activeTopper) {
        topperHolder.remove(activeTopper.group);
        activeTopper.dispose();
        activeTopper = null;
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    },
  };
}
