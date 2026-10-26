---
name: add-animal
description: Step-by-step workflow for creating, styling, and integrating a new 3D procedural animal boss into Grand Theft Animal. Activates when building or modifying animal bosses.
---

# Workflow: Adding a New Animal Boss to Grand Theft Animal

Follow this checklist whenever designing and implementing a new 3D animal boss to ensure smooth animation, damage flash feedback, lane switching AI, and victory transitions.

---

## 1. Files to Modify

| File | Change Required |
|---|---|
| `src/entities/AnimalBosses.js` | Create new Boss class and register in `createBossForLevel(levelId, scene)`. |
| `src/config/levelsConfig.js` | Associate boss name, icon emoji, and HP in stage configuration. |

---

## 2. Standardized Boss Class Interface

Every boss class must strictly implement the following interface:

```javascript
export class NewAnimalBoss {
  constructor(scene) {
    this.scene = scene;
    this.name = "DISPLAY NAME";
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.maxHp = 450;
    this.hp = 450;
    this.isDead = false;
    this.distanceAhead = 25; // Maintains 25m along -Z ahead of player
    this.lanes = [-2.6, 0, 2.6];
    this.currentLane = 1; // Center lane
    this.targetX = 0;
    this.laneTimer = 2.0;
    this.stridePhase = 0;
    this.hitFlashTimer = 0;
    this.deathTimer = 0;

    this.meshParts = []; // Collect meshes for emissive hit flash & opacity
    this.model = this.createMesh();
    this.group.add(this.model);

    this.group.position.set(0, 0, -this.distanceAhead);
  }

  createMesh() {
    const root = new THREE.Group();
    // 1. Build body, head, limbs using Three.js primitives
    // 2. Push all visible meshes to this.meshParts
    // 3. Set root.rotation.y = Math.PI so boss faces backward toward player
    return root;
  }

  takeDamage(amount) {
    if (this.isDead) return 0;
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlashTimer = 0.12;

    // Red hit flash feedback
    this.meshParts.forEach(p => {
      if (p.material && p.material.emissive) {
        p.material.emissive.setHex(0xef4444);
        p.material.emissiveIntensity = 0.8;
      }
    });

    if (this.hp <= 0) {
      this.isDead = true;
      this.deathTimer = 0;
    }
    return this.hp;
  }

  update(delta, playerPos) {
    if (!this.group.visible) return;

    // Follow player distance
    this.group.position.z = playerPos.z - this.distanceAhead;

    if (!this.isDead) {
      // Lane Switching AI
      this.laneTimer -= delta;
      if (this.laneTimer <= 0) {
        const choices = [0, 1, 2].filter(l => l !== this.currentLane);
        this.currentLane = choices[Math.floor(Math.random() * choices.length)];
        this.targetX = this.lanes[this.currentLane];
        this.laneTimer = 1.4 + Math.random() * 1.8;
      }

      this.group.position.x = THREE.MathUtils.lerp(
        this.group.position.x,
        this.targetX,
        5.5 * delta
      );

      // Procedural gait/stride bobbing
      this.stridePhase += delta * 10;
      this.model.position.y = Math.abs(Math.sin(this.stridePhase)) * 0.15;
    } else {
      // Defeat Tumble & Fade
      this.deathTimer += delta;
      this.model.rotation.z = THREE.MathUtils.lerp(this.model.rotation.z, -Math.PI * 0.5, 4 * delta);
      this.model.position.y = THREE.MathUtils.lerp(this.model.position.y, 0.3, 4 * delta);

      if (this.deathTimer > 1.6) {
        const opacity = Math.max(0, 1.0 - (this.deathTimer - 1.6) / 1.2);
        this.setOpacity(opacity);
        if (this.deathTimer >= 2.8) {
          this.group.visible = false;
        }
      }
    }

    // Recover from hit flash
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= delta;
      if (this.hitFlashTimer <= 0) {
        this.meshParts.forEach(p => {
          if (p.material && p.material.emissive) {
            p.material.emissive.setHex(0x000000);
          }
        });
      }
    }
  }

  setOpacity(val) {
    this.meshParts.forEach(p => {
      if (p.material) {
        p.material.transparent = true;
        p.material.opacity = val;
      }
    });
  }

  reset() {
    this.hp = this.maxHp;
    this.isDead = false;
    this.deathTimer = 0;
    this.group.visible = true;
    this.setOpacity(1.0);
    this.currentLane = 1;
    this.targetX = 0;
    this.group.position.set(0, 0, -this.distanceAhead);
    this.model.rotation.set(0, Math.PI, 0);
  }

  destroy() {
    this.scene.remove(this.group);
  }
}
```

---

## 3. Factory Registration

In `createBossForLevel(levelId, scene)` inside `src/entities/AnimalBosses.js`:
```javascript
case NEW_LEVEL_ID:
  return new NewAnimalBoss(scene);
```

---

## 4. Verification Checklist

- [ ] Verify boss rotates to face backward toward the player (`rotation.y = Math.PI`).
- [ ] Verify that striking the boss with weapon blasters flashes its materials red.
- [ ] Verify that reducing HP to 0 triggers the defeat tumble and victory sequence.
- [ ] Verify that retrying the stage invokes `reset()` correctly.
