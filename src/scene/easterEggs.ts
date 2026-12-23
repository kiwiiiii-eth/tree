import * as THREE from 'three';
import { createGlowTexture } from './textures';

/**
 * Builds an anime-style glowing crimson anger mark (💢) from 4 curved arcs.
 */
function createAngerMark(
  mat: THREE.Material,
  geos: THREE.BufferGeometry[],
): THREE.Group {
  const g = new THREE.Group();
  const arcGeo = new THREE.TorusGeometry(0.11, 0.026, 8, 16, Math.PI * 0.62);
  geos.push(arcGeo);
  for (let i = 0; i < 4; i++) {
    const arc = new THREE.Mesh(arcGeo, mat);
    const angle = (i * Math.PI) / 2;
    arc.position.set(Math.cos(angle + Math.PI / 4) * 0.16, Math.sin(angle + Math.PI / 4) * 0.16, 0);
    arc.rotation.z = angle + Math.PI * 0.94;
    g.add(arc);
  }
  return g;
}

/**
 * Builds a comic, unmistakably expressive glowing angry 3D hand raising the middle finger.
 * Faces +Z toward the camera with subtle fiery aura & pulsing comic anger veins.
 */
function createAngryHandSculpture(
  geos: THREE.BufferGeometry[],
  mats: THREE.Material[],
  texs: THREE.Texture[],
): { group: THREE.Group; ring: THREE.Mesh; halo: THREE.Sprite; markA: THREE.Group; markB: THREE.Group; glowLight: THREE.PointLight } {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xff4238,
    emissive: 0xdc2626,
    emissiveIntensity: 0.48,
    roughness: 0.3,
    metalness: 0.06,
    clearcoat: 0.55,
    clearcoatRoughness: 0.28,
  });
  const knuckleMat = new THREE.MeshPhysicalMaterial({
    color: 0xff6254,
    emissive: 0xb91c1c,
    emissiveIntensity: 0.35,
    roughness: 0.34,
    clearcoat: 0.4,
  });
  const nailMat = new THREE.MeshPhysicalMaterial({
    color: 0xffe4e6,
    emissive: 0xffa6ad,
    emissiveIntensity: 0.25,
    roughness: 0.14,
    clearcoat: 1.0,
  });
  const cuffMat = new THREE.MeshStandardMaterial({
    color: 0x3b070c,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.25,
    roughness: 0.55,
    metalness: 0.2,
  });
  const markMat = new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xff2b2b,
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff241a,
    emissiveIntensity: 1.25,
    roughness: 0.2,
    metalness: 0.4,
    transparent: true,
    opacity: 0.85,
  });
  mats.push(skinMat, knuckleMat, nailMat, cuffMat, markMat, ringMat);

  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  // Dramatic red back halo
  const haloTex = createGlowTexture('rgba(255, 80, 50, 0.92)', 'rgba(220, 20, 35, 0.45)');
  texs.push(haloTex);
  const haloMat = new THREE.SpriteMaterial({
    map: haloTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.9,
  });
  mats.push(haloMat);
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(0, 0.28, -0.45);
  halo.scale.set(4.4, 4.4, 1);
  group.add(halo);

  // Orbiting fiery shockwave ring
  const ring = new THREE.Mesh(track(new THREE.TorusGeometry(1.42, 0.032, 10, 64)), ringMat);
  ring.position.set(0, 0.28, -0.1);
  ring.rotation.x = Math.PI * 0.36;
  ring.rotation.y = Math.PI * 0.14;
  group.add(ring);

  // Local fiery point light
  const glowLight = new THREE.PointLight(0xff2e24, 5.5, 9.5, 2);
  glowLight.position.set(0, 0.55, 1.45);
  group.add(glowLight);

  // Wrist / cuff base
  const cuff = new THREE.Mesh(track(new THREE.CylinderGeometry(0.4, 0.44, 0.32, 20)), cuffMat);
  cuff.position.set(0, -0.96, -0.02);
  cuff.scale.set(1.12, 1, 0.72);
  group.add(cuff);

  const wrist = new THREE.Mesh(track(new THREE.CylinderGeometry(0.36, 0.39, 0.34, 20)), skinMat);
  wrist.position.set(0, -0.7, -0.02);
  wrist.scale.set(1.06, 1, 0.68);
  group.add(wrist);

  // Chunky rounded cartoon palm
  const palm = new THREE.Mesh(track(new THREE.BoxGeometry(1.06, 0.88, 0.42)), skinMat);
  palm.position.set(0, -0.18, 0);
  group.add(palm);

  const palmRound = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.42, 0.24, 10, 20)), skinMat);
  palmRound.rotation.z = Math.PI / 2;
  palmRound.scale.set(0.95, 1, 0.62);
  palmRound.position.set(0, -0.16, 0);
  group.add(palmRound);

  // Bold extended MIDDLE FINGER pointing straight up
  const midFinger = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.165, 1.02, 10, 20)), skinMat);
  midFinger.position.set(0, 0.86, 0.02);
  group.add(midFinger);

  // Subtle knuckle joint ridges on middle finger for silhouette punch
  const midRidge = new THREE.Mesh(track(new THREE.SphereGeometry(0.175, 14, 12)), knuckleMat);
  midRidge.scale.set(1.04, 0.75, 0.96);
  midRidge.position.set(0, 0.62, 0.03);
  group.add(midRidge);

  // Glossy white fingernail facing viewer (+Z)
  const nail = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.092, 0.12, 6, 12)), nailMat);
  nail.position.set(0, 1.32, 0.145);
  nail.scale.set(1.0, 0.92, 0.34);
  group.add(nail);

  // Curled fingers (Index on left, Ring + Pinky on right) tucked toward viewer (+Z)
  const curledSpecs = [
    { x: -0.35, y: 0.16, r: 0.155, len: 0.34, z: 0.2 },  // Index
    { x: 0.33, y: 0.14, r: 0.148, len: 0.34, z: 0.2 },   // Ring
    { x: 0.56, y: 0.02, r: 0.125, len: 0.28, z: 0.17 },  // Pinky
  ];
  for (const f of curledSpecs) {
    // Upper knuckle bump
    const bump = new THREE.Mesh(track(new THREE.SphereGeometry(f.r, 14, 12)), knuckleMat);
    bump.position.set(f.x, f.y + 0.12, 0.06);
    group.add(bump);

    // Folded front segment
    const curl = new THREE.Mesh(track(new THREE.CapsuleGeometry(f.r * 0.92, f.len, 8, 14)), skinMat);
    curl.position.set(f.x, f.y - 0.05, f.z);
    curl.rotation.x = 0.32;
    group.add(curl);
  }

  // Tucked angry thumb wrapped across front left of curled knuckles
  const thumbBase = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.15, 0.36, 8, 14)), knuckleMat);
  thumbBase.position.set(-0.56, -0.22, 0.18);
  thumbBase.rotation.z = -0.68;
  thumbBase.rotation.x = 0.38;
  group.add(thumbBase);

  const thumbTip = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.14, 0.28, 8, 14)), skinMat);
  thumbTip.position.set(-0.28, -0.02, 0.34);
  thumbTip.rotation.z = -Math.PI * 0.44;
  group.add(thumbTip);

  // Two pulsing comic anger marks (💢)
  const markA = createAngerMark(markMat, geos);
  markA.position.set(0.88, 1.15, 0.28);
  markA.scale.setScalar(1.12);
  group.add(markA);

  const markB = createAngerMark(markMat, geos);
  markB.position.set(-0.82, 0.72, 0.24);
  markB.scale.setScalar(0.86);
  group.add(markB);

  group.scale.setScalar(0.001);
  group.visible = false;

  return { group, ring, halo, markA, markB, glowLight };
}

