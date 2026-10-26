# ⚔️ 1v1 Local Split-Screen Duel Mode — Grand Theft Animal

Welcome to the definitive guide for the **1v1 Local Split-Screen Duel Mode** in **Grand Theft Animal (GTA)**. In this mode, two players compete simultaneously on the exact same road, navigating hazards, battling for weapon pickups, and chasing down the fleeing animal boss in real time.

---

## 1. Overview & Core Concept

While standard gameplay is a single-player trial against the jungle hazards, **1v1 Duel Mode** transforms the runner into a competitive two-player arcade sprint:
- **Shared Track:** Both Player 1 and Player 2 run on the exact same highway chunk sequence.
- **Shared Target:** Both players pursue the identical animal boss ahead.
- **Vertical Split-Screen:** The screen is split evenly down the middle with zero latency using Three.js WebGL scissor testing (Left = Player 1, Right = Player 2).
- **Independent Cameras:** Each viewport features its own dedicated tracking camera smoothly following its respective runner down the road.

---

## 2. Win & Loss Conditions

Matches are decided by one of two rules:

### 🎯 1. Fatal Knockdown Blow (Primary Victory)
- Both players inflict damage on the fleeing animal boss using collected combat weapons (Plasma Blasters, RPG Rockets, Sky Bombs, and Celestial Strikes).
- The player who lands the **finishing blow that reduces the boss to 0 HP** immediately wins the duel with the title:
  > **"PLAYER X DELIVERED FATAL KNOCKDOWN BLOW!"**
- All damage dealt throughout the match is tracked and showcased on the final post-match podium.

### 💀 2. 3-Heart Survival / Elimination (Attrition Victory)
- In 1v1 mode, hitting an obstacle does not cause instant death. Instead, each runner begins with **3 Hearts**:
  - **Obstacle Impact:** Runner stumbles, loses 1 Heart, suffers a brief speed setback ($\approx 3.2\text{m}$ backward offset), and flashes with invulnerability frames.
  - **Wipeout (0 Hearts):** If a runner loses all 3 Hearts, they crash out of the race.
  - **Victory by Elimination:** The surviving rival is instantly declared the winner:
    > **"PLAYER Y WIPED OUT! PLAYER X WINS!"**

---

## 3. Dual Sub-Lane Positioning & Collision Physics

To solve 3D mesh clipping when both runners navigate into the same lane, 1v1 mode introduces the **Dual Sub-Lane System**:

### 🛣️ Sub-Lane Lateral Offsets
Each of the 3 main highway lanes (Left at $-2.6\text{m}$, Center at $0.0\text{m}$, Right at $+2.6\text{m}$) is split into asymmetric left/right tracks:
- **Player 1 (Left Viewport):** Offset by **$-0.48\text{m}$** (rides the left-hand sub-track).
- **Player 2 (Right Viewport):** Offset by **$+0.48\text{m}$** (rides the right-hand sub-track).
- **Solo Mode:** Offset is locked to **$0.0\text{m}$** (centered on the lane).

```
                      ROAD WIDTH: 8.6m  [-4.3m to +4.3m]
┌────────────────────────────────────────────────────────────────────────┐
│   LANE 0 (LEFT)           LANE 1 (CENTER)          LANE 2 (RIGHT)      │
│     [-2.6m]                   [0.0m]                  [+2.6m]          │
│                                                                        │
│  [P1]     [P2]             [P1]     [P2]           [P1]     [P2]       │
│ -3.08m   -2.12m          -0.48m   +0.48m         +2.12m   +3.08m       │
│   ◄─0.96m─►                ◄─0.96m─►               ◄─0.96m─►          │
└────────────────────────────────────────────────────────────────────────┘
```

