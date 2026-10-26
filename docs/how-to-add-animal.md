# 🦁 How to Add a New Animal Boss — Grand Theft Animal

This guide walks developers through creating and registering a new 3D procedural animal boss in **Grand Theft Animal**.

---

## 1. Overview of the Boss System

Animal bosses are the primary targets in each level. They run approximately $25\,\text{m}$ ahead of the player down the 3-lane track, dodge between lanes, display hit-flash reactions, and trigger stage victory upon defeat.

All bosses (except Level 1's baseline monkey in [`MonkeyBoss.js`](../src/entities/MonkeyBoss.js)) are implemented in [`src/entities/AnimalBosses.js`](../src/entities/AnimalBosses.js) and instantiated via the `createBossForLevel()` factory.

---

## 2. Required Interface for a Boss Class

Every boss class must implement the following standardized interface:

| Member | Type | Purpose |
|---|---|---|
| `this.group` | `THREE.Group` | Root container added to `this.scene`. |
| `this.hp` / `this.maxHp` | `number` | Boss health pool. |
| `this.isDead` | `boolean` | Flag set when HP reaches 0. |
| `this.distanceAhead` | `number` | Distance maintained ahead of the player along $-Z$ (default: `25`). |
| `this.lanes` | `number[]` | Track lane coordinates: `[-2.6, 0, 2.6]`. |
| `this.meshParts` | `THREE.Mesh[]` | Array of all meshes to flash red upon projectile impacts. |
| `update(delta, playerPos)` | Method | Advances movement, lane switching, gait animations, and death sequences. |
| `takeDamage(amount)` | Method | Deducts HP, triggers red emissive hit flash, returns remaining HP. |
| `reset()` | Method | Restores health, positions, opacity, and visibility for retries. |
| `destroy()` | Method | Removes `this.group` from `this.scene`. |

---

## 3. Concrete Example: Creating `RhinoBoss`

Below is a complete implementation of a new armored rhino boss that can be added to [`src/entities/AnimalBosses.js`](../src/entities/AnimalBosses.js):

```javascript
// ============================================================================
// LEVEL 7: 🦏 INFERNAL RHINO BOSS
// ============================================================================
export class RhinoBoss {
  constructor(scene) {
    this.scene = scene;
    this.name = "INFERNAL RHINO";
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.maxHp = 600;
    this.hp = 600;
    this.isDead = false;
    this.distanceAhead = 26;
    this.lanes = [-2.6, 0, 2.6];
    this.currentLane = 1; // Center lane
    this.targetX = 0;
    this.laneTimer = 2.0;
    this.stridePhase = 0;
    this.hitFlashTimer = 0;
    this.deathTimer = 0;

    this.meshParts = [];
    this.model = this.createRhinoMesh();
    this.group.add(this.model);

    // Initial position
    this.group.position.set(0, 0, -this.distanceAhead);
  }

  createRhinoMesh() {
    const root = new THREE.Group();

    // Materials
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0x52525b, // Heavy slate-gray armor hide
      roughness: 0.85,
      metalness: 0.15
    });

    const hornMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a, // Ivory horn
      roughness: 0.4,
      metalness: 0.2
    });

    // 1. Torso
    const bodyGeo = new THREE.BoxGeometry(1.4, 1.2, 2.2);
    const body = new THREE.Mesh(bodyGeo, skinMat);
    body.position.set(0, 1.1, 0);
    body.castShadow = true;
    root.add(body);
    this.meshParts.push(body);

    // 2. Head
    const headGeo = new THREE.BoxGeometry(1.0, 0.9, 1.2);
    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.set(0, 1.2, 1.4);
    head.castShadow = true;
    root.add(head);
    this.meshParts.push(head);

    // 3. Primary Front Horn
    const hornGeo = new THREE.ConeGeometry(0.22, 0.8, 10);
    const horn = new THREE.Mesh(hornGeo, hornMat);
    horn.rotation.x = Math.PI * 0.35;
    horn.position.set(0, 1.5, 2.0);
    horn.castShadow = true;
    root.add(horn);
    this.meshParts.push(horn);

    // 4. Four Sturdy Legs
    this.legs = [];
    const legGeo = new THREE.CylinderGeometry(0.22, 0.26, 0.9, 8);
    const legPositions = [
      [-0.55, 0.45, 0.7],  // Front Left
      [0.55, 0.45, 0.7],   // Front Right
      [-0.55, 0.45, -0.7], // Back Left
      [0.55, 0.45, -0.7]   // Back Right
    ];

    legPositions.forEach((pos, idx) => {
      const leg = new THREE.Mesh(legGeo, skinMat);
      leg.position.set(...pos);
      leg.castShadow = true;
      root.add(leg);
      this.meshParts.push(leg);
      this.legs.push(leg);
    });

    // Rotate model to face backward down the track (along +Z toward player)
    root.rotation.y = Math.PI;
    return root;
  }

  takeDamage(amount) {
    if (this.isDead) return 0;
    this.hp = Math.max(0, this.hp - amount);

    // Trigger visual red hit flash
    this.hitFlashTimer = 0.12;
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

    // Follow distance along Z ahead of player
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

      // Lateral interpolation
      this.group.position.x = THREE.MathUtils.lerp(
        this.group.position.x,
        this.targetX,
        5.5 * delta
      );

      // Gallop animation
      this.stridePhase += delta * 12;
      this.legs.forEach((leg, i) => {
        const offset = (i % 2 === 0) ? 0 : Math.PI;
        leg.rotation.x = Math.sin(this.stridePhase + offset) * 0.35;
      });
      this.model.position.y = Math.abs(Math.sin(this.stridePhase)) * 0.15;
    } else {
      // Defeat sequence: Tumble and fade
      this.deathTimer += delta;
      this.model.rotation.z = THREE.MathUtils.lerp(this.model.rotation.z, -Math.PI * 0.5, 4 * delta);
      this.model.position.y = THREE.MathUtils.lerp(this.model.position.y, 0.4, 4 * delta);

      if (this.deathTimer > 1.6) {
        const opacity = Math.max(0, 1.0 - (this.deathTimer - 1.6) / 1.2);
        this.setOpacity(opacity);
        if (this.deathTimer >= 2.8) {
          this.group.visible = false;
        }
      }
    }

    // Hit flash recovery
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

## 4. Registering in the Boss Factory

At the bottom of [`src/entities/AnimalBosses.js`](../src/entities/AnimalBosses.js#L1394-L1412), update `createBossForLevel`:

```javascript
export function createBossForLevel(levelId, scene) {
  switch (parseInt(levelId, 10)) {
    case 1:
      return new MonkeyBoss(scene);
    case 2:
      return new KangaroosBoss(scene);
    case 3:
      return new GorillaBoss(scene);
    case 4:
      return new ZebraBoss(scene);
    case 5:
      return new HyenaBoss(scene);
    case 6:
      return new GiraffeBoss(scene);
    case 7:
      return new RhinoBoss(scene); // <-- Register your new boss
    default:
      return new MonkeyBoss(scene);
  }
}
```

---

## 5. Linking to Level Config

In [`src/config/levelsConfig.js`](../src/config/levelsConfig.js), make sure your level matches the boss stats:

```javascript
7: {
  id: 7,
  animalKey: "rhino",
  animalName: "INFERNAL RHINO",
  animalIcon: "🦏",
  maxHp: 600,
  // ... other parameters
}
```

---

## 6. Testing Your Boss

1. Run the local dev server (`npm run dev`).
2. Load the stage directly: `http://localhost:5173/?stage=7`.
3. Open browser DevTools console and inspect the active boss:
   ```javascript
   window.game.currentBoss
   ```
4. Test damaging the boss via console:
   ```javascript
   window.game.currentBoss.takeDamage(100);
   ```
