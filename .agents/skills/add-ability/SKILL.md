---
name: add-ability
description: Step-by-step workflow for creating, styling, and integrating a new player ability, pickup, or weapon powerup into Grand Theft Animal. Activates when adding or modifying abilities.
---

# Workflow: Adding a New Ability / Power-Up to Grand Theft Animal

Follow this checklist whenever adding a new ability or pickup item to ensure complete integration across 3D visuals, track spawning, player state, audio cues, and HUD presentation.

---

## 1. Files to Modify

| File | Change Required |
|---|---|
| `src/world/Pickups.js` | Define pickup materials, geometry, and factory method in `PickupFactory`. |
| `src/world/TrackManager.js` | Add spawning logic and probability in `populateChunkContent()`. |
| `src/entities/Player.js` | Add player state flags, duration timers, and physics modifications. |
| `src/main.js` | Handle collection collision in `checkCollisions()` and buff loop updates. |
| `src/core/AudioManager.js` | Add procedural audio synthesis or sound effect trigger. |
| `src/ui/UIManager.js` | Add HUD buff icon handling, timer bar updates, and toast message. |
| `index.html` & `src/style.css` | Add HUD icon DOM element and timer fill styling. |

---

## 2. Step-by-Step Procedure

### Step 1: Create 3D Mesh in `src/world/Pickups.js`
In `PickupFactory`:
1. In `initMaterials()`, create vibrant materials with emissive highlights.
2. Add constructor function:
   ```javascript
   create[AbilityName]Pickup(x, y, z) {
     const group = new THREE.Group();
     group.position.set(x, y + 0.9, z);
     // Build stylized Three.js mesh ...
     return {
       mesh: group,
       type: 'ability_key',
       radius: 0.95,
       collected: false,
       rotSpeed: 2.5
     };
   }
   ```

### Step 2: Spawn in Track Chunks in `src/world/TrackManager.js`
In `populateChunkContent(chunk)`:
```javascript
if (Math.random() < SPAWN_PROBABILITY) {
  const lane = this.lanes[Math.floor(Math.random() * 3)];
  const item = this.pickupFactory.create[AbilityName]Pickup(lane, 0, currentZ);
  this.scene.add(item.mesh);
  this.pickups.push(item);
  chunk.pickups.push(item);
}
```

### Step 3: Implement Player State in `src/entities/Player.js`
1. Initialize variables in `constructor`:
   ```javascript
   this.is[Ability]Active = false;
   this.abilityTimer = 0;
   ```
2. Add start method:
   ```javascript
   start[Ability](duration = 5.0) {
     this.is[Ability]Active = true;
     this.abilityTimer = duration;
   }
   ```
3. Update and countdown in `update(delta)`:
   ```javascript
   if (this.is[Ability]Active) {
     this.abilityTimer -= delta;
     if (this.abilityTimer <= 0) {
       this.is[Ability]Active = false;
       this.abilityTimer = 0;
     }
   }
   ```
4. Reset variables in `reset()`.

### Step 4: Handle Collection in `src/main.js`
In `checkCollisions()`:
```javascript
else if (p.type === 'ability_key') {
  this.audio.play[AbilitySound]();
  this.player.start[Ability](5.0);
  this.ui.showToast('✨ ABILITY ACTIVATED!');
}
```

### Step 5: Add Audio in `src/core/AudioManager.js`
Synthesize a dedicated Web Audio API effect:
```javascript
play[AbilitySound]() {
  if (!this.ctx || this.sfxMuted) return;
  // Synthesize frequency sweep / chime ...
}
```

### Step 6: Add HUD UI Elements
1. In `index.html`, add `<div id="[ability]-buff" class="buff-icon hidden">...</div>`.
2. In `src/ui/UIManager.js`, toggle visibility and update progress fill bar width in `updateHUD()`.

---

## 3. Verification Checklist

- [ ] Confirm item spawns cleanly at road height without clipping into pavers.
- [ ] Verify that running into the item marks it collected, removes mesh, and triggers sound.
- [ ] Confirm buff icon appears on HUD and timer bar shrinks accurately.
- [ ] Confirm ability expires cleanly when timer reaches 0.
- [ ] Verify that dying or retrying the stage resets the ability state.
