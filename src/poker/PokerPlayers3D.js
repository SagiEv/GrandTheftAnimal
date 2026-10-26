// ============================================================================
// POKER PLAYERS 3D — Israeli Mafia & Runner Characters
// Procedural Three.js geometry for 3 scary opponents + custom Runner protagonist
// ============================================================================

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { getCharacterAsset } from '../config/charactersConfig.js';

// ── Shared Materials ──

const SKIN_DARK = new THREE.MeshStandardMaterial({ color: 0xc4956a, roughness: 0.78, metalness: 0.05 });
const SKIN_MED = new THREE.MeshStandardMaterial({ color: 0xd4a574, roughness: 0.75, metalness: 0.05 });
const SKIN_LIGHT = new THREE.MeshStandardMaterial({ color: 0xe8ba8e, roughness: 0.72, metalness: 0.05 });
const GOLD_MAT = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.85, emissive: 0xb8860b, emissiveIntensity: 0.3 });
const BLACK_CLOTH = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.85, metalness: 0.05 });
const DARK_SUIT = new THREE.MeshStandardMaterial({ color: 0x161626, roughness: 0.65, metalness: 0.12 });
const WHITE_SHIRT = new THREE.MeshStandardMaterial({ color: 0xf0f0f0, roughness: 0.8, metalness: 0.0 });
const LEATHER_BROWN = new THREE.MeshStandardMaterial({ color: 0x3d2b1f, roughness: 0.65, metalness: 0.08 });
const RUNNER_CRIMSON = new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.55, metalness: 0.2 });
const RUNNER_HAT_MAT = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.75, metalness: 0.1 });
const DARK_HAIR = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9, metalness: 0.0 });
const DARK_BROWN_HAIR = new THREE.MeshStandardMaterial({ color: 0x2c1810, roughness: 0.9, metalness: 0.0 });
const EYE_WHITE = new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.3, metalness: 0.0 });
const EYE_DARK = new THREE.MeshStandardMaterial({ color: 0x1a0f00, roughness: 0.4, metalness: 0.1 });
const SUNGLASS_MAT = new THREE.MeshStandardMaterial({ color: 0x050510, roughness: 0.1, metalness: 0.9 });
const TOOTH_MAT = new THREE.MeshStandardMaterial({ color: 0xf5f0e0, roughness: 0.5, metalness: 0.0 });
const SCAR_MAT = new THREE.MeshStandardMaterial({ color: 0xb08870, roughness: 0.6, metalness: 0.0 });
const STUBBLE_MAT = new THREE.MeshStandardMaterial({ color: 0x8a7060, roughness: 0.9, metalness: 0.0 });
const TATTOO_MAT = new THREE.MeshStandardMaterial({ color: 0x1a3a2a, roughness: 0.7, metalness: 0.0 });

// Vertical shift constant to ensure characters sit naturally on chairs (cushion y=0.48, table felt y=0.885)
const SEAT_Y_LIFT = 0.44;

// ── Helpers ──

function createTorso(material, scaleX = 1, scaleY = 1, scaleZ = 1) {
  const geo = new THREE.BoxGeometry(0.55 * scaleX, 0.65 * scaleY, 0.3 * scaleZ);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  return mesh;
}

function createHead(material, scaleX = 1, scaleY = 1, scaleZ = 1) {
  const geo = new THREE.SphereGeometry(0.2, 16, 16);
  const mesh = new THREE.Mesh(geo, material);
  mesh.scale.set(scaleX, scaleY, scaleZ);
  mesh.castShadow = true;
  return mesh;
}

function createArm(material, length = 0.42) {
  const geo = new THREE.CylinderGeometry(0.055, 0.048, length, 8);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  return mesh;
}

function createHand(material) {
  const geo = new THREE.SphereGeometry(0.06, 8, 8);
  const mesh = new THREE.Mesh(geo, material);
  mesh.scale.set(1, 0.65, 1.15);
  mesh.castShadow = true;
  return mesh;
}