interface SheepRig {
  root: THREE.Group;
  legs: THREE.Mesh[];
  startTime: number;
  startX: number;
  endX: number;
  zOffset: number;
  baseY: number;
  hopAmp: number;
}

/**
 * Builds a cute plump procedural 3D fluffy sheep.
 */
function createSheepRig(
  geos: THREE.BufferGeometry[],
  mats: THREE.Material[],
  index: number,
): SheepRig {
  const root = new THREE.Group();

  const woolMat = new THREE.MeshStandardMaterial({
    color: index === 1 ? 0xfff8eb : 0xffffff,
    emissive: 0xffe8c2,
    emissiveIntensity: 0.08,
    roughness: 0.92,
  });
  const faceMat = new THREE.MeshStandardMaterial({
    color: 0x262930,
    roughness: 0.65,
  });
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.6 });
  mats.push(woolMat, faceMat, eyeWhiteMat, pupilMat, cheekMat);

  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  // Fluffy overlapping wool cloud body (faces +X)
  const bodyCore = new THREE.Mesh(track(new THREE.SphereGeometry(0.42, 16, 14)), woolMat);
  bodyCore.scale.set(1.22, 0.95, 0.98);
  bodyCore.position.set(0, 0.44, 0);
  root.add(bodyCore);

  const puffs = [
    [-0.24, 0.56, 0.14, 0.24],
    [-0.22, 0.54, -0.16, 0.22],
    [0.05, 0.66, 0.08, 0.25],
    [0.04, 0.63, -0.14, 0.23],
    [0.24, 0.56, 0.12, 0.22],
    [0.24, 0.55, -0.14, 0.21],
    [-0.36, 0.42, 0, 0.22],
    [0.0, 0.42, 0.28, 0.22],
    [0.0, 0.42, -0.28, 0.22],
  ];
  for (const [px, py, pz, pr] of puffs) {
    const puff = new THREE.Mesh(track(new THREE.SphereGeometry(pr, 12, 10)), woolMat);
    puff.position.set(px, py, pz);
    root.add(puff);
  }

  // Puffball tail
  const tail = new THREE.Mesh(track(new THREE.SphereGeometry(0.14, 10, 10)), woolMat);
  tail.position.set(-0.56, 0.48, 0);
  root.add(tail);

  // Cute charcoal head facing +X
  const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.24, 16, 12)), faceMat);
  head.scale.set(1.16, 0.96, 0.92);
  head.position.set(0.56, 0.58, 0);
  root.add(head);

  // Fluffy wool crown tuft on head
  const tuft = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 10, 10)), woolMat);
  tuft.scale.set(1.1, 0.72, 1.0);
  tuft.position.set(0.49, 0.79, 0);
  root.add(tuft);

  // Floppy ears, eyes & rosy cheeks
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.06, 0.16, 6, 8)), faceMat);
    ear.position.set(0.44, 0.62, side * 0.24);
    ear.rotation.x = side * 0.95;
    ear.rotation.z = 0.25;
    root.add(ear);

    const eyeWhite = new THREE.Mesh(track(new THREE.SphereGeometry(0.068, 10, 10)), eyeWhiteMat);
    eyeWhite.position.set(0.72, 0.64, side * 0.13);
    root.add(eyeWhite);

    const pupil = new THREE.Mesh(track(new THREE.SphereGeometry(0.036, 8, 8)), pupilMat);
    pupil.position.set(0.775, 0.64, side * 0.135);
    root.add(pupil);

    const cheek = new THREE.Mesh(track(new THREE.SphereGeometry(0.042, 8, 8)), cheekMat);
    cheek.scale.set(0.55, 0.65, 1.1);
    cheek.position.set(0.73, 0.53, side * 0.17);
    root.add(cheek);
  }

  // 4 little legs with hooves
  const legGeo = track(new THREE.CapsuleGeometry(0.068, 0.24, 6, 10));
  const legCoords: [number, number][] = [
    [0.24, 0.17],
    [0.24, -0.17],
    [-0.26, 0.17],
    [-0.26, -0.17],
  ];
  const legs: THREE.Mesh[] = [];
  for (const [lx, lz] of legCoords) {
    const leg = new THREE.Mesh(legGeo, faceMat);
    leg.position.set(lx, 0.18, lz);
    root.add(leg);
    legs.push(leg);
  }

  root.visible = false;
  root.scale.setScalar(1.0);

  return {
    root,
    legs,
    startTime: index * 0.85,
    startX: -4.8 - index * 0.35,
    endX: 4.8 + index * 0.35,
    zOffset: 2.35 + (index - 1) * 0.62,
    baseY: 0.45 + (index % 2) * 0.25,
    hopAmp: 1.15 + (index === 1 ? 0.2 : 0),
  };
}

