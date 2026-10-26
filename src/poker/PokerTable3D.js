// ============================================================================
// POKER TABLE 3D — Shady back-room poker scene
// Table, chairs, cards, chips, lighting, smoke atmosphere
// ============================================================================

import * as THREE from 'three';
import { createPokerPlayers } from './PokerPlayers3D.js';
import { SUIT_SYMBOLS, SUIT_COLORS } from './PokerHandEval.js';
import { CHIP_TIERS, generateChipFaceTexture, generateChipEdgeTexture } from '../world/Pickups.js';
import { ANIMAL_TROPHIES } from './pokerTablesConfig.js';

export class PokerTable3D {
  constructor(scene, camera, renderer) {
    this.scene = scene;
    this.camera = camera;
    this.renderer = renderer;

    this.pokerGroup = new THREE.Group();
    this.pokerGroup.name = 'poker-scene';
    this.pokerGroup.visible = false;
    this.scene.add(this.pokerGroup);

    // Card meshes on table
    this.playerCardMeshes = [[], [], [], []]; // 2 hole cards per player
    this.communityCardMeshes = [];            // up to 5

    // Chip stack groups
    this.playerChipGroups = [];
    this.potChipGroup = null;
    this.pledgedMedallionsGroup = null;
    this.potMedallionsGroup = null;
    this.chipMaterials = {};
    this.chipGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.013, 24);

    // Smoke particles
    this.smokeParticles = null;

    this.time = 0;
    this.players3D = null;
    this.ready = Promise.resolve();

