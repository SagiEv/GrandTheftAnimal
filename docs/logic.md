# ⚙️ Game Logic & Systems — Grand Theft Animal

This document details the core logic, state machines, math formulas, collision matrices, and algorithmic procedures governing **Grand Theft Animal**.

---

## 1. Game State Machine

The game runs on a deterministic Finite State Machine (FSM) managed by [`Game`](../src/main.js):

```mermaid
stateDiagram-v2
    [*] --> LOADING: Game Instantiated
    LOADING --> LOBBY: Assets Loaded (or manual Start click)
    LOBBY --> PLAYING: Click 'PLAY' / Select Stage
    PLAYING --> PAUSED: Press 'Esc' or Click Pause Button
    PAUSED --> PLAYING: Resume / Press 'Esc'
    PAUSED --> LOBBY: Quit to Lobby
    PAUSED --> PLAYING: Retry Current Stage
    PLAYING --> GAMEOVER: Obstacle Hit (Without Shield)
    PLAYING --> VICTORY: Boss HP Reaches 0
    GAMEOVER --> PLAYING: Click 'TRY AGAIN'
    GAMEOVER --> LOBBY: Click 'LOBBY'
    VICTORY --> PLAYING: Click 'NEXT STAGE' / 'REPLAY'
    VICTORY --> LOBBY: Click 'LOBBY'
```

### State Breakdown:
| State | Active Entities | Camera Mode | Audio Track | User Input |
|---|---|---|---|---|
| `LOADING` | Loading Screen UI | Static canvas behind UI | `loading_music.ogg` | Audio unlock clicks |
| `LOBBY` | Lobby Showcase Dais & Pedestal | Turntable slow rotation | `menu_music.ogg` | Menu button interactions |
| `PLAYING` | Player, Active Boss, Track Chunks, Pickups | Follow Chase Cam (or Sky Cam) | `play_music.ogg` | Full game controls active |
| `PAUSED` | Frozen Entities, Pause Modal | Static frozen perspective | Audio paused | Menu buttons, `Esc` toggle |
| `GAMEOVER` | Crash sequence ➔ Defeat pedestal | Defeat slow orbit | `menu_music.ogg` | Retry / Lobby buttons |
| `VICTORY` | Boss tumble ➔ Win celebration pedestal | Victory heroic focus | `menu_music.ogg` + Victory Jingle | Next Stage / Replay buttons |

---

## 2. Game Loop & Time Dilation Logic

The main animation loop is driven by `requestAnimationFrame`:

```javascript
animate() {
  requestAnimationFrame(this.animate);
  const delta = Math.min(this.clock.getDelta(), 0.1); // Clamp prevents tunneling
  if (this.state !== 'PAUSED') {
    this.update(delta);
  }
  this.sceneManager.render();
}
```

### Chrono Slow-Mo (Time Dilation Engine)
When the player picks up a Chrono Slow-Mo crystal:
1. `this.slowMoActive` is set to `true`, and `this.slowMoTimer` is set to `5.0` seconds.
2. The time dilation factor `timeScale` is calculated:
   $$\text{timeScale} = \begin{cases} 0.6 & \text{if slowMoActive} \\ 1.0 & \text{otherwise} \end{cases}$$
3. Game entities update with differentiated deltas:
   - **Track & Boss**: Updated using $\text{gameDelta} = \text{delta} \times \text{timeScale}$ (moves 40% slower).
   - **Player Lateral Controls**: Updated using unscaled $\text{delta}$ (lateral lane switching remains responsive and snappy).
   - **World Speed**: Running speed is multiplied by $\text{timeScale}$.

---

## 3. Dynamic Speed Progression Formula

Running speed accelerates progressively with elapsed distance, configured per level by `baseSpeed` and `maxSpeed`:

$$\text{currentSpeed} = \min\left(\text{maxSpeed}, \;\text{baseSpeed} + \left(\frac{\text{distance}}{120}\right) \times 1.5\right)$$

- At $0\,\text{m}$, speed equals `baseSpeed` (e.g., $19\,\text{m/s}$ in Level 1).
- Every $120\,\text{m}$, speed gains $+1.5\,\text{m/s}$.
- Speed never exceeds `maxSpeed` (e.g., $30\,\text{m/s}$ in Level 1, $35\,\text{m/s}$ in Level 6).

---

## 4. Track Generation & Obstacle Spacing Algorithm

Inside [`TrackManager.populateChunkContent()`](../src/world/TrackManager.js):