function createXFlashRig(
  geos: THREE.BufferGeometry[],
  mats: THREE.Material[],
): { group: THREE.Group; ring: THREE.Mesh; mat: THREE.MeshStandardMaterial; ringMat: THREE.MeshBasicMaterial } {
  const group = new THREE.Group();
  const barGeo = new THREE.BoxGeometry(2.35, 0.34, 0.22);
  const capGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.22, 16);
  const ringGeo = new THREE.TorusGeometry(1.55, 0.055, 10, 48);
  geos.push(barGeo, capGeo, ringGeo);

  const mat = new THREE.MeshStandardMaterial({
    color: 0xff4d4f,
    emissive: 0xff2b38,
    emissiveIntensity: 1.5,
    roughness: 0.22,
    metalness: 0.28,
    transparent: true,
    opacity: 0,
  });
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xfbbc04,
    transparent: true,
    opacity: 0,
  });
  mats.push(mat, ringMat);

  for (const angle of [Math.PI / 4, -Math.PI / 4]) {
    const bar = new THREE.Mesh(barGeo, mat);
    bar.rotation.z = angle;
    group.add(bar);

    for (const side of [-1.175, 1.175]) {
      const cap = new THREE.Mesh(capGeo, mat);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(Math.cos(angle) * side, Math.sin(angle) * side, 0);
      group.add(cap);
    }
  }

  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.z = -0.14;
  group.add(ring);

  group.position.set(0, 2.38, 2.4);
  group.visible = false;
  return { group, ring, mat, ringMat };
}