function createGoldChain(radius = 0.22, tubeRadius = 0.012) {
  const geo = new THREE.TorusGeometry(radius, tubeRadius, 8, 24);
  geo.rotateX(Math.PI / 2);
  const mesh = new THREE.Mesh(geo, GOLD_MAT);
  mesh.castShadow = true;
  return mesh;
}

function createEye(x, y, z, group, scale = 1) {
  const whiteGeo = new THREE.SphereGeometry(0.035 * scale, 8, 8);
  const white = new THREE.Mesh(whiteGeo, EYE_WHITE);
  white.position.set(x, y, z);
  group.add(white);

  const irisGeo = new THREE.SphereGeometry(0.018 * scale, 8, 8);
  const iris = new THREE.Mesh(irisGeo, EYE_DARK);
  iris.position.set(x, y, z + 0.025 * scale);
  group.add(iris);

  return { white, iris };
}

// ============================================================================
// 😤 DUDU — The Hot-Headed ערס (Seated at West)
// ============================================================================

export class DuduCharacter {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'poker-dudu';
    this.time = 0;
    this.animPhase = Math.random() * Math.PI * 2;
    this.baseRotX = 0.06;
    this.build();
  }

  build() {
    const y0 = SEAT_Y_LIFT;

    // ── Torso: tight black muscle shirt ──
    this.torso = createTorso(BLACK_CLOTH, 1.2, 1, 1.1);
    this.torso.position.set(0, 0.32 + y0, 0);
    this.group.add(this.torso);

    // ── Neck: thick bull neck ──
    const neckGeo = new THREE.CylinderGeometry(0.1, 0.12, 0.12, 10);
    this.neck = new THREE.Mesh(neckGeo, SKIN_DARK);
    this.neck.position.set(0, 0.7 + y0, 0);
    this.neck.castShadow = true;
    this.group.add(this.neck);

    // ── Gold chain ──
    this.chain = createGoldChain(0.14, 0.013);
    this.chain.position.set(0, 0.62 + y0, 0.08);
    this.group.add(this.chain);

    const chain2 = createGoldChain(0.11, 0.008);
    chain2.position.set(0, 0.64 + y0, 0.07);
    this.group.add(chain2);

    // ── Head: shaved/buzzcut ──
    this.head = createHead(SKIN_DARK, 1.05, 1.0, 1.0);
    this.head.position.set(0, 0.88 + y0, 0);
    this.group.add(this.head);

    // Buzzcut hair
    const buzzGeo = new THREE.SphereGeometry(0.205, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.6);
    const buzzMesh = new THREE.Mesh(buzzGeo, DARK_HAIR);
    buzzMesh.position.set(0, 0.9 + y0, -0.01);
    this.group.add(buzzMesh);

    // Strong jaw
    const jawGeo = new THREE.BoxGeometry(0.22, 0.08, 0.15);
    const jaw = new THREE.Mesh(jawGeo, SKIN_DARK);
    jaw.position.set(0, 0.74 + y0, 0.06);
    this.group.add(jaw);

    // Stubble
    const stubbleGeo = new THREE.BoxGeometry(0.2, 0.06, 0.13);
    const stubble = new THREE.Mesh(stubbleGeo, STUBBLE_MAT);
    stubble.position.set(0, 0.76 + y0, 0.08);
    this.group.add(stubble);

    // Brows
    const browGeo = new THREE.BoxGeometry(0.1, 0.02, 0.03);
    const browL = new THREE.Mesh(browGeo, DARK_HAIR);
    browL.position.set(-0.07, 0.93 + y0, 0.17);
    browL.rotation.z = -0.1;
    this.group.add(browL);

    const browR = new THREE.Mesh(browGeo.clone(), DARK_HAIR);
    browR.position.set(0.07, 0.93 + y0, 0.17);
    browR.rotation.z = 0.1;
    this.group.add(browR);

    // Eyes
    this.leftEye = createEye(-0.065, 0.9 + y0, 0.17, this.group);
    this.rightEye = createEye(0.065, 0.9 + y0, 0.17, this.group);

    // Crooked nose
    const noseGeo = new THREE.ConeGeometry(0.03, 0.08, 6);
    const nose = new THREE.Mesh(noseGeo, SKIN_DARK);
    nose.position.set(0.01, 0.85 + y0, 0.2);
    nose.rotation.x = -0.3;
    nose.rotation.z = 0.15;
    this.group.add(nose);

    // ── Arms resting naturally forward on the table felt ──
    this.leftArm = createArm(SKIN_DARK, 0.38);
    this.leftArm.scale.set(1.3, 1, 1.3);
    this.leftArm.position.set(-0.36, 0.62 + y0, 0.12);
    this.leftArm.rotation.z = 0.32;
    this.leftArm.rotation.x = -0.92;
    this.group.add(this.leftArm);

    this.rightArm = createArm(SKIN_DARK, 0.38);
    this.rightArm.scale.set(1.3, 1, 1.3);
    this.rightArm.position.set(0.36, 0.62 + y0, 0.12);
    this.rightArm.rotation.z = -0.32;
    this.rightArm.rotation.x = -0.92;
    this.group.add(this.rightArm);

    // Forearm tattoo
    const tattooGeo = new THREE.BoxGeometry(0.06, 0.12, 0.04);
    const tattoo = new THREE.Mesh(tattooGeo, TATTOO_MAT);
    tattoo.position.set(0.38, 0.5 + y0, 0.22);
    this.group.add(tattoo);

    // ── Hands resting flat on the table felt (felt is at y=0.885) ──
    this.leftHand = createHand(SKIN_DARK);
    this.leftHand.position.set(-0.28, 0.895, 0.36);
    this.group.add(this.leftHand);

    this.rightHand = createHand(SKIN_DARK);
    this.rightHand.position.set(0.28, 0.895, 0.36);
    this.group.add(this.rightHand);

    // Gold ring
    const ringGeo = new THREE.TorusGeometry(0.025, 0.006, 6, 12);
    const ring = new THREE.Mesh(ringGeo, GOLD_MAT);
    ring.position.set(0.28, 0.90, 0.36);
    ring.rotation.x = Math.PI / 2;
    this.group.add(ring);

    this.group.rotation.x = this.baseRotX;
  }

  update(delta) {
    this.time += delta;
    const t = this.time + this.animPhase;

    if (this.torso) {
      this.torso.scale.y = 1 + Math.sin(t * 2.5) * 0.02;
    }
    if (this.head) {
      this.head.rotation.y = Math.sin(t * 0.8) * 0.06;
    }
    if (this.chain) {
      this.chain.rotation.z = Math.sin(t * 1.2) * 0.04;
    }
    if (this.rightHand) {
      this.rightHand.position.y = 0.895 + Math.abs(Math.sin(t * 3)) * 0.006;
    }
  }

  playRaise() {
    if (this.group) this.group.rotation.x = 0.14;
    setTimeout(() => { if (this.group) this.group.rotation.x = this.baseRotX; }, 800);
  }

  playFold() {
    if (this.group) this.group.rotation.x = -0.04;
    setTimeout(() => { if (this.group) this.group.rotation.x = this.baseRotX; }, 1000);
  }
}

