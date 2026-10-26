import * as THREE from 'three';
import { ObstacleFactory } from './Obstacles.js';
import { PickupFactory, getRandomChipTier } from './Pickups.js';

export class TrackManager {
  constructor(scene) {
    this.scene = scene;
    this.obstacleFactory = new ObstacleFactory();
    this.pickupFactory = new PickupFactory();

    this.chunkLength = 40;
    this.activeChunkCount = 8;
    this.chunks = [];
    this.lanes = [-2.6, 0, 2.6];

    this.obstacles = [];
    this.pickups = [];

    this.sideGroundY = -0.90; // Distinct lower elevation for sunken jungle terrain

    // Dedicated persistent rear extension chunk (Z = 0 to +40) preventing floor cutout in lobby/result screens
    this.rearChunk = null;

    // Night Mode & Thin Light Poles System
    this.isNight = false;
    this.lightPoles = [];

    // Pooled dynamic point lights for authentic illumination of lampposts projecting onto runner and lanes
    this.pointLightPool = [];
    for (let i = 0; i < 6; i++) {
      const pl = new THREE.PointLight(0xffb238, 0, 24, 1.4);
      this.scene.add(pl);
      this.pointLightPool.push(pl);
    }

    this.levelId = 1;
    this.levelConfig = null;
    this.currentTheme = 'jungle';
    this.is1v1Mode = false;

    this.initTrackAssets();
    this.initTrack();
  }

  set1v1Mode(enabled) {
    this.is1v1Mode = !!enabled;
  }

  spawnChip(chunk, x, y, z, tier, isAirborne = false) {
    if (this.is1v1Mode) return;
    const coin = this.pickupFactory.createChip(x, y, z, tier, isAirborne);
    this.scene.add(coin.mesh);
    chunk.pickups.push(coin);
    this.pickups.push(coin);
  }

  setLevelConfig(config) {
    const prevTheme = this.currentTheme;
    this.levelConfig = config;
    this.levelId = config ? config.id : 1;
    this.currentTheme = (config && config.mapTheme) ? config.mapTheme : 'jungle';

    if (this.obstacleFactory) {
      this.obstacleFactory.setTheme(this.currentTheme);
    }

    if (prevTheme !== this.currentTheme) {
      this.rebuildTrack();
    }
  }

  rebuildTrack() {
    // Clear old rear extension chunk
    if (this.rearChunk && this.rearChunk.mesh) {
      this.scene.remove(this.rearChunk.mesh);
      this.rearChunk = null;
    }

    // Clear all obstacles and pickups and remove old chunks from scene
    for (const chunk of this.chunks) {
      this.clearChunkContents(chunk);
      if (chunk.mesh) {
        this.scene.remove(chunk.mesh);
      }
    }
    this.chunks = [];
    this.lightPoles = [];

    // Re-create rear extension chunk for current theme
    this.createRearChunkMesh();

    // Re-initialize active chunks for current theme
    for (let i = 0; i < this.activeChunkCount; i++) {
      const chunk = this.createChunkMesh(i);
      this.chunks.push(chunk);

      if (i >= 2) {
        this.populateChunkContent(chunk);
      }
    }

    // Re-apply night mode state & dynamic lights
    this.setNightMode(this.isNight);
    this.updateDynamicLightPoles(new THREE.Vector3(0, 0, 0));
  }

