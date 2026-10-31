# 🏃 How to Add a New Character — Grand Theft Animal

This guide walks developers through adding, rigging, calibrating, and integrating a new playable character with custom 3D animations for both **Solo Runner** and **1v1 Split-Screen Duel** modes in **Grand Theft Animal**.

---

## 1. Overview of the Character System

Characters in Grand Theft Animal are driven by GLTF/GLB models with skeletal bone animations. The character engine handles:
- **Solo Mode:** Default runner exploration and boss chase.
- **1v1 Duel Mode:** Player 1 (e.g. George) vs. Player 2 (e.g. Karako) running side-by-side with independent sub-lanes and split-screen viewports.
- **Lobby & Duel Arena Showcase:** Dual 3D hero pedestals with idle animations, lighting, and ground nameplate tags.
- **Post-Match Podium:** Coordinated victory and defeat animations on the results screen.

All character definitions and rig calibrations are centralized in [`src/config/charactersConfig.js`](../src/config/charactersConfig.js).

---

## 2. Asset Preparation & Directory Structure

Place all 3D GLB assets in a dedicated folder under `/public/animations/<character_id>/`:

```
public/animations/<character_id>/
├── run.glb               # REQUIRED: Base mesh + primary sprint loop
├── jump.glb              # REQUIRED: Jump vault over low obstacles
├── slide.glb             # REQUIRED: Ground slide under high obstacles
├── gun.glb               # REQUIRED: Weapon firing recoil
├── fly.glb               # REQUIRED: Rocket / flight loop
├── fall_low_obs.glb      # REQUIRED: Low hurdle trip/stumble
├── fall_high_obs.glb     # REQUIRED: High & full obstacle collision
├── stop_run.glb          # REQUIRED: Braking stop pose
├── loby.glb              # REQUIRED: Showcase idle on selection pedestal
├── win.glb               # REQUIRED: Match victory celebration pose
├── lose.glb              # REQUIRED: Match defeat pose (or defeat.glb)
└── lose_1v1.glb          # OPTIONAL: In-lane defeat when rival delivers fatal knockdown blow
```

> [!TIP]
> Mixamo character models are exported with the "Without Skin" option for animations to conserve file size, while `run.glb` includes the full textured skin and armature mesh.

---

## 3. Registering the Character in `charactersConfig.js`

Add the character configuration to the `CHARACTERS` dictionary in [`src/config/charactersConfig.js`](../src/config/charactersConfig.js):

```javascript
export const CHARACTERS = {
  // Existing characters...
  george: { /* ... */ },
  karako: { /* ... */ },

  // New Character
  valkyrie: {
    id: 'valkyrie',
    name: 'Valkyrie',
    folder: '/animations/valkyrie',
    calibration: {
      runnerScale: 100.0,   // Model scale factor (100.0 for cm rigs, 1.0 for meter rigs)
      runnerBaseY: 0.02,    // Y offset to rest feet directly on pavement (Y = 0)
      slideOffsetY: 0.0,    // Additional Y offset during sliding (-0.42 for George, 0.0 for Karako)
      lobbyOffsetY: 0.08,   // Feet elevation on showcase pedestal
      lobbyScale: 115.0     // Showcase hero display scale
    },
    models: {
      runner: 'run.glb',
      lobby: 'loby.glb'
    },
    audio: {
      win: '/audio/valkyrie_win.ogg',
      lose: '/audio/valkyrie_lose.ogg'
    },
    animations: {
      run: 'run.glb',
      jump: 'jump.glb',
      slide: 'slide.glb',
      gun: 'gun.glb',
      fall: 'fall_low_obs.glb',
      fall_high: 'fall_high_obs.glb',
      fall_full: 'fall_high_obs.glb',
      stop_run: 'stop_run.glb',
      fly: 'fly.glb',
      defeat: 'lose.glb',
      win: 'win.glb',
      lose_1v1: 'lose_1v1.glb'
    }
  }
};
```

---

## 4. Understanding Rig Calibration Values

Different 3D rigs exported from Mixamo, Maya, or Blender have different units and bone hierarchies:

| Calibration Property | Purpose & Tuning Guidance | Typical Values |
|---|---|---|
| `runnerScale` | Overall scale multiplier applied to the GLTF model. Mixamo armatures authored with internal node scale `0.01` need `100.0`. Meter-scale rigs use `1.0`. | `1.0` or `100.0` |
| `runnerBaseY` | World-space vertical offset applied to `character.position.y`. Set this so the soles of the character's shoes touch `Y = 0` (the road surface) during the run stride. | `0.02` to `0.85` |
| `slideOffsetY` | Extra vertical offset applied while `isSliding` is true. If the animation clip already physically lowers the hips bone to the ground, set to `0.0`. If hips stay high, set to `-0.42`. | `0.0` to `-0.45` |
| `lobbyOffsetY` | Vertical offset applied on the 3D showcase dais so feet rest cleanly on the marble pedestal ring without clipping. | `0.05` to `0.10` |
| `lobbyScale` | Scale factor for lobby presentation (usually $1.15 \times$ runner scale for heroic framing). | `1.15` or `115.0` |

---

## 5. Animation Normalization in `Player.js`

To prevent characters from sliding off their lane or popping vertically when blending between animations, the hips bone position tracks must be normalized in [`Player.sanitizeClip()`](../src/entities/Player.js):

