import * as THREE from 'three';

export const CHIP_TIERS = {
  white: {
    key: 'white',
    name: 'White Chip',
    value: 1,
    weight: 0.64,
    baseColor: '#f8fafc',
    clayTone: '#e2e8f0',
    stripeColor1: '#1d4ed8', // Sapphire blue
    stripeColor2: '#38bdf8', // Sky blue
    inlayBg: '#ffffff',
    inlayRing: '#94a3b8',
    text: '$1',
    labelColor: '#0f172a',
    subText: 'ROYAL CASINO',
    roughness: 0.40,
    metalness: 0.12,
    emissive: 0x000000,
    emissiveIntensity: 0
  },
  red: {
    key: 'red',
    name: 'Red Chip',
    value: 5,
    weight: 0.22,
    baseColor: '#dc2626', // Crimson red
    clayTone: '#b91c1c',
    stripeColor1: '#ffffff', // Pure white
    stripeColor2: '#fbbf24', // Gold
    inlayBg: '#7f1d1d',
    inlayRing: '#f59e0b',
    text: '$5',
    labelColor: '#fef08a',
    subText: 'HIGH ROLLER',
    roughness: 0.36,
    metalness: 0.18,
    emissive: 0x991b1b,
    emissiveIntensity: 0.25
  },
  green: {
    key: 'green',
    name: 'Green Chip',
    value: 25,
    weight: 0.11,
    baseColor: '#15803d', // Casino emerald green
    clayTone: '#14532d',
    stripeColor1: '#ffffff', // White
    stripeColor2: '#f97316', // Orange
    inlayBg: '#052e16',
    inlayRing: '#facc15',
    text: '$25',
    labelColor: '#4ade80',
    subText: 'VIP CASINO',
    roughness: 0.32,
    metalness: 0.25,
    emissive: 0x16a34a,
    emissiveIntensity: 0.35,
    hasAura: true,
    auraColor: 0x22c55e
  },
  black: {
    key: 'black',
    name: 'Black Chip',
    value: 100,
    weight: 0.03,
    baseColor: '#18181b', // Obsidian black
    clayTone: '#09090b',
    stripeColor1: '#fbbf24', // Polished gold
    stripeColor2: '#ef4444', // Crimson
    inlayBg: '#09090b',
    inlayRing: '#fbbf24',
    text: '$100',
    labelColor: '#fbbf24',
    subText: 'JACKPOT VIP',
    roughness: 0.25,
    metalness: 0.55,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.55,
    hasAura: true,
    auraColor: 0xfbbf24
  }
};

export function getRandomChipTier(isApex = false, isAirborne = false) {
  const rand = Math.random();
  if (isAirborne) {
    if (rand < 0.35) return 'white';
    if (rand < 0.70) return 'red';
    if (rand < 0.90) return 'green';
    return 'black';
  }
  if (isApex) {
    if (rand < 0.20) return 'white';
    if (rand < 0.65) return 'red';
    if (rand < 0.90) return 'green';
    return 'black';
  }
  if (rand < 0.64) return 'white';
  if (rand < 0.86) return 'red';
  if (rand < 0.97) return 'green';
  return 'black';
}

