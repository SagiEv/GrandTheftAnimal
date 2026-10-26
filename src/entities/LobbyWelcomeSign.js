import * as THREE from 'three';

/**
 * LobbyWelcomeSign
 * A 3D procedural wooden Safari Park entrance billboard featuring high-resolution
 * RTL Hebrew typography, authentic timber carpentry, roof canopy, and glowing lanterns.
 * Designed to frame the right side of the main lobby screen in Grand Theft Animal.
 */
export class LobbyWelcomeSign {
  /**
   * @param {THREE.Scene} scene
   * @param {Object} [options]
   */
  constructor(scene, options = {}) {
    this.scene = scene;
    this.time = 0;

    this.group = new THREE.Group();
    this.group.name = 'LobbyWelcomeSign';

    // Positioned on the right roadside in front of the trees, angled inward to face camera
    // Camera is at (0.5, 1.45, 3.3) looking towards (-0.15, 1.15, 0)
    const posX = options.x ?? 1.88;
    const posY = options.y ?? 0.0;
    const posZ = options.z ?? 0.95;
    const rotY = options.rotY ?? -0.52; // angled inward facing camera
    const scale = options.scale ?? 0.47;

    this.group.position.set(posX, posY, posZ);
    this.group.rotation.y = rotY;
    this.group.scale.setScalar(scale);

    this.postSpacing = 1.25; // Distance from center to left/right posts
    this.lanternLights = [];
    this.lanternGroups = [];
    this.signPlaqueGroup = new THREE.Group();

    this.materialsToDispose = [];
    this.geometriesToDispose = [];
    this.texturesToDispose = [];

    this.buildSignStructure();
    this.buildSignboardFace();
    this.buildLanterns();

    this.scene.add(this.group);

    // Initial state: visible
    this.show();
  }

  /**
   * Track geometries and materials for clean memory disposal
   */
  track(resource) {
    if (!resource) return resource;
    if (resource.isGeometry || resource.isBufferGeometry) {
      this.geometriesToDispose.push(resource);
    } else if (resource.isMaterial) {
      this.materialsToDispose.push(resource);
    } else if (resource.isTexture) {
      this.texturesToDispose.push(resource);
    }
    return resource;
  }

  /**
   * Build the 3D timber post frame, stone bases, awning roof, and metal hardware
   */
  buildSignStructure() {
    // Shared materials
    const timberMat = this.track(new THREE.MeshStandardMaterial({
      color: 0x3d2414, // Dark tropical mahogany / teak
      roughness: 0.82,
      metalness: 0.08,
    }));

    const darkTimberMat = this.track(new THREE.MeshStandardMaterial({
      color: 0x24150c,
      roughness: 0.9,
      metalness: 0.05,
    }));

    const stoneBaseMat = this.track(new THREE.MeshStandardMaterial({
      color: 0x2b332b, // Weathered stone / slate
      roughness: 0.92,
      metalness: 0.05,
    }));

    const ironHardwareMat = this.track(new THREE.MeshStandardMaterial({
      color: 0x1f2421, // Forged dark iron brackets & bolts
      roughness: 0.5,
      metalness: 0.85,
    }));

    const goldAccentMat = this.track(new THREE.MeshStandardMaterial({
      color: 0xf59e0b, // Safari gold trim
      roughness: 0.35,
      metalness: 0.8,
    }));

    const postSpacing = this.postSpacing;
    const postHeight = 3.80; // Tall stately timber posts elevating sign
    const postRadius = 0.095;

    // 1. Two Main Vertical Timber Log Posts
    [-postSpacing, postSpacing].forEach((xPos) => {
      // Stone Pedestal at base
      const stoneGeo = this.track(new THREE.CylinderGeometry(0.24, 0.28, 0.44, 8));
      const stoneMesh = new THREE.Mesh(stoneGeo, stoneBaseMat);
      stoneMesh.position.set(xPos, 0.22, 0);
      stoneMesh.castShadow = true;
      stoneMesh.receiveShadow = true;
      this.group.add(stoneMesh);

      // Main Log Pillar
      const postGeo = this.track(new THREE.CylinderGeometry(postRadius * 0.92, postRadius, postHeight, 16));
      const postMesh = new THREE.Mesh(postGeo, timberMat);
      postMesh.position.set(xPos, postHeight / 2, 0);
      postMesh.castShadow = true;
      postMesh.receiveShadow = true;
      this.group.add(postMesh);

      // Iron Straps / Bands around post
      [0.60, 1.95, 3.40].forEach((bandY) => {
        const bandGeo = this.track(new THREE.CylinderGeometry(postRadius * 1.05, postRadius * 1.05, 0.06, 16));
        const bandMesh = new THREE.Mesh(bandGeo, ironHardwareMat);
        bandMesh.position.set(xPos, bandY, 0);
        this.group.add(bandMesh);

        // Small bolt rivets
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 2) {
          const rivetGeo = this.track(new THREE.SphereGeometry(0.018, 6, 6));
          const rivetMesh = new THREE.Mesh(rivetGeo, ironHardwareMat);
          rivetMesh.position.set(
            xPos + Math.cos(a) * (postRadius * 1.06),
            bandY,
            Math.sin(a) * (postRadius * 1.06)
          );
          this.group.add(rivetMesh);
        }
      });
    });