### 📐 Clearance & Hitbox Safety
1. **Shoulder-to-Shoulder Separation:** When both players occupy the same lane, their centerlines are separated by **$0.96\text{m}$**, providing **$0.26\text{m}$ of clear air** between their character meshes. They never visually clip into each other.
2. **Road Curbs:** On outermost lanes ($\pm 3.08\text{m}$), runners remain $0.87\text{m}$ safely inside the elevated road curbs.
3. **Obstacle Detection:** Low Hurdles ($2.3\text{m}$ width), High Lintels ($2.4\text{m}$ width), and Totems ($1.8\text{m}$ width) comfortably envelop both sub-lane positions.
4. **Shoulder-Bump Micro-Physics:** If players perform simultaneous lane crossovers and pass through each other in mid-transition ($|\Delta Z| < 1.1\text{m}$, $|\Delta X| < 0.78\text{m}$), a soft spring repulsion force nudges them apart so they slide fluidly around each other.

---

## 4. Tactical Looting & Ability Balance

In 1v1 Duel mode, the pickup generation and looting mechanics are adapted specifically for competitive fairness:

### 🎰 No Poker Chips
- Pure coin and poker chip spawns are disabled in 1v1 mode via [`TrackManager.spawnChip()`](../src/world/TrackManager.js).
- Tracks spawn exclusively combat power-ups:
  - 🔫 **Plasma Blasters:** Fires 3 rapid homing plasma bolts ($15\text{ HP}$ each).
  - 🚀 **Heavy RPG Rockets:** Launches a devastating ballistic missile ($45\text{ HP}$).
  - 💣 **Air Strike Bombs:** Calls an orbital kinetic strike down on the target ($35\text{ HP}$).
  - 🛡️ **Thunder Shield:** Grants 4.5 seconds of obstacle-pulverizing invulnerability.
  - ⏳ **Chrono Time Warp:** Dilates world time to $60\%$ speed while keeping player inputs crisp.
  - 🃏 **Celestial Strike Glyphs:** Instantly calls divine lightning down on the boss ($50\text{ HP}$).

### ⚖️ Fair Same-Lane Distribution vs. Lead-Based Looting
- **Neck-and-Neck (Same Lane & Same Pace, $|\Delta Z| < 0.85\text{m}$):**
  Pickups are awarded through an **equal 50/50 random selection** (`Math.random() < 0.5`). Neither player can monopolize abilities when running neck-and-neck side-by-side.
- **Clear Front-Runner ($|\Delta Z| \ge 0.85\text{m}$):**
  The player in the lead on that lane claims the pickup exclusively (`p.collected = true`), leaving nothing behind for trailing opponents.
- **Different Lanes:**
  Only the runner physically occupying the pickup's lane can collect it.

---

## 5. Controls Reference

Each player controls their runner from a single shared keyboard:

| Action | Player 1 (Left Viewport / Cyan) | Player 2 (Right Viewport / Crimson) |
|---|---|---|
| **Move Left** | <kbd>A</kbd> | <kbd>←</kbd> (Left Arrow) |
| **Move Right** | <kbd>D</kbd> | <kbd>→</kbd> (Right Arrow) |
| **Jump** | <kbd>W</kbd> or <kbd>Space</kbd> | <kbd>↑</kbd> (Up Arrow) or <kbd>Numpad 0</kbd> |
| **Slide / Crouch** | <kbd>S</kbd> | <kbd>↓</kbd> (Down Arrow) or <kbd>Enter</kbd> |

---

## 6. Visual Design & Split-Screen Viewports

### 1. Low-Profile Ground Badges (Unobstructed View)
- Instead of floating overhead and obscuring high hurdles ahead, `P1` and `P2` badges are anchored **beneath the runner's legs** ($Y = 0.15\text{m}$, $Z = 0.35\text{m}$ behind heels).
- Each runner features an upward indicator arrow (`▲`) and an illuminated **neon footprint ring** on the pavement (Cyan for P1, Crimson for P2).
- The forward view down the road is **$100\%$ clear** for spotting obstacles and jumps.
- *In regular solo mode, these badges and rings are completely hidden.*

### 2. Neon Center Divider
- An animated vertical divider bar (`.split-screen-divider`) separates the two viewports with a subtle cyan-to-crimson neon glow.

