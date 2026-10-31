/**
 * Character & Animation Configuration Registry
 * 
 * Central registry mapping character identifiers to their respective 3D model
 * and animation GLB asset files located under /animations/<character>/
 */

export const CHARACTERS = {
  george: {
    id: 'george',
    name: 'George',
    folder: '/animations/george',
    models: {
      runner: 'run.glb',
      lobby: 'loby.glb',
      poker: 'sit_poker.glb'
    },
    audio: {
      win: '/audio/success.ogg',
      lose: '/audio/lose.ogg'
    },
    animations: {
      run: 'run.glb',
      jump: 'jump.glb',
      slide: 'slide.glb',
      gun: 'gun.glb',
      fall: 'fall.glb',
      fall_high: 'fall_high_obs.glb',
      fall_full: 'fall_full_obs.glb',
      stop_run: 'stop_run.glb',
      fly: 'fly.glb',
      defeat: 'defeat.glb',
      win: 'win.glb',
      poker_sit: 'sit_poker.glb',
      poker_win: 'win_poker.glb',
      poker_lose: 'lose_poker.glb'
    }
  },
  karako: {
    id: 'karako',
    name: 'Karako',
    folder: '/animations/karako',
    audio: {
      win: '/audio/karako_win.ogg',
      lose: '/audio/karako_lose.ogg'
    },
    calibration: {
      runnerScale: 107.0,
      runnerBaseY: 0.02,
      slideOffsetY: 0.0,
      lobbyOffsetY: 0.08,
      lobbyScale: 123.0
    },
    models: {
      runner: 'run.glb',
      lobby: 'loby.glb'
    },
    animations: {
      run: 'run.glb',
      jump: 'jump.glb',
      slide: 'slide.glb',
      gun: 'gun.glb',
      fall: 'fall_low_obs.glb',        // Low obstacle crash
      fall_high: 'fall_high_obs.glb',  // High obstacle crash
      fall_full: 'fall_high_obs.glb',  // Full obstacle crash (shares high clip)
      stop_run: 'stop_run.glb',
      fly: 'fly.glb',
      defeat: 'lose.glb',              // Showcase lose pose (George uses defeat.glb)
      win: 'win.glb',
    }
  },
  neta: {
    id: 'neta',
    name: 'Neta',
    folder: '/animations/neta',
    calibration: {
      runnerScale: 1.0,
      runnerBaseY: 0.0,
      lobbyOffsetY: 0.0,
      lobbyScale: 1.15
    },
    models: {
      angry: 'angry.glb'
    },
    animations: {
      angry: 'angry.glb'
    }
  }
};

export const DEFAULT_CHARACTER_ID = 'george';

/**
 * Cache-busting version appended to every character asset URL.
 * GLBs are served with `Cache-Control: immutable` (1 year, see vercel.json), so
 * BUMP THIS whenever any file in public/animations changes (e.g. after
 * `npm run optimize:animations`) or returning players keep stale files.
 */
export const ASSET_VERSION = '2';

function withVersion(url) {
  return `${url}?v=${ASSET_VERSION}`;
}

/**
 * Per-character rig calibration defaults (tuned for George's armature).
 * Characters may override any value via a `calibration` object in their config.
 */
const DEFAULT_CALIBRATION = {
  runnerScale: 1.0,
  runnerBaseY: 0.85,   // Lifts runner so feet rest on the road (Y = 0)
  slideOffsetY: -0.42, // Extra model drop while sliding
  lobbyOffsetY: 0.08,  // Feet alignment on the showcase dais
  lobbyScale: 1.15     // Showcase hero scale
};

/**
 * Retrieve rig calibration values for a character (merged with defaults)
 * @param {string} characterId
 * @returns {{runnerBaseY:number, slideOffsetY:number, lobbyOffsetY:number, lobbyScale:number}}
 */
export function getCharacterCalibration(characterId = DEFAULT_CHARACTER_ID) {
  const char = CHARACTERS[characterId];
  return { ...DEFAULT_CALIBRATION, ...(char?.calibration || {}) };
}

/**
 * Whether a character explicitly provides an animation key (no George fallback)
 * @param {string} characterId
 * @param {string} key
 */
export function hasCharacterAnimation(characterId, key) {
  return !!CHARACTERS[characterId]?.animations?.[key];
}

/**
 * Retrieve configuration for a specific character (with fallback to default)
 * @param {string} [characterId='george']
 * @returns {object} Character configuration object
 */
export function getCharacterConfig(characterId = DEFAULT_CHARACTER_ID) {
  return CHARACTERS[characterId] || CHARACTERS[DEFAULT_CHARACTER_ID];
}

/**
 * Resolves the asset path for a specific animation or base model with graceful fallback.
 * @param {string} characterId - Target character ID ('george', etc.)
 * @param {string} key - Animation key ('run', 'jump', 'loby', etc.)
 * @param {'animation'|'model'} [type='animation']
 * @returns {string} Fully qualified web path to the GLB file
 */
export function getCharacterAsset(characterId = DEFAULT_CHARACTER_ID, key, type = 'animation') {
  const char = getCharacterConfig(characterId);
  const pool = (type === 'model') ? char.models : char.animations;
  
  // Try character-specific asset
  let fileName = pool?.[key];

  // If not found, try the other category or fallback to default character
  if (!fileName) {
    const fallbackChar = CHARACTERS[DEFAULT_CHARACTER_ID];
    const fallbackPool = (type === 'model') ? fallbackChar.models : fallbackChar.animations;
    fileName = fallbackPool?.[key] || (key.endsWith('.glb') ? key : `${key}.glb`);
    return withVersion(`${fallbackChar.folder}/${fileName}`);
  }

  return withVersion(`${char.folder}/${fileName}`);
}

/**
 * Helper to get character base model GLB path
 * @param {string} characterId
 * @param {'runner'|'lobby'} modelType
 */
export function getCharacterModelPath(characterId = DEFAULT_CHARACTER_ID, modelType = 'runner') {
  return getCharacterAsset(characterId, modelType, 'model');
}

/**
 * Helper to get character animation GLB path
 * @param {string} characterId
 * @param {string} animationName
 */
export function getCharacterAnimationPath(characterId = DEFAULT_CHARACTER_ID, animationName) {
  return getCharacterAsset(characterId, animationName, 'animation');
}

/**
 * Resolves character-specific audio asset path (with fallback to default character)
 * @param {string} characterId
 * @param {'win'|'lose'} type
 * @returns {string}
 */
export function getCharacterAudio(characterId = DEFAULT_CHARACTER_ID, type = 'win') {
  const char = getCharacterConfig(characterId);
  return char?.audio?.[type] || CHARACTERS[DEFAULT_CHARACTER_ID]?.audio?.[type] || null;
}