    // 2. Horizontal Support Timber Beams
    const beamWidth = postSpacing * 2 + 0.35;

    // Top Header Beam (elevated to y = 3.48)
    const topBeamGeo = this.track(new THREE.BoxGeometry(beamWidth, 0.15, 0.15));
    const topBeam = new THREE.Mesh(topBeamGeo, timberMat);
    topBeam.position.set(0, 3.48, 0);
    topBeam.castShadow = true;
    this.group.add(topBeam);

    // Bottom Base Beam (elevated to y = 1.55 so tall timber stilts show underneath)
    const bottomBeamGeo = this.track(new THREE.BoxGeometry(beamWidth, 0.13, 0.13));
    const bottomBeam = new THREE.Mesh(bottomBeamGeo, timberMat);
    bottomBeam.position.set(0, 1.55, 0);
    bottomBeam.castShadow = true;
    this.group.add(bottomBeam);

    // Decorative Beam End Caps with gold ring
    [-beamWidth / 2, beamWidth / 2].forEach((xPos) => {
      const capGeo = this.track(new THREE.BoxGeometry(0.05, 0.17, 0.17));
      const capMesh = new THREE.Mesh(capGeo, darkTimberMat);
      capMesh.position.set(xPos, 3.48, 0);
      this.group.add(capMesh);

      const ringGeo = this.track(new THREE.TorusGeometry(0.085, 0.015, 8, 16));
      const ringMesh = new THREE.Mesh(ringGeo, goldAccentMat);
      ringMesh.rotation.y = Math.PI / 2;
      ringMesh.position.set(xPos + (xPos > 0 ? 0.03 : -0.03), 3.48, 0);
      this.group.add(ringMesh);
    });

    // 3. Safari Park Wooden Awning / Roof Canopy
    const roofWidth = beamWidth + 0.32;
    const roofSlopeLGeo = this.track(new THREE.BoxGeometry(roofWidth, 0.05, 0.34));
    const roofSlopeRGeo = this.track(new THREE.BoxGeometry(roofWidth, 0.05, 0.34));

    const roofL = new THREE.Mesh(roofSlopeLGeo, darkTimberMat);
    roofL.position.set(0, 3.65, -0.10);
    roofL.rotation.x = -0.32;
    roofL.castShadow = true;
    this.group.add(roofL);

    const roofR = new THREE.Mesh(roofSlopeRGeo, darkTimberMat);
    roofR.position.set(0, 3.65, 0.10);
    roofR.rotation.x = 0.32;
    roofR.castShadow = true;
    this.group.add(roofR);

    // Ridge crest beam along the apex
    const ridgeGeo = this.track(new THREE.BoxGeometry(roofWidth + 0.05, 0.07, 0.08));
    const ridgeMesh = new THREE.Mesh(ridgeGeo, timberMat);
    ridgeMesh.position.set(0, 3.71, 0);
    ridgeMesh.castShadow = true;
    this.group.add(ridgeMesh);

    // Gold Safari Finial / Emblem Crest at apex center
    const crestGeo = this.track(new THREE.CylinderGeometry(0.12, 0.14, 0.04, 16));
    const crestMesh = new THREE.Mesh(crestGeo, goldAccentMat);
    crestMesh.rotation.x = Math.PI / 2;
    crestMesh.position.set(0, 3.86, 0);
    this.group.add(crestMesh);