// ============================================================================
// 🕶️ ALON — The Silent Boss (Seated at South / Foreground)
// ============================================================================

export class AlonCharacter {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'poker-alon';
    this.time = 0;
    this.animPhase = Math.random() * Math.PI * 2;
    this.baseRotX = 0.02;
    this.build();
  }

  build() {
    const y0 = SEAT_Y_LIFT;

    // ── Torso: dark tailored suit jacket ──
    this.torso = createTorso(DARK_SUIT, 1.05, 1.05, 1.0);
    this.torso.position.set(0, 0.32 + y0, 0);
    this.group.add(this.torso);

    // Sharp suit shoulders
    const shoulderGeo = new THREE.BoxGeometry(0.15, 0.05, 0.2);
    const shoulderL = new THREE.Mesh(shoulderGeo, DARK_SUIT);
    shoulderL.position.set(-0.33, 0.6 + y0, 0);
    shoulderL.rotation.z = 0.25;
    this.group.add(shoulderL);

    const shoulderR = new THREE.Mesh(shoulderGeo.clone(), DARK_SUIT);
    shoulderR.position.set(0.33, 0.6 + y0, 0);
    shoulderR.rotation.z = -0.25;
    this.group.add(shoulderR);

    // White shirt collar
    const collarGeo = new THREE.BoxGeometry(0.18, 0.06, 0.08);
    const collar = new THREE.Mesh(collarGeo, WHITE_SHIRT);
    collar.position.set(0, 0.66 + y0, 0.1);
    this.group.add(collar);

    // ── Neck ──
    const neckGeo = new THREE.CylinderGeometry(0.07, 0.09, 0.1, 10);
    this.neck = new THREE.Mesh(neckGeo, SKIN_MED);
    this.neck.position.set(0, 0.7 + y0, 0);
    this.group.add(this.neck);

    // ── Head ──
    this.head = createHead(SKIN_MED, 0.95, 1.05, 0.95);
    this.head.position.set(0, 0.88 + y0, 0);
    this.group.add(this.head);

    // Slicked-back dark hair
    const hairGeo = new THREE.BoxGeometry(0.38, 0.08, 0.28);
    const hair = new THREE.Mesh(hairGeo, DARK_HAIR);
    hair.position.set(0, 0.98 + y0, -0.04);
    this.group.add(hair);

    const hairSideGeo = new THREE.BoxGeometry(0.05, 0.1, 0.22);
    const hairL = new THREE.Mesh(hairSideGeo, DARK_HAIR);
    hairL.position.set(-0.17, 0.92 + y0, -0.03);
    this.group.add(hairL);

    const hairR = new THREE.Mesh(hairSideGeo.clone(), DARK_HAIR);
    hairR.position.set(0.17, 0.92 + y0, -0.03);
    this.group.add(hairR);

    // Sunglasses
    const lensGeo = new THREE.PlaneGeometry(0.1, 0.07);
    const lensL = new THREE.Mesh(lensGeo, SUNGLASS_MAT);
    lensL.position.set(-0.065, 0.9 + y0, 0.19);
    this.group.add(lensL);

    const lensR = new THREE.Mesh(lensGeo.clone(), SUNGLASS_MAT);
    lensR.position.set(0.065, 0.9 + y0, 0.19);
    this.group.add(lensR);

    const bridgeGeo = new THREE.BoxGeometry(0.04, 0.01, 0.01);
    const bridge = new THREE.Mesh(bridgeGeo, SUNGLASS_MAT);
    bridge.position.set(0, 0.9 + y0, 0.19);
    this.group.add(bridge);

    // Lips & scar
    const mouthGeo = new THREE.BoxGeometry(0.08, 0.012, 0.02);
    const mouth = new THREE.Mesh(mouthGeo, new THREE.MeshStandardMaterial({ color: 0x8a5040, roughness: 0.7 }));
    mouth.position.set(0, 0.8 + y0, 0.18);
    this.group.add(mouth);

    const scarGeo = new THREE.BoxGeometry(0.06, 0.008, 0.01);
    const scar = new THREE.Mesh(scarGeo, SCAR_MAT);
    scar.position.set(-0.12, 0.85 + y0, 0.15);
    scar.rotation.z = 0.3;
    this.group.add(scar);

    const noseGeo = new THREE.ConeGeometry(0.025, 0.07, 6);
    const nose = new THREE.Mesh(noseGeo, SKIN_MED);
    nose.position.set(0, 0.85 + y0, 0.2);
    nose.rotation.x = -0.3;
    this.group.add(nose);

    // ── Arms resting forward on the table ──
    this.leftArm = createArm(DARK_SUIT, 0.38);
    this.leftArm.position.set(-0.33, 0.62 + y0, 0.1);
    this.leftArm.rotation.z = 0.28;
    this.leftArm.rotation.x = -0.95;
    this.group.add(this.leftArm);

    this.rightArm = createArm(DARK_SUIT, 0.38);
    this.rightArm.position.set(0.33, 0.62 + y0, 0.1);
    this.rightArm.rotation.z = -0.28;
    this.rightArm.rotation.x = -0.95;
    this.group.add(this.rightArm);

    // ── Hands resting flat on felt ──
    this.leftHand = createHand(SKIN_MED);
    this.leftHand.position.set(-0.26, 0.895, 0.36);
    this.group.add(this.leftHand);

    this.rightHand = createHand(SKIN_MED);
    this.rightHand.position.set(0.26, 0.895, 0.36);
    this.group.add(this.rightHand);

    // Gold pinky ring
    const pinkyGeo = new THREE.TorusGeometry(0.016, 0.004, 6, 10);
    const pinky = new THREE.Mesh(pinkyGeo, GOLD_MAT);
    pinky.position.set(0.29, 0.90, 0.36);
    pinky.rotation.x = Math.PI / 2;
    this.group.add(pinky);

    this.group.rotation.x = this.baseRotX;
  }

  update(delta) {
    this.time += delta;
    const t = this.time + this.animPhase;

    if (this.torso) {
      this.torso.scale.y = 1.05 + Math.sin(t * 1.0) * 0.008;
    }
    if (this.head) {
      this.head.rotation.y = Math.sin(t * 0.3) * 0.015;
    }
    if (this.rightHand) {
      this.rightHand.position.y = 0.895 + Math.abs(Math.sin(t * 1.8)) * 0.004;
    }
  }

  playRaise() {
    if (this.group) this.group.rotation.x = 0.06;
    setTimeout(() => { if (this.group) this.group.rotation.x = this.baseRotX; }, 1200);
  }

  playFold() {
    if (this.group) this.group.rotation.x = -0.04;
    setTimeout(() => { if (this.group) this.group.rotation.x = this.baseRotX; }, 1000);
  }
}