```javascript
// In src/entities/Player.js: sanitizeClip(name, clip)
if (this.characterId === 'valkyrie') {
  const BASE_X = 0.0;     // Hips lateral center
  const BASE_Y = 0.0;     // Forward/backward root position
  const BASE_Z = -0.8303; // Running hips height in armature space

  cloned.tracks.forEach(track => {
    if (track.name.toLowerCase().includes('hips.position')) {
      const vals = track.values;
      const firstZ = vals[2];
      const zOffset = BASE_Z - firstZ;

      for (let i = 0; i < vals.length; i += 3) {
        // 1. Lock lateral drift to keep runner centered in the lane
        vals[i] = BASE_X;

        // 2. Lock root forward/backward drift
        vals[i + 1] = BASE_Y;

        // 3. Anchor starting frame height to BASE_Z for zero-pop crossfades
        vals[i + 2] += zOffset;
      }
    }
  });
}
```

### Invariants:
1. **Never squash vertical jump travel (`vals[i+2]`)**: Allow the full natural tuck and vault motion so the player clears hurdles visually.
2. **Always anchor `vals[i+2] += zOffset`**: Guarantees frame 0 of every action begins at the exact running hips height (`BASE_Z`), making crossfades silky smooth.

---

## 6. Physics Duration & Animation TimeScale Synchronization

In fast-paced arcade runners, physical flight and slide durations are fixed by gameplay balance:
- **Jump Air Time:** $t_{\text{air}} = 2 \cdot v_0 / |g| = 2 \cdot 12.5 / 34.0 \approx 0.735\text{s}$
- **Slide Duration:** $t_{\text{slide}} = 0.85\text{s}$

If an animation clip duration differs from the physics time window, frames will either be prematurely cut off or delayed. In [`Player.loadExtraAnimation()`](../src/entities/Player.js), playback speeds are tailored automatically:

```javascript
// Automatically scale animation speed to match gameplay physics
if (name === 'jump') {
  const airTime = (2 * this.jumpForce) / Math.abs(this.gravity);
  this.actionTimeScales[name] = clip.duration / airTime;
} else if (name === 'slide') {
  this.actionTimeScales[name] = clip.duration / this.slideDuration;
}
```

When `this.playAnimation('jump')` or `this.playAnimation('slide')` is called, the calculated `actionTimeScale` is applied:
- **Takeoff:** At $t = 0\text{s}$, animation begins at frame 0.
- **Apex:** At $t = 0.37\text{s}$, animation reaches peak knee tuck.
- **Touchdown:** At $t = 0.735\text{s}$, feet hit ground in landing cushion pose.
- **Stride Transition:** Smoothly crossfades into `run` ($0.15\text{s}$ duration) without clipping any frames.

---

## 7. 1v1 Split-Screen Duel Mode Integration

To assign the new character to Player 2 (or allow selection) in 1v1 mode:

### 1. In `src/main.js`: Instantiate Player 2 with Character ID
```javascript
// Initialize Player 2 runner with custom character
this.player2 = new Player(this.sceneManager.scene, null, {
  id: 'p2',
  characterId: 'valkyrie', // Set character ID here
  initialLane: 2,
  color: 0xf43f5e
});

// Initialize Player 2 showcase model for Lobby & Duel Setup
this.lobbyChar2 = new LobbyCharacter(this.sceneManager.scene, null, {
  id: 'p2',
  characterId: 'valkyrie',
  ringColor: 0xf43f5e,
  rimColor: 0xf43f5e,
  lightColor: 0xffe4e6,
  badgeTag: '🔴 P2 VALKYRIE'
});
```

### 2. Dual Showcase Positioning in `src/main.js`
In `setupDuelArena()` and `enterDuelResultShowcase()`:
- **P1 (Left):** $X = -2.85\text{m}$, $Z = 0.60\text{m}$, Rotation $Y = +22^\circ$
- **P2 (Right):** $X = +2.85\text{m}$, $Z = 0.60\text{m}$, Rotation $Y = -22^\circ$
- Ground badges are positioned at $Y = 0.28\text{m}, Z = 0.90\text{m}$ so they stay clear of the central menu card.

### 3. Match Over Outcomes in `src/main.js`
In `handle1v1DuelOver()`:
- The winning character plays `win` (`action.play()`).
- The losing character plays `defeat`/`lose`.
- If the loser was still running down the track when the winner landed the final shot, they play `lose_1v1` on the highway.

---

## 8. Verification & Testing Checklist

Always verify the following checklist before committing a new character:

- [ ] **Road Contact:** Runner's shoes touch pavement ($Y = 0$) during sprint strides (no floating, no sinking).
- [ ] **Zero-Pop Blending:** Transitioning from `run` $\leftrightarrow$ `jump` $\leftrightarrow$ `slide` $\leftrightarrow$ `gun` shows zero bone popping.
- [ ] **Full Jump Arc:** $100\%$ of jump animation frames play through from vault takeoff to landing cushion.
- [ ] **Slide Clearance:** Slide animation lowers the body underneath high arch obstacle beams without clipping.
- [ ] **Crash Stumbles:** Tripping over a low log plays `fall_low`, while hitting high arches/totems plays `fall_high`.
- [ ] **Dual Showcase Framing:** In Duel Arena setup and Duel Result podium, both characters are clearly visible on left and right without being obscured by the central UI card.
- [ ] **Ground Badges:** Player name tags (`🔵 P1 GEORGE` and `🔴 P2 <NAME>`) are clearly legible on the floor pedestals.
