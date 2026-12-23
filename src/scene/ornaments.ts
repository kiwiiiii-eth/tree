import * as THREE from 'three';

export type OrnamentKind =
  | 'bauble'
  | 'star'
  | 'bell'
  | 'candyCane'
  | 'gingerbread'
  | 'stocking';

export const ORNAMENT_META: {
  id: OrnamentKind;
  label: string;
  accent: string;
}[] = [
  { id: 'bauble', label: '聖誕球', accent: '#EA4335' },
  { id: 'star', label: '星星', accent: '#FBBC04' },
  { id: 'bell', label: '鈴鐺', accent: '#EAB308' },
  { id: 'candyCane', label: '糖果拐杖', accent: '#E11D48' },
  { id: 'gingerbread', label: '薑餅人', accent: '#C27838' },
  { id: 'stocking', label: '小襪子', accent: '#DC2626' },
];

export const MAX_ORNAMENTS = 24;

function createCandyStripeTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#ea4335';
  for (let i = -size; i < size * 2; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 16, 0);
    ctx.lineTo(i - 48, size);
    ctx.lineTo(i - 64, size);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFivePointStarShape(outerR: number, innerR: number): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const ang = (i * Math.PI) / 5 + Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(ang) * r;
    const y = Math.sin(ang) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createHookLoop(material: THREE.Material, yPos: number): THREE.Mesh {
  const geo = new THREE.TorusGeometry(0.045, 0.01, 6, 14);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.y = yPos;
  return mesh;
}

const BAUBLE_COLORS = [0xea4335, 0x4285f4, 0xfbbc04, 0x34a853, 0xf43f5e, 0x38bdf8];

export interface OrnamentFactory {
  create: (kind: OrnamentKind, index: number) => THREE.Group;
  dispose: () => void;
}

