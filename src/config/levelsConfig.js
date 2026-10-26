/**
 * levelsConfig.js
 * 
 * Central configuration for all 6 progressive levels.
 * Level 1 is preserved untouched as the baseline standard.
 * Levels 2-6 gradually increase difficulty with more frequent obstacles,
 * 2/3 lanes blocked patterns (with guaranteed safe passages), higher animal HP,
 * and high-risk tempting tokens placed close to hazards.
 */

export const LEVELS_CONFIG = {
  1: {
    id: 1,
    badge: "LEVEL 1",
    name: "MONKEY ENCLOSURE",
    subtitle: "STEAL THE RUNAWAY MONKEY",
    animalKey: "monkey",
    animalName: "ESCAPING MONKEY",
    animalIcon: "🐒",
    stars: "★★★",
    maxHp: 100,
    baseSpeed: 19,
    maxSpeed: 30,
    // Obstacle generation
    obstacleSpacingMin: 24,
    obstacleSpacingMax: 34,
    block2LanesChance: 0.15, // Low 2/3 blocked rate for introductory stage
    temptingTokenChance: 0.25,
    // Aerial Flight Features
    aerialCardsEnabled: false,
    aerialRingsEnabled: false,
    skyBombChance: 0.35,
    // Environment
    skyPreset: "TROPICAL_MIDDAY",
    mapTheme: "jungle",
    isNight: false,
    // Story & UI
    description: "Steal the nimble monkey across safari branches and fallen timber.",
    bossDescription: "Quick, nimble monkey carrying stolen poker chips.",
    targetObjective: "🎯 TARGET: TRANQ & STEAL THE MONKEY BEFORE NETA ARRIVES",
    speechQuoteWin: "The monkey dropped the idol! Onward to deeper lands!",
    rewardCoins: 50
  },

  2: {
    id: 2,
    badge: "LEVEL 2",
    name: "KANGAROO SAVANNA",
    subtitle: "STEAL THE 2 KANGAROOS",
    animalKey: "kangaroos",
    animalName: "TWIN KANGAROOS",
    animalIcon: "🦘",
    stars: "★★☆",
    maxHp: 160, // 80 HP each across the duo
    baseSpeed: 20,
    maxSpeed: 31,
    // Obstacle generation
    obstacleSpacingMin: 20,
    obstacleSpacingMax: 28,
    block2LanesChance: 0.35, // 35% chance of 2 lanes blocked
    temptingTokenChance: 0.40,
    // Aerial Flight Features (Rings unlocked, Cards locked)
    aerialCardsEnabled: false,
    aerialRingsEnabled: true,
    aerialRingsCount: 2,
    skyBombChance: 0.40,
    // Environment
    skyPreset: "GOLDEN_SUNSET",
    mapTheme: "jungle",
    isNight: false,
    // Story & UI
    description: "Two swift leaping kangaroos bounding in tandem across the safari paddock!",
    bossDescription: "Dual leaping kangaroos hopping in tandem across lanes with stolen relics.",
    targetObjective: "🎯 TARGET: CORNER BOTH KANGAROOS FOR POKER COLLATERAL",
    speechQuoteWin: "Both kangaroos outpaced! The outback relics are ours!",
    rewardCoins: 100
  },

  3: {
    id: 3,
    badge: "LEVEL 3",
    name: "GORILLA HABITAT",
    subtitle: "SUBDUE THE MIGHTY GORILLA",
    animalKey: "gorilla",
    animalName: "SILVERBACK GORILLA",
    animalIcon: "🦍",
    stars: "★★☆",
    maxHp: 240,
    baseSpeed: 21,
    maxSpeed: 32,
    // Obstacle generation
    obstacleSpacingMin: 17,
    obstacleSpacingMax: 24,
    block2LanesChance: 0.50, // 50% 2/3 blocked
    temptingTokenChance: 0.50,
    // Aerial Flight Features (A-K-Q-J Cards introduced!)
    aerialCardsEnabled: true,
    cardDropChance: 0.70,
    aerialRingsEnabled: true,
    aerialRingsCount: 2,
    skyBombChance: 0.45,
    // Environment
    skyPreset: "MISTY_DAWN",
    mapTheme: "jungle",
    isNight: false,
    // Story & UI
    description: "A colossal silverback thundering across the mist-shrouded gorilla habitat.",
    bossDescription: "Massive knuckle-walking powerhouse with high resilience and ground-shaking stride.",
    targetObjective: "🎯 TARGET: TRANQ THE GIANT GORILLA BEFORE NETA CALLS BACKUP",
    speechQuoteWin: "The mighty gorilla bowed in respect. The sacred gorge is conquered!",
    rewardCoins: 150
  },

  4: {
    id: 4,
    badge: "LEVEL 4",
    name: "ZEBRA RUNWAY",
    subtitle: "OUTRUN THE WILD ZEBRA",
    animalKey: "zebra",
    animalName: "SAVANNA ZEBRA",
    animalIcon: "🦓",
    stars: "★☆☆",
    maxHp: 300,
    baseSpeed: 22,
    maxSpeed: 33,
    // Obstacle generation
    obstacleSpacingMin: 15,
    obstacleSpacingMax: 21,
    block2LanesChance: 0.65, // 65% 2/3 blocked
    temptingTokenChance: 0.55,
    // Aerial Flight Features (Rarer cards, faster pace)
    aerialCardsEnabled: true,
    cardDropChance: 0.55,
    aerialRingsEnabled: true,
    aerialRingsCount: 2,
    skyBombChance: 0.45,
    // Environment
    skyPreset: "TROPICAL_MIDDAY",
    mapTheme: "desert",
    isNight: false,
    // Story & UI
    description: "High-cadence savanna sprinter executing rapid, deceptive lane cuts across the safari road.",
    bossDescription: "Lightning-fast galloper with erratic zig-zag lane switching.",
    targetObjective: "🎯 TARGET: CATCH THE SPEEDY ZEBRA BEFORE NETA BLOCKS THE EXIT",
    speechQuoteWin: "Breathtaking speed! The savanna zebra couldn't outrun our blasters!",
    rewardCoins: 200
  },

  5: {
    id: 5,
    badge: "LEVEL 5",
    name: "HYENA BADLANDS",
    subtitle: "CORNER THE SPOTTED HYENA",
    animalKey: "hyena",
    animalName: "SHADOW HYENA",
    animalIcon: "🐺",
    stars: "★☆☆",
    maxHp: 380,
    baseSpeed: 23,
    maxSpeed: 34,
    // Obstacle generation
    obstacleSpacingMin: 13,
    obstacleSpacingMax: 18,
    block2LanesChance: 0.78, // 78% 2/3 blocked
    temptingTokenChance: 0.65,
    // Aerial Flight Features (Cards rare, 3 rings)
    aerialCardsEnabled: true,
    cardDropChance: 0.45,
    aerialRingsEnabled: true,
    aerialRingsCount: 3,
    skyBombChance: 0.50,
    // Environment
    skyPreset: "DEEP_TWILIGHT",
    mapTheme: "jungle",
    isNight: false,
    // Story & UI
    description: "A cunning predator slinking low through dense obstacle chokepoints at dusk.",
    bossDescription: "Agile, sharp, deceptive stalker that stays low to evade gunfire.",
    targetObjective: "🎯 TARGET: CAGE THE CUNNING HYENA UNDER DUSK COVER",
    speechQuoteWin: "The shadow hyena has been outsmarted! Only the Titan remains!",
    rewardCoins: 300
  },

  6: {
    id: 6,
    badge: "LEVEL 6",
    name: "GIRAFFE SANCTUARY",
    subtitle: "TOPPLE THE TOWERING GIRAFFE",
    animalKey: "giraffe",
    animalName: "TOWERING GIRAFFE",
    animalIcon: "🦒",
    stars: "☆☆☆",
    maxHp: 480,
    baseSpeed: 24,
    maxSpeed: 35,
    // Obstacle generation
    obstacleSpacingMin: 11,
    obstacleSpacingMax: 15,
    block2LanesChance: 0.88, // 88% 2/3 blocked, extreme reflexes required
    temptingTokenChance: 0.75,
    // Aerial Flight Features (Highest challenge, rarest cards, 3 rings)
    aerialCardsEnabled: true,
    cardDropChance: 0.35,
    aerialRingsEnabled: true,
    aerialRingsCount: 3,
    skyBombChance: 0.55,
    // Environment
    skyPreset: "BLOOD_ECLIPSE",
    mapTheme: "desert",
    isNight: false,
    // Story & UI
    description: "The ultimate heist under the Blood Eclipse! Towering giant with unmatched stamina across the safari highway.",
    bossDescription: "Towering skyscraper boss with giant strides and high health pool.",
    targetObjective: "🎯 TARGET: CAPTURE THE GIRAFFE TITAN FOR THE POKER TABLE",
    speechQuoteWin: "LEGENDARY EXPEDITION MASTER! The giraffe titan has been subdued!",
    rewardCoins: 500
  }
};

/**
 * Helper to fetch a level configuration safely, defaulting to Level 1
 */
export function getLevelConfig(levelId = 1) {
  const id = parseInt(levelId, 10);
  return LEVELS_CONFIG[id] || LEVELS_CONFIG[1];
}

/**
 * Storage helpers for level unlocks
 */
const STORAGE_KEY = 'gta_highest_unlocked_level';

export function getHighestUnlockedLevel() {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    const parsed = parseInt(val, 10);
    return isNaN(parsed) || parsed < 1 ? 1 : Math.min(6, parsed);
  } catch (e) {
    return 1;
  }
}

export function unlockLevel(levelId) {
  try {
    const current = getHighestUnlockedLevel();
    const target = Math.min(6, Math.max(current, parseInt(levelId, 10)));
    localStorage.setItem(STORAGE_KEY, target.toString());
    return target;
  } catch (e) {
    return 1;
  }
}