### 3. Dedicated 1v1 Duel HUD
- **Top Center:** Boss health bar with live damage lag indicator.
- **Top Left (P1 Card):** Cyan player tag (`🔵 P1 GEORGE`), live 3-Heart display, and cumulative boss damage dealt.
- **Top Right (P2 Card):** Crimson player tag (`🔴 P2 KARAKO`), live 3-Heart display, and cumulative boss damage dealt.

---

## 7. Dual Character Architecture & Animations (P1 George vs. P2 Karako)

1v1 Duel mode features fully differentiated characters, 3D models, and animation suites for Player 1 and Player 2:

### 🎭 Character Assignments
- **Player 1 (Left Viewport / Cyan Accent):** **George** (`/animations/george/`)
- **Player 2 (Right Viewport / Crimson Accent):** **Karako** (`/animations/karako/`)

### 🎬 Dedicated 1v1 Animation Mapping
Each character provides a complete set of GLB animations mapped in [`src/config/charactersConfig.js`](../src/config/charactersConfig.js):

| Animation Key | George Asset | Karako Asset | Purpose & In-Game Trigger |
|---|---|---|---|
| `run` | `run.glb` | `run.glb` | Base sprint cycle on the highway lanes |
| `jump` | `jump.glb` | `jump.glb` | Vaulting over low obstacles (physics synchronized) |
| `slide` | `slide.glb` | `slide.glb` | Ground slide under high obstacles (speed synchronized) |
| `gun` | `gun.glb` | `gun.glb` | Blaster weapon firing recoil |
| `fly` | `fly.glb` | `fly.glb` | Chrono Time Warp / Celestial flight |
| `fall` / `fall_low` | `fall.glb` | `fall_low_obs.glb` | Low obstacle stumble (tripping over log) |
| `fall_high` | `fall_high_obs.glb` | `fall_high_obs.glb` | High obstacle collision (overhead stone arch) |
| `fall_full` | `fall_full_obs.glb` | `fall_high_obs.glb` | Full obstacle collision (monolithic totem) |
| `stop_run` | `stop_run.glb` | `stop_run.glb` | Braking to a halt at match end |
| `loby` | `loby.glb` | `loby.glb` | Dual showcase idle animation in Duel Setup |
| `win` | `win.glb` | `win.glb` | Victory celebration on the post-match podium |
| `defeat` | `defeat.glb` | `lose.glb` | Defeat pose on the post-match podium |
| `lose_1v1` | *(fallback to `stop_run`)* | `lose_1v1.glb` | In-lane loss pose when opponent lands the fatal blow while alive |

### 🏛️ Dual Showcase Positioning (Lobby & Podium)
1. **1v1 Duel Arena Setup (Before Match):**
   - Both characters are spawned on the showcase stage ([`src/main.js`](../src/main.js)):
     - **George (P1):** Positioned at $X = -2.85\text{m}$, $Z = 0.60\text{m}$, angled at $+22^\circ$ toward center.
     - **Karako (P2):** Positioned at $X = +2.85\text{m}$, $Z = 0.60\text{m}$, angled at $-22^\circ$ toward center.
   - Ground badges (`🔵 P1 GEORGE` and `🔴 P2 KARAKO`) are rendered directly on the pedestal beneath their feet ($Y = 0.28\text{m}, Z = 0.90\text{m}$).
   - The central stage selection modal card (width $500\text{px}$) is framed with clear margins, ensuring both characters remain completely visible without occlusion.
2. **Post-Match "Duel Decided" Podium:**
   - Both characters stand side-by-side on the podium with the winner playing `win` and the loser playing `defeat`/`lose`.
   - Characters are positioned at $X = \pm 2.85\text{m}$, $Z = 0.60\text{m}$ framing the compact match stats card (width $430\text{px}$).

### ⚙️ Rig Calibration & Animation Normalization
Because different 3D character rigs from Mixamo or Blender use distinct armature scales, coordinate orientations, and root bone offsets, [`src/config/charactersConfig.js`](../src/config/charactersConfig.js) provides per-character calibration parameters:

```javascript
karako: {
  id: 'karako',
  name: 'Karako',
  folder: '/animations/karako',
  calibration: {
    runnerScale: 100.0,   // Armature is authored in centimeters (0.01 scale node)
    runnerBaseY: 0.02,    // Armature hips already offset by +0.83m, resting feet at road surface (Y=0)
    slideOffsetY: 0.0,    // Hips naturally drop by 60cm in slide clip
    lobbyOffsetY: 0.08,   // Pedestal alignment in lobby
    lobbyScale: 115.0     // Showcase hero scale
  }
}
```

#### Key Normalization Invariants:
1. **Root Hips Translation Anchoring:** In [`Player.sanitizeClip()`](../src/entities/Player.js), all animation tracks anchor their initial keyframe to `BASE_Z` (`-0.8303` for Karako, `0` for George). This eliminates all popping artifacts during crossfades between any actions (`run` ➔ `jump` ➔ `slide` ➔ `gun`).
2. **Physics Duration & TimeScale Synchronization:**
   - In-game jump physics flight time is $t_{air} = 2 \cdot v_0 / g \approx 0.735\text{s}$.
   - Karako's `jump.glb` is $1.133\text{s}$ (34 frames).
   - In [`Player.loadExtraAnimation()`](../src/entities/Player.js), playback speeds are automatically scaled:
     $$\text{timeScale} = \frac{\text{clip.duration}}{t_{\text{physics}}}$$
   - This ensures **$100\%$ of all 34 frames play through** from takeoff to landing cushion, avoiding any premature cutoff upon touching down on the road.

---

## 8. Match Summary & Rematch Flow

Upon match completion, the **Duel Result Modal** reveals:
- **Winner Announcement:** Highlighted in winner's signature color (Cyan for P1, Crimson for P2).
- **Victory Cause:** Details whether the match was won via **Fatal Knockdown Blow** or rival **Wipeout**.
- **Damage Comparison Table:** Side-by-side comparison of total HP damage inflicted by both contenders.
- **Survival Status:** Indicates whether each player survived with remaining hearts or was wiped out.
- **Action Buttons:**
  - **🔁 REMATCH:** Instantly restarts a fresh 1v1 duel on the current stage.
  - **🏛️ LOBBY:** Returns to the main menu and restores solo camera and HUD settings.

---

## 9. Code & Architecture Reference

The 1v1 implementation touches several core subsystems:

| File | Subsystem & Responsibilities |
|---|---|
| [`src/config/charactersConfig.js`](../src/config/charactersConfig.js) | Central registry of character models, animations, asset paths, and rig calibration parameters (`runnerScale`, `runnerBaseY`, `slideOffsetY`). |
| [`src/core/SceneManager.js`](../src/core/SceneManager.js) | Dual cameras (`camera`, `camera2`), WebGL scissor-tested split-screen rendering, sub-lane camera centering, and single-screen duel showcase camera framing. |
| [`src/entities/Player.js`](../src/entities/Player.js) | Sub-lane `lateralOffset`, low-profile foot badges & ground rings, 3-Heart stumble mechanics, character rig sanitization (`sanitizeClip`), and physics-synchronized animation timeScales. |
| [`src/entities/LobbyCharacter.js`](../src/entities/LobbyCharacter.js) | Dual 3D showcase presentation, ground pedestal badge rendering (`🔵 P1 GEORGE` and `🔴 P2 KARAKO`), and victory/defeat podium poses. |
| [`src/core/InputManager.js`](../src/core/InputManager.js) | Dual input keybinding separation (`p1_*` vs. `p2_*`). |
| [`src/world/TrackManager.js`](../src/world/TrackManager.js) | Chip suppression (`spawnChip`), dual player Z-tracking for chunk recycling. |
| [`src/entities/Projectiles.js`](../src/entities/Projectiles.js) | Color-coded projectiles (cyan vs. crimson) with shooter attribution (`shooter.id`). |
| [`src/ui/UIManager.js`](../src/ui/UIManager.js) | 1v1 duel HUD bar, heart state management, duel outcome modal & stat comparisons. |
| [`src/main.js`](../src/main.js) | Dual runner entity lifecycle, equitable 50/50 same-lane looting, shoulder-bump physics, match arbitration (`handle1v1DuelOver`), duel arena setup framing, and post-match showcase. |