    // 4. Diagonal Corner Support Brackets (Timber Trusses)
    [-postSpacing, postSpacing].forEach((xPos) => {
      const dir = xPos > 0 ? -1 : 1;
      const bracketGeo = this.track(new THREE.BoxGeometry(0.08, 0.38, 0.08));
      const bracket = new THREE.Mesh(bracketGeo, timberMat);
      bracket.position.set(xPos + dir * 0.18, 3.30, 0);
      bracket.rotation.z = dir * (Math.PI / 4);
      bracket.castShadow = true;
      this.group.add(bracket);
    });

    // 5. Hanging Chains suspending the signboard from the top beam
    [-postSpacing * 0.65, postSpacing * 0.65].forEach((xPos) => {
      const chainGeo = this.track(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 8));
      const chain = new THREE.Mesh(chainGeo, ironHardwareMat);
      chain.position.set(xPos, 3.39, 0);
      this.group.add(chain);

      const eyeletGeo = this.track(new THREE.TorusGeometry(0.04, 0.012, 8, 16));
      const eyelet = new THREE.Mesh(eyeletGeo, ironHardwareMat);
      eyelet.position.set(xPos, 3.48, 0);
      this.group.add(eyelet);
    });
  }

  /**
   * Generates the high-resolution CanvasTexture with Hebrew typography
   * and mounts it onto the beveled 3D signboard plaque.
   */
  buildSignboardFace() {
    const boardWidth = 2.30;
    const boardHeight = 1.72; // Taller stately signboard
    const boardDepth = 0.09;

    // Plaque group for gentle micro-sway animation (elevated to y = 2.52)
    this.signPlaqueGroup.position.set(0, 2.52, 0);

    // Plaque Backing & Frame
    const backingGeo = this.track(new THREE.BoxGeometry(boardWidth, boardHeight, boardDepth));
    const backingMat = this.track(new THREE.MeshStandardMaterial({
      color: 0x1e1208, // Deep dark teak backing
      roughness: 0.85,
      metalness: 0.1,
    }));
    const backingMesh = new THREE.Mesh(backingGeo, backingMat);
    backingMesh.castShadow = true;
    backingMesh.receiveShadow = true;
    this.signPlaqueGroup.add(backingMesh);

    // Decorative Gold Bevel Frame Rim
    const frameRimGeo = this.track(new THREE.BoxGeometry(boardWidth + 0.04, boardHeight + 0.04, boardDepth * 0.5));
    const frameRimMat = this.track(new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.4,
      metalness: 0.75,
    }));
    const frameRim = new THREE.Mesh(frameRimGeo, frameRimMat);
    frameRim.position.z = -0.01;
    this.signPlaqueGroup.add(frameRim);

    // Corner Ornaments / Rivets
    const cornerOffsets = [
      [-boardWidth / 2 + 0.09, boardHeight / 2 - 0.09],
      [boardWidth / 2 - 0.09, boardHeight / 2 - 0.09],
      [-boardWidth / 2 + 0.09, -boardHeight / 2 + 0.09],
      [boardWidth / 2 - 0.09, -boardHeight / 2 + 0.09],
    ];
    cornerOffsets.forEach(([cx, cy]) => {
      const rivetGeo = this.track(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12));
      const rivet = new THREE.Mesh(rivetGeo, frameRimMat);
      rivet.rotation.x = Math.PI / 2;
      rivet.position.set(cx, cy, boardDepth / 2 + 0.012);
      this.signPlaqueGroup.add(rivet);
    });

    // Create High-Res Canvas Texture for Front Face (matching taller aspect ratio)
    this.canvasTexture = this.generateHebrewCanvasTexture();

    const faceGeo = this.track(new THREE.PlaneGeometry(boardWidth - 0.05, boardHeight - 0.05));
    const faceMat = this.track(new THREE.MeshStandardMaterial({
      map: this.canvasTexture,
      roughness: 0.42,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }));

    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.position.set(0, 0, boardDepth / 2 + 0.006);
    faceMesh.receiveShadow = true;
    this.signPlaqueGroup.add(faceMesh);

    this.group.add(this.signPlaqueGroup);
  }

  /**
   * Generates a crisp 2048x1440 2D canvas with RTL Hebrew typography,
   * safari crest, gold-leaf borders, and high contrast styling.
   * @returns {THREE.CanvasTexture}
   */
  generateHebrewCanvasTexture() {
    const w = 2048;
    const h = 1440; // Taller canvas to match stately proportions
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    // 1. Background: Rich dark jungle wood gradient with subtle vignette
    const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 90, w / 2, h / 2, w * 0.72);
    bgGrad.addColorStop(0, '#1a3324'); // Dark lush safari emerald-black center
    bgGrad.addColorStop(0.55, '#0e2017');
    bgGrad.addColorStop(1, '#050d09');    // Very dark rim
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle horizontal wood grain planks
    ctx.fillStyle = 'rgba(255, 255, 255, 0.018)';
    for (let y = 0; y < h; y += 14) {
      if (Math.sin(y * 0.15) > 0.3) {
        ctx.fillRect(0, y, w, 6);
      }
    }

    // 2. Ornate Double Golden Border Frame
    ctx.strokeStyle = '#f59e0b'; // Amber Gold
    ctx.lineWidth = 14;
    ctx.strokeRect(48, 48, w - 96, h - 96);

    // Thin inner gold border
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
    ctx.lineWidth = 4;
    ctx.strokeRect(70, 70, w - 140, h - 140);

    // Ornate Corner Brackets / Flourishes
    const cornerSize = 75;
    const drawCornerFlourish = (x, y, dx, dy) => {
      ctx.beginPath();
      ctx.moveTo(x, y + dy * cornerSize);
      ctx.lineTo(x, y);
      ctx.lineTo(x + dx * cornerSize, y);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 6;
      ctx.stroke();

      // Corner gold dot
      ctx.beginPath();
      ctx.arc(x + dx * 28, y + dy * 28, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
    };

    drawCornerFlourish(86, 86, 1, 1);
    drawCornerFlourish(w - 86, 86, -1, 1);
    drawCornerFlourish(86, h - 86, 1, -1);
    drawCornerFlourish(w - 86, h - 86, -1, -1);

    // 3. Top Safari Badge & Header Icon
    const badgeY = 165;

    // Golden Safari Banner Pill
    const pillW = 440;
    const pillH = 62;
    const pillX = (w - pillW) / 2;
    const pillRadius = 31;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(pillX, badgeY - pillH / 2, pillW, pillH, pillRadius);
    ctx.fillStyle = 'rgba(10, 30, 20, 0.92)';
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Top Tag Text: "★ SAFARI RAMAT GAN ★"
    ctx.fillStyle = '#fef08a';
    ctx.font = '800 28px "Outfit", "Rubik", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(245, 158, 11, 0.8)';
    ctx.shadowBlur = 10;
    ctx.fillText('🦁  SAFARI RAMAT GAN  🐾', w / 2, badgeY + 1);
    ctx.restore();

    // 4. Headline (Line 1): "ברוכים הבאים לספארי רמת גן"
    const titleY = 370;
    const titleText = 'ברוכים הבאים לספארי רמת גן';

    ctx.save();
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 92px "Rubik", "Outfit", "Segoe UI", sans-serif';

    // Deep 3D Drop Shadow
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 8;

    // Dark outline for maximum contrast
    ctx.strokeStyle = '#020603';
    ctx.lineWidth = 16;
    ctx.strokeText(titleText, w / 2, titleY);

    // Vibrant Gold Gradient Fill
    const titleGrad = ctx.createLinearGradient(0, titleY - 55, 0, titleY + 55);
    titleGrad.addColorStop(0, '#fffbeb');   // Shimmering white-gold peak
    titleGrad.addColorStop(0.35, '#fde68a');
    titleGrad.addColorStop(0.7, '#f59e0b');  // Deep safari amber
    titleGrad.addColorStop(1, '#d97706');

    ctx.fillStyle = titleGrad;
    ctx.fillText(titleText, w / 2, titleY);
    ctx.restore();

    // 5. Elegant Ornamental Divider with poker & safari accents
    const dividerY = 530;
    ctx.save();
    const dividerGrad = ctx.createLinearGradient(w / 2 - 380, dividerY, w / 2 + 380, dividerY);
    dividerGrad.addColorStop(0, 'rgba(245, 158, 11, 0)');
    dividerGrad.addColorStop(0.25, 'rgba(245, 158, 11, 0.8)');
    dividerGrad.addColorStop(0.5, 'rgba(254, 240, 138, 1)');
    dividerGrad.addColorStop(0.75, 'rgba(245, 158, 11, 0.8)');
    dividerGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');

    ctx.strokeStyle = dividerGrad;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 440, dividerY);
    ctx.lineTo(w / 2 - 60, dividerY);
    ctx.moveTo(w / 2 + 60, dividerY);
    ctx.lineTo(w / 2 + 440, dividerY);
    ctx.stroke();

    // Center Poker Diamond / Safari Star
    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 40px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 14;
    ctx.fillText('♦ ♠ ♣', w / 2, dividerY);
    ctx.restore();

    // 6. Subtitle / Mission Text (Line 2):
    // "עזרו לג'ורג' לגנוב חיות / כדי לשמור על השם שלו בשולחן הפוקר"
    // Formatted in 2 clean, centered lines with spacious vertical breathing room
    const subLine1 = "עזרו לג'ורג' לגנוב חיות";
    const subLine2 = "כדי לשמור על השם שלו בשולחן הפוקר";
    const line1Y = 710;
    const line2Y = 850;

    ctx.save();
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 74px "Rubik", "Outfit", "Segoe UI", sans-serif';

    // Dark outline & 3D shadow for crisp readability
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 6;
    ctx.strokeStyle = '#05110a';
    ctx.lineWidth = 14;

    // Line 1: "עזרו לג'ורג' לגנוב חיות"
    ctx.strokeText(subLine1, w / 2, line1Y);
    ctx.fillStyle = '#fffbeb'; // Bright warm ivory
    ctx.fillText(subLine1, w / 2, line1Y);

    // Line 2: "כדי לשמור על השם שלו בשולחן הפוקר"
    ctx.font = '700 70px "Rubik", "Outfit", "Segoe UI", sans-serif';
    ctx.strokeText(subLine2, w / 2, line2Y);
    ctx.fillStyle = '#fde68a'; // Warm soft gold
    ctx.fillText(subLine2, w / 2, line2Y);
    ctx.restore();

    // 7. Decorative Wildlife Trophy Icon Row
    const animalRowY = 1040;
    ctx.save();
    ctx.font = '54px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 12;
    ctx.fillText('🌴   🦁   🐒   🦘   🦍   🐺   🦒   🌴', w / 2, animalRowY);
    ctx.restore();

    // 8. Bottom Decorative Footnote Bar
    const footY = 1280;
    ctx.save();
    ctx.fillStyle = 'rgba(245, 158, 11, 0.55)';
    ctx.font = '700 32px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GRAND THEFT ANIMAL  •  HIGH ROLLER WILDLIFE SANCTUARY', w / 2, footY);
    ctx.restore();

    // Create Three.js Texture with optimal sampling
    const texture = this.track(new THREE.CanvasTexture(canvas));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;

    return texture;
  }

  /**
   * Build two warm hanging brass safari lanterns with glowing filament & dynamic PointLights
   */
  buildLanterns() {
    const postSpacing = this.postSpacing;

    [-postSpacing, postSpacing].forEach((xPos, idx) => {
      const lanternGroup = new THREE.Group();
      lanternGroup.name = `SafariLantern_${idx}`;

      const dir = xPos > 0 ? 1 : -1;
      const bracketX = xPos + dir * 0.28;
      const bracketY = 2.95; // Mounted at upper portion of tall pillars

      // Iron Bracket arm extending outwards from post
      const armGeo = this.track(new THREE.CylinderGeometry(0.018, 0.018, 0.32, 8));
      const armMat = this.track(new THREE.MeshStandardMaterial({
        color: 0x1f2421,
        roughness: 0.6,
        metalness: 0.8,
      }));
      const armMesh = new THREE.Mesh(armGeo, armMat);
      armMesh.rotation.z = Math.PI / 2;
      armMesh.position.set(xPos + dir * 0.14, bracketY, 0);
      this.group.add(armMesh);

      // Hanging hook
      const hookGeo = this.track(new THREE.TorusGeometry(0.035, 0.01, 8, 16, Math.PI));
      const hookMesh = new THREE.Mesh(hookGeo, armMat);
      hookMesh.rotation.z = Math.PI;
      hookMesh.position.set(bracketX, bracketY - 0.03, 0);
      this.group.add(hookMesh);

      // Lantern Body Container (hung from bracket for swing animation)
      lanternGroup.position.set(bracketX, bracketY - 0.06, 0);

      // Lantern Top Cap / Hood
      const hoodGeo = this.track(new THREE.ConeGeometry(0.09, 0.08, 8));
      const brassMat = this.track(new THREE.MeshStandardMaterial({
        color: 0xb45309, // Antique bronze/brass
        roughness: 0.45,
        metalness: 0.75,
      }));
      const hoodMesh = new THREE.Mesh(hoodGeo, brassMat);
      hoodMesh.position.set(0, -0.04, 0);
      lanternGroup.add(hoodMesh);

      // Glass Enclosure
      const glassGeo = this.track(new THREE.CylinderGeometry(0.065, 0.055, 0.14, 8));
      const glassMat = this.track(new THREE.MeshStandardMaterial({
        color: 0xffedd5,
        transparent: true,
        opacity: 0.55,
        roughness: 0.15,
        metalness: 0.1,
      }));
      const glassMesh = new THREE.Mesh(glassGeo, glassMat);
      glassMesh.position.set(0, -0.13, 0);
      lanternGroup.add(glassMesh);

      // Glowing Ember Filament Inside
      const flameGeo = this.track(new THREE.SphereGeometry(0.028, 8, 8));
      const flameMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xffd060,
      }));
      const flameMesh = new THREE.Mesh(flameGeo, flameMat);
      flameMesh.position.set(0, -0.13, 0);
      lanternGroup.add(flameMesh);

      // Lantern Bottom Base
      const baseGeo = this.track(new THREE.CylinderGeometry(0.075, 0.085, 0.03, 8));
      const baseMesh = new THREE.Mesh(baseGeo, brassMat);
      baseMesh.position.set(0, -0.21, 0);
      lanternGroup.add(baseMesh);

      // Warm Amber Point Light casting onto the sign face and posts
      const light = new THREE.PointLight(0xffaa40, 1.8, 5.0, 1.2);
      light.position.set(bracketX, bracketY - 0.19, 0.12);
      this.group.add(light);
      this.lanternLights.push(light);

      this.group.add(lanternGroup);
      this.lanternGroups.push(lanternGroup);
    });
  }

  /**
   * Display the sign and activate its ambient illumination (Lobby screen)
   */
  show() {
    this.group.visible = true;
    this.lanternLights.forEach((light) => {
      light.intensity = 1.8;
    });
  }

  /**
   * Hide the sign and deactivate illumination completely to preserve lighting
   * budgets during gameplay and other modes.
   */
  hide() {
    this.group.visible = false;
    this.lanternLights.forEach((light) => {
      light.intensity = 0;
    });
  }

  /**
   * Idle animation update loop (subtle wind sway and gentle lantern flicker)
   * @param {number} delta
   */
  update(delta = 0.016) {
    if (!this.group.visible) return;

    this.time += delta;

    // 1. Subtle Harmonic Wind Sway on Sign Plaque
    const swayAngle = Math.sin(this.time * 1.4) * 0.012;
    this.signPlaqueGroup.rotation.z = swayAngle;
    this.signPlaqueGroup.rotation.x = Math.cos(this.time * 1.1) * 0.008;

    // 2. Gentle Lantern Swing
    this.lanternGroups.forEach((lantern, idx) => {
      const phase = idx * 0.8;
      lantern.rotation.z = Math.sin(this.time * 2.1 + phase) * 0.035;
      lantern.rotation.x = Math.cos(this.time * 1.8 + phase) * 0.02;
    });

    // 3. Subtle Safari Lantern Flicker
    const flicker = Math.sin(this.time * 8.5) * 0.12 + Math.cos(this.time * 14.0) * 0.06;
    this.lanternLights.forEach((light) => {
      light.intensity = Math.max(1.2, Math.min(2.2, 1.8 + flicker));
    });
  }

  /**
   * Comprehensive cleanup of all geometries, materials, and textures
   */
  destroy() {
    this.hide();

    if (this.group.parent) {
      this.group.parent.remove(this.group);
    }

    this.geometriesToDispose.forEach((geo) => geo.dispose());
    this.materialsToDispose.forEach((mat) => mat.dispose());
    this.texturesToDispose.forEach((tex) => tex.dispose());

    this.geometriesToDispose = [];
    this.materialsToDispose = [];
    this.texturesToDispose = [];
    this.lanternLights = [];
    this.lanternGroups = [];
  }
}