// ============================================================================
// 😈 KOBI — The Wild Card (Seated at East)
// ============================================================================

export class KobiCharacter {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'poker-kobi';
    this.time = 0;
    this.animPhase = Math.random() * Math.PI * 2;
    this.baseRotX = 0.04;
    this.build();
  }

  build() {
    const y0 = SEAT_Y_LIFT;

    // ── Torso: oversized leather jacket ──
    this.torso = createTorso(LEATHER_BROWN, 1.25, 0.95, 1.15);
    this.torso.position.set(0, 0.32 + y0, 0);
    this.group.add(this.torso);

    // Open collar shirt
    const shirtGeo = new THREE.BoxGeometry(0.2, 0.15, 0.12);
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0xd4c5a0, roughness: 0.85 });
    const shirt = new THREE.Mesh(shirtGeo, shirtMat);
    shirt.position.set(0, 0.58 + y0, 0.1);
    this.group.add(shirt);

    // Chains
    this.chain1 = createGoldChain(0.13, 0.011);
    this.chain1.position.set(0, 0.56 + y0, 0.12);
    this.group.add(this.chain1);

    this.chain2 = createGoldChain(0.1, 0.009);
    this.chain2.position.set(0, 0.59 + y0, 0.11);
    this.group.add(this.chain2);

    // ── Neck ──
    const neckGeo = new THREE.CylinderGeometry(0.08, 0.1, 0.1, 10);
    this.neck = new THREE.Mesh(neckGeo, SKIN_MED);
    this.neck.position.set(0, 0.7 + y0, 0);
    this.group.add(this.neck);

    // ── Head ──
    this.head = createHead(SKIN_MED, 1.1, 0.95, 1.0);
    this.head.position.set(0, 0.88 + y0, 0);
    this.group.add(this.head);

    // Messy curls
    for (let i = 0; i < 20; i++) {
      const curlGeo = new THREE.SphereGeometry(0.038, 6, 6);
      const curl = new THREE.Mesh(curlGeo, DARK_BROWN_HAIR);
      const angle = (i / 20) * Math.PI * 2;
      const r = 0.16;
      curl.position.set(Math.cos(angle) * r, 0.97 + y0, Math.sin(angle) * r * 0.8);
      this.group.add(curl);
    }

    // Unibrow & grin
    const browGeo = new THREE.BoxGeometry(0.24, 0.02, 0.03);
    const brow = new THREE.Mesh(browGeo, DARK_BROWN_HAIR);
    brow.position.set(0, 0.93 + y0, 0.18);
    this.group.add(brow);

    this.leftEye = createEye(-0.065, 0.89 + y0, 0.17, this.group);
    this.rightEye = createEye(0.065, 0.89 + y0, 0.17, this.group);

    // Grin & gap teeth
    const mouthGeo = new THREE.BoxGeometry(0.12, 0.025, 0.02);
    const mouthMat = new THREE.MeshStandardMaterial({ color: 0x4a2020, roughness: 0.8 });
    const mouth = new THREE.Mesh(mouthGeo, mouthMat);
    mouth.position.set(0, 0.79 + y0, 0.18);
    this.group.add(mouth);

    // Toothpick
    const pickGeo = new THREE.CylinderGeometry(0.003, 0.002, 0.1, 4);
    this.toothpick = new THREE.Mesh(pickGeo, new THREE.MeshStandardMaterial({ color: 0xc4a870 }));
    this.toothpick.position.set(0.06, 0.79 + y0, 0.22);
    this.toothpick.rotation.z = -0.4;
    this.group.add(this.toothpick);

    // ── Arms resting on felt ──
    this.leftArm = createArm(LEATHER_BROWN, 0.38);
    this.leftArm.position.set(-0.35, 0.62 + y0, 0.1);
    this.leftArm.rotation.z = 0.35;
    this.leftArm.rotation.x = -0.92;
    this.group.add(this.leftArm);

    this.rightArm = createArm(LEATHER_BROWN, 0.38);
    this.rightArm.position.set(0.35, 0.62 + y0, 0.1);
    this.rightArm.rotation.z = -0.35;
    this.rightArm.rotation.x = -0.92;
    this.group.add(this.rightArm);

    // ── Hands resting on felt ──
    this.leftHand = createHand(SKIN_MED);
    this.leftHand.position.set(-0.28, 0.895, 0.36);
    this.group.add(this.leftHand);

    this.rightHand = createHand(SKIN_MED);
    this.rightHand.position.set(0.28, 0.895, 0.36);
    this.group.add(this.rightHand);

    // Chunky watch
    const watchGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.02, 10);
    const watch = new THREE.Mesh(watchGeo, GOLD_MAT);
    watch.position.set(-0.30, 0.91, 0.32);
    watch.rotation.x = Math.PI / 2;
    this.group.add(watch);

    this.group.rotation.x = this.baseRotX;
  }

  update(delta) {
    this.time += delta;
    const t = this.time + this.animPhase;

    if (this.group) {
      this.group.rotation.z = Math.sin(t * 1.5) * 0.025;
    }
    if (this.head) {
      this.head.rotation.y = Math.sin(t * 1.8) * 0.08;
    }
    if (this.toothpick) {
      this.toothpick.rotation.z = -0.4 + Math.sin(t * 2.5) * 0.1;
    }
    if (this.leftHand) {
      this.leftHand.position.x = -0.28 + Math.sin(t * 2.0) * 0.012;
    }
  }

  playRaise() {
    if (this.group) this.group.rotation.x = 0.14;
    setTimeout(() => { if (this.group) this.group.rotation.x = this.baseRotX; }, 1000);
  }

  playFold() {
    if (this.group) this.group.rotation.x = -0.06;
    setTimeout(() => { if (this.group) this.group.rotation.x = this.baseRotX; }, 1100);
  }
}