function drawCurvedText(ctx, text, cx, cy, radius, startAngle, endAngle, isTop = true) {
  const chars = text.split('');
  if (chars.length === 0) return;
  const totalAngle = endAngle - startAngle;
  const step = chars.length > 1 ? totalAngle / (chars.length - 1) : 0;

  for (let i = 0; i < chars.length; i++) {
    const angle = startAngle + i * step;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.translate(0, isTop ? -radius : radius);
    if (!isTop) {
      ctx.rotate(Math.PI);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(chars[i], 0, 0);
    ctx.restore();
  }
}

export function generateChipFaceTexture(tier) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  // 1. Base Clay Body (Radial soft gradient)
  const baseGrad = ctx.createRadialGradient(cx, cy, 30, cx, cy, 256);
  baseGrad.addColorStop(0, tier.baseColor);
  baseGrad.addColorStop(0.85, tier.baseColor);
  baseGrad.addColorStop(1, tier.clayTone);
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 252, 0, Math.PI * 2);
  ctx.fill();

  // 2. Subtle Micro Clay Stipple / Grain (Tactile matte look)
  ctx.fillStyle = tier.key === 'white' ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.04)';
  for (let i = 0; i < 350; i++) {
    const r = Math.sqrt(Math.random()) * 248;
    const theta = Math.random() * Math.PI * 2;
    ctx.fillRect(cx + Math.cos(theta) * r, cy + Math.sin(theta) * r, 2, 2);
  }

  // 3. 6 Symmetrical Dual-Color Edge Inserts (Stripes)
  const stripeWidthRad = 0.065;
  for (let i = 0; i < 6; i++) {
    const baseAngle = i * (Math.PI / 3);
    
    // Stripe 1 (Left segment)
    ctx.beginPath();
    ctx.arc(cx, cy, 254, baseAngle - stripeWidthRad, baseAngle, false);
    ctx.arc(cx, cy, 172, baseAngle, baseAngle - stripeWidthRad, true);
    ctx.closePath();
    ctx.fillStyle = tier.stripeColor1;
    ctx.fill();

    // Stripe 2 (Right segment)
    ctx.beginPath();
    ctx.arc(cx, cy, 254, baseAngle, baseAngle + stripeWidthRad, false);
    ctx.arc(cx, cy, 172, baseAngle + stripeWidthRad, baseAngle, true);
    ctx.closePath();
    ctx.fillStyle = tier.stripeColor2;
    ctx.fill();

    // Subtle edge insert border shadow for 3D inlaid look
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 254, baseAngle - stripeWidthRad, baseAngle + stripeWidthRad);
    ctx.arc(cx, cy, 172, baseAngle + stripeWidthRad, baseAngle - stripeWidthRad, true);
    ctx.closePath();
    ctx.stroke();
  }

  // 4. Molded Outer Rim & Debossed Dice/Diamond Relief
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 244, 0, Math.PI * 2);
  ctx.stroke();

  // Debossed diamond relief marks around rim (skip where stripes are located)
  const numReliefs = 24;
  for (let j = 0; j < numReliefs; j++) {
    const reliefAngle = j * (Math.PI / 12);
    // Check angular distance to nearest edge insert
    let nearInsert = false;
    for (let k = 0; k < 6; k++) {
      const insertAngle = k * (Math.PI / 3);
      let diff = Math.abs(reliefAngle - insertAngle);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff < 0.12) {
        nearInsert = true;
        break;
      }
    }
    if (!nearInsert) {
      const rx = cx + Math.cos(reliefAngle) * 212;
      const ry = cy + Math.sin(reliefAngle) * 212;
      
      // Debossed diamond with highlight & shadow
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(reliefAngle);
      
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(4, 0);
      ctx.lineTo(0, 6);
      ctx.lineTo(-4, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.beginPath();
      ctx.moveTo(1, -5);
      ctx.lineTo(4, 0);
      ctx.lineTo(1, 5);
      ctx.closePath();
      ctx.fill();
      
      ctx.restore();
    }
  }

  // Inner molded groove
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 174, 0, Math.PI * 2);
  ctx.stroke();

  // 5. Foil Stamping Concentric Ring
  const foilGrad = ctx.createLinearGradient(cx - 170, cy - 170, cx + 170, cy + 170);
  foilGrad.addColorStop(0, '#fef08a');
  foilGrad.addColorStop(0.3, tier.inlayRing);
  foilGrad.addColorStop(0.7, '#fef08a');
  foilGrad.addColorStop(1, tier.inlayRing);
  ctx.strokeStyle = foilGrad;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 168, 0, Math.PI * 2);
  ctx.stroke();

  // 6. Recessed Center Inlay
  const inlayGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 164);
  inlayGrad.addColorStop(0, tier.key === 'white' ? '#f8fafc' : tier.inlayBg);
  inlayGrad.addColorStop(0.85, tier.inlayBg);
  inlayGrad.addColorStop(1, '#000000');
  ctx.fillStyle = inlayGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 164, 0, Math.PI * 2);
  ctx.fill();

  // Inlay inner shadow
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // 7. Curved Arch Text
  ctx.fillStyle = tier.labelColor;
  ctx.font = 'bold 15px "Outfit", Arial, sans-serif';
  drawCurvedText(ctx, '★ GRAND THEFT CASINO ★', cx, cy, 140, -Math.PI * 0.32, Math.PI * 0.32, true);
  drawCurvedText(ctx, `★ ${tier.subText} ★`, cx, cy, 140, Math.PI * 0.30, -Math.PI * 0.30, false);

  // 8. Center Denomination Badge
  ctx.strokeStyle = tier.key === 'black' ? '#fbbf24' : tier.inlayRing;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 84, 0, Math.PI * 2);
  ctx.stroke();

  // Playing card suits framing the badge (Top, Bottom, Left, Right)
  ctx.font = 'bold 18px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  ctx.fillStyle = '#38bdf8'; // Spade
  ctx.fillText('♠', cx, cy - 98);
  
  ctx.fillStyle = '#38bdf8'; // Club
  ctx.fillText('♣', cx, cy + 98);
  
  ctx.fillStyle = '#f43f5e'; // Heart
  ctx.fillText('♥', cx - 98, cy);
  
  ctx.fillStyle = '#f43f5e'; // Diamond
  ctx.fillText('♦', cx + 98, cy);

  // Big Bold Denomination Text ($1, $5, $25, $100)
  ctx.fillStyle = tier.labelColor;
  ctx.font = '900 64px "Outfit", Arial, sans-serif';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.fillText(tier.text, cx, cy);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function generateChipEdgeTexture(tier) {
  const width = 512;
  const height = 32;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Base background
  ctx.fillStyle = tier.baseColor;
  ctx.fillRect(0, 0, width, height);

  // Micro vertical knurling (fine grip ridges)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
  for (let x = 0; x < width; x += 4) {
    ctx.fillRect(x, 0, 2, height);
  }

  // 6 matching vertical stripe pairs seamlessly aligned with face angles
  const stripeW = 6;
  for (let i = 0; i < 6; i++) {
    const xCenter = (i / 6) * width;

    // Helper to draw wrapping rect
    const drawWrapRect = (startX, w, color) => {
      ctx.fillStyle = color;
      let x = (startX + width) % width;
      if (x + w <= width) {
        ctx.fillRect(x, 0, w, height);
      } else {
        const w1 = width - x;
        const w2 = w - w1;
        ctx.fillRect(x, 0, w1, height);
        ctx.fillRect(0, 0, w2, height);
      }
    };

    // Stripe 1 (Left)
    drawWrapRect(xCenter - stripeW, stripeW, tier.stripeColor1);
    // Stripe 2 (Right)
    drawWrapRect(xCenter, stripeW, tier.stripeColor2);

    // Subtle edge borders
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    drawWrapRect(xCenter - stripeW - 1, 1, 'rgba(0, 0, 0, 0.2)');
    drawWrapRect(xCenter + stripeW, 1, 'rgba(0, 0, 0, 0.2)');
  }

  // Top/bottom edge bevel highlights
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(0, 0, width, 1);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(0, height - 1, width, 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class PickupFactory {
  constructor() {
    this.chipMaterials = {};
    this.chipTextures = {};
    this.initChipAssets();
    this.initMaterials();
    this.initGeometries();
  }

  initChipAssets() {
    Object.keys(CHIP_TIERS).forEach(key => {
      const tier = CHIP_TIERS[key];
      const faceTex = generateChipFaceTexture(tier);
      const edgeTex = generateChipEdgeTexture(tier);
      this.chipTextures[key] = { faceTex, edgeTex };

      const sideMat = new THREE.MeshStandardMaterial({
        map: edgeTex,
        roughness: tier.roughness,
        metalness: tier.metalness,
        emissive: tier.emissive ? new THREE.Color(tier.emissive) : new THREE.Color(0x000000),
        emissiveIntensity: tier.emissiveIntensity * 0.4
      });

      const faceMat = new THREE.MeshStandardMaterial({
        map: faceTex,
        roughness: tier.roughness,
        metalness: tier.metalness,
        emissive: tier.emissive ? new THREE.Color(tier.emissive) : new THREE.Color(0x000000),
        emissiveIntensity: tier.emissiveIntensity * 0.6
      });

      // [Side (cylinder wall), Top (+Y cap), Bottom (-Y cap)]
      this.chipMaterials[key] = [sideMat, faceMat, faceMat];
    });
  }

  initMaterials() {
    // Legacy coin fallback material
    this.coinMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      metalness: 0.9,
      roughness: 0.2,
      emissive: 0xd97706,
      emissiveIntensity: 0.25
    });

    // Gun Pickup material
    this.gunMetalMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.85,
      roughness: 0.3
    });
    this.gunGlowMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b
    });

    // Fly Pickup material
    this.flyWingMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      metalness: 0.5,
      roughness: 0.1,
      emissive: 0x0284c7,
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 0.85
    });

    // Thunder Shield material (Gold electric energy)
    this.shieldCoreMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      metalness: 0.9,
      roughness: 0.1,
      emissive: 0xeab308,
      emissiveIntensity: 0.8
    });
    this.shieldRingMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.8
    });

    // Heavy Rocket RPG material (Crimson warhead)
    this.rocketBodyMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      metalness: 0.8,
      roughness: 0.2
    });
    this.rocketTipMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xe11d48,
      emissiveIntensity: 0.7
    });

    // Chrono Slow-Mo material (Emerald time crystal)
    this.slowMoCrystalMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      metalness: 0.4,
      roughness: 0.1,
      emissive: 0x059669,
      emissiveIntensity: 0.7,
      transparent: true,
      opacity: 0.9
    });
    this.slowMoHaloMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.45
    });

    // Pulsing danger/tempting beacon ring under high-risk tokens
    this.dangerRingMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide
    });

    // Aerial Ring materials (Cyan energy torus)
    this.aerialRingMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      metalness: 0.3,
      roughness: 0.15,
      emissive: 0x0284c7,
      emissiveIntensity: 0.85
    });
    this.aerialRingInnerMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.75
    });

    // Sky Bomb materials (Obsidian shell + Hazard core)
    this.skyBombMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.9,
      roughness: 0.25
    });
    this.skyBombHazardMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b
    });
    this.skyBombFuseMat = new THREE.MeshBasicMaterial({
      color: 0xef4444
    });

    // Card Glyphs base material
    this.cardBorderMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.85,
      roughness: 0.2,
      emissive: 0xd97706,
      emissiveIntensity: 0.4
    });
    this.cardHaloMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.5
    });

    // Airborne coin halo
    this.airborneCoinHaloMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.4
    });
  }

  initGeometries() {
    // 3D Realistic Poker Chip Geometry (Vertical upright like the original coins)
    this.chipGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.075, 32);
    this.chipGeo.rotateX(Math.PI / 2);

    // High roller aura rings for Rare ($25) and Legendary ($100) (Vertical concentric halos)
    this.chipAuraGeo = new THREE.RingGeometry(0.44, 0.58, 24);
    this.chipHaloGeo = new THREE.RingGeometry(0.48, 0.62, 24);

    // Coin geometry fallback
    this.coinGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16);
    this.coinGeo.rotateX(Math.PI / 2);
    this.coinRimGeo = new THREE.TorusGeometry(0.24, 0.04, 8, 16);
  }

  // 1. POKER CHIP (Realistic 3D Casino Chip)
  createChip(x, y, z, tierKey = null, isAirborne = false) {
    if (!tierKey || !CHIP_TIERS[tierKey]) {
      tierKey = getRandomChipTier(false, isAirborne);
    }
    const tier = CHIP_TIERS[tierKey];
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const materials = this.chipMaterials[tierKey] || this.chipMaterials.white;
    const chipMesh = new THREE.Mesh(this.chipGeo, materials);
    // Placed standing upright vertically, identical to coin placement
    group.add(chipMesh);

    let auraMesh = null;
    if (tier.hasAura) {
      const auraMat = new THREE.MeshBasicMaterial({
        color: tier.auraColor,
        transparent: true,
        opacity: tier.key === 'black' ? 0.75 : 0.55,
        side: THREE.DoubleSide
      });
      auraMesh = new THREE.Mesh(this.chipAuraGeo, auraMat);
      // Concentric vertical aura framing the upright chip
      group.add(auraMesh);
    }

    if (isAirborne) {
      // Golden shimmering ring framing the airborne sky chip vertically
      const halo = new THREE.Mesh(this.chipHaloGeo, this.airborneCoinHaloMat);
      group.add(halo);
    }

    return {
      type: 'chip',
      tierKey: tierKey,
      tier: tierKey,
      value: tier.value,
      mesh: group,
      chipMesh: chipMesh,
      auraMesh: auraMesh,
      radius: isAirborne ? 1.3 : 0.9,
      isAirborne: !!isAirborne,
      collected: false
    };
  }

  // Backward-compatible alias for existing callers
  createCoin(x, y, z, isAirborne = false, tierKey = null) {
    return this.createChip(x, y, z, tierKey, isAirborne);
  }

  // 2. GUN TOKEN
  createGunToken(x, y, z, isTempting = false) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const gunBody = new THREE.Group();

    // Receiver / Body
    const receiverGeo = new THREE.BoxGeometry(0.18, 0.3, 0.8);
    const receiver = new THREE.Mesh(receiverGeo, this.gunMetalMat);
    gunBody.add(receiver);

    // Barrel
    const barrelGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.5, 8);
    barrelGeo.rotateX(Math.PI / 2);
    const barrel = new THREE.Mesh(barrelGeo, this.gunMetalMat);
    barrel.position.set(0, 0.05, -0.55);
    gunBody.add(barrel);

    // Energy cell / glowing core
    const coreGeo = new THREE.BoxGeometry(0.22, 0.16, 0.35);
    const core = new THREE.Mesh(coreGeo, this.gunGlowMat);
    core.position.set(0, 0.02, 0);
    gunBody.add(core);

    // Handle
    const handleGeo = new THREE.BoxGeometry(0.14, 0.35, 0.18);
    const handle = new THREE.Mesh(handleGeo, this.gunMetalMat);
    handle.position.set(0, -0.25, 0.15);
    handle.rotation.x = 0.25;
    gunBody.add(handle);

    // Rotating Holographic Beacon Ring around gun
    const ringGeo = new THREE.TorusGeometry(0.7, 0.03, 8, 24);
    const ring = new THREE.Mesh(ringGeo, this.gunGlowMat);
    ring.rotation.x = Math.PI / 2;
    gunBody.add(ring);

    group.add(gunBody);

    if (isTempting) {
      this.attachDangerBeacon(group);
    }

    return {
      type: 'gun',
      mesh: group,
      radius: 1.15,
      isTempting: !!isTempting,
      collected: false
    };
  }

  // 3. FLY TOKEN
  createFlyToken(x, y, z, isTempting = false) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const wingsBody = new THREE.Group();

    // Central core orb
    const coreGeo = new THREE.SphereGeometry(0.25, 12, 12);
    const core = new THREE.Mesh(coreGeo, this.flyWingMat);
    wingsBody.add(core);

    // Left Wing
    const wingGeo = new THREE.ConeGeometry(0.35, 1.1, 4);
    wingGeo.rotateZ(Math.PI / 3);
    const leftWing = new THREE.Mesh(wingGeo, this.flyWingMat);
    leftWing.position.set(-0.55, 0.1, 0);
    wingsBody.add(leftWing);

    // Right Wing
    const rightWing = new THREE.Mesh(wingGeo, this.flyWingMat);
    rightWing.rotation.z = -Math.PI / 1.5;
    rightWing.position.set(0.55, 0.1, 0);
    wingsBody.add(rightWing);

    // Vertical cyan light shaft effect
    const shaftGeo = new THREE.CylinderGeometry(0.05, 0.2, 2.5, 8);
    const shaftMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.35
    });
    const shaft = new THREE.Mesh(shaftGeo, shaftMat);
    shaft.position.y = 0.8;
    wingsBody.add(shaft);

    group.add(wingsBody);

    if (isTempting) {
      this.attachDangerBeacon(group);
    }

    return {
      type: 'fly',
      mesh: group,
      radius: 1.15,
      isTempting: !!isTempting,
      collected: false
    };
  }

  // 4. THUNDER SHIELD TOKEN (Invulnerability barrier)
  createShieldToken(x, y, z, isTempting = false) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const shieldBody = new THREE.Group();

    // Core energetic sphere
    const coreGeo = new THREE.DodecahedronGeometry(0.32, 1);
    const core = new THREE.Mesh(coreGeo, this.shieldCoreMat);
    shieldBody.add(core);

    // Dual orbital rings
    const ringGeo1 = new THREE.TorusGeometry(0.55, 0.035, 8, 20);
    const ring1 = new THREE.Mesh(ringGeo1, this.shieldRingMat);
    ring1.rotation.x = Math.PI / 3;
    shieldBody.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(0.65, 0.035, 8, 20);
    const ring2 = new THREE.Mesh(ringGeo2, this.shieldRingMat);
    ring2.rotation.y = Math.PI / 3;
    shieldBody.add(ring2);

    group.add(shieldBody);

    if (isTempting) {
      this.attachDangerBeacon(group);
    }

    return {
      type: 'shield',
      mesh: group,
      radius: 1.2,
      isTempting: !!isTempting,
      collected: false
    };
  }

  // 5. HEAVY ROCKET RPG TOKEN (Launches 45 DMG missile at boss)
  createRocketToken(x, y, z, isTempting = false) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const rocketBody = new THREE.Group();

    // Main fuselage
    const bodyGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.7, 8);
    const body = new THREE.Mesh(bodyGeo, this.rocketBodyMat);
    body.rotation.z = Math.PI / 4;
    rocketBody.add(body);

    // Explosive Warhead Tip
    const tipGeo = new THREE.ConeGeometry(0.14, 0.35, 8);
    const tip = new THREE.Mesh(tipGeo, this.rocketTipMat);
    tip.position.set(-0.35, 0.35, 0);
    tip.rotation.z = Math.PI / 4;
    rocketBody.add(tip);

    // Booster stabilizing fins
    for (let i = 0; i < 4; i++) {
      const finGeo = new THREE.BoxGeometry(0.04, 0.22, 0.16);
      const fin = new THREE.Mesh(finGeo, this.rocketBodyMat);
      fin.position.set(0.22, -0.22, 0);
      fin.rotation.z = Math.PI / 4;
      fin.rotation.y = (i * Math.PI) / 2;
      rocketBody.add(fin);
    }

    // Flame exhaust aura
    const exhaustGeo = new THREE.SphereGeometry(0.12, 8, 8);
    const exhaust = new THREE.Mesh(exhaustGeo, this.gunGlowMat);
    exhaust.position.set(0.32, -0.32, 0);
    rocketBody.add(exhaust);

    group.add(rocketBody);

    if (isTempting) {
      this.attachDangerBeacon(group);
    }

    return {
      type: 'rocket',
      mesh: group,
      radius: 1.2,
      isTempting: !!isTempting,
      collected: false
    };
  }

  // 6. CHRONO SLOW-MO TOKEN (Matrix Bullet-time dodge)
  createSlowMoToken(x, y, z, isTempting = false) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const crystalBody = new THREE.Group();

    // Faceted octahedral crystal
    const crystalGeo = new THREE.OctahedronGeometry(0.38, 0);
    const crystal = new THREE.Mesh(crystalGeo, this.slowMoCrystalMat);
    crystal.scale.set(0.8, 1.4, 0.8);
    crystalBody.add(crystal);

    // Glowing time ring
    const ringGeo = new THREE.RingGeometry(0.5, 0.65, 16);
    const ring = new THREE.Mesh(ringGeo, this.slowMoHaloMat);
    ring.rotation.x = -Math.PI / 2;
    crystalBody.add(ring);

    group.add(crystalBody);

    if (isTempting) {
      this.attachDangerBeacon(group);
    }

    return {
      type: 'slowmo',
      mesh: group,
      radius: 1.2,
      isTempting: !!isTempting,
      collected: false
    };
  }

  // 7. A · K · Q · J ROYAL GLYPH CARDS (Tarzan-style combo set)
  getCardTexture(letter) {
    if (!this.cardTextures) this.cardTextures = {};
    if (this.cardTextures[letter]) return this.cardTextures[letter];

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 356;
    const ctx = canvas.getContext('2d');

    // Background gradient: Rich Royal Velvet & Burnished Gold
    const bgGrad = ctx.createLinearGradient(0, 0, 256, 356);
    bgGrad.addColorStop(0, '#1e1b4b');
    bgGrad.addColorStop(0.5, '#0f172a');
    bgGrad.addColorStop(1, '#312e81');
    ctx.fillStyle = bgGrad;
    if (ctx.roundRect) {
      ctx.roundRect(8, 8, 240, 340, 24);
      ctx.fill();
    } else {
      ctx.fillRect(8, 8, 240, 340);
    }

    // Golden ornate card border
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 10;
    ctx.stroke();

    // Inner glowing gold rim
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, 212, 312);

    // Suits & accents: A -> ♠, K -> ♥, Q -> ♦, J -> ♣
    const suitMap = { A: '♠', K: '♥', Q: '♦', J: '♣' };
    const suit = suitMap[letter] || '★';
    const suitColor = (letter === 'K' || letter === 'Q') ? '#f43f5e' : '#38bdf8';

    // Top left letter & suit
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(letter, 44, 62);

    ctx.fillStyle = suitColor;
    ctx.font = '28px Arial';
    ctx.fillText(suit, 44, 96);

    // Bottom right letter & suit (inverted)
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px Arial';
    ctx.fillText(letter, 212, 305);
    ctx.fillStyle = suitColor;
    ctx.fillText(suit, 212, 336);

    // Giant Center Emblem
    ctx.fillStyle = '#fbbf24';
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 16;
    ctx.font = 'bold 128px Arial';
    ctx.fillText(letter, 128, 210);

    ctx.shadowBlur = 0;
    ctx.fillStyle = suitColor;
    ctx.font = '52px Arial';
    ctx.fillText(suit, 128, 270);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    this.cardTextures[letter] = texture;
    return texture;
  }

  createCardGlyph(x, y, z, letter = 'A', isTempting = false) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const texture = this.getCardTexture(letter);
    const faceMat = new THREE.MeshStandardMaterial({
      map: texture,
      metalness: 0.4,
      roughness: 0.25,
      emissive: 0x92400e,
      emissiveIntensity: 0.2
    });

    // 6-sided materials: front & back show the card face, sides show golden rim
    const materials = [
      this.cardBorderMat, // +X
      this.cardBorderMat, // -X
      this.cardBorderMat, // +Y
      this.cardBorderMat, // -Y
      faceMat,            // +Z (front)
      faceMat             // -Z (back)
    ];

    const cardGeo = new THREE.BoxGeometry(0.85, 1.25, 0.08);
    const cardMesh = new THREE.Mesh(cardGeo, materials);
    group.add(cardMesh);

    // Rotating cyan/gold halo ring around the card
    const haloGeo = new THREE.TorusGeometry(0.85, 0.03, 8, 24);
    const halo = new THREE.Mesh(haloGeo, this.cardHaloMat);
    halo.rotation.x = Math.PI / 3;
    group.add(halo);

    if (isTempting) {
      this.attachDangerBeacon(group);
    }

    return {
      type: 'card_glyph',
      letter: letter,
      mesh: group,
      radius: 1.45,
      isTempting: !!isTempting,
      collected: false
    };
  }

  // 8. SKY-DROP BOMB (Aerial ordnance dropped onto boss)
  createSkyBomb(x, y, z, isTempting = false) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const bombBody = new THREE.Group();

    // Obsidian explosive sphere
    const sphereGeo = new THREE.SphereGeometry(0.38, 16, 16);
    const sphere = new THREE.Mesh(sphereGeo, this.skyBombMat);
    bombBody.add(sphere);

    // Hazard ring stripe
    const ringGeo = new THREE.TorusGeometry(0.39, 0.045, 8, 20);
    const ring = new THREE.Mesh(ringGeo, this.skyBombHazardMat);
    ring.rotation.x = Math.PI / 2;
    bombBody.add(ring);

    // Detonator core on top
    const fuseGeo = new THREE.SphereGeometry(0.13, 12, 12);
    const fuse = new THREE.Mesh(fuseGeo, this.skyBombFuseMat);
    fuse.position.y = 0.38;
    bombBody.add(fuse);

    // 4 Aerodynamic tail fins
    for (let i = 0; i < 4; i++) {
      const finGeo = new THREE.BoxGeometry(0.04, 0.22, 0.16);
      const fin = new THREE.Mesh(finGeo, this.skyBombHazardMat);
      fin.position.y = -0.32;
      fin.rotation.y = (i * Math.PI) / 2;
      bombBody.add(fin);
    }

    // Shimmering danger beacon aura
    const auraGeo = new THREE.RingGeometry(0.55, 0.7, 16);
    const aura = new THREE.Mesh(auraGeo, this.dangerRingMat);
    aura.rotation.x = -Math.PI / 2;
    bombBody.add(aura);

    group.add(bombBody);

    if (isTempting) {
      this.attachDangerBeacon(group);
    }

    return {
      type: 'sky_bomb',
      mesh: group,
      radius: 1.4,
      isTempting: !!isTempting,
      collected: false
    };
  }

  // 9. AERIAL BOOST RING (Sonic-style flight extender ring)
  createAerialRing(x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    // Main giant energy torus
    const ringGeo = new THREE.TorusGeometry(1.3, 0.09, 12, 32);
    const ring = new THREE.Mesh(ringGeo, this.aerialRingMat);
    group.add(ring);

    // Concentric inner energy ring
    const innerRingGeo = new THREE.TorusGeometry(1.05, 0.03, 8, 24);
    const innerRing = new THREE.Mesh(innerRingGeo, this.aerialRingInnerMat);
    group.add(innerRing);

    // Chevron forward markers at top and bottom
    const chevGeo = new THREE.ConeGeometry(0.12, 0.35, 4);
    chevGeo.rotateX(-Math.PI / 2); // pointing along -Z forward

    const topChev = new THREE.Mesh(chevGeo, this.aerialRingInnerMat);
    topChev.position.set(0, 1.25, 0);
    group.add(topChev);

    const botChev = new THREE.Mesh(chevGeo, this.aerialRingInnerMat);
    botChev.position.set(0, -1.25, 0);
    group.add(botChev);

    return {
      type: 'aerial_ring',
      mesh: group,
      radius: 1.75,
      collected: false
    };
  }

  // Visual feedback: ground warning ring beneath high-risk tempting tokens
  attachDangerBeacon(group) {
    const beaconGeo = new THREE.RingGeometry(0.9, 1.15, 18);
    const beacon = new THREE.Mesh(beaconGeo, this.dangerRingMat);
    beacon.position.y = -group.position.y + 0.05; // Rest on road surface
    beacon.rotation.x = -Math.PI / 2;
    group.add(beacon);
  }
}
