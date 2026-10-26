---
name: add-map
description: Step-by-step workflow for designing, styling, and integrating a new map theme or biome into Grand Theft Animal. Activates when building environments, terrains, road styles, or sky atmospheres.
---

# Workflow: Adding a New Map / Biome to Grand Theft Animal

Follow this checklist whenever adding a new environment theme (e.g. Volcano, Glacier, Neon City, Savannah) to ensure complete visual cohesion across terrain, obstacles, and skies.

---

## 1. Files to Modify

| File | Change Required |
|---|---|
| `src/world/TrackManager.js` | Add theme materials, prop spawner functions, and chunk builder branches. |
| `src/world/Obstacles.js` | Add theme materials and obstacle styling in `ObstacleFactory`. |
| `src/config/skyPresets.js` | Add atmospheric sky colors, sun direction, and fog distances. |
| `src/config/levelsConfig.js` | Assign `mapTheme` and `skyPreset` in the target level config. |

---

## 2. Step-by-Step Procedure

### Step 1: Add Theme Materials in `src/world/TrackManager.js`
In `initTrackAssets()`:
- Define road paver material (`this.[theme]RoadMat`).
- Define lower side ground material (`this.[theme]GroundMat`).
- Define materials for props (foliage, rock, metal, crystals).

### Step 2: Implement Biome Prop Spawners in `src/world/TrackManager.js`
Create procedural prop spawner functions (e.g., `addThemeFlora(group, side)`).
- Ensure prop Y coordinates reference `this.sideGroundY` (typically `-0.90`).
- Add appropriate shadow properties (`castShadow = true`, `receiveShadow = true`).

### Step 3: Wire into Chunk Generation in `src/world/TrackManager.js`
In `createChunkMesh(chunkIndex)`:
```javascript
if (this.currentTheme === 'YOUR_THEME') {
  roadMesh.material = this.[theme]RoadMat;
  leftGroundMesh.material = this.[theme]GroundMat;
  rightGroundMesh.material = this.[theme]GroundMat;

  // Add roadside props
  this.addThemeFlora(chunkGroup, -1);
  this.addThemeFlora(chunkGroup, 1);
}
```

### Step 4: Adapt Obstacle Styles in `src/world/Obstacles.js`
In `ObstacleFactory`:
1. In `initMaterials()`, create themed materials (e.g., dried wood, obsidian, ice).
2. Inside `createLowObstacle()`, `createHighObstacle()`, and `createRoadblock()`, select the appropriate material when `this.theme === 'YOUR_THEME'`.

### Step 5: Configure Atmosphere in `src/config/skyPresets.js`
Add a dedicated preset to `SKY_PRESETS`:
```javascript
YOUR_PRESET_KEY: {
  name: "Atmosphere Name",
  topColor: 0x...,
  horizonColor: 0x...,
  sunColor: 0x...,
  sunIntensity: 1.2,
  sunPos: [x, y, z],
  hemiSkyColor: 0x...,
  hemiGroundColor: 0x...,
  hemiIntensity: 0.7,
  fogNear: 25,
  fogFar: 140,
  isNight: false // Set true if dark stage with glowing street lampposts
}
```

### Step 6: Link to Level Config in `src/config/levelsConfig.js`
Set `mapTheme: 'YOUR_THEME'` and `skyPreset: 'YOUR_PRESET_KEY'`.

---

## 3. Verification Checklist

- [ ] Verify that switching to the stage properly triggers `rebuildTrack()` with the new theme.
- [ ] Confirm road dividers and curbs maintain crisp contrast and lane readability.
- [ ] Ensure roadside props do not clip into the running lanes.
- [ ] Verify that obstacles blend naturally into the new theme.
