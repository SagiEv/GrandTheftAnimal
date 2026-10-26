import * as THREE from 'three';

export class ObstacleFactory {
  constructor() {
    this.theme = 'jungle';
    this.initMaterials();
  }

  setTheme(theme = 'jungle') {
    this.theme = theme;
  }

  initMaterials() {
    // Ancient mossy stone
    this.stoneMat = new THREE.MeshStandardMaterial({
      color: 0x3d4a41,
      roughness: 0.9,
      metalness: 0.1
    });

    // Dark jungle wood / bark
    this.woodMat = new THREE.MeshStandardMaterial({
      color: 0x422006,
      roughness: 0.85,
      metalness: 0.05
    });

    // Moss accent
    this.mossMat = new THREE.MeshStandardMaterial({
      color: 0x15803d,
      roughness: 0.95
    });

    // Glowing ancient runes / warning bands
    this.runeMat = new THREE.MeshBasicMaterial({
      color: 0xef4444
    });

    // DESERT SAVANNA THEME MATERIALS
    // Sun-bleached desert driftwood / dried acacia wood
    this.desertWoodMat = new THREE.MeshStandardMaterial({
      color: 0x8a7761,
      roughness: 0.92,
      metalness: 0.04
    });

    // Terracotta / red desert sandstone
    this.desertStoneMat = new THREE.MeshStandardMaterial({
      color: 0x9c5333,
      roughness: 0.88,
      metalness: 0.05
    });

    // Golden dry sand dust accent (replaces green moss on desert logs)
    this.desertSandAccentMat = new THREE.MeshStandardMaterial({
      color: 0xd9a456,
      roughness: 0.98
    });

    // Radiant amber/sun warning band
    this.desertRuneMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b
    });
  }

  // 1. LOW OBSTACLE (Must Jump Over)
  createLowObstacle(x, z) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const isDesert = this.theme === 'desert';
    const activeWoodMat = isDesert ? this.desertWoodMat : this.woodMat;
    const activeAccentMat = isDesert ? this.desertSandAccentMat : this.mossMat;
    const activeStakeMat = isDesert ? this.desertStoneMat : this.woodMat;

    // Fallen tree trunk / desert log
    const trunkGeo = new THREE.CylinderGeometry(0.38, 0.42, 2.4, 10);
    trunkGeo.rotateZ(Math.PI / 2);
    const trunk = new THREE.Mesh(trunkGeo, activeWoodMat);
    trunk.position.y = 0.38;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    group.add(trunk);

    // Accent patch on top (moss or dry sand drift)
    const mossGeo = new THREE.BoxGeometry(1.8, 0.08, 0.5);
    const moss = new THREE.Mesh(mossGeo, activeAccentMat);
    moss.position.set(0, 0.72, 0);
    group.add(moss);

    // Lateral support stakes / desert rock wedges
    const stakeGeo = new THREE.ConeGeometry(0.15, 0.8, 6);
    const stakeL = new THREE.Mesh(stakeGeo, activeStakeMat);
    stakeL.position.set(-1.1, 0.4, 0.2);
    stakeL.rotation.z = -0.3;
    group.add(stakeL);

    const stakeR = new THREE.Mesh(stakeGeo, activeStakeMat);
    stakeR.position.set(1.1, 0.4, -0.2);
    stakeR.rotation.z = 0.3;
    group.add(stakeR);

    // Bounding Box
    const collider = new THREE.Box3();
    collider.min.set(x - 1.15, 0, z - 0.45);
    collider.max.set(x + 1.15, 0.78, z + 0.45);

    return {
      mesh: group,
      type: 'low', // Jump over
      collider: collider,
      reason: isDesert ? 'You tripped on a desert log obstacle and Neta caught you!' : 'You tripped on a fallen branch obstacle and Neta caught you!'
    };
  }

  // 2. HIGH OBSTACLE (Must Slide Under)
  createHighObstacle(x, z) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const isDesert = this.theme === 'desert';
    const activeStoneMat = isDesert ? this.desertStoneMat : this.stoneMat;
    const activeWoodMat = isDesert ? this.desertWoodMat : this.woodMat;
    const activeRuneMat = isDesert ? this.desertRuneMat : this.runeMat;

    // Two side pillars supporting beam
    const pillarGeo = new THREE.BoxGeometry(0.35, 3.2, 0.35);
    const pillarL = new THREE.Mesh(pillarGeo, activeStoneMat);
    pillarL.position.set(-1.25, 1.6, 0);
    pillarL.castShadow = true;
    group.add(pillarL);

    const pillarR = new THREE.Mesh(pillarGeo, activeStoneMat);
    pillarR.position.set(1.25, 1.6, 0);
    pillarR.castShadow = true;
    group.add(pillarR);

    // Overhead heavy stone beam with spiked hanging arch
    const beamGeo = new THREE.BoxGeometry(2.85, 0.65, 0.65);
    const beam = new THREE.Mesh(beamGeo, activeStoneMat);
    beam.position.set(0, 2.15, 0); // Clearance: 0.85m to 2.45m
    beam.castShadow = true;
    group.add(beam);

    // Hanging vine spikes / dry desert wood spikes
    const spikeGeo = new THREE.ConeGeometry(0.12, 0.6, 6);
    spikeGeo.rotateX(Math.PI);
    for (let i = -3; i <= 3; i++) {
      const spike = new THREE.Mesh(spikeGeo, activeWoodMat);
      spike.position.set(i * 0.35, 1.6, 0);
      group.add(spike);
    }

    // Glowing ancient warning rune
    const runeGeo = new THREE.BoxGeometry(0.8, 0.15, 0.68);
    const rune = new THREE.Mesh(runeGeo, activeRuneMat);
    rune.position.set(0, 2.15, 0);
    group.add(rune);

    // High collider: blocks everything between Y = 0.95 and Y = 2.6
    const collider = new THREE.Box3();
    collider.min.set(x - 1.2, 0.95, z - 0.5);
    collider.max.set(x + 1.2, 2.6, z + 0.5);

    return {
      mesh: group,
      type: 'high', // Slide under
      collider: collider,
      reason: isDesert ? 'You smashed into a low desert arch obstacle and Neta caught you!' : 'You smashed into a low security gate obstacle and Neta caught you!'
    };
  }

  // 3. FULL BLOCKER OBSTACLE (Must Change Lane)
  createFullObstacle(x, z) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const isDesert = this.theme === 'desert';
    const activeStoneMat = isDesert ? this.desertStoneMat : this.stoneMat;
    const activeRuneMat = isDesert ? this.desertRuneMat : this.runeMat;

    // Carved Totem / Sandstone Monolith
    const baseGeo = new THREE.BoxGeometry(1.6, 0.8, 1.2);
    const base = new THREE.Mesh(baseGeo, activeStoneMat);
    base.position.y = 0.4;
    base.castShadow = true;
    group.add(base);

    // Carved Totem / Monolith pillar body
    const totemGeo = new THREE.CylinderGeometry(0.65, 0.75, 2.8, 8);
    const totem = new THREE.Mesh(totemGeo, activeStoneMat);
    totem.position.y = 2.1;
    totem.castShadow = true;
    group.add(totem);

    // Menacing carved eye band / sun glyph
    const eyeBandGeo = new THREE.BoxGeometry(1.1, 0.25, 1.1);
    const eyeBand = new THREE.Mesh(eyeBandGeo, activeRuneMat);
    eyeBand.position.y = 2.6;
    group.add(eyeBand);

    // Full collider: blocks all heights
    const collider = new THREE.Box3();
    collider.min.set(x - 0.9, 0, z - 0.7);
    collider.max.set(x + 0.9, 3.8, z + 0.7);

    return {
      mesh: group,
      type: 'full', // Must dodge lane
      collider: collider,
      reason: isDesert ? 'You crashed into a desert monolith obstacle and Neta caught you!' : 'You crashed into a safari barrier obstacle and Neta caught you!'
    };
  }
}
