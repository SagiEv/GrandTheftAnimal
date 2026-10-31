---
name: add-character
description: Step-by-step workflow for creating, rigging, calibrating, and integrating a new playable runner and 1v1 duel character with custom animations into Grand Theft Animal. Activates when adding or modifying characters or character animations.
---

# Workflow: Adding a New Character to Grand Theft Animal

Follow this checklist whenever integrating a new 3D playable character or updating animations for Solo and 1v1 Local Split-Screen Duel modes.

---

## 1. Files to Modify

| File | Change Required |
|---|---|
| `src/config/charactersConfig.js` | Register character ID, name, folder path, models, animations map, and rig calibration values. |
| `src/entities/Player.js` | Add hips track sanitization in `sanitizeClip()` to anchor frame 0 to `BASE_Z` and lock lateral sway. Ensure `actionTimeScales` are applied. |
| `src/entities/LobbyCharacter.js` | Ensure showcase calibration (`lobbyOffsetY`, `lobbyScale`) is applied when loading mesh and animations. |
| `src/main.js` | Update `this.player2` and `this.lobbyChar2` characterId assignments for 1v1 mode, or wire character selection logic. |
| `src/ui/UIManager.js` | Verify player name tags in 1v1 HUD and duel victory/defeat announcements. |

---

## 2. Step-by-Step Implementation Workflow

### Step 1: Asset Placement
Place all GLB files under `/public/animations/<character_id>/`:
- `run.glb` (base model with skin + sprint loop)
- `jump.glb` (jump vault)
- `slide.glb` (ground slide)
- `gun.glb` (shooting recoil)
- `fly.glb` (flight loop)
- `fall_low_obs.glb` (low obstacle stumble)
- `fall_high_obs.glb` (high obstacle collision)
- `stop_run.glb` (stopping pose)
- `loby.glb` (showcase idle pose)
- `win.glb` (victory celebration)
- `lose.glb` (defeat pose)
- `lose_1v1.glb` (in-lane loss pose if alive when opponent scores final shot)

Optionally place character voice line SFX under `/public/audio/`:
- `<character_id>_win.ogg` (victory celebration voice)
- `<character_id>_lose.ogg` (defeat / obstacle wipeout voice)

---

### Step 2: Register in `src/config/charactersConfig.js`
Add the character entry to `CHARACTERS`:

```javascript
export const CHARACTERS = {
  // ...
  [characterId]: {
    id: characterId,
    name: 'Display Name',
    folder: `/animations/${characterId}`,
    calibration: {
      runnerScale: 100.0,   // Set to 100.0 if Armature node has 0.01 scale; 1.0 for standard meter rigs
      runnerBaseY: 0.02,    // Ground offset so soles of shoes rest exactly at road surface (Y = 0)
      slideOffsetY: 0.0,    // 0.0 if slide animation already physically lowers the hips; -0.42 if hips stay high
      lobbyOffsetY: 0.08,   // Feet elevation on showcase dais
      lobbyScale: 115.0     // Showcase scale (1.15x runner scale)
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

### Step 3: Calibrate Rig Heights & Scales
To find the exact `runnerBaseY`:
1. Check the translation values of the hips bone in `run.glb`:
   - If the hips bone in `run.glb` has $Z \approx -0.83$ under an Armature rotated $+90^\circ$ on X, the hips are already $+0.83\text{m}$ high in world coordinates.
   - Set `runnerBaseY: 0.02` so feet rest directly on the road surface at $Y = 0$.
   - **Do NOT add double offsets** (e.g., adding `0.85` on top of an existing $+0.83\text{m}$ offset floats the character in mid-air).
2. For `slideOffsetY`:
   - If the slide animation drops hips by $\approx 60\text{cm}$ in the clip, set `slideOffsetY: 0.0`.

---

### Step 4: Add Root Track Sanitization in `Player.js`
In `Player.sanitizeClip(name, clip)`:
1. Inspect the base hips coordinate in `run.glb` (`BASE_X`, `BASE_Y`, `BASE_Z`).
2. Lock lateral sway (`vals[i] = BASE_X`) to prevent lane drift.
3. Lock root forward/backward drift (`vals[i + 1] = BASE_Y`).
4. Anchor vertical starting frame to `BASE_Z`:
   ```javascript
   vals[i + 2] += zOffset; // where zOffset = BASE_Z - firstZ
   ```
5. **Never squash vertical jump travel**: Retain 100% of the natural jump animation curve so the character vaults realistically over obstacles.

---

### Step 5: Physics Duration & Animation TimeScale Synchronization
In `Player.loadExtraAnimation(name, url, loop)`:
Ensure tailored playback speeds are registered in `this.actionTimeScales`:
```javascript
if (name === 'jump') {
  const airTime = (2 * this.jumpForce) / Math.abs(this.gravity);
  this.actionTimeScales[name] = clip.duration / airTime;
} else if (name === 'slide') {
  this.actionTimeScales[name] = clip.duration / this.slideDuration;
}
```
And in `Player.playAnimation(name)`:
```javascript
const timeScale = this.actionTimeScales?.[name] || 1.0;
newAction.setEffectiveTimeScale(timeScale);
```
This guarantees **100% of jump frames (e.g. 34 frames over 1.133s) play completely through** across the physical flight time (0.735s), ending with a clean landing cushion right at ground touchdown!

---

### Step 6: 1v1 Split-Screen Duel Integration
In `src/main.js`:
1. Configure Player 2 runner:
   ```javascript
   this.player2 = new Player(this.sceneManager.scene, null, {
     id: 'p2',
     characterId: 'karako',
     initialLane: 2,
     color: 0xf43f5e
   });
   ```
2. Configure Player 2 showcase character:
   ```javascript
   this.lobbyChar2 = new LobbyCharacter(this.sceneManager.scene, null, {
     id: 'p2',
     characterId: 'karako',
     ringColor: 0xf43f5e,
     rimColor: 0xf43f5e,
     lightColor: 0xffe4e6,
     badgeTag: '🔴 P2 KARAKO'
   });
   ```
3. Ensure showcase framing in `setupDuelArena()` and `enterDuelResultShowcase()`:
   - Positions: $X = \pm 2.85\text{m}$, $Z = 0.60\text{m}$ (angles $\pm 22^\circ$)
   - Ground badges anchored to floor pedestals ($Y = 0.28\text{m}, Z = 0.90\text{m}$)
   - Camera at `(0, 1.35, 4.5)` framing both characters on left and right without UI card occlusion.

---

## 3. Invariants & Verification Checklist

- [ ] **Grounded at Y = 0:** Soles of shoes touch the road surface during sprints.
- [ ] **Zero Popping on Transitions:** Crossfades between `run`, `jump`, `slide`, `gun`, `fall`, and `stop_run` are smooth.
- [ ] **Full 100% Jump Playback:** Jump animation does not cut off early at touchdown; all landing frames play.
- [ ] **Clear Obstacle Clearance:** Sliding character fits under high stone arches without mesh clipping.
- [ ] **Dual Showcase Symmetry:** In 1v1 Duel Setup and Match Results, Player 1 and Player 2 are framed symmetrically on left and right sides of the central menu card.
- [ ] **Legible Name Badges:** Floor tags (`🔵 P1 GEORGE` and `🔴 P2 <NAME>`) are visible and clear.