export interface EasterEggSystem {
  group: THREE.Group;
  setAngry: (active: boolean) => void;
  triggerSheepParade: () => void;
  triggerXFlash: () => void;
  update: (dt: number, elapsed: number, motionScale: number) => void;
  dispose: () => void;
}

export function createEasterEggSystem(
  onSheepCountChange?: (count: number) => void,
): EasterEggSystem {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  // 1. Angry 3D Middle-Finger Sculpture hovering right at center of galaxy
  const angry = createAngryHandSculpture(geos, mats, texs);
  angry.group.position.set(0, 2.28, 0.15);
  group.add(angry.group);

  // 2. Reusable pool of 3 adorable bouncing sheep
  const sheepRigs = [0, 1, 2].map((i) => {
    const rig = createSheepRig(geos, mats, i);
    group.add(rig.root);
    return rig;
  });

  // 3. Dramatic 3D X flash rig (middle finger + thumb pinch)
  const xFlash = createXFlashRig(geos, mats);
  group.add(xFlash.group);

  let angryTarget = 0;
  let angryScale = 0;

  let paradeActive = false;
  let paradeElapsed = 0;
  let announcedSheepCount = 0;
  const SHEEP_TRAVEL_DURATION = 2.65;
  const PARADE_END_TIME = sheepRigs[2].startTime + SHEEP_TRAVEL_DURATION + 0.35;

  let xFlashActive = false;
  let xFlashElapsed = 0;
  const X_FLASH_DURATION = 1.45;

  return {
    group,
    setAngry(active: boolean) {
      angryTarget = active ? 1 : 0;
    },
    triggerSheepParade() {
      paradeActive = true;
      paradeElapsed = 0;
      announcedSheepCount = 0;
      for (const rig of sheepRigs) {
        rig.root.visible = false;
      }
    },
    triggerXFlash() {
      xFlashActive = true;
      xFlashElapsed = 0;
      xFlash.group.visible = true;
    },
    update(dt: number, elapsed: number, motionScale: number) {
      // Smooth spring scale for Angry Middle-Finger sculpture
      const prevScale = angryScale;
      angryScale = THREE.MathUtils.damp(angryScale, angryTarget, angryTarget > 0 ? 7.5 : 9.0, dt);

      if (angryScale > 0.01) {
        angry.group.visible = true;
        // Slight comic overshoot pulse while active
        const popPulse = angryTarget > 0 ? 1 + Math.sin(elapsed * 9.5) * 0.035 * motionScale : 1;
        const s = 1.24 * angryScale * popPulse;
        angry.group.scale.setScalar(s);

        // Furious trembling vibration!
        const shakeAmp = (angryTarget > 0 ? 0.055 : 0.015) * angryScale * motionScale;
        angry.group.position.x = Math.sin(elapsed * 52) * shakeAmp;
        angry.group.position.y = 2.28 + Math.cos(elapsed * 46) * shakeAmp * 0.8 + Math.sin(elapsed * 3.1) * 0.08 * motionScale;
        angry.group.rotation.z = Math.sin(elapsed * 29) * 0.065 * angryScale * motionScale;
        angry.group.rotation.y = Math.sin(elapsed * 2.1) * 0.22 * motionScale;
        angry.group.rotation.x = 0.08 + Math.sin(elapsed * 14) * 0.035 * motionScale;

        angry.ring.rotation.z += dt * 1.9 * Math.max(motionScale, 0.35);
        const haloSize = (4.2 + Math.sin(elapsed * 12) * 0.42 * motionScale) * angryScale;
        angry.halo.scale.set(Math.max(haloSize, 0.1), Math.max(haloSize, 0.1), 1);
        angry.glowLight.intensity = (5.2 + Math.sin(elapsed * 16) * 1.8 * motionScale) * angryScale;

        // Pulsing comic anger veins (💢)
        const markPulseA = 1.05 + Math.sin(elapsed * 15) * 0.18 * motionScale;
        const markPulseB = 0.82 + Math.cos(elapsed * 15 + 1.2) * 0.16 * motionScale;
        angry.markA.scale.setScalar(markPulseA);
        angry.markB.scale.setScalar(markPulseB);
      } else if (prevScale >= 0.01) {
        angry.group.visible = false;
        angry.glowLight.intensity = 0;
      }

      // Bouncing counting-sheep parade (一隻羊 → 兩隻羊 → 三隻羊)
      if (paradeActive) {
        paradeElapsed += dt;
        let launchedCount = 0;

        for (let i = 0; i < sheepRigs.length; i++) {
          const rig = sheepRigs[i];
          const localT = paradeElapsed - rig.startTime;
          if (localT >= 0) launchedCount = i + 1;

          if (localT < 0 || localT > SHEEP_TRAVEL_DURATION) {
            rig.root.visible = false;
            continue;
          }

          rig.root.visible = true;
          const u = localT / SHEEP_TRAVEL_DURATION;
          const x = THREE.MathUtils.lerp(rig.startX, rig.endX, u);
          const hopWave = Math.abs(Math.sin(u * Math.PI * 3.0));
          const y = rig.baseY + hopWave * rig.hopAmp;
          const z = rig.zOffset + Math.sin(u * Math.PI) * 0.85;

          rig.root.position.set(x, y, z);
          // Slight joyful tilt up on rise, down on landing
          const vy = Math.cos(u * Math.PI * 3.0);
          rig.root.rotation.z = vy * 0.22 * (Math.sin(u * Math.PI * 3.0) >= 0 ? 1 : -1);
          rig.root.rotation.y = Math.sin(u * Math.PI * 2.0) * 0.14 - 0.18;

          // Squash & stretch on each bounce
          const squash = hopWave < 0.18 ? 0.86 : 1 + (hopWave - 0.5) * 0.14;
          rig.root.scale.set(1.0 / Math.sqrt(squash), squash, 1.0 / Math.sqrt(squash));

          // Cute kicking legs
          for (let l = 0; l < rig.legs.length; l++) {
            const kick = Math.sin(localT * 18 + l * 1.4) * 0.42;
            rig.legs[l].rotation.z = kick;
          }
        }

        if (launchedCount !== announcedSheepCount && launchedCount > 0) {
          announcedSheepCount = launchedCount;
          onSheepCountChange?.(launchedCount);
        }

        if (paradeElapsed >= PARADE_END_TIME) {
          paradeActive = false;
          announcedSheepCount = 0;
          for (const rig of sheepRigs) rig.root.visible = false;
          onSheepCountChange?.(0);
        }
      }

      // Dramatic glowing 3D X flash (middle finger + thumb pinch)
      if (xFlashActive) {
        xFlashElapsed += dt;
        const u = Math.min(xFlashElapsed / X_FLASH_DURATION, 1);
        const pop = u < 0.16 ? THREE.MathUtils.lerp(0.25, 1.18, u / 0.16) : u < 0.3 ? THREE.MathUtils.lerp(1.18, 1.0, (u - 0.16) / 0.14) : 1.0 + (u - 0.3) * 0.12;
        const alpha = u < 0.12 ? u / 0.12 : u > 0.65 ? Math.max(0, 1 - (u - 0.65) / 0.35) : 1;
        const shake = u < 0.45 ? Math.sin(xFlashElapsed * 48) * 0.08 * (1 - u) * motionScale : 0;

        xFlash.group.visible = true;
        xFlash.group.position.set(shake, 2.38, 2.4);
        xFlash.group.scale.setScalar(pop);
        xFlash.group.rotation.z = Math.sin(xFlashElapsed * 18) * 0.04 * (1 - u) * motionScale;
        xFlash.mat.opacity = alpha;
        xFlash.mat.emissiveIntensity = 1.15 + Math.sin(xFlashElapsed * 22) * 0.45 * alpha;
        xFlash.ring.scale.setScalar(0.55 + u * 1.45);
        xFlash.ringMat.opacity = alpha * 0.85;

        if (u >= 1) {
          xFlashActive = false;
          xFlash.group.visible = false;
          xFlash.mat.opacity = 0;
          xFlash.ringMat.opacity = 0;
        }
      }
    },
    dispose() {
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      for (const t of texs) t.dispose();
    },
  };
}