### 4.1 Obstacle Z-Spacing
Obstacles are placed along the Z-axis using level-tuned spacing intervals:
$$\Delta Z = \text{random}(\text{obstacleSpacingMin}, \;\text{obstacleSpacingMax})$$
Higher levels feature much tighter spacing:
- **Level 1**: $24\text{m} - 34\text{m}$ (relaxed reflexes)
- **Level 6**: $11\text{m} - 15\text{m}$ (extreme twitch reflexes)

### 4.2 Multi-Lane Blocking & Safe Passage Guarantee
To ensure obstacles are challenging yet mathematically fair:
1. A roll is tested against `block2LanesChance` (15% in Level 1 up to 88% in Level 6).
2. If triggered, **two out of the three lanes** are blocked simultaneously.
3. The generation algorithm **always reserves at least one lane completely open and unblocked** at any single Z coordinate:

```javascript
if (Math.random() < block2LanesChance) {
  // Select 1 guaranteed safe lane at random
  const safeLane = Math.floor(Math.random() * 3);
  for (let l = 0; l < 3; l++) {
    if (l !== safeLane) {
      spawnObstacleInLane(l, currentZ);
    }
  }
}
```

### 4.3 High-Risk Tempting Tokens
Coins or power-ups have a `temptingTokenChance` of spawning right in front of or behind an active obstacle, challenging players to risk high maneuvers for extra rewards.

---

## 5. Collision Detection & Resolution Matrix

Collisions are evaluated every tick in [`Game.checkCollisions()`](../src/main.js):

| Player State | Low Hurdle (Jumpable) | High Barrier (Slideable) | Solid Roadblock / Totem | Pickups & Coins |
|---|---|---|---|---|
| **Normal Running** | 💥 Death | 💥 Death | 💥 Death | ✅ Collected |
| **Jumping ($y > 1.2$)** | 🏃 Clears Safely | 💥 Death | 💥 Death | ✅ Collected |
| **Sliding ($h = 0.7$)** | 💥 Death | 🏃 Slides Safely Under | 💥 Death | ✅ Collected |
| **Flying ($y = 4.5$)** | ✈️ Soars Above | ✈️ Soars Above | ✈️ Soars Above | 🧲 Magnetized & Collected |
| **Thunder Shield** | ⚡ Destroys Obstacle | ⚡ Destroys Obstacle | ⚡ Destroys Obstacle | ✅ Collected |

### Aerodynamic Coin Magnetism Math
During flight (`this.player.isFlying`), an aerial magnetic attractor pulls coins toward the player:
```javascript
if (this.player.isFlying && p.type === 'coin') {
  const dx = Math.abs(p.mesh.position.x - playerPos.x);
  const dy = Math.abs(p.mesh.position.y - playerCheckY);
  if (dx < 3.2 && dy < 4.8) {
    p.mesh.position.x = THREE.MathUtils.lerp(p.mesh.position.x, playerPos.x, 0.35);
    p.mesh.position.y = THREE.MathUtils.lerp(p.mesh.position.y, playerCheckY, 0.35);
  }
}
```

---

## 6. Animal Boss AI & Behavior Logic

All bosses run ahead of the player at a fixed distance (typically $25\,\text{m}$ along $-Z$).

### 6.1 Lane Switching Logic
Bosses make dynamic lane switches driven by randomized countdown timers:
```javascript
this.laneTimer -= delta;
if (this.laneTimer <= 0) {
  const choices = [0, 1, 2].filter(l => l !== this.currentLane);
  this.currentLane = choices[Math.floor(Math.random() * choices.length)];
  this.targetX = this.lanes[this.currentLane];
  this.laneTimer = (1.2 + Math.random() * 2.0);
}
// Smooth interpolation to target lane:
this.model.position.x = THREE.MathUtils.lerp(this.model.position.x, this.targetX, 6.0 * delta);
```

### 6.2 Duo Boss Logic (Twin Kangaroos)
In Level 2, the boss consists of two independent kangaroos:
- Kangaroo A begins in Lane 0 (Left).
- Kangaroo B begins in Lane 2 (Right).
- When total HP drops to 50% ($80\,\text{HP}$), Kangaroo A collapses in defeat while Kangaroo B continues fighting alone.
- When HP drops to 0, Kangaroo B collapses, initiating stage victory.

### 6.3 Damage Feedback & Hit Flash
When hit by any projectile:
1. `takeDamage(amount)` subtracts health and caps at 0.
2. Emissive materials on all mesh parts are set to red (`0xff0000`) for $0.12$ seconds.
3. Camera shake is dispatched to `SceneManager`.
4. Hit numbers and weapon icons are shown in the HUD hit banner.