    this.initChipMaterials();
    this.build();
  }

  initChipMaterials() {
    for (const [key, tier] of Object.entries(CHIP_TIERS)) {
      const faceTex = generateChipFaceTexture(tier);
      const edgeTex = generateChipEdgeTexture(tier);
      const faceMat = new THREE.MeshStandardMaterial({
        map: faceTex,
        roughness: tier.roughness || 0.35,
        metalness: tier.metalness || 0.2
      });
      const edgeMat = new THREE.MeshStandardMaterial({
        map: edgeTex,
        roughness: 0.4,
        metalness: 0.15
      });
      this.chipMaterials[key] = [edgeMat, faceMat, faceMat];
    }
  }

  build() {
    this.cardBackMaterial = this.createCardBackMaterial();
    this.buildTable();
    this.buildChairs();
    this.buildLighting();
    this.buildSmoke();
    this.buildPlayers();
    this.buildCardSlots();
    this.buildChipAreas();
  }

  // ── POKER TABLE (Expanded Wide Format) ──

  buildTable() {
    // Felt surface (expanded dark green oval, fills screen width)
    const feltGeo = new THREE.CylinderGeometry(2.15, 2.15, 0.06, 48);
    const feltMat = new THREE.MeshStandardMaterial({
      color: 0x16532d,
      roughness: 0.92,
      metalness: 0.02
    });
    this.tableFelt = new THREE.Mesh(feltGeo, feltMat);
    this.tableFelt.scale.set(1.12, 1, 0.72); // Oval shape: X radius = 2.408m, Z radius = 1.548m
    this.tableFelt.position.y = 0.85;
    this.tableFelt.receiveShadow = true;
    this.pokerGroup.add(this.tableFelt);

    // Wood rim
    const rimGeo = new THREE.TorusGeometry(2.15, 0.075, 10, 48);
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x451a03,
      roughness: 0.65,
      metalness: 0.15
    });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.scale.set(1.12, 0.72, 1);
    rim.position.y = 0.86;
    rim.rotation.x = Math.PI / 2;
    this.pokerGroup.add(rim);

    // Inner rim accent (gold line)
    const innerRimGeo = new THREE.TorusGeometry(2.06, 0.018, 8, 48);
    const innerRimMat = new THREE.MeshStandardMaterial({
      color: 0xb8860b,
      roughness: 0.3,
      metalness: 0.7
    });
    const innerRim = new THREE.Mesh(innerRimGeo, innerRimMat);
    innerRim.scale.set(1.12, 0.72, 1);
    innerRim.position.y = 0.87;
    innerRim.rotation.x = Math.PI / 2;
    this.pokerGroup.add(innerRim);

    // Table legs (4 sturdy dark mahogany legs positioned to support the wider oval)
    const legGeo = new THREE.CylinderGeometry(0.05, 0.065, 0.85, 10);
    const legMat = new THREE.MeshStandardMaterial({ color: 0x271406, roughness: 0.8 });
    const legPositions = [
      [-1.45, 0, -0.75], [1.45, 0, -0.75],
      [-1.45, 0, 0.75], [1.45, 0, 0.75]
    ];
    legPositions.forEach(([x, _, z]) => {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(x, 0.42, z);
      leg.castShadow = true;
      this.pokerGroup.add(leg);
    });

    // Floor (expanded plane)
    const floorGeo = new THREE.PlaneGeometry(16, 16);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x140d09,
      roughness: 0.95,
      metalness: 0.0
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    this.pokerGroup.add(floor);

    // Dark walls (back wall & side walls framing room)
    const wallGeo = new THREE.PlaneGeometry(16, 5);
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x0a0705,
      roughness: 0.95
    });
    const backWall = new THREE.Mesh(wallGeo, wallMat);
    backWall.position.set(0, 2.5, -4.5);
    this.pokerGroup.add(backWall);

    const sideWallL = new THREE.Mesh(wallGeo.clone(), wallMat);
    sideWallL.position.set(-5.5, 2.5, 0);
    sideWallL.rotation.y = Math.PI / 2;
    this.pokerGroup.add(sideWallL);

    const sideWallR = new THREE.Mesh(wallGeo.clone(), wallMat);
    sideWallR.position.set(5.5, 2.5, 0);
    sideWallR.rotation.y = -Math.PI / 2;
    this.pokerGroup.add(sideWallR);
  }

  // ── CHAIRS (Swapped: YOU at North facing player, ALON at South in foreground) ──

  buildChairs() {
    // 4 positions:
    // Seat 0: YOU (North across table, facing South/Camera)
    // Seat 1: DUDU (West, facing East)
    // Seat 2: ALON (South in foreground, facing North/YOU)
    // Seat 3: KOBI (East, facing West)
    this.seatPositions = [
      { pos: new THREE.Vector3(0, 0, -1.65), rot: 0 },          // Seat 0: YOU (North, facing player)
      { pos: new THREE.Vector3(-2.45, 0, 0), rot: Math.PI / 2 }, // Seat 1: Dudu (West)
      { pos: new THREE.Vector3(0, 0, 1.75), rot: Math.PI },      // Seat 2: Alon (South, facing table)
      { pos: new THREE.Vector3(2.45, 0, 0), rot: -Math.PI / 2 }, // Seat 3: Kobi (East)
    ];

    const chairMat = new THREE.MeshStandardMaterial({
      color: 0x1f1f1f,
      roughness: 0.75,
      metalness: 0.1
    });

    this.seatPositions.forEach(({ pos, rot }) => {
      const chairGroup = new THREE.Group();

      // Seat cushion (cushion top at y=0.48)
      const seatGeo = new THREE.BoxGeometry(0.54, 0.06, 0.54);
      const seat = new THREE.Mesh(seatGeo, chairMat);
      seat.position.y = 0.45;
      chairGroup.add(seat);

      // Backrest
      const backGeo = new THREE.BoxGeometry(0.54, 0.60, 0.06);
      const back = new THREE.Mesh(backGeo, chairMat);
      back.position.set(0, 0.78, -0.24);
      chairGroup.add(back);

      // Chair legs
      const cLegGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.45, 6);
      const cLegMat = new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.5 });
      [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]].forEach(([x, z]) => {
        const cLeg = new THREE.Mesh(cLegGeo, cLegMat);
        cLeg.position.set(x, 0.22, z);
        chairGroup.add(cLeg);
      });

      chairGroup.position.copy(pos);
      chairGroup.rotation.y = rot;
      this.pokerGroup.add(chairGroup);
    });
  }

  // ── LIGHTING ──

  buildLighting() {
    this.pendantLight = new THREE.SpotLight(0xffeedd, 13, 10, Math.PI / 3.2, 0.5, 1.4);
    this.pendantLight.position.set(0, 3.4, 0);
    this.pendantLight.target.position.set(0, 0.85, 0);
    this.pendantLight.castShadow = true;
    this.pendantLight.shadow.mapSize.width = 1024;
    this.pendantLight.shadow.mapSize.height = 1024;
    this.pokerGroup.add(this.pendantLight);
    this.pokerGroup.add(this.pendantLight.target);

    // Lamp shade
    const shadeGeo = new THREE.ConeGeometry(0.32, 0.18, 14, 1, true);
    const shadeMat = new THREE.MeshStandardMaterial({
      color: 0x221a12,
      roughness: 0.8,
      side: THREE.DoubleSide
    });
    const shade = new THREE.Mesh(shadeGeo, shadeMat);
    shade.position.set(0, 3.3, 0);
    this.pokerGroup.add(shade);

    const cordGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.8, 4);
    const cordMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a });
    const cord = new THREE.Mesh(cordGeo, cordMat);
    cord.position.set(0, 3.75, 0);
    this.pokerGroup.add(cord);

    this.ambientLight = new THREE.AmbientLight(0x1a0f0a, 0.45);
    this.pokerGroup.add(this.ambientLight);

    const feltGlow = new THREE.PointLight(0x15803d, 0.9, 4.5);
    feltGlow.position.set(0, 1.05, 0);
    this.pokerGroup.add(feltGlow);

    // South / Front Fill Light (brightens Alon and South cards/chips from camera angle)
    const southFill = new THREE.DirectionalLight(0xffeedd, 0.95);
    southFill.position.set(0, 2.5, 3.2);
    southFill.target.position.set(0, 0.88, 0.9);
    this.pokerGroup.add(southFill);
    this.pokerGroup.add(southFill.target);
  }

  // ── SMOKE ──

  buildSmoke() {
    const count = 75;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 5;
      positions[i * 3 + 1] = 1.5 + Math.random() * 2.2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 3.5;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: 0x888888,
      size: 0.45,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.smokeParticles = new THREE.Points(geo, mat);
    this.pokerGroup.add(this.smokeParticles);
  }

  // ── PLAYERS (Scaled & Positioned with You at North) ──

  buildPlayers() {
    this.players3D = createPokerPlayers();
    this.ready = this.players3D?.player?.ready || Promise.resolve();

    const chars = [
      { key: 'player', seatIdx: 0 }, // YOU (North)
      { key: 'dudu', seatIdx: 1 },   // DUDU (West)
      { key: 'alon', seatIdx: 2 },   // ALON (South)
      { key: 'kobi', seatIdx: 3 },   // KOBI (East)
    ];

    chars.forEach(({ key, seatIdx }) => {
      const seat = this.seatPositions[seatIdx];
      const character = this.players3D[key];
      // Scale characters up by ~22% for commanding presence
      character.group.scale.set(1.22, 1.22, 1.22);
      character.group.position.copy(seat.pos);
      character.group.rotation.y = seat.rot;
      this.pokerGroup.add(character.group);
    });
  }

  // ── CARD SLOTS (on table) ──

  buildCardSlots() {
    // 5 community cards in center of table
    for (let i = 0; i < 5; i++) {
      const cardMesh = this.createCardMesh(null, true);
      cardMesh.position.set(-0.56 + i * 0.28, 0.885, -0.05);
      cardMesh.visible = false;
      this.communityCardMeshes.push(cardMesh);
      this.pokerGroup.add(cardMesh);
    }

    // Player hole cards (2 per player)
    const cardOffsets = [
      { x: 0, z: -0.92, rot: 0 },             // Seat 0: YOU (North)
      { x: -1.55, z: 0, rot: Math.PI / 2 },   // Seat 1: Dudu (West)
      { x: 0, z: 0.92, rot: Math.PI },        // Seat 2: Alon (South)
      { x: 1.55, z: 0, rot: -Math.PI / 2 },  // Seat 3: Kobi (East)
    ];

    for (let p = 0; p < 4; p++) {
      const offset = cardOffsets[p];
      for (let c = 0; c < 2; c++) {
        const cardMesh = this.createCardMesh(null, true);
        const spacing = (c - 0.5) * 0.13;
        if (p === 0 || p === 2) {
          cardMesh.position.set(offset.x + spacing, 0.885, offset.z);
          cardMesh.rotation.z = offset.rot;
        } else {
          cardMesh.position.set(offset.x, 0.885, offset.z + spacing);
          cardMesh.rotation.z = offset.rot;
        }
        cardMesh.visible = false;
        this.playerCardMeshes[p].push(cardMesh);
        this.pokerGroup.add(cardMesh);
      }
    }
  }

  // ── CHIP & MEDALLION AREAS ──

  buildChipAreas() {
    this.chipAreaPositions = [
      { x: 0.48, z: -0.72 },    // Seat 0: YOU (North-right)
      { x: -1.25, z: 0.35 },    // Seat 1: Dudu (West-front)
      { x: 0.48, z: 0.72 },     // Seat 2: Alon (South-right)
      { x: 1.25, z: 0.35 },     // Seat 3: Kobi (East-front)
    ];

    this.playerChipGroups = [];
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group();
      g.position.set(this.chipAreaPositions[i].x, 0.885, this.chipAreaPositions[i].z);
      this.pokerGroup.add(g);
      this.playerChipGroups.push(g);
    }

    // Central Pot chip group
    this.potChipGroup = new THREE.Group();
    this.potChipGroup.position.set(0, 0.885, 0.18);
    this.pokerGroup.add(this.potChipGroup);

    // Group for 3D animal medallions tossed into the pot
    this.potMedallionsGroup = new THREE.Group();
    this.potMedallionsGroup.position.set(0, 0.885, 0.18);
    this.pokerGroup.add(this.potMedallionsGroup);
  }

  // ── CARD MESH FACTORY ──

  createCardBackMaterial() {
    const canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 140;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#1a0a2e';
    ctx.fillRect(0, 0, 100, 140);
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 92, 132);

    ctx.fillStyle = '#2a1a3e';
    for (let y = 15; y < 130; y += 20) {
      for (let x = 15; x < 90; x += 20) {
        ctx.beginPath();
        ctx.moveTo(x, y - 8);
        ctx.lineTo(x + 8, y);
        ctx.lineTo(x, y + 8);
        ctx.lineTo(x - 8, y);
        ctx.closePath();
        ctx.fill();
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    return new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.5,
      metalness: 0.05,
      side: THREE.DoubleSide
    });
  }

  createCardMesh(card, faceDown = false) {
    const width = 0.105;
    const height = 0.148;
    const geo = new THREE.PlaneGeometry(width, height);

    if (!this.cardBackMaterial) {
      this.cardBackMaterial = this.createCardBackMaterial();
    }

    const material = (faceDown || !card)
      ? this.cardBackMaterial
      : this.createCardFaceMaterial(card);

    const mesh = new THREE.Mesh(geo, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.castShadow = true;
    mesh.userData.card = card;
    mesh.userData.faceDown = faceDown;
    return mesh;
  }

  createCardFaceMaterial(card) {
    const canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 140;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#fafafa';
    ctx.fillRect(0, 0, 100, 140);
    ctx.strokeStyle = '#ccc';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, 96, 136);

    const suitColor = SUIT_COLORS[card.suit] || '#000';
    const suitSymbol = SUIT_SYMBOLS[card.suit] || '?';

    ctx.fillStyle = suitColor;
    ctx.font = 'bold 22px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(card.rank, 8, 28);

    ctx.font = '18px Arial';
    ctx.fillText(suitSymbol, 9, 48);

    ctx.font = '48px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(suitSymbol, 50, 88);

    ctx.save();
    ctx.translate(92, 112);
    ctx.rotate(Math.PI);
    ctx.font = 'bold 22px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(card.rank, 0, 0);
    ctx.font = '18px Arial';
    ctx.fillText(suitSymbol, 1, 20);
    ctx.restore();

    const texture = new THREE.CanvasTexture(canvas);
    return new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.4,
      metalness: 0.05,
      side: THREE.DoubleSide
    });
  }

  // ── ANIMAL MEDALLION SPARKLE & CREATION ──

  createAnimalMedallionMesh(animalKey) {
    const meta = ANIMAL_TROPHIES[animalKey];
    if (!meta) return null;

    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    // Golden embossed rim
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(64, 64, 62, 0, Math.PI * 2);
    ctx.fill();

    // Dark inset circle
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.arc(64, 64, 52, 0, Math.PI * 2);
    ctx.fill();

    // Inner gold ring
    ctx.strokeStyle = meta.color || '#fbbf24';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Animal Icon
    ctx.font = '54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(meta.icon, 64, 66);

    const tex = new THREE.CanvasTexture(canvas);
    const geo = new THREE.CylinderGeometry(0.065, 0.065, 0.018, 24);
    const sideMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.85, roughness: 0.2 });
    const faceMat = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.75, roughness: 0.25 });

    const mesh = new THREE.Mesh(geo, [sideMat, faceMat, faceMat]);
    mesh.castShadow = true;
    mesh.userData.animalKey = animalKey;
    return mesh;
  }

  /**
   * Spawn 3D animal trophy medallion tokens on table felt for pledged trophies.
   */
  setPledgedAnimals(pledgedAnimals = {}) {
    if (!this.pledgedMedallionsGroup) {
      this.pledgedMedallionsGroup = new THREE.Group();
      this.pledgedMedallionsGroup.position.set(0.22, 0.885, -0.72);
      this.pokerGroup.add(this.pledgedMedallionsGroup);
    }

    while (this.pledgedMedallionsGroup.children.length > 0) {
      this.pledgedMedallionsGroup.remove(this.pledgedMedallionsGroup.children[0]);
    }

    let offsetIdx = 0;
    for (const [key, count] of Object.entries(pledgedAnimals)) {
      if (count > 0) {
        for (let i = 0; i < count; i++) {
          const mesh = this.createAnimalMedallionMesh(key);
          if (!mesh) continue;
          mesh.position.set((offsetIdx % 2) * 0.14 - 0.07, Math.floor(offsetIdx / 2) * 0.02, 0);
          this.pledgedMedallionsGroup.add(mesh);
          offsetIdx++;
        }
      }
    }
  }

  /**
   * Physically throw/toss an animal medallion into the central pot from a seat.
   */
  throwAnimalMedallionToPot(animalKey, fromSeatIdx = 0) {
    if (!this.potMedallionsGroup) return;

    const medallion = this.createAnimalMedallionMesh(animalKey);
    if (!medallion) return;

    // Start position near the bettor's seat
    const startPos = fromSeatIdx === 0
      ? new THREE.Vector3(0, 1.25, -1.35)
      : this.seatPositions[fromSeatIdx].pos.clone().add(new THREE.Vector3(0, 1.2, 0));

    // Target pot position on table felt
    const currentCount = this.potMedallionsGroup.children.length;
    const targetX = ((currentCount % 3) - 1) * 0.14;
    const targetZ = Math.floor(currentCount / 3) * 0.12 - 0.06;
    const targetPos = new THREE.Vector3(targetX, 0.01 + currentCount * 0.015, targetZ);

    medallion.position.copy(startPos);
    this.pokerGroup.add(medallion);

    // Parabolic toss animation
    const startTime = Date.now();
    const duration = 650; // ms

    const animateToss = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Ease out cubic
      const ease = 1 - Math.pow(1 - progress, 3);

      // Interpolate horizontal
      medallion.position.x = startPos.x + (this.potChipGroup.position.x + targetPos.x - startPos.x) * ease;
      medallion.position.z = startPos.z + (this.potChipGroup.position.z + targetPos.z - startPos.z) * ease;

      // Parabolic arc for height
      const arcHeight = Math.sin(progress * Math.PI) * 0.45;
      medallion.position.y = (startPos.y + (0.885 + targetPos.y - startPos.y) * progress) + arcHeight;

      // Spin
      medallion.rotation.y = progress * Math.PI * 4;
      medallion.rotation.z = Math.sin(progress * Math.PI) * 0.6;

      if (progress < 1) {
        requestAnimationFrame(animateToss);
      } else {
        // Transfer to pot medallions group
        this.pokerGroup.remove(medallion);
        medallion.position.copy(targetPos);
        medallion.rotation.set(0, Math.random() * Math.PI * 2, 0);
        this.potMedallionsGroup.add(medallion);
      }
    };

    animateToss();
  }

  /**
   * Clear all pot medallions at end of hand.
   */
  clearPotMedallions() {
    if (!this.potMedallionsGroup) return;
    while (this.potMedallionsGroup.children.length > 0) {
      this.potMedallionsGroup.remove(this.potMedallionsGroup.children[0]);
    }
  }

  /**
   * Set camera to poker table view (Framing the wider table nicely).
   */
  setupPokerCamera() {
    this.camera.position.set(0, 2.70, 3.10);
    this.camera.lookAt(0, 0.92, -0.15);
  }

  /**
   * Update a community card slot.
   */
  setCommunityCard(index, card) {
    if (index < 0 || index >= 5) return;
    const mesh = this.communityCardMeshes[index];
    if (!mesh) return;

    mesh.material = this.createCardFaceMaterial(card);
    mesh.userData.card = card;
    mesh.userData.faceDown = false;
    mesh.visible = true;

    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = Math.PI;
    const startTime = Date.now();
    const animate = () => {
      const elapsed = (Date.now() - startTime) / 500;
      if (elapsed < 1) {
        mesh.rotation.z = Math.PI * (1 - elapsed);
        requestAnimationFrame(animate);
      } else {
        mesh.rotation.z = 0;
      }
    };
    animate();
  }

  /**
   * Show dealt cards for a player.
   */
  dealPlayerCards(playerIndex, cards, faceUp = false) {
    const meshes = this.playerCardMeshes[playerIndex];
    if (!meshes) return;

    if (!this.cardBackMaterial) {
      this.cardBackMaterial = this.createCardBackMaterial();
    }

    cards.forEach((card, i) => {
      if (meshes[i]) {
        if (faceUp) {
          meshes[i].material = this.createCardFaceMaterial(card);
          meshes[i].userData.faceDown = false;
        } else {
          meshes[i].material = this.cardBackMaterial;
          meshes[i].userData.faceDown = true;
        }
        meshes[i].userData.card = card;
        meshes[i].visible = true;
      }
    });
  }

  /**
   * Immediately muck/hide a player's cards from the 3D table when they fold.
   */
  foldPlayerCards(playerIndex) {
    const meshes = this.playerCardMeshes[playerIndex];
    if (!meshes) return;

    meshes.forEach(mesh => {
      mesh.visible = false;
      mesh.userData.card = null;
      mesh.userData.faceDown = true;
      if (this.cardBackMaterial) {
        mesh.material = this.cardBackMaterial;
      }
    });
  }

  /**
   * Reveal AI cards at showdown (only if not folded and still visible).
   */
  revealPlayerCards(playerIndex) {
    const meshes = this.playerCardMeshes[playerIndex];
    if (!meshes) return;

    meshes.forEach(mesh => {
      if (mesh.userData.card && mesh.visible && mesh.userData.faceDown) {
        mesh.material = this.createCardFaceMaterial(mesh.userData.card);
        mesh.userData.faceDown = false;
      }
    });
  }

  /**
   * Hide all cards for a new hand and restore back materials.
   */
  clearCards() {
    if (!this.cardBackMaterial) {
      this.cardBackMaterial = this.createCardBackMaterial();
    }
    this.communityCardMeshes.forEach(m => {
      m.visible = false;
      m.userData.card = null;
      m.userData.faceDown = true;
      m.material = this.cardBackMaterial;
    });
    this.playerCardMeshes.forEach(arr => arr.forEach(m => {
      m.visible = false;
      m.userData.card = null;
      m.userData.faceDown = true;
      m.material = this.cardBackMaterial;
    }));
    this.updatePotChips(0);
    this.clearPotMedallions();
  }

  /**
   * Update chip stack piles for a player.
   */
  updateChipStack(playerIndex, chips) {
    const group = this.playerChipGroups[playerIndex];
    if (!group) return;

    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }

    if (chips <= 0) return;

    const blackCount = Math.min(8, Math.floor(chips / 100));
    const rem1 = chips - blackCount * 100;
    const greenCount = Math.min(8, Math.floor(rem1 / 25));
    const rem2 = rem1 - greenCount * 25;
    const redCount = Math.min(8, Math.floor(rem2 / 5));
    const whiteCount = Math.min(6, rem2 % 5);

    const stacks = [];
    if (blackCount > 0) stacks.push({ tier: 'black', count: blackCount });
    if (greenCount > 0) stacks.push({ tier: 'green', count: greenCount });
    if (redCount > 0) stacks.push({ tier: 'red', count: redCount });
    if (whiteCount > 0) stacks.push({ tier: 'white', count: whiteCount });
    if (stacks.length === 0) stacks.push({ tier: 'white', count: 1 });

    const spacing = 0.092;
    const startOffset = -((stacks.length - 1) * spacing) / 2;

    stacks.forEach((stackData, sIdx) => {
      const offsetX = startOffset + sIdx * spacing;
      for (let h = 0; h < stackData.count; h++) {
        const mat = this.chipMaterials[stackData.tier] || this.chipMaterials.white;
        const chip = new THREE.Mesh(this.chipGeo, mat);
        chip.position.set(offsetX, h * 0.014, 0);
        chip.rotation.y = h * 0.35 + sIdx * 0.6;
        chip.castShadow = true;
        group.add(chip);
      }
    });
  }

  /**
   * Update center pot chip pile on the table felt.
   */
  updatePotChips(potAmount) {
    if (!this.potChipGroup) return;

    while (this.potChipGroup.children.length > 0) {
      this.potChipGroup.remove(this.potChipGroup.children[0]);
    }

    if (potAmount <= 0) return;

    const blackCount = Math.min(6, Math.floor(potAmount / 100));
    const rem1 = potAmount - blackCount * 100;
    const greenCount = Math.min(8, Math.floor(rem1 / 25));
    const rem2 = rem1 - greenCount * 25;
    const redCount = Math.min(8, Math.floor(rem2 / 5));
    const whiteCount = Math.min(5, rem2 % 5);

    const stacks = [];
    if (blackCount > 0) stacks.push({ tier: 'black', count: blackCount, x: -0.075, z: 0 });
    if (greenCount > 0) stacks.push({ tier: 'green', count: greenCount, x: 0.075, z: 0 });
    if (redCount > 0) stacks.push({ tier: 'red', count: redCount, x: 0, z: -0.075 });
    if (whiteCount > 0) stacks.push({ tier: 'white', count: whiteCount, x: 0, z: 0.075 });
    if (stacks.length === 0) stacks.push({ tier: 'red', count: 2, x: 0, z: 0 });

    stacks.forEach(stackData => {
      const mat = this.chipMaterials[stackData.tier] || this.chipMaterials.white;
      for (let h = 0; h < stackData.count; h++) {
        const chip = new THREE.Mesh(this.chipGeo, mat);
        chip.position.set(stackData.x, h * 0.014, stackData.z);
        chip.rotation.y = h * 0.4 + stackData.x;
        chip.castShadow = true;
        this.potChipGroup.add(chip);
      }
    });
  }

  getCharacter(playerIndex) {
    const keys = ['player', 'dudu', 'alon', 'kobi'];
    return this.players3D ? this.players3D[keys[playerIndex]] : null;
  }

  update(delta) {
    this.time += delta;

    if (this.players3D) {
      Object.values(this.players3D).forEach(char => char.update(delta));
    }

    if (this.smokeParticles) {
      const positions = this.smokeParticles.geometry.attributes.position.array;
      for (let i = 0; i < positions.length; i += 3) {
        positions[i] += Math.sin(this.time + i) * 0.001;
        positions[i + 1] += 0.002;
        if (positions[i + 1] > 4) positions[i + 1] = 1.5;
      }
      this.smokeParticles.geometry.attributes.position.needsUpdate = true;
    }

    if (this.pendantLight) {
      this.pendantLight.intensity = 13 + Math.sin(this.time * 8) * 0.3 + Math.sin(this.time * 13) * 0.15;
    }
  }

  show() {
    this.pokerGroup.visible = true;
  }

  hide() {
    this.pokerGroup.visible = false;
  }

  setupPokerCamera() {
    if (this.camera) {
      this.camera.position.set(0, 2.70, 3.10);
      this.camera.lookAt(0, 0.92, -0.15);
    }
  }

  dispose() {
    if (this.players3D) {
      Object.values(this.players3D).forEach(char => {
        if (char && char.dispose) char.dispose();
      });
    }
    this.pokerGroup.traverse(child => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach(m => {
            if (m.map) m.map.dispose();
            m.dispose();
          });
        } else {
          if (child.material.map) child.material.map.dispose();
          child.material.dispose();
        }
      }
    });
    this.scene.remove(this.pokerGroup);
  }
}