// ============================================================================
// 🤠 YOU — George / The Jungle Runner (Seated at North / Across table, facing camera)
// Full 3D GLTF Character with sit_poker, win_poker, lose_poker animations
// ============================================================================

export class PlayerCharacter {
  constructor(options = {}) {
    this.characterId = options.characterId || 'george';
    this.group = new THREE.Group();
    this.group.name = 'poker-player-character';
    this.time = 0;
    this.baseRotX = 0.02;
    this.group.rotation.x = this.baseRotX;

    this.loader = new GLTFLoader();
    this.mixer = null;
    this.actions = {};
    this.currentActionName = 'sit';
    this.characterModel = null;
    this.isReady = false;

    // 1. Create immediate stylized placeholder while GLTF loads
    this.createPlaceholder();

    // 2. Load 3D model and animations asynchronously
    this.ready = this.loadModels();
  }

  createPlaceholder() {
    this.placeholderGroup = new THREE.Group();
    const y0 = SEAT_Y_LIFT;

    // Stylish runner crimson torso
    this.placeholderTorso = createTorso(RUNNER_CRIMSON, 1.15, 1.0, 1.05);
    this.placeholderTorso.position.set(0, 0.32 + y0, 0);
    this.placeholderGroup.add(this.placeholderTorso);

    // Gold zipper
    const zipGeo = new THREE.BoxGeometry(0.03, 0.62, 0.02);
    const zipper = new THREE.Mesh(zipGeo, GOLD_MAT);
    zipper.position.set(0, 0.32 + y0, 0.16);
    this.placeholderGroup.add(zipper);

    // Collar
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.08), WHITE_SHIRT);
    collar.position.set(0, 0.64 + y0, 0.09);
    this.placeholderGroup.add(collar);

    // Head
    const head = createHead(SKIN_LIGHT, 1.0, 1.0, 1.0);
    head.position.set(0, 0.88 + y0, 0);
    this.placeholderGroup.add(head);

    // Hat
    const hatGroup = new THREE.Group();
    hatGroup.position.set(0, 1.02 + y0, 0);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.025, 20), RUNNER_HAT_MAT);
    brim.scale.set(1.0, 1.0, 1.15);
    hatGroup.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.16, 16), RUNNER_HAT_MAT);
    crown.position.set(0, 0.09, -0.01);
    hatGroup.add(crown);
    this.placeholderGroup.add(hatGroup);

    // Arms
    const leftArm = createArm(RUNNER_CRIMSON, 0.38);
    leftArm.position.set(-0.35, 0.62 + y0, 0.1);
    leftArm.rotation.set(-0.92, 0, 0.32);
    this.placeholderGroup.add(leftArm);

    const rightArm = createArm(RUNNER_CRIMSON, 0.38);
    rightArm.position.set(0.35, 0.62 + y0, 0.1);
    rightArm.rotation.set(-0.92, 0, -0.32);
    this.placeholderGroup.add(rightArm);

    this.group.add(this.placeholderGroup);
  }

  loadGLTF(url) {
    return new Promise((resolve, reject) => {
      this.loader.load(url, resolve, undefined, reject);
    });
  }

  sanitizeClip(name, clip) {
    const cloned = clip.clone();
    cloned.tracks.forEach(track => {
      const trackName = track.name.toLowerCase();
      if (trackName.includes('hips.position')) {
        const vals = track.values;
        if (vals.length >= 3) {
          const rootX = vals[0];
          const rootY = vals[1];
          // Keep horizontal X & Y anchored to root keyframe to eliminate drift
          for (let i = 0; i < vals.length; i += 3) {
            vals[i] = rootX;
            vals[i + 1] = rootY;
          }
        }
      }
    });
    return cloned;
  }

  async loadModels() {
    try {
      // 1. Load base seated model & idle clip
      const sitUrl = getCharacterAsset(this.characterId, 'poker_sit');
      const sitGltf = await this.loadGLTF(sitUrl);
      const character = sitGltf.scene;

      // Ensure proper orientation and scale:
      // In Three.js, with seat rot=0, character faces +Z (toward table felt and camera)
      character.rotation.y = 0;
      character.position.set(0, 0, 0);
      character.scale.set(1, 1, 1);

      character.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            child.material.roughness = 0.65;
            child.material.metalness = 0.1;
            child.material.transparent = false;
            child.material.depthWrite = true;
            child.material.needsUpdate = true;
          }
        }
      });

      this.mixer = new THREE.AnimationMixer(character);

      // Register seated idle animation
      if (sitGltf.animations && sitGltf.animations.length > 0) {
        const sitClip = this.sanitizeClip('sit', sitGltf.animations[0]);
        const sitAction = this.mixer.clipAction(sitClip);
        sitAction.setLoop(THREE.LoopRepeat);
        sitAction.play();
        this.actions['sit'] = sitAction;
        this.currentActionName = 'sit';
      }

      // Handle animation finish (crossfade back to sit loop)
      this.mixer.addEventListener('finished', (e) => {
        if (e.action === this.actions['win'] || e.action === this.actions['lose']) {
          this.playAction('sit', 0.45);
        }
      });

      // Remove placeholder mesh
      if (this.placeholderGroup) {
        this.group.remove(this.placeholderGroup);
        this.placeholderGroup = null;
      }

      this.characterModel = character;
      this.group.add(character);
      this.isReady = true;

      // 2. Load win_poker.glb & lose_poker.glb asynchronously
      this.loadExtraAnimation('win', getCharacterAsset(this.characterId, 'poker_win'));
      this.loadExtraAnimation('lose', getCharacterAsset(this.characterId, 'poker_lose'));
    } catch (err) {
      console.warn('Could not load 3D poker character GLTF, using procedural runner:', err);
    }
  }

  async loadExtraAnimation(name, url) {
    try {
      const gltf = await this.loadGLTF(url);
      if (gltf.animations && gltf.animations.length > 0 && this.mixer) {
        const clip = this.sanitizeClip(name, gltf.animations[0]);
        const action = this.mixer.clipAction(clip);
        action.setLoop(THREE.LoopOnce);
        action.clampWhenFinished = true;
        this.actions[name] = action;
      }
    } catch (e) {
      console.warn(`Failed loading extra poker animation ${name}:`, e);
    }
  }

  playAction(name, fadeDuration = 0.3) {
    if (!this.mixer || !this.actions[name]) return;
    if (this.currentActionName === name && this.actions[name].isRunning()) return;

    const prevAction = this.actions[this.currentActionName];
    const nextAction = this.actions[name];

    if (prevAction && prevAction !== nextAction) {
      prevAction.fadeOut(fadeDuration);
    }

    nextAction.reset();
    nextAction.setEffectiveWeight(1.0);
    nextAction.setEffectiveTimeScale(1.0);
    nextAction.fadeIn(fadeDuration).play();
    this.currentActionName = name;
  }

  playWin() {
    if (this.actions['win']) {
      this.playAction('win', 0.25);
    } else if (this.group) {
      this.group.rotation.x = 0.08;
      setTimeout(() => { if (this.group) this.group.rotation.x = this.baseRotX; }, 1800);
    }
  }

  playLose() {
    if (this.actions['lose']) {
      this.playAction('lose', 0.25);
    } else if (this.group) {
      this.group.rotation.x = -0.06;
      setTimeout(() => { if (this.group) this.group.rotation.x = this.baseRotX; }, 1500);
    }
  }

  playSit() {
    if (this.actions['sit']) {
      this.playAction('sit', 0.35);
    }
  }

  playRaise() {
    // Lean forward slightly toward table felt
    if (this.group) this.group.rotation.x = 0.12;
    setTimeout(() => { if (this.group) this.group.rotation.x = this.baseRotX; }, 900);
  }

  playFold() {
    if (this.group) {
      this.group.rotation.x = this.baseRotX;
    }
    this.playSit();
  }

  update(delta) {
    this.time += delta;
    if (this.mixer) {
      this.mixer.update(delta);
    } else if (this.placeholderTorso) {
      this.placeholderTorso.scale.y = 1 + Math.sin(this.time * 1.6) * 0.012;
    }
  }

  dispose() {
    if (this.mixer) {
      this.mixer.stopAllAction();
    }
    if (this.characterModel) {
      this.characterModel.traverse(child => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
          else child.material.dispose();
        }
      });
    }
  }
}

// ── Factory: create all 4 seated players ──

export function createPokerPlayers() {
  return {
    player: new PlayerCharacter(),
    dudu: new DuduCharacter(),
    alon: new AlonCharacter(),
    kobi: new KobiCharacter(),
  };
}
