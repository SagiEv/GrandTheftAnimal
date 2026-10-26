# ⚡ How to Add a New Ability / Power-Up — Grand Theft Animal

This guide walks developers through implementing a new ability, pickup item, or weapon power-up (e.g., **Coin Magnet**, **Double Points**, or **EMP Shockwave**) in **Grand Theft Animal**.

---

## 1. Overview of the Ability Pipeline

Adding an ability involves touchpoints across five modular subsystems:

```mermaid
flowchart LR
    A[Pickups.js<br/>3D Mesh & Materials] --> B[TrackManager.js<br/>Spawn Probability]
    B --> C[main.js<br/>Collision & Trigger]
    C --> D[Player.js<br/>Timers & Physics]
    C --> E[UIManager.js<br/>HUD Buff & Toast]
    C --> F[AudioManager.js<br/>Audio Synthesis/SFX]
```

---

## 2. Catalog of Existing Power-Ups

| Power-Up Key | In-Game Name | Effect | Duration / Usage |
|---|---|---|---|
| `coin` | Gold Coin | Currency for score & stage rewards | Instant |
| `gun` | Plasma Blaster | Fires 3 rapid plasma bursts at boss | 1.2s burst |
| `fly` | Skyway Flight | Elevates player to fly over obstacles | 6.0s (extendable) |
| `shield` | Thunder Shield | Smashes through obstacles safely | 4.5s |
| `rocket` | Heavy RPG Rocket | Fires high-damage homing rocket (45 DMG) | 1.5s animation |
| `slowmo` | Chrono Slow-Mo | Dilates time by 40% (world speed 0.6x) | 5.0s |
| `aerial_ring` | Speed Ring | Accelerates flight, +1s flight, +5 coins | Instant on ring pass |
| `sky_bomb` | Sky Bomb | Air strike bomb dropped directly on boss | Instant |
| `card_glyph` | Royal Cards (A,K,Q,J) | Completing 4 cards triggers Celestial Strike | Combo trigger |

---

## 3. Step-by-Step Guide: Adding a "Magnet" Ability

Let's walk through creating a **Golden Magnet** power-up that vacuums all road coins toward the player for 6 seconds.

---