export function createOrnamentFactory(): OrnamentFactory {
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xf7c948,
    metalness: 0.85,
    roughness: 0.2,
    clearcoat: 0.8,
  });
  const redVelvetMat = new THREE.MeshStandardMaterial({
    color: 0xd93829,
    roughness: 0.65,
    metalness: 0.06,
  });
  const whiteFluffMat = new THREE.MeshStandardMaterial({
    color: 0xfafcff,
    roughness: 0.9,
    metalness: 0.02,
  });
  const cookieMat = new THREE.MeshStandardMaterial({
    color: 0xb96d35,
    roughness: 0.82,
    metalness: 0.02,
  });
  const icingMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.45,
    metalness: 0.02,
  });
  const candyTex = createCandyStripeTexture();
  const candyMat = new THREE.MeshPhysicalMaterial({
    map: candyTex,
    roughness: 0.22,
    metalness: 0.04,
    clearcoat: 0.9,
  });

  // Shared geometries for efficient reuse across multiple ornaments
  const baubleGeo = new THREE.SphereGeometry(0.16, 20, 16);
  const capGeo = new THREE.CylinderGeometry(0.055, 0.068, 0.06, 12);

  const starGeo = new THREE.ExtrudeGeometry(createFivePointStarShape(0.18, 0.082), {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.016,
    bevelSegments: 2,
  });
  starGeo.center();

  const bellProfile = [
    new THREE.Vector2(0.0, 0.14),
    new THREE.Vector2(0.06, 0.13),
    new THREE.Vector2(0.1, 0.06),
    new THREE.Vector2(0.125, -0.04),
    new THREE.Vector2(0.16, -0.11),
    new THREE.Vector2(0.135, -0.12),
    new THREE.Vector2(0.1, -0.04),
    new THREE.Vector2(0.01, 0.1),
  ];
  const bellGeo = new THREE.LatheGeometry(bellProfile, 22);
  const clapperGeo = new THREE.SphereGeometry(0.04, 10, 10);
  const bowLoopGeo = new THREE.TorusGeometry(0.045, 0.014, 6, 12);

  const caneCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.22, 0),
    new THREE.Vector3(0, 0.08, 0),
    new THREE.Vector3(0.02, 0.16, 0),
    new THREE.Vector3(0.09, 0.19, 0),
    new THREE.Vector3(0.15, 0.14, 0),
    new THREE.Vector3(0.15, 0.07, 0),
  ]);
  const caneGeo = new THREE.TubeGeometry(caneCurve, 26, 0.036, 10, false);

  // Gingerbread silhouette using simple layered rounded parts for ultra-cute 3D read
  const gbHeadGeo = new THREE.SphereGeometry(0.095, 14, 12);
  const gbTorsoGeo = new THREE.BoxGeometry(0.16, 0.18, 0.065);
  const gbLimbGeo = new THREE.CapsuleGeometry(0.032, 0.09, 4, 8);
  const gbDotGeo = new THREE.SphereGeometry(0.016, 8, 8);

  // Stocking shape
  const sockShape = new THREE.Shape();
  sockShape.moveTo(-0.06, 0.16);
  sockShape.lineTo(0.06, 0.16);
  sockShape.lineTo(0.06, -0.04);
  sockShape.quadraticCurveTo(0.16, -0.05, 0.16, -0.11);
  sockShape.quadraticCurveTo(0.16, -0.17, 0.06, -0.17);
  sockShape.lineTo(-0.04, -0.17);
  sockShape.quadraticCurveTo(-0.09, -0.16, -0.08, -0.06);
  sockShape.lineTo(-0.06, 0.16);
  const sockGeo = new THREE.ExtrudeGeometry(sockShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  sockGeo.center();
  const cuffGeo = new THREE.BoxGeometry(0.17, 0.07, 0.1);

  const extraMaterials: THREE.Material[] = [];

  const create = (kind: OrnamentKind, index: number): THREE.Group => {
    const group = new THREE.Group();
    group.userData.ornamentKind = kind;

    if (kind === 'bauble') {
      const mat = new THREE.MeshPhysicalMaterial({
        color: BAUBLE_COLORS[index % BAUBLE_COLORS.length],
        metalness: 0.55,
        roughness: 0.15,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      });
      extraMaterials.push(mat);
      const ball = new THREE.Mesh(baubleGeo, mat);
      const cap = new THREE.Mesh(capGeo, goldMat);
      cap.position.y = 0.16;
      const hook = createHookLoop(goldMat, 0.215);
      group.add(ball, cap, hook);
    } else if (kind === 'star') {
      const sMesh = new THREE.Mesh(starGeo, goldMat);
      const hook = createHookLoop(goldMat, 0.2);
      group.add(sMesh, hook);
    } else if (kind === 'bell') {
      const bell = new THREE.Mesh(bellGeo, goldMat);
      const clapper = new THREE.Mesh(clapperGeo, goldMat);
      clapper.position.y = -0.11;
      const bowL = new THREE.Mesh(bowLoopGeo, redVelvetMat);
      bowL.position.set(-0.04, 0.14, 0.03);
      bowL.rotation.z = 0.4;
      const bowR = new THREE.Mesh(bowLoopGeo, redVelvetMat);
      bowR.position.set(0.04, 0.14, 0.03);
      bowR.rotation.z = -0.4;
      const hook = createHookLoop(goldMat, 0.185);
      group.add(bell, clapper, bowL, bowR, hook);
    } else if (kind === 'candyCane') {
      const cane = new THREE.Mesh(caneGeo, candyMat);
      cane.position.set(-0.05, 0.02, 0);
      group.add(cane);
    } else if (kind === 'gingerbread') {
      const head = new THREE.Mesh(gbHeadGeo, cookieMat);
      head.scale.set(1, 0.96, 0.48);
      head.position.y = 0.145;
      const torso = new THREE.Mesh(gbTorsoGeo, cookieMat);
      torso.position.y = -0.01;
      const armL = new THREE.Mesh(gbLimbGeo, cookieMat);
      armL.rotation.z = Math.PI / 2 - 0.28;
      armL.position.set(-0.12, 0.04, 0);
      const armR = new THREE.Mesh(gbLimbGeo, cookieMat);
      armR.rotation.z = -Math.PI / 2 + 0.28;
      armR.position.set(0.12, 0.04, 0);
      const legL = new THREE.Mesh(gbLimbGeo, cookieMat);
      legL.rotation.z = 0.18;
      legL.position.set(-0.055, -0.14, 0);
      const legR = new THREE.Mesh(gbLimbGeo, cookieMat);
      legR.rotation.z = -0.18;
      legR.position.set(0.055, -0.14, 0);
      // Eyes & buttons
      const eyeL = new THREE.Mesh(gbDotGeo, icingMat);
      eyeL.position.set(-0.032, 0.16, 0.045);
      const eyeR = new THREE.Mesh(gbDotGeo, icingMat);
      eyeR.position.set(0.032, 0.16, 0.045);
      const btn1 = new THREE.Mesh(gbDotGeo, redVelvetMat);
      btn1.position.set(0, 0.02, 0.038);
      const btn2 = new THREE.Mesh(gbDotGeo, redVelvetMat);
      btn2.position.set(0, -0.035, 0.038);
      const hook = createHookLoop(goldMat, 0.245);
      group.add(head, torso, armL, armR, legL, legR, eyeL, eyeR, btn1, btn2, hook);
    } else if (kind === 'stocking') {
      const sock = new THREE.Mesh(sockGeo, redVelvetMat);
      const cuff = new THREE.Mesh(cuffGeo, whiteFluffMat);
      cuff.position.set(-0.04, 0.14, 0);
      const heel = new THREE.Mesh(gbDotGeo, goldMat);
      heel.scale.set(2.1, 2.1, 1.8);
      heel.position.set(-0.06, -0.12, 0.032);
      const hook = createHookLoop(goldMat, 0.21);
      hook.position.x = -0.06;
      group.add(sock, cuff, heel, hook);
    }

    group.scale.setScalar(1.06);
    return group;
  };

  const dispose = () => {
    baubleGeo.dispose();
    capGeo.dispose();
    starGeo.dispose();
    bellGeo.dispose();
    clapperGeo.dispose();
    bowLoopGeo.dispose();
    caneGeo.dispose();
    gbHeadGeo.dispose();
    gbTorsoGeo.dispose();
    gbLimbGeo.dispose();
    gbDotGeo.dispose();
    sockGeo.dispose();
    cuffGeo.dispose();
    candyTex.dispose();
    goldMat.dispose();
    redVelvetMat.dispose();
    whiteFluffMat.dispose();
    cookieMat.dispose();
    icingMat.dispose();
    candyMat.dispose();
    for (const m of extraMaterials) m.dispose();
  };

  return { create, dispose };
}
