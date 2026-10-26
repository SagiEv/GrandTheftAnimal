# 📋 How to Add a New Level — Grand Theft Animal

This guide walks developers through creating and registering a new level (e.g., **Level 7**) in **Grand Theft Animal**.

---

## 1. Overview of Level Architecture

All level parameters in the game are centrally configured in [`src/config/levelsConfig.js`](../src/config/levelsConfig.js). The game engine reads this configuration when starting a stage, loading terrain, spawning obstacles, setting sky presets, and instantiating the target animal boss.

---

## 2. Step-by-Step Guide: Adding Level 7

### Step 1: Open `src/config/levelsConfig.js`
Navigate to [`src/config/levelsConfig.js`](../src/config/levelsConfig.js) and find the `LEVELS_CONFIG` export object.

### Step 2: Add the Level Configuration Entry
Add your new level definition. Below is an example for a volcanic or arctic themed stage:

```javascript
export const LEVELS_CONFIG = {
  // ... existing levels 1 through 6 ...

  7: {
    id: 7,
    badge: "LEVEL 7",
    name: "VOLCANIC INFERNO",
    subtitle: "HUNT THE FIRE RHINO",
    animalKey: "rhino",
    animalName: "INFERNAL RHINO",
    animalIcon: "🦏",
    stars: "☆☆☆",
    maxHp: 600,
    baseSpeed: 25,
    maxSpeed: 37,

    // Obstacle Pacing & Density
    obstacleSpacingMin: 10,
    obstacleSpacingMax: 14,
    block2LanesChance: 0.90, // 90% chance of 2 out of 3 lanes blocked
    temptingTokenChance: 0.80,

    // Aerial Flight Features
    aerialCardsEnabled: true,
    cardDropChance: 0.30,
    aerialRingsEnabled: true,
    aerialRingsCount: 3,
    skyBombChance: 0.60,

    // Environment & Atmosphere
    skyPreset: "BLOOD_ECLIPSE", // Or a newly defined preset from skyPresets.js
    mapTheme: "desert",         // 'jungle', 'desert', or a new custom theme
    isNight: false,

    // Narrative & Story Prompts
    description: "Searing volcanic plains with lava rifts and magma obstacles.",
    bossDescription: "Heavily armored juggernaut charging through flaming terrain.",
    targetObjective: "🎯 TARGET: TOPPLE THE CHARGING FIRE RHINO",
    speechQuoteWin: "The armored titan has fallen! The volcano goes silent!",
    rewardCoins: 750
  }
};
```

---

## 3. Configuration Properties Reference

| Property Key | Type | Description |
|---|---|---|
| `id` | `number` | Unique integer identifier (e.g., `7`). |
| `badge` | `string` | Label rendered on stage cards (e.g., `"LEVEL 7"`). |
| `name` | `string` | Uppercase stage title (e.g., `"VOLCANIC INFERNO"`). |
| `subtitle` | `string` | Objective subtitle under title. |
| `animalKey` | `string` | Boss identifier string used in factories. |
| `animalName` | `string` | Display name of the animal boss on the HUD. |
| `animalIcon` | `string` | Emoji or icon displayed in the boss avatar HUD. |
| `stars` | `string` | Visual difficulty rating (e.g., `"★★★"`, `"★★☆"`, `"★☆☆"`). |
| `maxHp` | `number` | Total hit points of the boss. |
| `baseSpeed` | `number` | Initial running velocity in m/s (standard baseline is 19). |
| `maxSpeed` | `number` | Terminal velocity reached after running long distances. |
| `obstacleSpacingMin` | `number` | Minimum distance in meters between consecutive obstacles. |
| `obstacleSpacingMax` | `number` | Maximum distance in meters between consecutive obstacles. |
| `block2LanesChance` | `number` | Probability ($0.0$ to $1.0$) of blocking two lanes at once. |
| `temptingTokenChance` | `number` | Probability ($0.0$ to $1.0$) of placing bonus pickups near hazards. |
| `aerialCardsEnabled` | `boolean` | Enables the A-K-Q-J Royal Glyph cards in the skyway. |
| `cardDropChance` | `number` | Chance of card glyphs appearing during flight mode. |
| `aerialRingsEnabled` | `boolean` | Enables aerial flight speed rings. |
| `aerialRingsCount` | `number` | Number of speed rings spawned in the skyway corridor. |
| `skyBombChance` | `number` | Frequency of sky bombs available in the aerial skyway. |
| `skyPreset` | `string` | Key from [`skyPresets.js`](../src/config/skyPresets.js). |
| `mapTheme` | `string` | Key from [`TrackManager.js`](../src/world/TrackManager.js) (`"jungle"`, `"desert"`). |
| `rewardCoins` | `number` | Bonus coins credited upon clearing the stage. |

---

## 4. Updating Level Caps & Progression

### Step 3: Update `getHighestUnlockedLevel()` and `unlockLevel()`
In [`src/config/levelsConfig.js`](../src/config/levelsConfig.js#L233-L253), increase the upper clamp to your new maximum level count:

```javascript
export function getHighestUnlockedLevel() {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    const parsed = parseInt(val, 10);
    return isNaN(parsed) || parsed < 1 ? 1 : Math.min(7, parsed); // Update 6 -> 7
  } catch (e) {
    return 1;
  }
}

export function unlockLevel(levelId) {
  try {
    const current = getHighestUnlockedLevel();
    const target = Math.min(7, Math.max(current, parseInt(levelId, 10))); // Update 6 -> 7
    localStorage.setItem(STORAGE_KEY, target.toString());
    return target;
  } catch (e) {
    return 1;
  }
}
```

### Step 4: Update URL Parameter Constraints in `src/main.js`
In [`src/main.js`](../src/main.js#L47-L53):
```javascript
const parsed = parseInt(lvlParam, 10);
if (parsed >= 1 && parsed <= 7) { // Update 6 -> 7
  this.currentLevelId = parsed;
}
if (urlParams.get('unlockall') === 'true' || urlParams.get('all') === 'true') {
  this.unlockedLevel = 7; // Update 6 -> 7
}
```

### Step 5: Check Stage Victory Transition
In [`src/main.js`](../src/main.js#L608):
```javascript
const isLastLevel = (this.currentLevelId >= 7); // Update 6 -> 7
```

---

## 5. Connecting Boss and Theme
If your new level introduces a new animal boss or environment theme:
1. Register the boss class in [`src/entities/AnimalBosses.js`](../src/entities/AnimalBosses.js) and map it in `createBossForLevel(7, scene)`.
   *(See [How to Add a New Animal Boss](./how-to-add-animal.md))*.
2. If using a new map theme, define it in [`src/world/TrackManager.js`](../src/world/TrackManager.js).
   *(See [How to Add a New Map / Biome](./how-to-add-map.md))*.

---

## 6. Testing Your New Level

Launch your local development environment:
```bash
npm run dev
```
Test direct stage access via URL parameters:
- `http://localhost:5173/?stage=7&unlockall=true`
- Test stage selection via the in-game **LOBBY ➔ STAGES** menu modal.