### Step 1: Create 3D Model in `src/world/Pickups.js`
Open [`src/world/Pickups.js`](../src/world/Pickups.js) and locate [`PickupFactory`](../src/world/Pickups.js#L3-L80).

1. Define the material in `initMaterials()`:
   ```javascript
   this.magnetMat = new THREE.MeshStandardMaterial({
     color: 0xef4444, // Vibrant horseshoe red
     metalness: 0.8,
     roughness: 0.2,
     emissive: 0xb91c1c,
     emissiveIntensity: 0.3
   });
   this.magnetPoleMat = new THREE.MeshStandardMaterial({
     color: 0xe2e8f0, // Silver magnetic poles
     metalness: 0.9,
     roughness: 0.1
   });
   ```

2. Add the factory constructor method:
   ```javascript
   createMagnetPickup(x, y, z) {
     const group = new THREE.Group();
     group.position.set(x, y + 0.9, z);

     // Horseshoe curved geometry using Torus segment
     const arcGeo = new THREE.TorusGeometry(0.35, 0.08, 12, 16, Math.PI);
     const arc = new THREE.Mesh(arcGeo, this.magnetMat);
     arc.rotation.z = Math.PI;
     group.add(arc);

     // Silver pole tips
     const tipGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.18, 12);
     const leftTip = new THREE.Mesh(tipGeo, this.magnetPoleMat);
     leftTip.position.set(-0.35, -0.09, 0);
     group.add(leftTip);

     const rightTip = new THREE.Mesh(tipGeo, this.magnetPoleMat);
     rightTip.position.set(0.35, -0.09, 0);
     group.add(rightTip);

     return {
       mesh: group,
       type: 'magnet',
       radius: 0.95,
       collected: false,
       rotSpeed: 2.5
     };
   }
   ```

---

### Step 2: Add Spawning in `src/world/TrackManager.js`
In `populateChunkContent()` inside [`src/world/TrackManager.js`](../src/world/TrackManager.js), add a random roll for the magnet:

```javascript
// Spawn Magnet (e.g., 6% chance per chunk segment)
if (Math.random() < 0.06) {
  const lane = this.lanes[Math.floor(Math.random() * 3)];
  const magnet = this.pickupFactory.createMagnetPickup(lane, 0, currentZ);
  this.scene.add(magnet.mesh);
  this.pickups.push(magnet);
  chunk.pickups.push(magnet);
}
```

---

### Step 3: Implement Player State & Timers in `Player.js`
In [`src/entities/Player.js`](../src/entities/Player.js):

1. Initialize state in `constructor`:
   ```javascript
   this.isMagnetActive = false;
   this.magnetDuration = 6.0;
   this.magnetTimer = 0;
   ```

2. Add activation method:
   ```javascript
   startMagnet(duration = 6.0) {
     this.isMagnetActive = true;
     this.magnetDuration = duration;
     this.magnetTimer = duration;
   }
   ```

3. Update timer in `update(delta)`:
   ```javascript
   if (this.isMagnetActive) {
     this.magnetTimer -= delta;
     if (this.magnetTimer <= 0) {
       this.isMagnetActive = false;
       this.magnetTimer = 0;
     }
   }
   ```

4. Reset state in `reset()`:
   ```javascript
   this.isMagnetActive = false;
   this.magnetTimer = 0;
   ```

---

### Step 4: Handle Pickup Collision in `src/main.js`
In `checkCollisions()` inside [`src/main.js`](../src/main.js#L750-L775):

```javascript
else if (p.type === 'magnet') {
  this.audio.playShield(); // or play dedicated magnet sound
  this.player.startMagnet(6.0);
  this.ui.showToast('🧲 COIN MAGNET ACTIVATED!');
}
```

And in the main update tick, attract ground coins when `this.player.isMagnetActive`:
```javascript
if (this.player.isMagnetActive) {
  for (let i = 0; i < this.track.pickups.length; i++) {
    const p = this.track.pickups[i];
    if (p.collected || !p.mesh || p.type !== 'coin') continue;
    const dz = Math.abs(p.mesh.position.z - pPos.z);
    if (dz < 15.0) {
      p.mesh.position.x = THREE.MathUtils.lerp(p.mesh.position.x, pPos.x, 0.18);
      p.mesh.position.z = THREE.MathUtils.lerp(p.mesh.position.z, pPos.z, 0.18);
    }
  }
}
```

---

### Step 5: Add Audio Effect in `src/core/AudioManager.js`
Add a procedural synthesized frequency sweep in [`src/core/AudioManager.js`](../src/core/AudioManager.js):

```javascript
playMagnetSound() {
  if (!this.ctx || this.sfxMuted) return;
  const osc = this.ctx.createOscillator();
  const gain = this.ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(440, this.ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(880, this.ctx.currentTime + 0.3);
  gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.3);
  osc.connect(gain);
  gain.connect(this.ctx.destination);
  osc.start();
  osc.stop(this.ctx.currentTime + 0.3);
}
```

---

### Step 6: Add HUD Indicator in `UIManager.js` & `style.css`
1. Add the buff icon in [`index.html`](../index.html) inside `#hud .buff-container`:
   ```html
   <div id="magnet-buff" class="buff-icon hidden">
     🧲
     <div class="buff-timer-fill" id="magnet-timer-fill"></div>
   </div>
   ```

2. Update `UIManager.updateHUD` in [`src/ui/UIManager.js`](../src/ui/UIManager.js) to show or hide `#magnet-buff` and update `#magnet-timer-fill` width percentage based on `this.player.magnetTimer / 6.0`.