  initTrackAssets() {
    // 1. Central Elevated Road Flagstone (Mossy temple stone, clearly distinct from side ground)
    this.roadMat = new THREE.MeshStandardMaterial({
      color: 0x33443a, // Refined temple flagstone paver tone
      roughness: 0.80,
      metalness: 0.08
    });

    // 2. Road lane divider lines (Clear, dark etched stone inlays separating the 3 lanes)
    this.laneDividerMat = new THREE.MeshStandardMaterial({
      color: 0x16241c,
      roughness: 0.95
    });

    // 3. Elevated stone curbs framing the running road (Lighter stone rim for maximum lane readability)
    this.curbMat = new THREE.MeshStandardMaterial({
      color: 0x485c4e, // Lighter carved stone border
      roughness: 0.78,
      metalness: 0.06
    });

    // 4. Retaining wall (Shadowed vertical foundation stone stepping down to lower ground)
    this.retainingWallMat = new THREE.MeshStandardMaterial({
      color: 0x223027,
      roughness: 0.92,
      metalness: 0.04
    });

    // 5. Lower Side Ground (Lush deep jungle undergrowth / sunken terrace earth)
    this.sideGroundMat = new THREE.MeshStandardMaterial({
      color: 0x162c1c, // Rich organic jungle floor
      roughness: 0.96,
      metalness: 0.02
    });

    // 6. Ancient temple pillars & masonry ruins
    this.pillarMat = new THREE.MeshStandardMaterial({
      color: 0x3d4a41,
      roughness: 0.8
    });
    this.pillarBaseMat = new THREE.MeshStandardMaterial({
      color: 0x2b3830,
      roughness: 0.88
    });

    // 7. Ancient ruins / stone slabs on the lower ground
    this.ruinStoneMat = new THREE.MeshStandardMaterial({
      color: 0x38473e,
      roughness: 0.88
    });

    // 8. Palm trunk & foliage
    this.palmTrunkMat = new THREE.MeshStandardMaterial({
      color: 0x4a2e1b,
      roughness: 0.9
    });
    this.palmLeafMat = new THREE.MeshStandardMaterial({
      color: 0x15803d, // Vibrant tropical emerald green
      roughness: 0.6,
      side: THREE.DoubleSide
    });
    this.bushMat = new THREE.MeshStandardMaterial({
      color: 0x166534,
      roughness: 0.7,
      side: THREE.DoubleSide
    });
    this.canopyMat = new THREE.MeshStandardMaterial({
      color: 0x14532d,
      roughness: 0.8
    });

    // 9. Torch fire glow
    this.torchFireMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b
    });

    // 10. Thin Street/Lantern Light Poles
    this.lightPoleMetalMat = new THREE.MeshStandardMaterial({
      color: 0x1b232c, // Dark wrought iron / bronze
      roughness: 0.45,
      metalness: 0.85
    });

    // Unlit in daylight (emissive 0, subtle translucent glass), turned ON at night (glowing warm amber emissive)
    this.lightBulbMat = new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      roughness: 0.25,
      metalness: 0.1,
      transparent: true,
      opacity: 0.65,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0
    });

    // Soft radial ground light glow disc (additive blending, invisible in daylight, glows at night)
    this.groundGlowMat = new THREE.MeshBasicMaterial({
      map: this.createGroundGlowTexture(),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    // Soft optical lantern halo / bloom sprite around lit bulb (additive blending)
    this.lanternHaloMat = new THREE.MeshBasicMaterial({
      map: this.createHaloTexture(),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    // Direct projected light pool on running lanes (additive blending)
    this.laneLightMat = new THREE.MeshBasicMaterial({
      map: this.createLaneLightPoolTexture(),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    // Volumetric light beam cone projecting from lamp down onto running lanes
    this.lightBeamMat = new THREE.MeshBasicMaterial({
      map: this.createBeamTexture(),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    // Pre-allocated shared geometries for high rendering efficiency
    this.roadGeo = new THREE.BoxGeometry(8.6, 0.4, this.chunkLength);
    this.laneLineGeo = new THREE.BoxGeometry(0.12, 0.41, this.chunkLength); // Crisper 12cm lane inlays
    this.curbGeo = new THREE.BoxGeometry(0.55, 0.45, this.chunkLength);     // Raised curb rim
    this.retainingWallGeo = new THREE.BoxGeometry(0.55, 1.15, this.chunkLength); // Foundation drop
    this.buttressGeo = new THREE.BoxGeometry(0.28, 1.05, 0.8);
    this.sideGroundGeo = new THREE.BoxGeometry(52.0, 0.9, this.chunkLength);

    this.pillarPlinthGeo = new THREE.BoxGeometry(1.6, 0.45, 1.6);
    this.pillarShaftGeo = new THREE.BoxGeometry(1.15, 5.2, 1.15);
    this.pillarMossGeo = new THREE.BoxGeometry(1.22, 1.8, 1.22);
    this.pillarCapGeo = new THREE.BoxGeometry(1.45, 0.35, 1.45);
    this.flameGeo = new THREE.ConeGeometry(0.32, 0.65, 6);

    this.treeRootGeo = new THREE.CylinderGeometry(0.65, 0.95, 0.3, 8);
    this.palmTrunkGeo = new THREE.CylinderGeometry(0.24, 0.46, 6.8, 8);
    this.palmLeafGeo = new THREE.PlaneGeometry(1.3, 3.4);

    this.obeliskBaseGeo = new THREE.BoxGeometry(1.5, 0.35, 1.5);
    this.obeliskShaftGeo = new THREE.CylinderGeometry(0.35, 0.75, 4.2, 4);

    this.archPlinthGeo = new THREE.BoxGeometry(1.5, 0.6, 1.5);
    this.archPillarGeo = new THREE.BoxGeometry(1.2, 8.4, 1.2);
    this.archBeamGeo = new THREE.BoxGeometry(11.8, 1.2, 1.4);
    this.vineGeo = new THREE.CylinderGeometry(0.06, 0.04, 2.4, 6);

    this.ruinBlockGeo = new THREE.BoxGeometry(1.4, 0.7, 1.2);
    this.fernLeafGeo = new THREE.PlaneGeometry(0.7, 1.8);
    this.canopyTrunkGeo = new THREE.CylinderGeometry(0.35, 0.6, 9.5, 8);
    this.canopyCrownGeo1 = new THREE.DodecahedronGeometry(2.3, 1);
    this.canopyCrownGeo2 = new THREE.DodecahedronGeometry(1.7, 1);

    // Light Pole Geometries
    this.poleBaseGeo = new THREE.CylinderGeometry(0.24, 0.32, 0.35, 8);
    this.poleShaftGeo = new THREE.CylinderGeometry(0.065, 0.085, 6.2, 8); // Thin sleek pole
    this.poleCollarGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.08, 8);
    this.poleArmGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.15, 6); // Curved / diagonal bracket
    this.poleCapGeo = new THREE.ConeGeometry(0.38, 0.22, 6);             // Lantern roof
    this.poleCageBarGeo = new THREE.BoxGeometry(0.02, 0.42, 0.02);       // Lantern cage struts
    this.poleBulbGeo = new THREE.CylinderGeometry(0.14, 0.12, 0.36, 8);  // Lantern light bulb
    this.groundGlowGeo = new THREE.PlaneGeometry(3.6, 3.6);
    this.laneLightGeo = new THREE.PlaneGeometry(7.6, 11.2);                // Large projected road lane pool covering all 3 lanes
    this.lightBeamGeo = new THREE.CylinderGeometry(0.26, 3.6, 5.4, 14, 1, true); // Projected light beam cone

    // ==========================================
    // AFRICAN DESERT / SAVANNA THEME ASSETS
    // ==========================================
    // 1. Central Gray Asphalt / Highway Road Bed
    this.desertRoadMat = new THREE.MeshStandardMaterial({
      color: 0x474c54, // Matte highway asphalt gray
      roughness: 0.88,
      metalness: 0.05
    });

    // 2. Painted Highway Road Lane Dividers (Crisp white / warm painted road stripe)
    this.desertLaneDividerMat = new THREE.MeshStandardMaterial({
      color: 0xf3f4f6, // Crisp highway lane white
      roughness: 0.85
    });

    // 3. Concrete Curb / Dusty Road Shoulder Rim
    this.desertCurbMat = new THREE.MeshStandardMaterial({
      color: 0x6e7682, // Weathered dusty road curb
      roughness: 0.82,
      metalness: 0.04
    });

    // 4. Retaining Wall (Compacted desert earth / sandstone foundation)
    this.desertRetainingWallMat = new THREE.MeshStandardMaterial({
      color: 0x7c6245,
      roughness: 0.94,
      metalness: 0.03
    });

    // 5. Lower Side Ground (Warm golden African yellow sand)
    this.desertSideGroundMat = new THREE.MeshStandardMaterial({
      color: 0xdfab5c, // Rich African yellow sand
      roughness: 0.96,
      metalness: 0.01
    });

    // 6. African Red / Terracotta Sandstone Boulders & Rocks
    this.desertRockMat = new THREE.MeshStandardMaterial({
      color: 0x9c5333, // Warm terracotta sandstone
      roughness: 0.86,
      metalness: 0.04
    });
    this.desertDarkRockMat = new THREE.MeshStandardMaterial({
      color: 0x783e25,
      roughness: 0.90
    });

    // 7. Umbrella Acacia Trees (Flat-topped African savanna trees)
    this.acaciaTrunkMat = new THREE.MeshStandardMaterial({
      color: 0x432d1d, // Gnarled dark acacia bark
      roughness: 0.92
    });
    this.acaciaLeafMat = new THREE.MeshStandardMaterial({
      color: 0x5e6d38, // Savanna olive green
      roughness: 0.72,
      side: THREE.DoubleSide
    });

    // 8. Savanna Water Puddles (Seasonal Oasis Puddles / Waterholes)
    this.puddleWaterMat = new THREE.MeshStandardMaterial({
      color: 0x1f5f74, // Deep oasis teal-blue water
      roughness: 0.08,
      metalness: 0.22,
      transparent: true,
      opacity: 0.86
    });
    this.wetSandMat = new THREE.MeshStandardMaterial({
      color: 0x82562b, // Dark damp sand surrounding waterholes
      roughness: 0.96
    });
    this.oasisGrassMat = new THREE.MeshStandardMaterial({
      color: 0x4d7c0f,
      roughness: 0.75,
      side: THREE.DoubleSide
    });

    // 9. Arid Savanna Objects (Dry scrub, termite mounds, weathered timber)
    this.dryScrubMat = new THREE.MeshStandardMaterial({
      color: 0xb59e5f, // Golden-tan dry brush
      roughness: 0.95,
      side: THREE.DoubleSide
    });
    this.termiteMoundMat = new THREE.MeshStandardMaterial({
      color: 0x9e4c29, // African red-clay termite mounds
      roughness: 0.94
    });
    this.safariWoodMat = new THREE.MeshStandardMaterial({
      color: 0x3d2b1a, // Weathered safari timber posts and beams
      roughness: 0.85
    });

    // Desert Geometries
    this.acaciaTrunkGeo = new THREE.CylinderGeometry(0.24, 0.44, 5.8, 8);
    this.acaciaBranchGeo = new THREE.CylinderGeometry(0.14, 0.22, 2.6, 6);
    this.acaciaCanopyGeo1 = new THREE.CylinderGeometry(3.2, 3.4, 0.45, 9);
    this.acaciaCanopyGeo2 = new THREE.CylinderGeometry(2.3, 2.5, 0.38, 8);
    this.boulderGeoLarge = new THREE.DodecahedronGeometry(1.6, 0);
    this.boulderGeoMed = new THREE.DodecahedronGeometry(1.0, 0);
    this.boulderGeoSmall = new THREE.DodecahedronGeometry(0.45, 0);
    this.rockSlabGeo = new THREE.BoxGeometry(2.2, 0.6, 1.8);
    this.termiteMoundGeo = new THREE.ConeGeometry(0.65, 3.2, 7);
    this.termiteSubMoundGeo = new THREE.ConeGeometry(0.38, 1.8, 6);
    this.scrubBushGeo = new THREE.DodecahedronGeometry(0.85, 0);
    this.driftwoodGeo = new THREE.CylinderGeometry(0.18, 0.26, 3.4, 6);
    this.safariSignGeo = new THREE.BoxGeometry(4.2, 0.8, 0.15);
  }

  createGroundGlowTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255, 200, 80, 0.95)');
    grad.addColorStop(0.35, 'rgba(255, 165, 45, 0.55)');
    grad.addColorStop(0.7, 'rgba(255, 130, 20, 0.15)');
    grad.addColorStop(1, 'rgba(255, 110, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  }

  createHaloTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255, 240, 160, 1.0)');
    grad.addColorStop(0.2, 'rgba(255, 190, 60, 0.7)');
    grad.addColorStop(0.5, 'rgba(255, 140, 20, 0.25)');
    grad.addColorStop(1, 'rgba(255, 100, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  }

  createLaneLightPoolTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255, 235, 140, 0.98)');
    grad.addColorStop(0.25, 'rgba(255, 195, 75, 0.78)');
    grad.addColorStop(0.55, 'rgba(255, 150, 35, 0.40)');
    grad.addColorStop(0.8, 'rgba(255, 115, 18, 0.15)');
    grad.addColorStop(1, 'rgba(255, 90, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  }

  createBeamTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, 'rgba(255, 240, 160, 0.85)');
    grad.addColorStop(0.25, 'rgba(255, 205, 90, 0.55)');
    grad.addColorStop(0.65, 'rgba(255, 160, 45, 0.22)');
    grad.addColorStop(1, 'rgba(255, 120, 20, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 128);
    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  }

  // Dedicated Persistent Rear Extension Chunk (Z = 0 to +40):
  // Renders continuous road, curbs, retaining walls, and side ground behind Z = 0
  // so Lobby, Defeat, and Win showcase cameras (Z = +3.3 looking at Z = 0) have
  // fully rendered seamless ground beneath and behind them with no cutoffs or white void.
  createRearChunkMesh() {
    const isDesert = (this.currentTheme === 'desert');
    const group = new THREE.Group();
    const zCenter = this.chunkLength / 2; // +20m -> covers Z = 0 to +40m
    group.position.z = zCenter;

    // 1. Central Elevated Road Bed
    const roadMat = isDesert ? this.desertRoadMat : this.roadMat;
    const roadMesh = new THREE.Mesh(this.roadGeo, roadMat);
    roadMesh.position.y = -0.2;
    roadMesh.receiveShadow = true;
    group.add(roadMesh);

    // 2. Road lane dividers
    const laneDivMat = isDesert ? this.desertLaneDividerMat : this.laneDividerMat;
    for (const laneX of [-1.3, 1.3]) {
      const lineMesh = new THREE.Mesh(this.laneLineGeo, laneDivMat);
      lineMesh.position.set(laneX, -0.19, 0);
      group.add(lineMesh);
    }

    // 3. Curbs & Retaining Walls
    const curbMat = isDesert ? this.desertCurbMat : this.curbMat;
    const wallMat = isDesert ? this.desertRetainingWallMat : this.retainingWallMat;

    const leftCurb = new THREE.Mesh(this.curbGeo, curbMat);
    leftCurb.position.set(-4.45, 0.08, 0);
    leftCurb.receiveShadow = true;
    leftCurb.castShadow = true;
    group.add(leftCurb);

    const leftWall = new THREE.Mesh(this.retainingWallGeo, wallMat);
    leftWall.position.set(-4.45, -0.65, 0);
    leftWall.receiveShadow = true;
    leftWall.castShadow = true;
    group.add(leftWall);

    const rightCurb = new THREE.Mesh(this.curbGeo, curbMat);
    rightCurb.position.set(4.45, 0.08, 0);
    rightCurb.receiveShadow = true;
    rightCurb.castShadow = true;
    group.add(rightCurb);

    const rightWall = new THREE.Mesh(this.retainingWallGeo, wallMat);
    rightWall.position.set(4.45, -0.65, 0);
    rightWall.receiveShadow = true;
    rightWall.castShadow = true;
    group.add(rightWall);

    // Retaining wall buttresses along road edges
    for (const bz of [-14, 0, 14]) {
      const leftButtress = new THREE.Mesh(this.buttressGeo, wallMat);
      leftButtress.position.set(-4.72, -0.65, bz);
      leftButtress.receiveShadow = true;
      group.add(leftButtress);

      const rightButtress = new THREE.Mesh(this.buttressGeo, wallMat);
      rightButtress.position.set(4.72, -0.65, bz);
      rightButtress.receiveShadow = true;
      group.add(rightButtress);
    }

    // 4. Continuous Lower Floor Terrain on Left and Right (top surface at Y = -0.90)
    const sideGroundMat = isDesert ? this.desertSideGroundMat : this.sideGroundMat;
    const leftSideGround = new THREE.Mesh(this.sideGroundGeo, sideGroundMat);
    leftSideGround.position.set(-30.6, -1.35, 0);
    leftSideGround.receiveShadow = true;
    group.add(leftSideGround);

    const rightSideGround = new THREE.Mesh(this.sideGroundGeo, sideGroundMat);
    rightSideGround.position.set(30.6, -1.35, 0);
    rightSideGround.receiveShadow = true;
    group.add(rightSideGround);

    const chunkData = {
      mesh: group,
      zCenter: zCenter,
      index: -1,
      obstacles: [],
      pickups: [],
      lightPoles: []
    };

    // 5. Framing Side Scenery (placed safely behind camera at Z >= 28 or far on horizon)
    // Local bz = 10 -> World Z = 20 + 10 = +30 (safely behind lobby camera at Z = 3.3)
    if (isDesert) {
      this.addDesertSafariPole(group, chunkData, -6.8, 10, -1);
      this.addDesertSafariPole(group, chunkData, 6.8, 10, 1);
      this.addDesertFarScenery(group, -26.0, 10, -1);
      this.addDesertFarScenery(group, 26.0, 10, 1);
      this.addDesertMidScenery(group, -16.0, 0, -1);
      this.addDesertMidScenery(group, 16.0, 0, 1);
    } else {
      this.addLightPole(group, chunkData, -6.8, 10, -1);
      this.addLightPole(group, chunkData, 6.8, 10, 1);
      this.addFarScenery(group, -26.0, 10, -1);
      this.addFarScenery(group, 26.0, 10, 1);
      this.addMidScenery(group, -16.0, 0, -1);
      this.addMidScenery(group, 16.0, 0, 1);
    }

    this.scene.add(group);
    this.rearChunk = chunkData;
    return chunkData;
  }

  createChunkMesh(chunkIndex) {
    if (this.currentTheme === 'desert') {
      return this.createDesertChunkMesh(chunkIndex);
    }

    const group = new THREE.Group();
    const zCenter = -chunkIndex * this.chunkLength - this.chunkLength / 2;
    group.position.z = zCenter;

    // 1. Central Elevated Road Flagstone Bed (Lanes at Y = 0)
    const roadMesh = new THREE.Mesh(this.roadGeo, this.roadMat);
    roadMesh.position.y = -0.2;
    roadMesh.receiveShadow = true;
    group.add(roadMesh);

    // Subtle stone divider lines for the 3 lanes
    for (const laneX of [-1.3, 1.3]) {
      const lineMesh = new THREE.Mesh(this.laneLineGeo, this.laneDividerMat);
      lineMesh.position.set(laneX, -0.19, 0);
      group.add(lineMesh);
    }

    // 2. Curbs & Retaining Walls (Demarcating the elevated lanes from lower side terrain)
    // Left border:
    const leftCurb = new THREE.Mesh(this.curbGeo, this.curbMat);
    leftCurb.position.set(-4.45, 0.08, 0);
    leftCurb.receiveShadow = true;
    leftCurb.castShadow = true;
    group.add(leftCurb);

    const leftWall = new THREE.Mesh(this.retainingWallGeo, this.retainingWallMat);
    leftWall.position.set(-4.45, -0.65, 0);
    leftWall.receiveShadow = true;
    leftWall.castShadow = true;
    group.add(leftWall);

    // Right border:
    const rightCurb = new THREE.Mesh(this.curbGeo, this.curbMat);
    rightCurb.position.set(4.45, 0.08, 0);
    rightCurb.receiveShadow = true;
    rightCurb.castShadow = true;
    group.add(rightCurb);

    const rightWall = new THREE.Mesh(this.retainingWallGeo, this.retainingWallMat);
    rightWall.position.set(4.45, -0.65, 0);
    rightWall.receiveShadow = true;
    rightWall.castShadow = true;
    group.add(rightWall);

    // Decorative retaining wall buttresses along both edges
    for (const bz of [-14, 0, 14]) {
      const leftButtress = new THREE.Mesh(this.buttressGeo, this.retainingWallMat);
      leftButtress.position.set(-4.72, -0.65, bz);
      leftButtress.receiveShadow = true;
      group.add(leftButtress);

      const rightButtress = new THREE.Mesh(this.buttressGeo, this.retainingWallMat);
      rightButtress.position.set(4.72, -0.65, bz);
      rightButtress.receiveShadow = true;
      group.add(rightButtress);
    }

    // 3. Continuous Lower Floor Terrain on Left and Right (Lower by 0.90m)
    // Left side ground spanning from -4.6m out to -56.6m
    const leftSideGround = new THREE.Mesh(this.sideGroundGeo, this.sideGroundMat);
    leftSideGround.position.set(-30.6, -1.35, 0); // Top surface at Y = -0.90 (this.sideGroundY)
    leftSideGround.receiveShadow = true;
    group.add(leftSideGround);

    // Right side ground spanning from +4.6m out to +56.6m
    const rightSideGround = new THREE.Mesh(this.sideGroundGeo, this.sideGroundMat);
    rightSideGround.position.set(30.6, -1.35, 0); // Top surface at Y = -0.90 (this.sideGroundY)
    rightSideGround.receiveShadow = true;
    group.add(rightSideGround);

    const chunkData = {
      mesh: group,
      zCenter: zCenter,
      index: chunkIndex,
      obstacles: [],
      pickups: [],
      lightPoles: []
    };

    // 4. Side Scenery: Columns, Trees, Thin Light Poles, Ruins & Foliage firmly grounded on lower floor
    // Near Colonnade & Light Pole Row (X = +/- 6.8)
    for (const offsetZ of [-14, -2, 10]) {
      // Chunk 0 at offsetZ = 10 and -14 frames the start & lobby dais: guarantee light poles on both sides!
      if (chunkIndex === 0 && (offsetZ === 10 || offsetZ === -14)) {
        this.addLightPole(group, chunkData, -6.8, offsetZ, -1);
        this.addLightPole(group, chunkData, 6.8, offsetZ, 1);
      } else {
        this.addNearScenery(group, chunkData, -6.8, offsetZ, -1);
        this.addNearScenery(group, chunkData, 6.8, offsetZ, 1);
      }
    }

    // Mid-ground Ruins & Jungle Foliage (X = +/- 13.5)
    for (const offsetZ of [-10, 6]) {
      this.addMidScenery(group, -13.5, offsetZ, -1);
      this.addMidScenery(group, 13.5, offsetZ, 1);
    }

    // Far-ground Jungle Canopy (X = +/- 26.0)
    for (const offsetZ of [-6, 8]) {
      this.addFarScenery(group, -26.0, offsetZ, -1);
      this.addFarScenery(group, 26.0, offsetZ, 1);
    }

    // Periodic Ancient Temple Arch bridging across the track (every other chunk)
    if (chunkIndex % 2 === 1) {
      const archGroup = new THREE.Group();
      archGroup.position.set(0, 0, 0);

      // Left arch support grounded on lower terrace foundation
      const plinthL = new THREE.Mesh(this.archPlinthGeo, this.pillarBaseMat);
      plinthL.position.set(-4.95, this.sideGroundY + 0.3, 0);
      plinthL.receiveShadow = true;
      archGroup.add(plinthL);

      const pillarL = new THREE.Mesh(this.archPillarGeo, this.pillarMat);
      pillarL.position.set(-4.95, this.sideGroundY + 0.6 + 4.2, 0);
      pillarL.castShadow = true;
      pillarL.receiveShadow = true;
      archGroup.add(pillarL);

      // Right arch support
      const plinthR = new THREE.Mesh(this.archPlinthGeo, this.pillarBaseMat);
      plinthR.position.set(4.95, this.sideGroundY + 0.3, 0);
      plinthR.receiveShadow = true;
      archGroup.add(plinthR);

      const pillarR = new THREE.Mesh(this.archPillarGeo, this.pillarMat);
      pillarR.position.set(4.95, this.sideGroundY + 0.6 + 4.2, 0);
      pillarR.castShadow = true;
      pillarR.receiveShadow = true;
      archGroup.add(pillarR);

      // Top cross beam spanning overhead
      const beam = new THREE.Mesh(this.archBeamGeo, this.pillarMat);
      beam.position.set(0, 8.2, 0);
      beam.castShadow = true;
      archGroup.add(beam);

      // Hanging jungle vines from arch
      for (let vx = -3; vx <= 3; vx += 1.5) {
        const vine = new THREE.Mesh(this.vineGeo, this.palmLeafMat);
        vine.position.set(vx, 6.8, (Math.random() - 0.5) * 0.4);
        archGroup.add(vine);
      }

      group.add(archGroup);
    }

    this.scene.add(group);

    return chunkData;
  }

  // Near scenery row: columns, palm trees, thin light poles, and ruin obelisks
  addNearScenery(group, chunkData, x, z, side) {
    if (typeof chunkData === 'number') {
      side = z;
      z = x;
      x = chunkData;
      chunkData = null;
    }

    const rand = Math.random();

    if (rand < 0.22) {
      // 1. Ancient carved temple pillar with brazier, rooted on lower side ground
      const pillarGroup = new THREE.Group();
      pillarGroup.position.set(x, this.sideGroundY, z);

      // Plinth base resting directly on lower ground
      const plinth = new THREE.Mesh(this.pillarPlinthGeo, this.pillarBaseMat);
      plinth.position.y = 0.225;
      plinth.receiveShadow = true;
      pillarGroup.add(plinth);

      // Column shaft
      const shaft = new THREE.Mesh(this.pillarShaftGeo, this.pillarMat);
      shaft.position.y = 0.45 + 2.6;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      pillarGroup.add(shaft);

      // Hanging Ivy / Moss on column
      const moss = new THREE.Mesh(this.pillarMossGeo, this.palmLeafMat);
      moss.position.y = 3.2;
      pillarGroup.add(moss);

      // Carved stone capital
      const cap = new THREE.Mesh(this.pillarCapGeo, this.pillarMat);
      cap.position.y = 0.45 + 5.2 + 0.175;
      cap.castShadow = true;
      pillarGroup.add(cap);

      // Brazier flame on pillar top
      const flame = new THREE.Mesh(this.flameGeo, this.torchFireMat);
      flame.position.y = 0.45 + 5.2 + 0.35 + 0.32;
      pillarGroup.add(flame);

      group.add(pillarGroup);
    } else if (rand < 0.44) {
      // 2. Tropical Palm Tree with root flare, rooted on lower side ground
      const treeGroup = new THREE.Group();
      treeGroup.position.set(x, this.sideGroundY, z);

      // Root base mound on the soil
      const root = new THREE.Mesh(this.treeRootGeo, this.retainingWallMat);
      root.position.y = 0.15;
      root.receiveShadow = true;
      treeGroup.add(root);

      // Slanted trunk
      const trunk = new THREE.Mesh(this.palmTrunkGeo, this.palmTrunkMat);
      trunk.position.y = 3.4;
      trunk.rotation.z = side * (0.08 + Math.random() * 0.08); // Organic lean
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      treeGroup.add(trunk);

      // Palm fronds (curved canopy)
      for (let i = 0; i < 7; i++) {
        const leaf = new THREE.Mesh(this.palmLeafGeo, this.palmLeafMat);
        leaf.position.y = 6.8;
        leaf.rotation.y = (i * Math.PI) / 3.5;
        leaf.rotation.x = 0.55 + Math.random() * 0.15;
        leaf.castShadow = true;
        treeGroup.add(leaf);
      }

      group.add(treeGroup);
    } else if (rand < 0.88) {
      // 3. Thin Light Pole with lantern fixture: dormant in daylight, illuminated at night (44% chance)
      this.addLightPole(group, chunkData, x, z, side);
    } else {
      // 4. Ancient Monolith / Carved Obelisk
      const obeliskGroup = new THREE.Group();
      obeliskGroup.position.set(x, this.sideGroundY, z);

      const base = new THREE.Mesh(this.obeliskBaseGeo, this.pillarBaseMat);
      base.position.y = 0.175;
      base.receiveShadow = true;
      obeliskGroup.add(base);

      const shaft = new THREE.Mesh(this.obeliskShaftGeo, this.pillarMat);
      shaft.position.y = 2.45;
      shaft.rotation.y = Math.PI / 4;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      obeliskGroup.add(shaft);

      group.add(obeliskGroup);
    }
  }

  // Thin Light Pole: Slender iron lamppost with lantern & direct road lane light projection
  addLightPole(group, chunkData, x, z, side) {
    const poleGroup = new THREE.Group();
    // Place pole neatly adjacent to the elevated road curb
    const poleX = side * 5.0;
    poleGroup.position.set(poleX, this.sideGroundY, z);

    // 1. Heavy cast iron footing / base plinth
    const base = new THREE.Mesh(this.poleBaseGeo, this.lightPoleMetalMat);
    base.position.y = 0.175;
    base.receiveShadow = true;
    poleGroup.add(base);

    // 2. Sleek slender vertical iron pole
    const shaft = new THREE.Mesh(this.poleShaftGeo, this.lightPoleMetalMat);
    shaft.position.y = 0.35 + 3.1; // Height 6.2m
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    poleGroup.add(shaft);

    // 3. Decorative pole collar rings
    for (const cy of [2.0, 4.4]) {
      const collar = new THREE.Mesh(this.poleCollarGeo, this.lightPoleMetalMat);
      collar.position.y = cy;
      poleGroup.add(collar);
    }

    // 4. Extended gooseneck bracket arm reaching inwards right over the road & lanes
    const arm = new THREE.Mesh(this.poleArmGeo, this.lightPoleMetalMat);
    arm.position.set(-side * 1.05, 6.4, 0);
    arm.scale.set(1, 1.85, 1);
    arm.rotation.z = side * 1.15; // Reaches over the road
    arm.castShadow = true;
    poleGroup.add(arm);

    // 5. Hanging lantern fixture at arm tip - positioned directly over outer road lane
    const lanternX = -side * 2.2;
    const lanternY = 5.8;

    // Lantern roof cap
    const cap = new THREE.Mesh(this.poleCapGeo, this.lightPoleMetalMat);
    cap.position.set(lanternX, lanternY + 0.28, 0);
    cap.castShadow = true;
    poleGroup.add(cap);

    // Lantern light bulb (Shared material toggled day/night)
    const bulb = new THREE.Mesh(this.poleBulbGeo, this.lightBulbMat);
    bulb.position.set(lanternX, lanternY, 0);
    poleGroup.add(bulb);

    // Soft optical bloom/halo around lantern bulb (additive blending)
    const halo = new THREE.Mesh(this.groundGlowGeo, this.lanternHaloMat);
    halo.position.set(lanternX, lanternY, 0);
    halo.scale.set(0.45, 0.45, 0.45); // ~1.6m diameter soft halo
    poleGroup.add(halo);

    // 4 vertical protective cage struts
    for (const bx of [-0.14, 0.14]) {
      for (const bz of [-0.14, 0.14]) {
        const bar = new THREE.Mesh(this.poleCageBarGeo, this.lightPoleMetalMat);
        bar.position.set(lanternX + bx, lanternY, bz);
        poleGroup.add(bar);
      }
    }

    // Lantern bottom ring collar
    const bottomCap = new THREE.Mesh(this.poleCollarGeo, this.lightPoleMetalMat);
    bottomCap.position.set(lanternX, lanternY - 0.22, 0);
    poleGroup.add(bottomCap);

    // 6. Direct Projected Light Pool on Running Lanes (Y = 0.02 on road surface)
    // Centers right across the outer and center lanes!
    const lanePoolX = -side * 3.3; // World X: poleX + lanePoolX = side * 1.7 (right across lanes!)
    const roadSurfaceLocalY = -this.sideGroundY + 0.02; // = 0.90 + 0.02 = 0.92 (world Y = 0.02)
    const laneLightMesh = new THREE.Mesh(this.laneLightGeo, this.laneLightMat);
    laneLightMesh.position.set(lanePoolX, roadSurfaceLocalY, 0);
    laneLightMesh.rotation.x = -Math.PI / 2;
    poleGroup.add(laneLightMesh);

    // 7. Volumetric light beam cone projecting from lantern down onto the road lanes
    const lightBeam = new THREE.Mesh(this.lightBeamGeo, this.lightBeamMat);
    lightBeam.position.set((lanternX + lanePoolX) * 0.5, (lanternY + roadSurfaceLocalY) * 0.5, 0);
    lightBeam.rotation.z = -side * 0.21; // Angled down inward toward the lanes
    poleGroup.add(lightBeam);

    // 8. Soft soil glow disc beneath the base footing
    const groundGlow = new THREE.Mesh(this.groundGlowGeo, this.groundGlowMat);
    groundGlow.position.set(0, 0.03, 0);
    groundGlow.rotation.x = -Math.PI / 2;
    poleGroup.add(groundGlow);

    group.add(poleGroup);

    // Register pole for dynamic night illumination
    const poleRecord = {
      chunk: chunkData,
      localX: poleX + lanternX,
      laneWorldX: poleX + lanePoolX,
      localY: this.sideGroundY + lanternY,
      localZ: z
    };
    if (chunkData) {
      if (!chunkData.lightPoles) chunkData.lightPoles = [];
      chunkData.lightPoles.push(poleRecord);
    }
    this.lightPoles.push(poleRecord);
  }

  /**
   * Sets Night Mode state for all side light poles.
   * In daylight: lanterns are dormant, lights turned OFF.
   * In night: lanterns emit warm radiant golden glow, ground pools light up, dynamic point lights engage.
   */
  setNightMode(isNight) {
    this.isNight = !!isNight;

    if (this.isNight) {
      // TURN LIGHTS ON: Radiant warm golden light, illuminated lantern bulb, optical halo & ground pools
      this.lightBulbMat.emissive.setHex(0xffaa22);
      this.lightBulbMat.emissiveIntensity = 8.0;
      this.lightBulbMat.color.setHex(0xffffff);
      this.lightBulbMat.opacity = 1.0;
      this.lightBulbMat.transparent = false;
      this.groundGlowMat.opacity = 0.90;
      this.lanternHaloMat.opacity = 0.98;
      this.laneLightMat.opacity = 1.0;   // Direct light pool projected onto road lanes!
      this.lightBeamMat.opacity = 0.45;  // Volumetric light beam projecting down onto lanes!
    } else {
      // TURN LIGHTS OFF: Dormant unlit glass in daylight, no emission, halo or ground pool
      this.lightBulbMat.emissive.setHex(0x000000);
      this.lightBulbMat.emissiveIntensity = 0;
      this.lightBulbMat.color.setHex(0xd1d5db);
      this.lightBulbMat.opacity = 0.65;
      this.lightBulbMat.transparent = true;
      this.groundGlowMat.opacity = 0;
      this.lanternHaloMat.opacity = 0;
      this.laneLightMat.opacity = 0;      // Turn off road lane light pool
      this.lightBeamMat.opacity = 0;      // Turn off volumetric beam

      // Turn off point lights
      for (let i = 0; i < this.pointLightPool.length; i++) {
        this.pointLightPool[i].intensity = 0;
      }
    }
  }

  /**
   * Updates dynamic proximity point lights pool to follow closest lampposts to runner at night.
   * Light is placed directly above the running lanes to illuminate pavers, obstacles and the runner.
   */
  updateDynamicLightPoles(playerPos) {
    if (!this.isNight) {
      for (let i = 0; i < this.pointLightPool.length; i++) {
        this.pointLightPool[i].intensity = 0;
      }
      return;
    }

    const refZ = playerPos ? playerPos.z : 0;

    // Find nearby poles within visible proximity
    const candidates = [];
    for (let i = 0; i < this.lightPoles.length; i++) {
      const p = this.lightPoles[i];
      if (!p.chunk || !p.chunk.mesh) continue;
      const worldZ = p.chunk.mesh.position.z + p.localZ;
      const dz = Math.abs(worldZ - refZ);
      if (dz < 90) {
        candidates.push({
          worldX: p.laneWorldX ?? p.localX,
          worldY: 3.8,
          worldZ: worldZ,
          dist: dz
        });
      }
    }

    candidates.sort((a, b) => a.dist - b.dist);

    for (let i = 0; i < this.pointLightPool.length; i++) {
      const light = this.pointLightPool[i];
      if (i < candidates.length) {
        const item = candidates[i];
        // Cast directly above running lanes for rich street lamp illumination
        light.position.set(item.worldX, item.worldY, item.worldZ);
        light.intensity = 14.0;
        light.distance = 26;
      } else {
        light.intensity = 0;
      }
    }
  }

  // Mid-ground scenery: ancient ruins and tropical fern clusters
  addMidScenery(group, x, z, side) {
    if (Math.random() < 0.55) {
      // Tropical cycad / fern cluster resting on lower ground
      const fernGroup = new THREE.Group();
      fernGroup.position.set(x + (Math.random() - 0.5) * 2, this.sideGroundY, z);

      for (let i = 0; i < 6; i++) {
        const frond = new THREE.Mesh(this.fernLeafGeo, this.palmLeafMat);
        frond.position.set(0, 0.4, 0);
        frond.rotation.y = (i * Math.PI) / 3;
        frond.rotation.x = 0.7 + Math.random() * 0.2;
        frond.castShadow = true;
        frond.receiveShadow = true;
        fernGroup.add(frond);
      }

      group.add(fernGroup);
    } else {
      // Ancient fallen stone blocks / weathered ruin slabs
      const ruinGroup = new THREE.Group();
      ruinGroup.position.set(x + (Math.random() - 0.5) * 2, this.sideGroundY, z);

      const block = new THREE.Mesh(this.ruinBlockGeo, this.ruinStoneMat);
      block.position.y = 0.35;
      block.rotation.y = Math.random() * Math.PI;
      block.rotation.z = (Math.random() - 0.5) * 0.15; // slightly tilted in earth
      block.castShadow = true;
      block.receiveShadow = true;
      ruinGroup.add(block);

      group.add(ruinGroup);
    }
  }

  // Far-ground scenery: multi-tiered lush tropical canopy trees for deep horizon
  addFarScenery(group, x, z, side) {
    const treeGroup = new THREE.Group();
    treeGroup.position.set(x + (Math.random() - 0.5) * 4, this.sideGroundY, z);

    // Slender jungle trunk
    const trunk = new THREE.Mesh(this.canopyTrunkGeo, this.palmTrunkMat);
    trunk.position.y = 4.75;
    trunk.receiveShadow = true;
    treeGroup.add(trunk);

    // Main central canopy crown
    const mainCrown = new THREE.Mesh(this.canopyCrownGeo1, this.canopyMat);
    mainCrown.position.set(0, 9.8, 0);
    mainCrown.castShadow = true;
    mainCrown.receiveShadow = true;
    treeGroup.add(mainCrown);

    // Secondary overlapping canopy lobes for organic tropical tree shape
    const crownLobe1 = new THREE.Mesh(this.canopyCrownGeo2, this.canopyMat);
    crownLobe1.position.set(1.1, 9.3, 0.6);
    crownLobe1.castShadow = true;
    crownLobe1.receiveShadow = true;
    treeGroup.add(crownLobe1);

    const crownLobe2 = new THREE.Mesh(this.canopyCrownGeo2, this.bushMat);
    crownLobe2.position.set(-1.0, 9.5, -0.5);
    crownLobe2.castShadow = true;
    crownLobe2.receiveShadow = true;
    treeGroup.add(crownLobe2);

    group.add(treeGroup);
  }

  // Alias for backward compatibility
  addSideScenery(group, x, z, side) {
    this.addNearScenery(group, x, z, side);
  }

  // ========================================================
  // AFRICAN DESERT / SAVANNA MAP GENERATION (Levels 4 & 6)
  // Gray road lanes, yellow sand flats, rocks, acacia trees,
  // water puddles, termite mounds, and safari timber bridges.
  // ========================================================
  createDesertChunkMesh(chunkIndex) {
    const group = new THREE.Group();
    const zCenter = -chunkIndex * this.chunkLength - this.chunkLength / 2;
    group.position.z = zCenter;

    // 1. Central Elevated Road (Gray highway asphalt bed at Y = 0)
    const roadMesh = new THREE.Mesh(this.roadGeo, this.desertRoadMat);
    roadMesh.position.y = -0.2;
    roadMesh.receiveShadow = true;
    group.add(roadMesh);

    // Crisp painted highway lane markings for the 3 lanes
    for (const laneX of [-1.3, 1.3]) {
      const lineMesh = new THREE.Mesh(this.laneLineGeo, this.desertLaneDividerMat);
      lineMesh.position.set(laneX, -0.19, 0);
      group.add(lineMesh);
    }

    // 2. Curbs & Retaining Walls (Demarcating elevated gray road from lower yellow sand)
    // Left border:
    const leftCurb = new THREE.Mesh(this.curbGeo, this.desertCurbMat);
    leftCurb.position.set(-4.45, 0.08, 0);
    leftCurb.receiveShadow = true;
    leftCurb.castShadow = true;
    group.add(leftCurb);

    const leftWall = new THREE.Mesh(this.retainingWallGeo, this.desertRetainingWallMat);
    leftWall.position.set(-4.45, -0.65, 0);
    leftWall.receiveShadow = true;
    leftWall.castShadow = true;
    group.add(leftWall);

    // Right border:
    const rightCurb = new THREE.Mesh(this.curbGeo, this.desertCurbMat);
    rightCurb.position.set(4.45, 0.08, 0);
    rightCurb.receiveShadow = true;
    rightCurb.castShadow = true;
    group.add(rightCurb);

    const rightWall = new THREE.Mesh(this.retainingWallGeo, this.desertRetainingWallMat);
    rightWall.position.set(4.45, -0.65, 0);
    rightWall.receiveShadow = true;
    rightWall.castShadow = true;
    group.add(rightWall);

    // Buttresses along road edges
    for (const bz of [-14, 0, 14]) {
      const leftButtress = new THREE.Mesh(this.buttressGeo, this.desertRetainingWallMat);
      leftButtress.position.set(-4.72, -0.65, bz);
      leftButtress.receiveShadow = true;
      group.add(leftButtress);

      const rightButtress = new THREE.Mesh(this.buttressGeo, this.desertRetainingWallMat);
      rightButtress.position.set(4.72, -0.65, bz);
      rightButtress.receiveShadow = true;
      group.add(rightButtress);
    }

    // 3. Continuous Lower Yellow Sand on Left and Right (Lower by 0.90m)
    const leftSideGround = new THREE.Mesh(this.sideGroundGeo, this.desertSideGroundMat);
    leftSideGround.position.set(-30.6, -1.35, 0);
    leftSideGround.receiveShadow = true;
    group.add(leftSideGround);

    const rightSideGround = new THREE.Mesh(this.sideGroundGeo, this.desertSideGroundMat);
    rightSideGround.position.set(30.6, -1.35, 0);
    rightSideGround.receiveShadow = true;
    group.add(rightSideGround);

    const chunkData = {
      mesh: group,
      zCenter: zCenter,
      index: chunkIndex,
      obstacles: [],
      pickups: [],
      lightPoles: []
    };

    // 4. Side Scenery: Acacia trees, boulders, water puddles, termite mounds, safari timber poles
    // Near Scenery (X = +/- 6.8)
    for (const offsetZ of [-14, -2, 10]) {
      if (chunkIndex === 0 && (offsetZ === 10 || offsetZ === -14)) {
        this.addDesertSafariPole(group, chunkData, -6.8, offsetZ, -1);
        this.addDesertSafariPole(group, chunkData, 6.8, offsetZ, 1);
      } else {
        this.addDesertNearScenery(group, chunkData, -6.8, offsetZ, -1);
        this.addDesertNearScenery(group, chunkData, 6.8, offsetZ, 1);
      }
    }

    // Mid-ground Scenery: Boulders & Scrub (X = +/- 13.5)
    for (const offsetZ of [-10, 6]) {
      this.addDesertMidScenery(group, -13.5, offsetZ, -1);
      this.addDesertMidScenery(group, 13.5, offsetZ, 1);
    }

    // Far-ground Scenery: Distant Horizon Acacia & Sandstone Formations (X = +/- 26.0)
    for (const offsetZ of [-6, 8]) {
      this.addDesertFarScenery(group, -26.0, offsetZ, -1);
      this.addDesertFarScenery(group, 26.0, offsetZ, 1);
    }

    // Occasional Savanna Water Puddle (Oasis Waterhole) on the yellow sand
    // Approx 45% chance or guaranteed on periodic chunks
    if (Math.random() < 0.45 || chunkIndex % 3 === 1) {
      const puddleSide = Math.random() < 0.5 ? -1 : 1;
      this.addDesertPuddle(group, puddleSide);
    }

    // Periodic Overhead Safari Gate / Timber Arch (every other chunk)
    if (chunkIndex % 2 === 1) {
      this.addDesertSafariGate(group);
    }

    this.scene.add(group);
    return chunkData;
  }

  // Near scenery: Flat-topped Acacia trees, sandstone boulders, safari timber poles, termite mounds
  addDesertNearScenery(group, chunkData, x, z, side) {
    if (typeof chunkData === 'number') {
      side = z;
      z = x;
      x = chunkData;
      chunkData = null;
    }

    const rand = Math.random();

    if (rand < 0.28) {
      // 1. Iconic Umbrella Acacia Tree
      this.addAcaciaTree(group, x, z, side, 1.0);
    } else if (rand < 0.54) {
      // 2. Red Sandstone Boulder Cluster with smooth stones
      this.addSandstoneBoulders(group, x, z, side);
    } else if (rand < 0.84) {
      // 3. Safari Timber Light Pole with hanging lantern (illumination compatible!)
      this.addDesertSafariPole(group, chunkData, x, z, side);
    } else {
      // 4. African Red-Clay Termite Mound
      this.addTermiteMound(group, x, z, side);
    }
  }

  // Iconic Flat-topped Umbrella Acacia Tree (African Savanna symbol)
  addAcaciaTree(group, x, z, side, scale = 1.0) {
    const treeGroup = new THREE.Group();
    treeGroup.position.set(x + (Math.random() - 0.5) * 1.5, this.sideGroundY, z);
    treeGroup.scale.setScalar(scale);

    // Main gnarled trunk with organic outward lean
    const trunk = new THREE.Mesh(this.acaciaTrunkGeo, this.acaciaTrunkMat);
    trunk.position.y = 2.9;
    trunk.rotation.z = side * (0.09 + Math.random() * 0.08);
    trunk.rotation.y = Math.random() * Math.PI;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    treeGroup.add(trunk);

    // Forking branches reaching upward and outward
    const branchL = new THREE.Mesh(this.acaciaBranchGeo, this.acaciaTrunkMat);
    branchL.position.set(-0.7, 5.0, 0);
    branchL.rotation.z = 0.55;
    branchL.castShadow = true;
    treeGroup.add(branchL);

    const branchR = new THREE.Mesh(this.acaciaBranchGeo, this.acaciaTrunkMat);
    branchR.position.set(0.7, 5.2, 0.2);
    branchR.rotation.z = -0.55;
    branchR.castShadow = true;
    treeGroup.add(branchR);

    // Flat umbrella canopy tiers (hallmark African acacia silhouette)
    const mainCanopy = new THREE.Mesh(this.acaciaCanopyGeo1, this.acaciaLeafMat);
    mainCanopy.position.set(0, 6.2, 0);
    mainCanopy.castShadow = true;
    mainCanopy.receiveShadow = true;
    treeGroup.add(mainCanopy);

    const subCanopyL = new THREE.Mesh(this.acaciaCanopyGeo2, this.acaciaLeafMat);
    subCanopyL.position.set(-1.6, 6.6, 0.4);
    subCanopyL.castShadow = true;
    treeGroup.add(subCanopyL);

    const subCanopyR = new THREE.Mesh(this.acaciaCanopyGeo2, this.acaciaLeafMat);
    subCanopyR.position.set(1.4, 6.7, -0.3);
    subCanopyR.castShadow = true;
    treeGroup.add(subCanopyR);

    group.add(treeGroup);
  }

  // Red Sandstone Boulders & Rock Formations partially embedded in yellow sand
  addSandstoneBoulders(group, x, z, side) {
    const rockGroup = new THREE.Group();
    rockGroup.position.set(x + (Math.random() - 0.5) * 1.5, this.sideGroundY, z);

    // Main primary boulder
    const mainRock = new THREE.Mesh(this.boulderGeoLarge, this.desertRockMat);
    mainRock.position.set(0, 0.75, 0);
    mainRock.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, (Math.random() - 0.5) * 0.3);
    mainRock.castShadow = true;
    mainRock.receiveShadow = true;
    rockGroup.add(mainRock);

    // Clustered secondary darker boulder
    const subRock = new THREE.Mesh(this.boulderGeoMed, this.desertDarkRockMat);
    subRock.position.set(side * 1.1, 0.45, (Math.random() - 0.5) * 0.8);
    subRock.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
    subRock.castShadow = true;
    subRock.receiveShadow = true;
    rockGroup.add(subRock);

    // Small stones & pebbles embedded in sand around base
    for (let i = 0; i < 3; i++) {
      const pebble = new THREE.Mesh(this.boulderGeoSmall, this.desertRockMat);
      pebble.position.set((Math.random() - 0.5) * 2.2, 0.2, (Math.random() - 0.5) * 2.2);
      pebble.rotation.set(Math.random(), Math.random(), Math.random());
      pebble.receiveShadow = true;
      rockGroup.add(pebble);
    }

    group.add(rockGroup);
  }

  // African Red-Clay Termite Mound
  addTermiteMound(group, x, z, side) {
    const moundGroup = new THREE.Group();
    moundGroup.position.set(x, this.sideGroundY, z);

    // Main central conical spire
    const mainMound = new THREE.Mesh(this.termiteMoundGeo, this.termiteMoundMat);
    mainMound.position.y = 1.6;
    mainMound.rotation.y = Math.random() * Math.PI;
    mainMound.castShadow = true;
    mainMound.receiveShadow = true;
    moundGroup.add(mainMound);

    // Secondary smaller chimney
    const subMound = new THREE.Mesh(this.termiteSubMoundGeo, this.termiteMoundMat);
    subMound.position.set(side * 0.55, 0.9, 0.2);
    subMound.rotation.y = Math.random() * Math.PI;
    subMound.castShadow = true;
    subMound.receiveShadow = true;
    moundGroup.add(subMound);

    // Dry scrub tuft beside the mound
    const scrub = new THREE.Mesh(this.scrubBushGeo, this.dryScrubMat);
    scrub.position.set(-side * 0.7, 0.35, -0.3);
    scrub.scale.set(0.6, 0.5, 0.6);
    moundGroup.add(scrub);

    group.add(moundGroup);
  }

  // Safari Timber Light Pole: Weathered timber lamppost with lantern & road light projection
  addDesertSafariPole(group, chunkData, x, z, side) {
    const poleGroup = new THREE.Group();
    const poleX = side * 5.0;
    poleGroup.position.set(poleX, this.sideGroundY, z);

    // 1. Heavy stone footing / base plinth
    const baseGeo = new THREE.BoxGeometry(0.55, 0.4, 0.55);
    const base = new THREE.Mesh(baseGeo, this.desertDarkRockMat);
    base.position.y = 0.2;
    base.receiveShadow = true;
    poleGroup.add(base);

    // 2. Weathered timber post
    const postGeo = new THREE.CylinderGeometry(0.09, 0.12, 6.2, 8);
    const post = new THREE.Mesh(postGeo, this.safariWoodMat);
    post.position.y = 0.35 + 3.1;
    post.castShadow = true;
    post.receiveShadow = true;
    poleGroup.add(post);

    // 3. Timber cross-arm reaching inward over the road
    const armGeo = new THREE.BoxGeometry(2.4, 0.14, 0.14);
    const arm = new THREE.Mesh(armGeo, this.safariWoodMat);
    arm.position.set(-side * 0.85, 6.2, 0);
    arm.castShadow = true;
    poleGroup.add(arm);

    // 4. Diagonal wooden support brace
    const braceGeo = new THREE.BoxGeometry(0.08, 1.2, 0.08);
    const brace = new THREE.Mesh(braceGeo, this.safariWoodMat);
    brace.position.set(-side * 0.45, 5.65, 0);
    brace.rotation.z = side * 0.75;
    poleGroup.add(brace);

    // 5. Hanging lantern fixture at arm tip
    const lanternX = -side * 1.9;
    const lanternY = 5.75;

    // Lantern roof cap
    const cap = new THREE.Mesh(this.poleCapGeo, this.lightPoleMetalMat);
    cap.position.set(lanternX, lanternY + 0.28, 0);
    cap.castShadow = true;
    poleGroup.add(cap);

    // Lantern light bulb (shared day/night material)
    const bulb = new THREE.Mesh(this.poleBulbGeo, this.lightBulbMat);
    bulb.position.set(lanternX, lanternY, 0);
    poleGroup.add(bulb);

    // Soft optical halo around bulb
    const halo = new THREE.Mesh(this.groundGlowGeo, this.lanternHaloMat);
    halo.position.set(lanternX, lanternY, 0);
    halo.scale.set(0.45, 0.45, 0.45);
    poleGroup.add(halo);

    // Protective cage bars
    for (const bx of [-0.14, 0.14]) {
      for (const bz of [-0.14, 0.14]) {
        const bar = new THREE.Mesh(this.poleCageBarGeo, this.lightPoleMetalMat);
        bar.position.set(lanternX + bx, lanternY, bz);
        poleGroup.add(bar);
      }
    }

    // 6. Direct Projected Light Pool on Running Road Lanes
    const lanePoolX = -side * 3.3;
    const roadSurfaceLocalY = -this.sideGroundY + 0.02;
    const laneLightMesh = new THREE.Mesh(this.laneLightGeo, this.laneLightMat);
    laneLightMesh.position.set(lanePoolX, roadSurfaceLocalY, 0);
    laneLightMesh.rotation.x = -Math.PI / 2;
    poleGroup.add(laneLightMesh);

    // 7. Volumetric light beam cone projecting from lantern down onto road
    const lightBeam = new THREE.Mesh(this.lightBeamGeo, this.lightBeamMat);
    lightBeam.position.set((lanternX + lanePoolX) * 0.5, (lanternY + roadSurfaceLocalY) * 0.5, 0);
    lightBeam.rotation.z = -side * 0.21;
    poleGroup.add(lightBeam);

    // 8. Soft sand glow disc beneath post
    const groundGlow = new THREE.Mesh(this.groundGlowGeo, this.groundGlowMat);
    groundGlow.position.set(0, 0.03, 0);
    groundGlow.rotation.x = -Math.PI / 2;
    poleGroup.add(groundGlow);

    group.add(poleGroup);

    // Register pole for dynamic night illumination
    const poleRecord = {
      chunk: chunkData,
      localX: poleX + lanternX,
      laneWorldX: poleX + lanePoolX,
      localY: this.sideGroundY + lanternY,
      localZ: z
    };
    if (chunkData) {
      if (!chunkData.lightPoles) chunkData.lightPoles = [];
      chunkData.lightPoles.push(poleRecord);
    }
    this.lightPoles.push(poleRecord);
  }

  // Savanna Water Puddle (Seasonal Oasis Waterhole with damp sand and river pebbles)
  addDesertPuddle(group, side) {
    const puddleGroup = new THREE.Group();
    const px = side * (9.5 + Math.random() * 6.5);
    const pz = (Math.random() - 0.5) * 22.0;
    puddleGroup.position.set(px, this.sideGroundY, pz);

    const rad = 2.4 + Math.random() * 1.1;
    const ellipseX = 1.0 + (Math.random() - 0.5) * 0.35;
    const ellipseZ = 1.0 + (Math.random() - 0.5) * 0.35;

    // 1. Dark damp sand ring (wet ground surrounding water)
    const dampSandGeo = new THREE.CylinderGeometry(rad * 1.35, rad * 1.4, 0.04, 14);
    const dampSandMesh = new THREE.Mesh(dampSandGeo, this.wetSandMat);
    dampSandMesh.position.y = 0.02;
    dampSandMesh.scale.set(ellipseX, 1, ellipseZ);
    dampSandMesh.receiveShadow = true;
    puddleGroup.add(dampSandMesh);

    // 2. Reflective oasis water disc
    const waterGeo = new THREE.CylinderGeometry(rad, rad * 1.05, 0.04, 16);
    const waterMesh = new THREE.Mesh(waterGeo, this.puddleWaterMat);
    waterMesh.position.y = 0.045; // Sits above damp sand
    waterMesh.scale.set(ellipseX, 1, ellipseZ);
    waterMesh.receiveShadow = true;
    puddleGroup.add(waterMesh);

    // 3. Smooth river pebbles embedded around the water margin
    const pebbleCount = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < pebbleCount; i++) {
      const angle = (i / pebbleCount) * Math.PI * 2 + Math.random() * 0.4;
      const pebbleDist = rad * (1.05 + Math.random() * 0.25);
      const pebble = new THREE.Mesh(this.boulderGeoSmall, this.desertDarkRockMat);
      pebble.position.set(
        Math.cos(angle) * pebbleDist * ellipseX,
        0.08,
        Math.sin(angle) * pebbleDist * ellipseZ
      );
      pebble.scale.setScalar(0.55 + Math.random() * 0.45);
      pebble.rotation.set(Math.random(), Math.random(), Math.random());
      pebble.receiveShadow = true;
      puddleGroup.add(pebble);
    }

    // 4. Small oasis grass tuft drinking at the puddle edge
    const grassGeo = new THREE.ConeGeometry(0.22, 0.65, 5);
    const grass = new THREE.Mesh(grassGeo, this.oasisGrassMat);
    grass.position.set(
      Math.cos(1.2) * rad * 1.25 * ellipseX,
      0.3,
      Math.sin(1.2) * rad * 1.25 * ellipseZ
    );
    puddleGroup.add(grass);

    group.add(puddleGroup);
  }

  // Mid-ground scenery: Sandstone rock crags and dry desert scrub
  addDesertMidScenery(group, x, z, side) {
    if (Math.random() < 0.5) {
      this.addSandstoneBoulders(group, x, z, side);
    } else {
      const scrubGroup = new THREE.Group();
      scrubGroup.position.set(x + (Math.random() - 0.5) * 2, this.sideGroundY, z);

      const bush = new THREE.Mesh(this.scrubBushGeo, this.dryScrubMat);
      bush.position.y = 0.45;
      bush.scale.set(1.2, 0.9, 1.2);
      bush.castShadow = true;
      bush.receiveShadow = true;
      scrubGroup.add(bush);

      const log = new THREE.Mesh(this.driftwoodGeo, this.acaciaTrunkMat);
      log.position.set((Math.random() - 0.5) * 1.5, 0.15, 0);
      log.rotation.z = Math.PI / 2;
      log.rotation.y = Math.random() * Math.PI;
      log.receiveShadow = true;
      scrubGroup.add(log);

      group.add(scrubGroup);
    }
  }

  // Far-ground scenery: Majestic horizon flat-top Acacia trees or sandstone ridges
  addDesertFarScenery(group, x, z, side) {
    if (Math.random() < 0.65) {
      this.addAcaciaTree(group, x, z, side, 1.45);
    } else {
      const ridgeGroup = new THREE.Group();
      ridgeGroup.position.set(x + (Math.random() - 0.5) * 3, this.sideGroundY, z);

      const slab = new THREE.Mesh(this.rockSlabGeo, this.desertRockMat);
      slab.position.y = 0.9;
      slab.scale.set(2.4, 2.8, 2.2);
      slab.rotation.y = Math.random() * Math.PI;
      slab.castShadow = true;
      slab.receiveShadow = true;
      ridgeGroup.add(slab);

      group.add(ridgeGroup);
    }
  }

  // Periodic Overhead Safari Gate / Timber Highway Arch (every other chunk)
  addDesertSafariGate(group) {
    const gateGroup = new THREE.Group();
    gateGroup.position.set(0, 0, 0);

    const postGeo = new THREE.BoxGeometry(0.8, 8.8, 0.8);
    const beamGeo = new THREE.BoxGeometry(11.8, 1.0, 1.0);
    const braceGeo = new THREE.BoxGeometry(0.35, 2.4, 0.35);

    // Left heavy wooden post
    const postL = new THREE.Mesh(postGeo, this.safariWoodMat);
    postL.position.set(-4.95, this.sideGroundY + 4.4, 0);
    postL.castShadow = true;
    postL.receiveShadow = true;
    gateGroup.add(postL);

    // Right heavy wooden post
    const postR = new THREE.Mesh(postGeo, this.safariWoodMat);
    postR.position.set(4.95, this.sideGroundY + 4.4, 0);
    postR.castShadow = true;
    postR.receiveShadow = true;
    gateGroup.add(postR);

    // Main horizontal crossbeam overhead
    const beam = new THREE.Mesh(beamGeo, this.safariWoodMat);
    beam.position.set(0, 8.2, 0);
    beam.castShadow = true;
    gateGroup.add(beam);

    // Diagonal wooden corner braces
    const braceL = new THREE.Mesh(braceGeo, this.safariWoodMat);
    braceL.position.set(-4.1, 7.3, 0);
    braceL.rotation.z = -Math.PI / 4;
    gateGroup.add(braceL);

    const braceR = new THREE.Mesh(braceGeo, this.safariWoodMat);
    braceR.position.set(4.1, 7.3, 0);
    braceR.rotation.z = Math.PI / 4;
    gateGroup.add(braceR);

    // Weathered expedition plate / safari marker suspended from center
    const sign = new THREE.Mesh(this.safariSignGeo, this.desertDarkRockMat);
    sign.position.set(0, 7.3, 0);
    sign.castShadow = true;
    gateGroup.add(sign);

    group.add(gateGroup);
  }

  initTrack() {
    this.createRearChunkMesh();

    for (let i = 0; i < this.activeChunkCount; i++) {
      const chunk = this.createChunkMesh(i);
      this.chunks.push(chunk);

      // Don't spawn obstacles on the very first 2 chunks so player starts smoothly
      if (i >= 2) {
        this.populateChunkContent(chunk);
      }
    }
  }

  populateChunkContent(chunk) {
    // LEVEL 1: Preserved 100% untouched as original baseline!
    if (this.levelId === 1) {
      this.populateLevel1Content(chunk);
      return;
    }

    // LEVELS 2 - 6: Progressive difficulty, frequent obstacles, guaranteed passable 2/3 blocked lanes, and high-risk tempting tokens!
    this.populateAdvancedLevelContent(chunk);
  }

  populateLevel1Content(chunk) {
    const zBase = chunk.zCenter;
    const halfLen = this.chunkLength / 2;

    // Pattern choices
    const patternType = Math.floor(Math.random() * 5);

    if (patternType === 0) {
      // 1. Jump Obstacle (Low log) with Coin Arc over it
      const lane = this.lanes[Math.floor(Math.random() * 3)];
      const obs = this.obstacleFactory.createLowObstacle(lane, zBase);
      this.scene.add(obs.mesh);
      chunk.obstacles.push(obs);
      this.obstacles.push(obs);

      // Poker chips jumping over the log (apex has high-roller chance)
      for (let step = -2; step <= 2; step++) {
        const coinZ = zBase + step * 2.5;
        const coinY = 0.8 + (1 - Math.abs(step) * 0.4) * 1.5;
        const isApex = (step === 0);
        const tier = getRandomChipTier(isApex, false);
        this.spawnChip(chunk, lane, coinY, coinZ, tier, false);
      }
    } 
    else if (patternType === 1) {
      // 2. High Obstacle (Slide under) with Coins on ground
      const lane = this.lanes[Math.floor(Math.random() * 3)];
      const obs = this.obstacleFactory.createHighObstacle(lane, zBase);
      this.scene.add(obs.mesh);
      chunk.obstacles.push(obs);
      this.obstacles.push(obs);

      // Low slide chips (alternating white & red chips)
      for (let step = -2; step <= 2; step++) {
        const coinZ = zBase + step * 2.2;
        const tier = (Math.abs(step) % 2 === 0) ? 'white' : 'red';
        this.spawnChip(chunk, lane, 0.45, coinZ, tier, false);
      }
    } 
    else if (patternType === 2) {
      // 3. Full Blockers (Dodging lanes)
      const blockedLane1 = Math.floor(Math.random() * 3);
      const obs1 = this.obstacleFactory.createFullObstacle(this.lanes[blockedLane1], zBase - 5);
      this.scene.add(obs1.mesh);
      chunk.obstacles.push(obs1);
      this.obstacles.push(obs1);

      // Maybe block a second lane further down
      const otherLanes = [0, 1, 2].filter(l => l !== blockedLane1);
      const blockedLane2 = otherLanes[Math.floor(Math.random() * otherLanes.length)];
      const obs2 = this.obstacleFactory.createLowObstacle(this.lanes[blockedLane2], zBase + 8);
      this.scene.add(obs2.mesh);
      chunk.obstacles.push(obs2);
      this.obstacles.push(obs2);
    } 
    else if (patternType === 3) {
      // 4. GUN TOKEN runway (Targeting the monkey!)
      const gunLane = this.lanes[Math.floor(Math.random() * 3)];
      const gun = this.pickupFactory.createGunToken(gunLane, 1.2, zBase);
      this.scene.add(gun.mesh);
      chunk.pickups.push(gun);
      this.pickups.push(gun);

      // Chips leading to it
      for (let step = -3; step <= 3; step++) {
        if (step === 0) continue;
        const tier = getRandomChipTier(false, false);
        this.spawnChip(chunk, gunLane, 0.8, zBase + step * 2.5, tier, false);
      }
    } 
    else if (patternType === 4) {
      // 5. FLY TOKEN with airborne coin skyway!
      const flyLane = this.lanes[Math.floor(Math.random() * 3)];
      const flyToken = this.pickupFactory.createFlyToken(flyLane, 1.2, zBase + 10);
      this.scene.add(flyToken.mesh);
      chunk.pickups.push(flyToken);
      this.pickups.push(flyToken);

      // High airborne chips (Y = 5.0 - Aligned with player flight height)
      for (let step = -4; step <= 0; step++) {
        const isApex = (step === -2);
        const tier = getRandomChipTier(isApex, true);
        this.spawnChip(chunk, flyLane, 5.0, zBase + step * 4, tier, true);
      }
    }

    // Add extra chips in free lanes
    if (Math.random() < 0.5) {
      const freeLane = this.lanes[Math.floor(Math.random() * 3)];
      for (let step = -2; step <= 2; step++) {
        const tier = getRandomChipTier(false, false);
        this.spawnChip(chunk, freeLane, 0.8, zBase + step * 3, tier, false);
      }
    }

    // In 1v1 mode, spawn extra tactical combat items for player rivalry
    if (this.is1v1Mode) {
      const extraLane = this.lanes[Math.floor(Math.random() * 3)];
      const token = this.spawnRandomSpecialToken(extraLane, zBase, false, 1.2);
      this.scene.add(token.mesh);
      chunk.pickups.push(token);
      this.pickups.push(token);
    }
  }

  // ADVANCED LEVELS (2 - 6): Progressive density, guaranteed safe 2/3 blocker combinations & tempting tokens
  populateAdvancedLevelContent(chunk) {
    const zBase = chunk.zCenter;
    const block2Chance = this.levelConfig?.block2LanesChance || 0.45;
    const temptChance = this.levelConfig?.temptingTokenChance || 0.5;

    // Two hazard zones per 40m chunk for dense, rhythmic obstacle pacing
    const zones = [zBase - 10, zBase + 10];

    zones.forEach(zoneZ => {
      const isBlock2 = Math.random() < block2Chance;

      if (isBlock2) {
        // --- 2 OUT OF 3 LANES BLOCKED / 3-OBSTACLE CHOKEPOINT (GUARANTEED PASSABLE ESCAPE ROUTE) ---
        // 1. Choose which lane is guaranteed passable
        const safeLaneIdx = Math.floor(Math.random() * 3);
        const blockedLaneIndices = [0, 1, 2].filter(l => l !== safeLaneIdx);
        const safeX = this.lanes[safeLaneIdx];
        const safeMode = Math.random();

        // 2. Block the other 2 lanes with columns (full blockers)
        // When the safe lane has a jump log or slide arch (3 obstacles scenario), the 2 blocked lanes are full columns!
        blockedLaneIndices.forEach((laneIdx) => {
          const laneX = this.lanes[laneIdx];
          const obsType = safeMode >= 0.40 ? 'full' : (Math.random() < 0.75 ? 'full' : (Math.random() < 0.5 ? 'low' : 'high'));
          let obs;
          if (obsType === 'full') {
            obs = this.obstacleFactory.createFullObstacle(laneX, zoneZ);
          } else if (obsType === 'low') {
            obs = this.obstacleFactory.createLowObstacle(laneX, zoneZ);
          } else {
            obs = this.obstacleFactory.createHighObstacle(laneX, zoneZ);
          }
          this.scene.add(obs.mesh);
          chunk.obstacles.push(obs);
          this.obstacles.push(obs);
        });

        // 3. Guaranteed Passable route in safeLaneIdx:
        if (safeMode < 0.40) {
          // A: Completely open clear lane with chips
          for (let step = -2; step <= 2; step++) {
            const tier = getRandomChipTier(false, false);
            this.spawnChip(chunk, safeX, 0.8, zoneZ + step * 2.4, tier, false);
          }
        } else if (safeMode < 0.70) {
          // B: Low log (Must Jump! Solvable!) with chip arc
          const lowObs = this.obstacleFactory.createLowObstacle(safeX, zoneZ);
          this.scene.add(lowObs.mesh);
          chunk.obstacles.push(lowObs);
          this.obstacles.push(lowObs);

          for (let step = -2; step <= 2; step++) {
            const coinZ = zoneZ + step * 2.4;
            const coinY = 0.8 + (1 - Math.abs(step) * 0.4) * 1.5;
            const isApex = (step === 0);
            const tier = getRandomChipTier(isApex, false);
            this.spawnChip(chunk, safeX, coinY, coinZ, tier, false);
          }
        } else {
          // C: High stone arch (Must Slide! Solvable!) with slide chips
          const highObs = this.obstacleFactory.createHighObstacle(safeX, zoneZ);
          this.scene.add(highObs.mesh);
          chunk.obstacles.push(highObs);
          this.obstacles.push(highObs);

          for (let step = -2; step <= 2; step++) {
            const tier = (Math.abs(step) % 2 === 0) ? 'white' : 'red';
            this.spawnChip(chunk, safeX, 0.45, zoneZ + step * 2.2, tier, false);
          }
        }

        // 4. FAIR SPECIAL ABILITY TOKEN PLACEMENT (NEVER REQUIRES TWO MOVEMENTS)
        // Rule: Distance |tokenLane - safeLane| <= 1 guaranteed!
        // The special ability may ONLY appear in:
        //   Option A: The passable route itself (safeLaneIdx, Distance = 0)
        //   Option B: The immediate neighbor close to the passable route (neighborIdx, Distance = 1)
        // It NEVER appears 2 lanes away (|lane - safeLane| === 2).
        if (Math.random() < temptChance) {
          // Find adjacent neighbors strictly 1 movement away
          const adjacentNeighbors = blockedLaneIndices.filter(l => Math.abs(l - safeLaneIdx) === 1);

          // 50% chance in passable route itself, 50% chance in adjacent neighbor
          const placeInPassableRoute = (Math.random() < 0.5) || (adjacentNeighbors.length === 0);

          if (placeInPassableRoute) {
            // Placement in the passable route itself (Distance = 0 movements)
            const tokenX = safeX;
            const tokenZ = zoneZ + 3.2; // 3.2m in front so player grabs ability right before the obstacle
            const token = this.spawnRandomSpecialToken(tokenX, tokenZ, false, 1.2);
            this.scene.add(token.mesh);
            chunk.pickups.push(token);
            this.pickups.push(token);
          } else {
            // Placement in the immediate neighbor close to the passable route (Distance = 1 movement)
            const neighborLaneIdx = adjacentNeighbors[Math.floor(Math.random() * adjacentNeighbors.length)];
            const neighborX = this.lanes[neighborLaneIdx];
            const tokenZ = zoneZ + 3.4; // 3.4m in front of column with tempting danger beacon
            const token = this.spawnRandomSpecialToken(neighborX, tokenZ, true, 1.2);
            this.scene.add(token.mesh);
            chunk.pickups.push(token);
            this.pickups.push(token);
          }
        }
      } else {
        // --- 1 LANE BLOCKED / SPECIAL RUNWAY ---
        const singleType = Math.floor(Math.random() * 4);
        const obsLane = Math.floor(Math.random() * 3);
        const laneX = this.lanes[obsLane];

        if (singleType === 0) {
          // Jump Log
          const obs = this.obstacleFactory.createLowObstacle(laneX, zoneZ);
          this.scene.add(obs.mesh);
          chunk.obstacles.push(obs);
          this.obstacles.push(obs);

          for (let step = -2; step <= 2; step++) {
            const isApex = (step === 0);
            const tier = getRandomChipTier(isApex, false);
            this.spawnChip(chunk, laneX, 0.8 + (1 - Math.abs(step) * 0.4) * 1.5, zoneZ + step * 2.4, tier, false);
          }
        } else if (singleType === 1) {
          // Slide Arch
          const obs = this.obstacleFactory.createHighObstacle(laneX, zoneZ);
          this.scene.add(obs.mesh);
          chunk.obstacles.push(obs);
          this.obstacles.push(obs);

          for (let step = -2; step <= 2; step++) {
            const tier = (Math.abs(step) % 2 === 0) ? 'white' : 'red';
            this.spawnChip(chunk, laneX, 0.45, zoneZ + step * 2.2, tier, false);
          }
        } else if (singleType === 2) {
          // Full Totem
          const obs = this.obstacleFactory.createFullObstacle(laneX, zoneZ);
          this.scene.add(obs.mesh);
          chunk.obstacles.push(obs);
          this.obstacles.push(obs);

          // Chips in other lanes
          const otherLane = this.lanes[(obsLane + 1) % 3];
          for (let step = -2; step <= 2; step++) {
            const tier = getRandomChipTier(false, false);
            this.spawnChip(chunk, otherLane, 0.8, zoneZ + step * 2.5, tier, false);
          }
        } else {
          // Special Token Runway
          const token = this.spawnRandomSpecialToken(laneX, zoneZ, false, 1.2);
          this.scene.add(token.mesh);
          chunk.pickups.push(token);
          this.pickups.push(token);

          for (let step = -2; step <= 2; step++) {
            if (step === 0) continue;
            const tier = getRandomChipTier(false, false);
            this.spawnChip(chunk, laneX, 0.8, zoneZ + step * 2.5, tier, false);
          }
        }
      }
    });

    // In 1v1 mode, ensure each chunk has extra combat items for intense action
    if (this.is1v1Mode) {
      const extraLane = this.lanes[Math.floor(Math.random() * 3)];
      const token = this.spawnRandomSpecialToken(extraLane, zBase, false, 1.2);
      this.scene.add(token.mesh);
      chunk.pickups.push(token);
      this.pickups.push(token);
    }
  }

  spawnRandomSpecialToken(laneX, z, isTempting = false, y = 1.2) {
    const roll = Math.random();
    if (roll < 0.30) {
      // Blaster Gun
      return this.pickupFactory.createGunToken(laneX, y, z, isTempting);
    } else if (roll < 0.55) {
      // Heavy Rocket RPG (Crucial for high HP bosses!)
      return this.pickupFactory.createRocketToken(laneX, y, z, isTempting);
    } else if (roll < 0.75) {
      // Thunder Shield
      return this.pickupFactory.createShieldToken(laneX, y, z, isTempting);
    } else if (roll < 0.90) {
      // Chrono Slow-Mo
      return this.pickupFactory.createSlowMoToken(laneX, y, z, isTempting);
    } else {
      // Flight Token
      return this.pickupFactory.createFlyToken(laneX, y, z, isTempting);
    }
  }

  attachPickupToChunk(pickup, z) {
    let targetChunk = this.chunks.find(c => Math.abs(c.zCenter - z) <= this.chunkLength / 2);
    if (!targetChunk) {
      targetChunk = this.chunks[this.chunks.length - 1];
    }
    if (targetChunk) {
      targetChunk.pickups.push(pickup);
    }
    this.pickups.push(pickup);
    this.scene.add(pickup.mesh);
  }

  // AIRBORNE SKYWAY CORRIDOR GENERATOR:
  // Spawns elevated coin ribbons and special aerial features aligned at player flight height (Y = 5.0)
  spawnSkywayCorridor(startZ, levelId = 1, levelConfig = {}, collectedCards = {}) {
    const flightAltitude = 5.0; // Perfectly aligned with player flying altitude
    const corridorLength = 135; // Covers ~6.5s of forward flight at base speed
    const coinStep = 3.6; // Spacing between airborne items
    const totalSteps = Math.floor(corridorLength / coinStep);

    // Map to assign distinct non-overlapping steps for special features
    const specialItems = new Map();

    // 1. A·K·Q·J Card Glyphs (Levels 3 - 6 only, rare)
    if (levelConfig?.aerialCardsEnabled && levelId >= 3) {
      const dropChance = levelConfig.cardDropChance || 0.5;
      if (Math.random() < dropChance) {
        const allLetters = ['A', 'K', 'Q', 'J'];
        const remaining = allLetters.filter(l => !collectedCards[l]);
        const chosenLetter = remaining.length > 0 
          ? remaining[Math.floor(Math.random() * remaining.length)]
          : allLetters[Math.floor(Math.random() * allLetters.length)];
        
        // Place in mid-flight (35% - 60% through corridor)
        const cardStep = Math.floor(totalSteps * (0.35 + Math.random() * 0.25));
        specialItems.set(cardStep, { type: 'card', letter: chosenLetter });
      }
    }

    // 2. Sky-Drop Bomb Placement (Rare / balanced by level)
    const bombChance = levelConfig?.skyBombChance ?? 0.40;
    if (Math.random() < bombChance) {
      const bombStep = Math.floor(totalSteps * (0.60 + Math.random() * 0.20));
      if (!specialItems.has(bombStep)) {
        specialItems.set(bombStep, { type: 'bomb' });
      }
    }

    // 3. Aerial Boost Rings Placement (Level 1 NEVER, Levels 2 - 6 enabled, capped count)
    if (levelConfig?.aerialRingsEnabled && levelId >= 2) {
      const ringCount = Math.min(3, Math.max(1, levelConfig.aerialRingsCount || 2));
      const intervals = ringCount === 1 ? [0.45] : (ringCount === 2 ? [0.25, 0.75] : [0.22, 0.50, 0.78]);
      intervals.forEach(pct => {
        const ringStep = Math.floor(totalSteps * pct);
        if (!specialItems.has(ringStep)) {
          specialItems.set(ringStep, { type: 'ring' });
        }
      });
    }

    // 4. Populate the Skyway Ribbon across lanes along -Z
    let currentLaneIdx = Math.floor(Math.random() * 3);
    for (let step = 3; step < totalSteps; step++) {
      const itemZ = startZ - step * coinStep;
      
      // Gradually wave lanes so the player glides across Left, Center, Right
      if (step % 5 === 0) {
        const shift = Math.random() < 0.5 ? -1 : 1;
        currentLaneIdx = Math.max(0, Math.min(2, currentLaneIdx + shift));
      }
      const laneX = this.lanes[currentLaneIdx];

      if (specialItems.has(step)) {
        const itemInfo = specialItems.get(step);
        if (itemInfo.type === 'card') {
          const card = this.pickupFactory.createCardGlyph(laneX, flightAltitude, itemZ, itemInfo.letter);
          this.attachPickupToChunk(card, itemZ);
        } else if (itemInfo.type === 'bomb') {
          const bomb = this.pickupFactory.createSkyBomb(laneX, flightAltitude, itemZ);
          this.attachPickupToChunk(bomb, itemZ);
        } else if (itemInfo.type === 'ring') {
          const ring = this.pickupFactory.createAerialRing(laneX, flightAltitude, itemZ);
          this.attachPickupToChunk(ring, itemZ);
        }
      } else {
        if (!this.is1v1Mode) {
          // Airborne high-roller chip with gentle altitude undulation for cinematic feel
          const alt = flightAltitude + Math.sin(step * 0.4) * 0.2;
          const isApex = (step % 5 === 0);
          const tier = getRandomChipTier(isApex, true);
          const coin = this.pickupFactory.createChip(laneX, alt, itemZ, tier, true);
          this.attachPickupToChunk(coin, itemZ);
        }
      }
    }
  }

  update(playerPos, player2Pos = null) {
    let trailingZ = playerPos.z;
    if (this.is1v1Mode && player2Pos) {
      trailingZ = Math.max(playerPos.z, player2Pos.z);
    }

    // 1. Check if first chunk is far behind both runners
    const firstChunk = this.chunks[0];
    if (firstChunk && firstChunk.zCenter - this.chunkLength / 2 > trailingZ + 15) {
      // Recycle first chunk to the front
      const lastChunk = this.chunks[this.chunks.length - 1];
      const newZCenter = lastChunk.zCenter - this.chunkLength;

      // Clean old chunk contents
      this.clearChunkContents(firstChunk);

      // Reposition chunk
      firstChunk.zCenter = newZCenter;
      firstChunk.mesh.position.z = newZCenter;

      // Repopulate
      this.populateChunkContent(firstChunk);

      // Rotate array
      this.chunks.shift();
      this.chunks.push(firstChunk);
    }

    // 2. Animate Pickups (Rotate & Bob)
    const time = Date.now() * 0.003;
    for (let i = 0; i < this.pickups.length; i++) {
      const p = this.pickups[i];
      if (!p.collected && p.mesh) {
        if (p.type === 'aerial_ring') {
          // Slow energy ring spin
          p.mesh.rotation.z += 0.02;
        } else {
          p.mesh.rotation.y += 0.04;
        }

        if (p.type === 'coin' || p.type === 'chip') {
          p.mesh.position.y += Math.sin(time + p.mesh.position.z * 0.5) * 0.003;
          if (p.auraMesh) {
            p.auraMesh.rotation.z -= 0.035; // Counter-spinning high-roller aura
          }
        } else if (p.type === 'card_glyph') {
          p.mesh.position.y += Math.sin(time * 2.5 + p.mesh.position.z) * 0.006;
        } else {
          p.mesh.position.y += Math.sin(time * 2 + p.mesh.position.z) * 0.005;
        }
      }
    }

    // 3. Update proximity point lights pool for night illumination near player
    this.updateDynamicLightPoles(playerPos);
  }

  clearChunkContents(chunk) {
    // Remove obstacles
    chunk.obstacles.forEach(obs => {
      this.scene.remove(obs.mesh);
      const idx = this.obstacles.indexOf(obs);
      if (idx !== -1) this.obstacles.splice(idx, 1);
    });
    chunk.obstacles = [];

    // Remove pickups
    chunk.pickups.forEach(p => {
      this.scene.remove(p.mesh);
      const idx = this.pickups.indexOf(p);
      if (idx !== -1) this.pickups.splice(idx, 1);
    });
    chunk.pickups = [];
  }

  reset() {
    // Verify theme consistency with current levelConfig
    if (this.levelConfig) {
      const expectedTheme = this.levelConfig.mapTheme || 'jungle';
      if (expectedTheme !== this.currentTheme) {
        this.currentTheme = expectedTheme;
        if (this.obstacleFactory) {
          this.obstacleFactory.setTheme(this.currentTheme);
        }
        this.rebuildTrack();
        return;
      }
    }

    // Clear all obstacles and pickups
    this.chunks.forEach(chunk => this.clearChunkContents(chunk));

    // Reset chunk positions
    if (this.rearChunk && this.rearChunk.mesh) {
      this.rearChunk.mesh.position.z = this.chunkLength / 2;
    }

    for (let i = 0; i < this.chunks.length; i++) {
      const zCenter = -i * this.chunkLength - this.chunkLength / 2;
      this.chunks[i].zCenter = zCenter;
      this.chunks[i].mesh.position.z = zCenter;

      if (i >= 2) {
        this.populateChunkContent(this.chunks[i]);
      }
    }

    this.updateDynamicLightPoles(new THREE.Vector3(0, 0, 0));
  }
}
