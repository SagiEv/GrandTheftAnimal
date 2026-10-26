---
name: add-level
description: Step-by-step workflow for adding a new playable stage or level to Grand Theft Animal. Activates when adding, extending, or rebalancing game levels.
---

# Workflow: Adding a New Level to Grand Theft Animal

Follow this checklist whenever adding a new stage (e.g. Level 7, 8, etc.) to ensure complete integration across config, progression, UI, and game rules.

---

## 1. Files to Modify

| File | Change Required |
|---|---|
| `src/config/levelsConfig.js` | Add new entry to `LEVELS_CONFIG`, update `getHighestUnlockedLevel` and `unlockLevel` clamps. |
| `src/main.js` | Update URL stage query parser clamp (`parsed <= maxLevel`) and victory check (`isLastLevel`). |
| `src/entities/AnimalBosses.js` | Ensure the level's `animalKey` corresponds to a registered boss in `createBossForLevel`. |

---

## 2. Step-by-Step Procedure

### Step 1: Add Level Definition in `src/config/levelsConfig.js`
Append a new entry to `LEVELS_CONFIG`. Ensure all required properties are populated:

```javascript
[NEW_LEVEL_ID]: {
  id: NEW_LEVEL_ID,
  badge: `LEVEL ${NEW_LEVEL_ID}`,
  name: "STAGE NAME IN UPPERCASE",
  subtitle: "CHASE THE [ANIMAL NAME]",
  animalKey: "unique_animal_key",
  animalName: "DISPLAY BOSS NAME",
  animalIcon: "🦁",
  stars: "★☆☆", // Difficulty rating
  maxHp: 400,   // Balanced between 100 (lvl 1) and 600+ (endgame)
  baseSpeed: 23, // 19 is baseline; increment by ~1-2 per level
  maxSpeed: 35,

  // Obstacle Spacing & Frequency
  obstacleSpacingMin: 12,
  obstacleSpacingMax: 16,
  block2LanesChance: 0.80, // Note: engine always guarantees 1 open lane
  temptingTokenChance: 0.70,

  // Aerial Features
  aerialCardsEnabled: true,
  cardDropChance: 0.40,
  aerialRingsEnabled: true,
  aerialRingsCount: 3,
  skyBombChance: 0.50,

  // Environment
  skyPreset: "PRESET_KEY_FROM_SKY_PRESETS",
  mapTheme: "jungle", // or "desert" or custom
  isNight: false,

  // Dialogue & UI Text
  description: "Stage narrative description.",
  bossDescription: "Description of the boss mechanics.",
  targetObjective: "🎯 TARGET: SUBDUE THE [ANIMAL NAME]",
  speechQuoteWin: "Victory line spoken by the hero on dais.",
  rewardCoins: 400
}
```

### Step 2: Update Unlock Bound in `src/config/levelsConfig.js`
Locate `getHighestUnlockedLevel()` and `unlockLevel(levelId)`.
Update `Math.min(6, parsed)` to the new maximum level number (e.g. `Math.min(NEW_MAX, parsed)`).

### Step 3: Update Main Game Constraints in `src/main.js`
1. Locate the URL query parser in `constructor`:
   ```javascript
   if (parsed >= 1 && parsed <= NEW_MAX) {
     this.currentLevelId = parsed;
   }
   if (urlParams.get('unlockall') === 'true' || urlParams.get('all') === 'true') {
     this.unlockedLevel = NEW_MAX;
   }
   ```
2. Locate `handleVictory()`:
   ```javascript
   const isLastLevel = (this.currentLevelId >= NEW_MAX);
   ```

### Step 4: Verify or Create Boss
Verify that `createBossForLevel(NEW_LEVEL_ID, scene)` in `src/entities/AnimalBosses.js` instantiates an appropriate boss. If a new animal is required, execute the `add-animal` skill.

---

## 3. Verification Checklist

- [ ] Run `npm run dev` and navigate to `?level=NEW_LEVEL_ID&unlockall=true`.
- [ ] Confirm the stage loads with correct title, boss avatar, and environment theme.
- [ ] Verify that obstacle collisions and boss health reductions function properly.
- [ ] Verify that clearing the level properly triggers the victory screen and awards reward coins.
