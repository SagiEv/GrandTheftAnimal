# 🗺️ How to Add a New Map / Biome — Grand Theft Animal

This guide walks developers through creating and registering a new environment biome (e.g., **Arctic Tundra**, **Volcanic Wasteland**, or **Cyber Neon**) in **Grand Theft Animal**.

---

## 1. Overview of the World Generation System

Maps in Grand Theft Animal are driven by three coordinated systems:
1. **[`TrackManager.js`](../src/world/TrackManager.js)**: Builds infinite road chunks, curbs, side terrain, lighting poles, and biome-specific roadside props.
2. **[`Obstacles.js`](../src/world/Obstacles.js)**: Styles hurdles, barriers, roadblocks, and hazard bands to match the biome aesthetics.
3. **[`skyPresets.js`](../src/config/skyPresets.js)**: Configures sky background gradients, sun direction, lighting colors, and atmospheric fog density.

---

## 2. Anatomy of a Biome

When a level activates, `TrackManager.setLevelConfig()` receives `config.mapTheme` (e.g., `'jungle'`, `'desert'`, or your new theme). If the theme changes, `rebuildTrack()` recycles all 8 active chunks with new meshes, shaders, and roadside flora/props.

A complete theme defines:
- **Road paver colors**: Temple flagstones, asphalt, cracked earth, or crystalline ice.
- **Lane markings**: Carved dark stone inlays, painted lines, or glowing neon strips.
- **Sunken terrain (`sideGroundY = -0.90`)**: Sand dunes, muddy jungle swamps, snowy drifts, or molten rock.
- **Roadside props**: Palm trees, ancient pillars, savanna puddles, dead acacias, street lampposts.

---

## 3. Step-by-Step: Adding an "Arctic" Biome

### Step 1: Create Theme Materials in `TrackManager.js`
Open [`src/world/TrackManager.js`](../src/world/TrackManager.js) and locate `initTrackAssets()`. Add materials for your new theme:

```javascript
// ARCTIC BIOME MATERIALS
this.arcticRoadMat = new THREE.MeshStandardMaterial({
  color: 0x93c5fd, // Glacial blue-tinted compacted ice road
  roughness: 0.35,
  metalness: 0.2
});

this.arcticGroundMat = new THREE.MeshStandardMaterial({
  color: 0xf1f5f9, // Deep soft white snowdrifts
  roughness: 0.95
});

this.icePineTrunkMat = new THREE.MeshStandardMaterial({
  color: 0x334155,
  roughness: 0.85
});

this.icePineNeedlesMat = new THREE.MeshStandardMaterial({
  color: 0x0f766e, // Deep frosty teal needles capped in frost
  roughness: 0.65
});
```

---

### Step 2: Implement Biome Roadside Props
In [`src/world/TrackManager.js`](../src/world/TrackManager.js), create procedural spawner functions for your biome's unique props:

```javascript
addSnowyPine(group, side) {
  const tree = new THREE.Group();
  const px = side * (7.5 + Math.random() * 8.0);
  const pz = (Math.random() - 0.5) * 28.0;
  tree.position.set(px, this.sideGroundY, pz);

  // Trunk
  const trunkGeo = new THREE.CylinderGeometry(0.25, 0.35, 4.0, 8);
  const trunk = new THREE.Mesh(trunkGeo, this.icePineTrunkMat);
  trunk.position.y = 2.0;
  trunk.castShadow = true;
  tree.add(trunk);

  // Tiered Cones (Pine foliage)
  for (let i = 0; i < 3; i++) {
    const coneGeo = new THREE.ConeGeometry(2.0 - i * 0.45, 1.8, 8);
    const cone = new THREE.Mesh(coneGeo, this.icePineNeedlesMat);
    cone.position.y = 2.8 + i * 1.2;
    cone.castShadow = true;
    tree.add(cone);
  }

  group.add(tree);
}
```

---

### Step 3: Branch Chunk Mesh Construction
In `createChunkMesh(chunkIndex)` inside [`src/world/TrackManager.js`](../src/world/TrackManager.js), check `this.currentTheme`:

```javascript
if (this.currentTheme === 'arctic') {
  roadMesh.material = this.arcticRoadMat;
  leftGroundMesh.material = this.arcticGroundMat;
  rightGroundMesh.material = this.arcticGroundMat;

  // Populate roadside props
  this.addSnowyPine(chunkGroup, -1);
  this.addSnowyPine(chunkGroup, 1);
} else if (this.currentTheme === 'desert') {
  // Existing desert props (acacia trees, waterholes, desert boulders)
} else {
  // Existing jungle props (palm trees, ancient pillars, foliage)
}
```

---

### Step 4: Theme-Aware Obstacles in `Obstacles.js`
In [`src/world/Obstacles.js`](../src/world/Obstacles.js), update `ObstacleFactory`:

1. Define arctic materials in `initMaterials()`:
   ```javascript
   this.arcticIceMat = new THREE.MeshStandardMaterial({
     color: 0x7dd3fc,
     roughness: 0.2,
     metalness: 0.3,
     transparent: true,
     opacity: 0.9
   });
   ```
2. Apply material overrides based on `this.theme === 'arctic'` inside `createLowObstacle()`, `createHighObstacle()`, and `createRoadblock()`.

---

### Step 5: Define an Atmospheric Sky Preset
Open [`src/config/skyPresets.js`](../src/config/skyPresets.js) and add the sky and lighting configuration:

```javascript
export const SKY_PRESETS = {
  // ... existing presets ...

  ARCTIC_BLIZZARD: {
    name: "Arctic Blizzard",
    topColor: 0x93c5fd,     // Crisp pale icy blue
    horizonColor: 0xe2e8f0, // White frosted horizon
    sunColor: 0xffffff,
    sunIntensity: 1.4,
    sunPos: [20, 60, -30],
    hemiSkyColor: 0xdbeafe,
    hemiGroundColor: 0x94a3b8,
    hemiIntensity: 0.8,
    fogNear: 25,
    fogFar: 140,
    isNight: false
  }
};
```

---

### Step 6: Hook Up to Level Configuration
Assign your new map theme and sky preset in [`src/config/levelsConfig.js`](../src/config/levelsConfig.js):

```javascript
mapTheme: "arctic",
skyPreset: "ARCTIC_BLIZZARD"
```

---

## 4. Live Atmospheric Tuning with DevSkyPanel

You can test and fine-tune your map's fog density, sun position, and sky colors in real time without refreshing the browser:
1. Start the game (`npm run dev`).
2. Open the browser console and toggle the Dev Sky Panel:
   ```javascript
   window.game.devSkyPanel.toggle();
   ```
3. Use the floating glassmorphic sliders to balance lighting, then copy the generated values directly into `skyPresets.js`!
