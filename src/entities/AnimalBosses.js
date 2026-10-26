import * as THREE from 'three';
import { MonkeyBoss } from './MonkeyBoss.js';

// ============================================================================
// LEVEL 2: 🦘 2 KANGAROOS (DUAL BOSS)
// ============================================================================
export class KangaroosBoss {
  constructor(scene) {
    this.scene = scene;
    this.name = "TWIN KANGAROOS";
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.maxHp = 160; // 80 HP each
    this.hp = 160;
    this.isDead = false;
    this.distanceAhead = 25;
    this.lanes = [-2.6, 0, 2.6];

    this.kangarooA = this.createKangarooMesh(0xc97d36, "A"); // Rust/tan
    this.kangarooB = this.createKangarooMesh(0xb86c25, "B"); // Slightly darker
    this.group.add(this.kangarooA.mesh);
    this.group.add(this.kangarooB.mesh);

    // Initial lane assignment: A in Left (0), B in Right (2)
    this.kangarooA.currentLane = 0;
    this.kangarooA.targetX = this.lanes[0];
    this.kangarooA.mesh.position.x = this.lanes[0];

    this.kangarooB.currentLane = 2;
    this.kangarooB.targetX = this.lanes[2];
    this.kangarooB.mesh.position.x = this.lanes[2];

    this.laneTimerA = 2.0;
    this.laneTimerB = 3.2;
    this.hopPhaseA = 0;
    this.hopPhaseB = Math.PI * 0.5;

    this.hitFlashTimer = 0;
    this.meshParts = [...this.kangarooA.meshParts, ...this.kangarooB.meshParts];
  }

  createKangarooMesh(coatColor, id) {
    const kGroup = new THREE.Group();
    const parts = [];

    const furMat = new THREE.MeshStandardMaterial({
      color: coatColor,
      roughness: 0.82,
      metalness: 0.08
    });

    const bellyMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a, // Soft warm cream
      roughness: 0.75
    });

    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x451a03,
      roughness: 0.9
    });

    // 1. Torso & Belly
    const bodyGeo = new THREE.SphereGeometry(0.48, 14, 14);
    const body = new THREE.Mesh(bodyGeo, furMat);
    body.scale.set(0.75, 1.35, 0.9);
    body.position.set(0, 1.15, 0);
    body.castShadow = true;
    kGroup.add(body);
    parts.push(body);

    // Belly patch / Pouch
    const pouchGeo = new THREE.SphereGeometry(0.32, 12, 12);
    const pouch = new THREE.Mesh(pouchGeo, bellyMat);
    pouch.scale.set(0.65, 0.9, 0.6);
    pouch.position.set(0, 0.95, 0.28);
    kGroup.add(pouch);
    parts.push(pouch);

    // Stolen relic inside pouch (Golden ruby gemstone)
    const gemGeo = new THREE.OctahedronGeometry(0.14, 0);
    const gemMat = new THREE.MeshStandardMaterial({
      color: id === "A" ? 0xef4444 : 0xf59e0b,
      metalness: 0.9,
      roughness: 0.1,
      emissive: id === "A" ? 0x991b1b : 0xd97706,
      emissiveIntensity: 0.5
    });
    const gem = new THREE.Mesh(gemGeo, gemMat);
    gem.position.set(0, 1.05, 0.38);
    gem.castShadow = true;
    kGroup.add(gem);

    // 2. Head & Neck
    const neckGeo = new THREE.CylinderGeometry(0.18, 0.24, 0.55, 8);
    const neck = new THREE.Mesh(neckGeo, furMat);
    neck.position.set(0, 1.85, 0.12);
    neck.rotation.x = -0.25;
    neck.castShadow = true;
    kGroup.add(neck);
    parts.push(neck);

    const headGeo = new THREE.SphereGeometry(0.28, 12, 12);
    const head = new THREE.Mesh(headGeo, furMat);
    head.scale.set(0.85, 1.0, 1.25);
    head.position.set(0, 2.15, 0.22);
    head.castShadow = true;
    kGroup.add(head);
    parts.push(head);

    // Snout
    const muzzleGeo = new THREE.BoxGeometry(0.22, 0.2, 0.35);
    const muzzle = new THREE.Mesh(muzzleGeo, bellyMat);
    muzzle.position.set(0, 2.05, 0.45);
    kGroup.add(muzzle);
    parts.push(muzzle);

    // Dark nose tip
    const noseGeo = new THREE.SphereGeometry(0.07, 8, 8);
    const nose = new THREE.Mesh(noseGeo, darkMat);
    nose.position.set(0, 2.12, 0.62);
    kGroup.add(nose);

    // Tall Kangaroo Ears
    const earGeo = new THREE.ConeGeometry(0.09, 0.45, 6);
    earGeo.rotateZ(Math.PI);
    const leftEar = new THREE.Mesh(earGeo, furMat);
    leftEar.position.set(-0.16, 2.45, 0.15);
    leftEar.rotation.z = -0.22;
    leftEar.rotation.x = -0.15;
    kGroup.add(leftEar);
    parts.push(leftEar);

    const rightEar = new THREE.Mesh(earGeo, furMat);
    rightEar.position.set(0.16, 2.45, 0.15);
    rightEar.rotation.z = 0.22;
    rightEar.rotation.x = -0.15;
    kGroup.add(rightEar);
    parts.push(rightEar);

    // 3. Thick Springy Legs & Long Feet
    const legGeo = new THREE.CylinderGeometry(0.14, 0.08, 0.7, 8);
    const footGeo = new THREE.BoxGeometry(0.14, 0.1, 0.55);

    const leftLegGroup = new THREE.Group();
    leftLegGroup.position.set(-0.25, 0.75, -0.05);
    const leftThigh = new THREE.Mesh(legGeo, furMat);
    leftThigh.position.y = -0.25;
    leftLegGroup.add(leftThigh);
    const leftFoot = new THREE.Mesh(footGeo, darkMat);
    leftFoot.position.set(0, -0.6, 0.18);
    leftLegGroup.add(leftFoot);
    kGroup.add(leftLegGroup);
    parts.push(leftThigh);

    const rightLegGroup = new THREE.Group();
    rightLegGroup.position.set(0.25, 0.75, -0.05);
    const rightThigh = new THREE.Mesh(legGeo, furMat);
    rightThigh.position.y = -0.25;
    rightLegGroup.add(rightThigh);
    const rightFoot = new THREE.Mesh(footGeo, darkMat);
    rightFoot.position.set(0, -0.6, 0.18);
    rightLegGroup.add(rightFoot);
    kGroup.add(rightLegGroup);
    parts.push(rightThigh);

    // 4. Counter-balancing Muscular Tail
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.65, -0.35);
    const tailGeo = new THREE.CylinderGeometry(0.15, 0.05, 1.1, 8);
    tailGeo.rotateX(Math.PI / 3);
    const tailMesh = new THREE.Mesh(tailGeo, furMat);
    tailMesh.position.set(0, 0.2, -0.45);
    tailGroup.add(tailMesh);
    kGroup.add(tailGroup);
    parts.push(tailMesh);

    // 5. Short Forearms
    const armGeo = new THREE.CylinderGeometry(0.06, 0.05, 0.35, 6);
    const leftArm = new THREE.Mesh(armGeo, furMat);
    leftArm.position.set(-0.32, 1.3, 0.2);
    leftArm.rotation.x = -0.6;
    kGroup.add(leftArm);
    parts.push(leftArm);

    const rightArm = new THREE.Mesh(armGeo, furMat);
    rightArm.position.set(0.32, 1.3, 0.2);
    rightArm.rotation.x = -0.6;
    kGroup.add(rightArm);
    parts.push(rightArm);

    // Rotate so kangaroos flee away from player (-Z)
    kGroup.rotation.y = Math.PI;

    return {
      mesh: kGroup,
      meshParts: parts,
      leftLeg: leftLegGroup,
      rightLeg: rightLegGroup,
      tail: tailGroup,
      isFallen: false,
      deathTimer: 0
    };
  }

  setMeshOpacity(mesh, opacity) {
    mesh.traverse((child) => {
      if (child.isMesh && child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach(mat => {
          mat.transparent = true;
          mat.opacity = opacity;
        });
      }
    });
  }

  takeDamage(amount) {
    if (this.isDead) return 0;
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlashTimer = 0.25;

    // Flash meshes red
    this.meshParts.forEach(p => {
      if (p.material && p.material.emissive) {
        p.material.emissive.setHex(0xff1111);
      }
    });

    // Check if one kangaroo falls at half HP
    if (this.hp <= 80 && !this.kangarooA.isFallen) {
      this.kangarooA.isFallen = true;
      this.kangarooA.deathTimer = 0;
    }

    if (this.hp <= 0) {
      this.isDead = true;
      if (!this.kangarooA.isFallen) {
        this.kangarooA.isFallen = true;
        this.kangarooA.deathTimer = 0;
      }
      if (!this.kangarooB.isFallen) {
        this.kangarooB.isFallen = true;
        this.kangarooB.deathTimer = 0;
      }
    }

    return this.hp;
  }

  update(delta, playerPos) {
    if (!this.isDead) {
      this.group.position.z = playerPos.z - this.distanceAhead;

      // Kangaroo A AI & hopping
      this.hopPhaseA += delta * 9.5;
      if (!this.kangarooA.isFallen) {
        this.laneTimerA -= delta;
        if (this.laneTimerA <= 0) {
          const choices = [0, 1].filter(l => l !== this.kangarooA.currentLane);
          this.kangarooA.currentLane = choices[Math.floor(Math.random() * choices.length)];
          this.kangarooA.targetX = this.lanes[this.kangarooA.currentLane];
          this.laneTimerA = 1.8 + Math.random() * 2.0;
        }

        this.kangarooA.mesh.position.x = THREE.MathUtils.lerp(
          this.kangarooA.mesh.position.x,
          this.kangarooA.targetX,
          5.0 * delta
        );

        // High bouncy spring hop
        const hopY = Math.abs(Math.sin(this.hopPhaseA)) * 0.75;
        this.kangarooA.mesh.position.y = hopY;
        this.kangarooA.mesh.rotation.x = Math.sin(this.hopPhaseA) * 0.2;
      } else if (this.kangarooA.mesh.visible) {
        this.kangarooA.deathTimer += delta;
        // Topple on side and rest flat on ground (no endless spinning)
        this.kangarooA.mesh.position.y = THREE.MathUtils.lerp(this.kangarooA.mesh.position.y, 0.22, 5 * delta);
        this.kangarooA.mesh.rotation.z = THREE.MathUtils.lerp(this.kangarooA.mesh.rotation.z, Math.PI * 0.48, 5 * delta);
        this.kangarooA.mesh.rotation.x = THREE.MathUtils.lerp(this.kangarooA.mesh.rotation.x, 0.2, 4 * delta);
        // Drift backward relative to group so fleeing Kangaroo B pulls ahead
        this.kangarooA.mesh.position.z += 10.0 * delta;

        // Fade out after resting flat
        if (this.kangarooA.deathTimer > 1.6) {
          const progress = (this.kangarooA.deathTimer - 1.6) / 1.2;
          const opacity = Math.max(0, 1.0 - progress);
          this.setMeshOpacity(this.kangarooA.mesh, opacity);
          if (this.kangarooA.deathTimer >= 2.8) {
            this.kangarooA.mesh.visible = false;
          }
        }
      }

      // Kangaroo B AI & hopping (faster if partner is fallen!)
      const speedMult = this.kangarooA.isFallen ? 1.4 : 1.0;
      this.hopPhaseB += delta * (9.0 * speedMult);

      if (!this.kangarooB.isFallen) {
        this.laneTimerB -= delta;
        if (this.laneTimerB <= 0) {
          const choices = [1, 2].filter(l => l !== this.kangarooB.currentLane);
          this.kangarooB.currentLane = choices[Math.floor(Math.random() * choices.length)];
          this.kangarooB.targetX = this.lanes[this.kangarooB.currentLane];
          this.laneTimerB = (1.5 + Math.random() * 2.0) / speedMult;
        }

        this.kangarooB.mesh.position.x = THREE.MathUtils.lerp(
          this.kangarooB.mesh.position.x,
          this.kangarooB.targetX,
          (5.5 * speedMult) * delta
        );

        const hopY = Math.abs(Math.sin(this.hopPhaseB)) * 0.75;
        this.kangarooB.mesh.position.y = hopY;
        this.kangarooB.mesh.rotation.x = Math.sin(this.hopPhaseB) * 0.2;
      } else if (this.kangarooB.mesh.visible) {
        this.kangarooB.deathTimer += delta;
        this.kangarooB.mesh.position.y = THREE.MathUtils.lerp(this.kangarooB.mesh.position.y, 0.22, 5 * delta);
        this.kangarooB.mesh.rotation.z = THREE.MathUtils.lerp(this.kangarooB.mesh.rotation.z, -Math.PI * 0.48, 5 * delta);
        this.kangarooB.mesh.rotation.x = THREE.MathUtils.lerp(this.kangarooB.mesh.rotation.x, 0.2, 4 * delta);

        if (this.kangarooB.deathTimer > 1.6) {
          const progress = (this.kangarooB.deathTimer - 1.6) / 1.2;
          const opacity = Math.max(0, 1.0 - progress);
          this.setMeshOpacity(this.kangarooB.mesh, opacity);
          if (this.kangarooB.deathTimer >= 2.8) {
            this.kangarooB.mesh.visible = false;
          }
        }
      }
    } else {
      // Defeated state (both / Kangaroo B)
      if (this.kangarooA.mesh.visible) {
        this.kangarooA.deathTimer += delta;
        this.kangarooA.mesh.position.y = THREE.MathUtils.lerp(this.kangarooA.mesh.position.y, 0.22, 5 * delta);
        this.kangarooA.mesh.rotation.z = THREE.MathUtils.lerp(this.kangarooA.mesh.rotation.z, Math.PI * 0.48, 5 * delta);
        this.kangarooA.mesh.rotation.x = THREE.MathUtils.lerp(this.kangarooA.mesh.rotation.x, 0.2, 4 * delta);
        if (this.kangarooA.deathTimer > 1.6) {
          const progress = (this.kangarooA.deathTimer - 1.6) / 1.2;
          const opacity = Math.max(0, 1.0 - progress);
          this.setMeshOpacity(this.kangarooA.mesh, opacity);
          if (this.kangarooA.deathTimer >= 2.8) {
            this.kangarooA.mesh.visible = false;
          }
        }
      }

      if (this.kangarooB.mesh.visible) {
        this.kangarooB.deathTimer += delta;
        this.kangarooB.mesh.position.y = THREE.MathUtils.lerp(this.kangarooB.mesh.position.y, 0.22, 5 * delta);
        this.kangarooB.mesh.rotation.z = THREE.MathUtils.lerp(this.kangarooB.mesh.rotation.z, -Math.PI * 0.48, 5 * delta);
        this.kangarooB.mesh.rotation.x = THREE.MathUtils.lerp(this.kangarooB.mesh.rotation.x, 0.2, 4 * delta);
        if (this.kangarooB.deathTimer > 1.6) {
          const progress = (this.kangarooB.deathTimer - 1.6) / 1.2;
          const opacity = Math.max(0, 1.0 - progress);
          this.setMeshOpacity(this.kangarooB.mesh, opacity);
          if (this.kangarooB.deathTimer >= 2.8) {
            this.kangarooB.mesh.visible = false;
          }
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

  reset() {
    this.hp = this.maxHp;
    this.isDead = false;
    this.kangarooA.isFallen = false;
    this.kangarooA.deathTimer = 0;
    this.kangarooA.mesh.visible = true;
    this.setMeshOpacity(this.kangarooA.mesh, 1.0);

    this.kangarooB.isFallen = false;
    this.kangarooB.deathTimer = 0;
    this.kangarooB.mesh.visible = true;
    this.setMeshOpacity(this.kangarooB.mesh, 1.0);

    this.kangarooA.currentLane = 0;
    this.kangarooA.targetX = this.lanes[0];
    this.kangarooA.mesh.position.set(this.lanes[0], 0, 0);
    this.kangarooA.mesh.rotation.set(0, Math.PI, 0);

    this.kangarooB.currentLane = 2;
    this.kangarooB.targetX = this.lanes[2];
    this.kangarooB.mesh.position.set(this.lanes[2], 0, 0);
    this.kangarooB.mesh.rotation.set(0, Math.PI, 0);

    this.laneTimerA = 2.0;
    this.laneTimerB = 3.2;
    this.hopPhaseA = 0;
    this.hopPhaseB = Math.PI * 0.5;
    this.hitFlashTimer = 0;
    this.group.position.set(0, 0, -this.distanceAhead);
  }

  destroy() {
    this.scene.remove(this.group);
  }
}

// ============================================================================
// LEVEL 3: 🦍 SILVERBACK GORILLA
// ============================================================================
export class GorillaBoss {
  constructor(scene) {
    this.scene = scene;
    this.name = "SILVERBACK GORILLA";
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.maxHp = 240;
    this.hp = 240;
    this.isDead = false;
    this.deathTimer = 0;
    this.distanceAhead = 26;
    this.lanes = [-2.6, 0, 2.6];
    this.currentLane = 1;
    this.targetX = 0;
    this.laneChangeTimer = 2.2;
    this.hitFlashTimer = 0;
    this.meshParts = [];

    this.createProceduralGorilla();
  }

  createProceduralGorilla() {
    this.model = new THREE.Group();

    const charcoalFurMat = new THREE.MeshStandardMaterial({
      color: 0x18181b, // Jet black/charcoal
      roughness: 0.88,
      metalness: 0.05
    });

    const silverMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8, // Silverback hair crest
      roughness: 0.75,
      metalness: 0.15
    });

    const skinMat = new THREE.MeshStandardMaterial({
      color: 0x27272a, // Leathery face
      roughness: 0.6
    });

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b }); // Glowing amber eyes

    // 1. Massive Hunched Torso
    const torsoGeo = new THREE.BoxGeometry(1.3, 1.4, 1.1);
    const torso = new THREE.Mesh(torsoGeo, charcoalFurMat);
    torso.position.set(0, 1.35, 0);
    torso.rotation.x = 0.2;
    torso.castShadow = true;
    this.model.add(torso);
    this.meshParts.push(torso);

    // Silverback crest slab across shoulders and spine
    const crestGeo = new THREE.BoxGeometry(1.15, 0.9, 0.45);
    const crest = new THREE.Mesh(crestGeo, silverMat);
    crest.position.set(0, 1.5, -0.45);
    crest.rotation.x = 0.15;
    crest.castShadow = true;
    this.model.add(crest);
    this.meshParts.push(crest);

    // 2. Powerful Broad Head
    const headGeo = new THREE.BoxGeometry(0.75, 0.8, 0.75);
    const head = new THREE.Mesh(headGeo, charcoalFurMat);
    head.position.set(0, 2.1, 0.28);
    head.castShadow = true;
    this.model.add(head);
    this.meshParts.push(head);

    // Sagittal crest (tall crown on top of head)
    const sagittalGeo = new THREE.BoxGeometry(0.4, 0.35, 0.65);
    const sagittal = new THREE.Mesh(sagittalGeo, charcoalFurMat);
    sagittal.position.set(0, 2.52, 0.25);
    this.model.add(sagittal);
    this.meshParts.push(sagittal);

    // Brow ridge and muzzle
    const browGeo = new THREE.BoxGeometry(0.68, 0.22, 0.28);
    const brow = new THREE.Mesh(browGeo, skinMat);
    brow.position.set(0, 2.18, 0.68);
    this.model.add(brow);
    this.meshParts.push(brow);

    const muzzleGeo = new THREE.BoxGeometry(0.6, 0.42, 0.35);
    const muzzle = new THREE.Mesh(muzzleGeo, skinMat);
    muzzle.position.set(0, 1.88, 0.72);
    this.model.add(muzzle);
    this.meshParts.push(muzzle);

    // Eyes
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), eyeMat);
    leftEye.position.set(-0.2, 2.18, 0.8);
    this.model.add(leftEye);

    const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), eyeMat);
    rightEye.position.set(0.2, 2.18, 0.8);
    this.model.add(rightEye);

    // 3. Heavy Knuckle-Walking Front Arms
    const armGeo = new THREE.BoxGeometry(0.38, 1.5, 0.42);
    const handGeo = new THREE.BoxGeometry(0.42, 0.35, 0.42);

    this.leftArmGroup = new THREE.Group();
    this.leftArmGroup.position.set(-0.82, 1.6, 0.25);
    const lArm = new THREE.Mesh(armGeo, charcoalFurMat);
    lArm.position.y = -0.65;
    this.leftArmGroup.add(lArm);
    const lHand = new THREE.Mesh(handGeo, skinMat);
    lHand.position.set(0, -1.35, 0.08);
    this.leftArmGroup.add(lHand);
    this.model.add(this.leftArmGroup);
    this.meshParts.push(lArm, lHand);

    this.rightArmGroup = new THREE.Group();
    this.rightArmGroup.position.set(0.82, 1.6, 0.25);
    const rArm = new THREE.Mesh(armGeo, charcoalFurMat);
    rArm.position.y = -0.65;
    this.rightArmGroup.add(rArm);
    const rHand = new THREE.Mesh(handGeo, skinMat);
    rHand.position.set(0, -1.35, 0.08);
    this.rightArmGroup.add(rHand);
    this.model.add(this.rightArmGroup);
    this.meshParts.push(rArm, rHand);

    // 4. Short Muscular Hind Legs
    const legGeo = new THREE.BoxGeometry(0.4, 0.8, 0.4);
    const lLeg = new THREE.Mesh(legGeo, charcoalFurMat);
    lLeg.position.set(-0.45, 0.45, -0.4);
    this.model.add(lLeg);
    this.meshParts.push(lLeg);

    const rLeg = new THREE.Mesh(legGeo, charcoalFurMat);
    rLeg.position.set(0.45, 0.45, -0.4);
    this.model.add(rLeg);
    this.meshParts.push(rLeg);

    // Face -Z direction (running away from player)
    this.model.rotation.y = Math.PI;
    this.model.scale.set(1.4, 1.4, 1.4);

    this.group.add(this.model);
  }

  setOpacity(opacity) {
    this.group.traverse((child) => {
      if (child.isMesh && child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach(mat => {
          mat.transparent = true;
          mat.opacity = opacity;
        });
      }
    });
  }

  takeDamage(amount) {
    if (this.isDead) return 0;
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlashTimer = 0.25;

    this.meshParts.forEach(p => {
      if (p.material && p.material.emissive) {
        p.material.emissive.setHex(0xff1111);
      }
    });

    if (this.hp <= 0 && !this.isDead) {
      this.isDead = true;
      this.deathTimer = 0;
    }
    return this.hp;
  }

  update(delta, playerPos) {
    if (!this.isDead) {
      this.group.position.z = playerPos.z - this.distanceAhead;

      this.laneChangeTimer -= delta;
      if (this.laneChangeTimer <= 0) {
        const choices = [0, 1, 2].filter(l => l !== this.currentLane);
        this.currentLane = choices[Math.floor(Math.random() * choices.length)];
        this.targetX = this.lanes[this.currentLane];
        this.laneChangeTimer = 1.9 + Math.random() * 2.1;
      }

      this.group.position.x = THREE.MathUtils.lerp(
        this.group.position.x,
        this.targetX,
        4.2 * delta
      );

      // Heavy knuckle-gallop animation
      const time = Date.now() * 0.01;
      this.group.position.y = Math.abs(Math.sin(time * 1.4)) * 0.4;
      this.leftArmGroup.rotation.x = Math.sin(time) * 0.85;
      this.rightArmGroup.rotation.x = -Math.sin(time) * 0.85;
    } else {
      this.deathTimer += delta;
      this.group.position.y = THREE.MathUtils.lerp(this.group.position.y, 0.22, 5 * delta);
      this.model.rotation.z = THREE.MathUtils.lerp(this.model.rotation.z, Math.PI * 0.48, 5 * delta);
      this.model.rotation.x = THREE.MathUtils.lerp(this.model.rotation.x, 0.2, 4 * delta);
      this.leftArmGroup.rotation.x = THREE.MathUtils.lerp(this.leftArmGroup.rotation.x, 0.3, 4 * delta);
      this.rightArmGroup.rotation.x = THREE.MathUtils.lerp(this.rightArmGroup.rotation.x, -0.3, 4 * delta);

      if (this.deathTimer > 1.6) {
        const progress = (this.deathTimer - 1.6) / 1.2;
        const opacity = Math.max(0, 1.0 - progress);
        this.setOpacity(opacity);
        if (this.deathTimer >= 2.8) {
          this.group.visible = false;
        }
      }
    }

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

// ============================================================================
// LEVEL 4: 🦓 SAVANNA ZEBRA
// ============================================================================
export class ZebraBoss {
  constructor(scene) {
    this.scene = scene;
    this.name = "SAVANNA ZEBRA";
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.maxHp = 300;
    this.hp = 300;
    this.isDead = false;
    this.deathTimer = 0;
    this.distanceAhead = 27;
    this.lanes = [-2.6, 0, 2.6];
    this.currentLane = 1;
    this.targetX = 0;
    this.laneChangeTimer = 1.4; // Rapid sprinter switches
    this.hitFlashTimer = 0;
    this.meshParts = [];

    this.createProceduralZebra();
  }

  createProceduralZebra() {
    this.model = new THREE.Group();

    const whiteMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.65
    });

    const blackStripeMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a, // Deep midnight black stripe
      roughness: 0.7
    });

    const darkMuzzleMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.6
    });

    // 1. Barrel Body with alternating stripe rings
    const bodyGroup = new THREE.Group();
    bodyGroup.position.set(0, 1.4, 0);

    const bodySegmentGeo = new THREE.CylinderGeometry(0.48, 0.5, 0.35, 12);
    bodySegmentGeo.rotateX(Math.PI / 2);

    for (let i = -3; i <= 3; i++) {
      const mat = Math.abs(i) % 2 === 0 ? whiteMat : blackStripeMat;
      const seg = new THREE.Mesh(bodySegmentGeo, mat);
      seg.position.z = i * 0.32;
      seg.castShadow = true;
      bodyGroup.add(seg);
      this.meshParts.push(seg);
    }
    this.model.add(bodyGroup);

    // 2. High Arched Neck
    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 1.85, 0.85);

    const neckSegGeo = new THREE.CylinderGeometry(0.24, 0.34, 0.28, 10);
    neckSegGeo.rotateX(0.4);
    for (let i = 0; i < 4; i++) {
      const mat = i % 2 === 0 ? whiteMat : blackStripeMat;
      const nSeg = new THREE.Mesh(neckSegGeo, mat);
      nSeg.position.set(0, i * 0.26, i * 0.12);
      nSeg.castShadow = true;
      neckGroup.add(nSeg);
      this.meshParts.push(nSeg);
    }

    // Upright Striped Mohawk Mane
    const maneGeo = new THREE.BoxGeometry(0.08, 1.1, 0.45);
    const mane = new THREE.Mesh(maneGeo, blackStripeMat);
    mane.position.set(0, 0.55, -0.15);
    mane.rotation.x = -0.4;
    neckGroup.add(mane);
    this.meshParts.push(mane);

    this.model.add(neckGroup);

    // 3. Head & Snout
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.75, 1.35);

    const headGeo = new THREE.BoxGeometry(0.36, 0.42, 0.65);
    const head = new THREE.Mesh(headGeo, whiteMat);
    head.position.set(0, 0, 0);
    head.castShadow = true;
    headGroup.add(head);
    this.meshParts.push(head);

    const muzzleGeo = new THREE.BoxGeometry(0.32, 0.32, 0.4);
    const muzzle = new THREE.Mesh(muzzleGeo, darkMuzzleMat);
    muzzle.position.set(0, -0.08, 0.42);
    headGroup.add(muzzle);
    this.meshParts.push(muzzle);

    // Pointed Ears
    const earGeo = new THREE.ConeGeometry(0.08, 0.32, 6);
    const lEar = new THREE.Mesh(earGeo, whiteMat);
    lEar.position.set(-0.16, 0.32, -0.15);
    lEar.rotation.z = -0.25;
    headGroup.add(lEar);
    this.meshParts.push(lEar);

    const rEar = new THREE.Mesh(earGeo, whiteMat);
    rEar.position.set(0.16, 0.32, -0.15);
    rEar.rotation.z = 0.25;
    headGroup.add(rEar);
    this.meshParts.push(rEar);

    this.model.add(headGroup);

    // 4. Slender Galloping Legs
    const legGeo = new THREE.CylinderGeometry(0.1, 0.08, 1.25, 8);
    const hoofGeo = new THREE.CylinderGeometry(0.1, 0.12, 0.18, 8);

    const makeLeg = (x, z) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(x, 1.2, z);
      const leg = new THREE.Mesh(legGeo, whiteMat);
      leg.position.y = -0.55;
      legPivot.add(leg);
      const hoof = new THREE.Mesh(hoofGeo, darkMuzzleMat);
      hoof.position.y = -1.15;
      legPivot.add(hoof);
      this.model.add(legPivot);
      this.meshParts.push(leg, hoof);
      return legPivot;
    };

    this.legFL = makeLeg(-0.35, 0.7);
    this.legFR = makeLeg(0.35, 0.7);
    this.legBL = makeLeg(-0.35, -0.7);
    this.legBR = makeLeg(0.35, -0.7);

    // Swishing Tail
    const tailGeo = new THREE.CylinderGeometry(0.06, 0.12, 0.85, 6);
    this.tail = new THREE.Mesh(tailGeo, blackStripeMat);
    this.tail.position.set(0, 1.25, -1.1);
    this.tail.rotation.x = -0.4;
    this.model.add(this.tail);
    this.meshParts.push(this.tail);

    this.model.rotation.y = Math.PI;
    this.model.scale.set(1.25, 1.25, 1.25);
    this.group.add(this.model);
  }

  setOpacity(opacity) {
    this.group.traverse((child) => {
      if (child.isMesh && child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach(mat => {
          mat.transparent = true;
          mat.opacity = opacity;
        });
      }
    });
  }

  takeDamage(amount) {
    if (this.isDead) return 0;
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlashTimer = 0.25;

    this.meshParts.forEach(p => {
      if (p.material && p.material.emissive) {
        p.material.emissive.setHex(0xff1111);
      }
    });

    if (this.hp <= 0 && !this.isDead) {
      this.isDead = true;
      this.deathTimer = 0;
    }
    return this.hp;
  }

  update(delta, playerPos) {
    if (!this.isDead) {
      this.group.position.z = playerPos.z - this.distanceAhead;

      this.laneChangeTimer -= delta;
      if (this.laneChangeTimer <= 0) {
        const choices = [0, 1, 2].filter(l => l !== this.currentLane);
        this.currentLane = choices[Math.floor(Math.random() * choices.length)];
        this.targetX = this.lanes[this.currentLane];
        this.laneChangeTimer = 1.1 + Math.random() * 1.3; // Quick erratic cuts
      }

      this.group.position.x = THREE.MathUtils.lerp(
        this.group.position.x,
        this.targetX,
        6.5 * delta
      );

      // Fast four-beat gallop cycle
      const time = Date.now() * 0.016;
      this.group.position.y = Math.abs(Math.sin(time * 2)) * 0.35;
      this.legFL.rotation.x = Math.sin(time) * 0.9;
      this.legFR.rotation.x = -Math.sin(time) * 0.9;
      this.legBL.rotation.x = -Math.sin(time) * 0.9;
      this.legBR.rotation.x = Math.sin(time) * 0.9;
      this.tail.rotation.z = Math.sin(time * 1.5) * 0.5;
    } else {
      this.deathTimer += delta;
      this.group.position.y = THREE.MathUtils.lerp(this.group.position.y, 0.22, 5 * delta);
      this.model.rotation.z = THREE.MathUtils.lerp(this.model.rotation.z, Math.PI * 0.48, 5 * delta);
      this.model.rotation.x = THREE.MathUtils.lerp(this.model.rotation.x, 0.2, 4 * delta);

      if (this.deathTimer > 1.6) {
        const progress = (this.deathTimer - 1.6) / 1.2;
        const opacity = Math.max(0, 1.0 - progress);
        this.setOpacity(opacity);
        if (this.deathTimer >= 2.8) {
          this.group.visible = false;
        }
      }
    }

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

// ============================================================================
// LEVEL 5: 🐺 SPOTTED HYENA
// ============================================================================
export class HyenaBoss {
  constructor(scene) {
    this.scene = scene;
    this.name = "SHADOW HYENA";
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.maxHp = 380;
    this.hp = 380;
    this.isDead = false;
    this.deathTimer = 0;
    this.distanceAhead = 25;
    this.lanes = [-2.6, 0, 2.6];
    this.currentLane = 1;
    this.targetX = 0;
    this.laneChangeTimer = 1.3;
    this.hitFlashTimer = 0;
    this.meshParts = [];

    this.createProceduralHyena();
  }

  createProceduralHyena() {
    this.model = new THREE.Group();

    const sandMat = new THREE.MeshStandardMaterial({
      color: 0xb45309, // Ochre / tawny gold
      roughness: 0.8
    });

    const spotMat = new THREE.MeshStandardMaterial({
      color: 0x451a03, // Dark spotted brown
      roughness: 0.85
    });

    const darkMuzzleMat = new THREE.MeshStandardMaterial({
      color: 0x1f2937,
      roughness: 0.6
    });

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xef4444 }); // Menacing red eyes

    // 1. Sloping Torso (High front shoulders, low hindquarters)
    const torsoFrontGeo = new THREE.BoxGeometry(0.9, 1.1, 0.9);
    const torsoFront = new THREE.Mesh(torsoFrontGeo, sandMat);
    torsoFront.position.set(0, 1.35, 0.35);
    torsoFront.castShadow = true;
    this.model.add(torsoFront);
    this.meshParts.push(torsoFront);

    const torsoRearGeo = new THREE.BoxGeometry(0.75, 0.8, 0.85);
    const torsoRear = new THREE.Mesh(torsoRearGeo, sandMat);
    torsoRear.position.set(0, 1.0, -0.45);
    torsoRear.castShadow = true;
    this.model.add(torsoRear);
    this.meshParts.push(torsoRear);

    // Spots on back
    for (let i = -2; i <= 2; i++) {
      const spotGeo = new THREE.BoxGeometry(0.25, 0.08, 0.25);
      const spot = new THREE.Mesh(spotGeo, spotMat);
      spot.position.set((i % 2 === 0 ? 0.28 : -0.28), 1.45, i * 0.25);
      this.model.add(spot);
      this.meshParts.push(spot);
    }

    // 2. Thick Muscular Neck & Snapping Head
    const neckGeo = new THREE.BoxGeometry(0.65, 0.75, 0.65);
    const neck = new THREE.Mesh(neckGeo, sandMat);
    neck.position.set(0, 1.6, 0.85);
    neck.rotation.x = -0.3;
    this.model.add(neck);
    this.meshParts.push(neck);

    const headGeo = new THREE.BoxGeometry(0.6, 0.55, 0.65);
    const head = new THREE.Mesh(headGeo, sandMat);
    head.position.set(0, 1.85, 1.25);
    this.model.add(head);
    this.meshParts.push(head);

    // Powerful dark jaw
    const jawGeo = new THREE.BoxGeometry(0.45, 0.35, 0.5);
    const jaw = new THREE.Mesh(jawGeo, darkMuzzleMat);
    jaw.position.set(0, 1.68, 1.6);
    this.model.add(jaw);
    this.meshParts.push(jaw);

    // Red Eyes
    const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeMat);
    lEye.position.set(-0.2, 1.95, 1.55);
    this.model.add(lEye);

    const rEye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeMat);
    rEye.position.set(0.2, 1.95, 1.55);
    this.model.add(rEye);

    // Rounded characteristic hyena ears
    const earGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.06, 10);
    earGeo.rotateZ(Math.PI / 2);
    const lEar = new THREE.Mesh(earGeo, spotMat);
    lEar.position.set(-0.35, 2.2, 1.15);
    this.model.add(lEar);
    this.meshParts.push(lEar);

    const rEar = new THREE.Mesh(earGeo, spotMat);
    rEar.position.set(0.35, 2.2, 1.15);
    this.model.add(rEar);
    this.meshParts.push(rEar);

    // 3. Legs (Taller front legs, shorter hind legs)
    const frontLegGeo = new THREE.BoxGeometry(0.24, 1.1, 0.24);
    const rearLegGeo = new THREE.BoxGeometry(0.22, 0.8, 0.22);

    this.lFrontLeg = new THREE.Mesh(frontLegGeo, darkMuzzleMat);
    this.lFrontLeg.position.set(-0.38, 0.55, 0.45);
    this.model.add(this.lFrontLeg);
    this.meshParts.push(this.lFrontLeg);

    this.rFrontLeg = new THREE.Mesh(frontLegGeo, darkMuzzleMat);
    this.rFrontLeg.position.set(0.38, 0.55, 0.45);
    this.model.add(this.rFrontLeg);
    this.meshParts.push(this.rFrontLeg);

    this.lRearLeg = new THREE.Mesh(rearLegGeo, darkMuzzleMat);
    this.lRearLeg.position.set(-0.32, 0.4, -0.5);
    this.model.add(this.lRearLeg);
    this.meshParts.push(this.lRearLeg);

    this.rRearLeg = new THREE.Mesh(rearLegGeo, darkMuzzleMat);
    this.rRearLeg.position.set(0.32, 0.4, -0.5);
    this.model.add(this.rRearLeg);
    this.meshParts.push(this.rRearLeg);

    this.model.rotation.y = Math.PI;
    this.model.scale.set(1.3, 1.3, 1.3);
    this.group.add(this.model);
  }

  setOpacity(opacity) {
    this.group.traverse((child) => {
      if (child.isMesh && child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach(mat => {
          mat.transparent = true;
          mat.opacity = opacity;
        });
      }
    });
  }

  takeDamage(amount) {
    if (this.isDead) return 0;
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlashTimer = 0.25;

    this.meshParts.forEach(p => {
      if (p.material && p.material.emissive) {
        p.material.emissive.setHex(0xff1111);
      }
    });

    if (this.hp <= 0 && !this.isDead) {
      this.isDead = true;
      this.deathTimer = 0;
    }
    return this.hp;
  }

  update(delta, playerPos) {
    if (!this.isDead) {
      this.group.position.z = playerPos.z - this.distanceAhead;

      this.laneChangeTimer -= delta;
      if (this.laneChangeTimer <= 0) {
        const choices = [0, 1, 2].filter(l => l !== this.currentLane);
        this.currentLane = choices[Math.floor(Math.random() * choices.length)];
        this.targetX = this.lanes[this.currentLane];
        this.laneChangeTimer = 1.0 + Math.random() * 1.5;
      }

      this.group.position.x = THREE.MathUtils.lerp(
        this.group.position.x,
        this.targetX,
        5.8 * delta
      );

      // Slinking predatory trot
      const time = Date.now() * 0.015;
      this.group.position.y = Math.abs(Math.sin(time * 1.8)) * 0.25;
      this.lFrontLeg.rotation.x = Math.sin(time) * 0.8;
      this.rFrontLeg.rotation.x = -Math.sin(time) * 0.8;
      this.lRearLeg.rotation.x = -Math.sin(time) * 0.8;
      this.rRearLeg.rotation.x = Math.sin(time) * 0.8;
    } else {
      this.deathTimer += delta;
      this.group.position.y = THREE.MathUtils.lerp(this.group.position.y, 0.22, 5 * delta);
      this.model.rotation.z = THREE.MathUtils.lerp(this.model.rotation.z, Math.PI * 0.48, 5 * delta);
      this.model.rotation.x = THREE.MathUtils.lerp(this.model.rotation.x, 0.2, 4 * delta);

      if (this.deathTimer > 1.6) {
        const progress = (this.deathTimer - 1.6) / 1.2;
        const opacity = Math.max(0, 1.0 - progress);
        this.setOpacity(opacity);
        if (this.deathTimer >= 2.8) {
          this.group.visible = false;
        }
      }
    }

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

// ============================================================================
// LEVEL 6: 🦒 TOWERING GIRAFFE (THE CLIMACTIC TITAN)
// ============================================================================
export class GiraffeBoss {
  constructor(scene) {
    this.scene = scene;
    this.name = "TOWERING GIRAFFE";
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.maxHp = 480;
    this.hp = 480;
    this.isDead = false;
    this.deathTimer = 0;
    this.distanceAhead = 28;
    this.lanes = [-2.6, 0, 2.6];
    this.currentLane = 1;
    this.targetX = 0;
    this.laneChangeTimer = 1.6;
    this.hitFlashTimer = 0;
    this.meshParts = [];

    this.createProceduralGiraffe();
  }

  createProceduralGiraffe() {
    this.model = new THREE.Group();

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b, // Amber gold base coat
      roughness: 0.75
    });

    const spotMat = new THREE.MeshStandardMaterial({
      color: 0x78350f, // Deep mahogany reticulated patches
      roughness: 0.8
    });

    const crownMat = new THREE.MeshStandardMaterial({
      color: 0xef4444, // Glowing crimson blood eclipse horns
      emissive: 0x991b1b,
      emissiveIntensity: 0.6
    });

    // 1. Massive Elevated Torso
    const torsoGeo = new THREE.BoxGeometry(1.2, 1.4, 1.8);
    const torso = new THREE.Mesh(torsoGeo, goldMat);
    torso.position.set(0, 3.2, 0);
    torso.rotation.x = 0.2; // Slopes up toward neck
    torso.castShadow = true;
    this.model.add(torso);
    this.meshParts.push(torso);

    // Reticulated geometric spots on torso
    for (let i = -2; i <= 2; i++) {
      const spot = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.45, 0.06), spotMat);
      spot.position.set(0.62, 3.2 + (i * 0.2), i * 0.4);
      this.model.add(spot);
      this.meshParts.push(spot);

      const spotL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.45, 0.06), spotMat);
      spotL.position.set(-0.62, 3.2 + (i * 0.2), i * 0.4);
      this.model.add(spotL);
      this.meshParts.push(spotL);
    }

    // 2. Towering 5-Segment Neck
    const neckBase = new THREE.Group();
    neckBase.position.set(0, 3.8, 0.85);

    const segGeo = new THREE.CylinderGeometry(0.24, 0.32, 0.7, 8);
    for (let s = 0; s < 5; s++) {
      const mat = s % 2 === 0 ? goldMat : spotMat;
      const seg = new THREE.Mesh(segGeo, mat);
      seg.position.set(0, s * 0.65, s * 0.15);
      seg.rotation.x = -0.15;
      neckBase.add(seg);
      this.meshParts.push(seg);
    }
    this.model.add(neckBase);

    // 3. Head & Ossicones (Horns)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 7.3, 1.75); // Towers over 7 meters in the sky!

    const headGeo = new THREE.BoxGeometry(0.42, 0.45, 0.75);
    const head = new THREE.Mesh(headGeo, goldMat);
    headGroup.add(head);
    this.meshParts.push(head);

    const muzzleGeo = new THREE.BoxGeometry(0.35, 0.35, 0.45);
    const muzzle = new THREE.Mesh(muzzleGeo, spotMat);
    muzzle.position.set(0, -0.1, 0.5);
    headGroup.add(muzzle);
    this.meshParts.push(muzzle);

    // Twin Ossicones (Horns with crimson glow)
    const hornGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.4, 6);
    const lHorn = new THREE.Mesh(hornGeo, crownMat);
    lHorn.position.set(-0.16, 0.42, 0);
    headGroup.add(lHorn);
    this.meshParts.push(lHorn);

    const rHorn = new THREE.Mesh(hornGeo, crownMat);
    rHorn.position.set(0.16, 0.42, 0);
    headGroup.add(rHorn);
    this.meshParts.push(rHorn);

    this.model.add(headGroup);

    // 4. Stilt-Like Towering Legs
    const legGeo = new THREE.CylinderGeometry(0.12, 0.1, 3.1, 8);
    const makeStiltLeg = (x, z) => {
      const p = new THREE.Group();
      p.position.set(x, 2.9, z);
      const l = new THREE.Mesh(legGeo, goldMat);
      l.position.y = -1.5;
      p.add(l);
      this.model.add(p);
      this.meshParts.push(l);
      return p;
    };

    this.legFL = makeStiltLeg(-0.45, 0.7);
    this.legFR = makeStiltLeg(0.45, 0.7);
    this.legBL = makeStiltLeg(-0.45, -0.7);
    this.legBR = makeStiltLeg(0.45, -0.7);

    this.model.rotation.y = Math.PI;
    this.model.scale.set(1.15, 1.15, 1.15);
    this.group.add(this.model);
  }

  setOpacity(opacity) {
    this.group.traverse((child) => {
      if (child.isMesh && child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach(mat => {
          mat.transparent = true;
          mat.opacity = opacity;
        });
      }
    });
  }

  takeDamage(amount) {
    if (this.isDead) return 0;
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlashTimer = 0.25;

    this.meshParts.forEach(p => {
      if (p.material && p.material.emissive) {
        p.material.emissive.setHex(0xff1111);
      }
    });

    if (this.hp <= 0 && !this.isDead) {
      this.isDead = true;
      this.deathTimer = 0;
    }
    return this.hp;
  }

  update(delta, playerPos) {
    if (!this.isDead) {
      this.group.position.z = playerPos.z - this.distanceAhead;

      this.laneChangeTimer -= delta;
      if (this.laneChangeTimer <= 0) {
        const choices = [0, 1, 2].filter(l => l !== this.currentLane);
        this.currentLane = choices[Math.floor(Math.random() * choices.length)];
        this.targetX = this.lanes[this.currentLane];
        this.laneChangeTimer = 1.3 + Math.random() * 1.5;
      }

      this.group.position.x = THREE.MathUtils.lerp(
        this.group.position.x,
        this.targetX,
        4.8 * delta
      );

      // Graceful high-stride pendulum leg cycle
      const time = Date.now() * 0.009;
      this.group.position.y = Math.abs(Math.sin(time * 1.5)) * 0.35;
      this.legFL.rotation.x = Math.sin(time) * 0.7;
      this.legFR.rotation.x = -Math.sin(time) * 0.7;
      this.legBL.rotation.x = -Math.sin(time) * 0.7;
      this.legBR.rotation.x = Math.sin(time) * 0.7;
    } else {
      this.deathTimer += delta;
      this.group.position.y = THREE.MathUtils.lerp(this.group.position.y, 0.25, 4 * delta);
      this.model.rotation.z = THREE.MathUtils.lerp(this.model.rotation.z, Math.PI * 0.48, 4 * delta);
      this.model.rotation.x = THREE.MathUtils.lerp(this.model.rotation.x, 0.2, 3.5 * delta);

      if (this.deathTimer > 1.6) {
        const progress = (this.deathTimer - 1.6) / 1.2;
        const opacity = Math.max(0, 1.0 - progress);
        this.setOpacity(opacity);
        if (this.deathTimer >= 2.8) {
          this.group.visible = false;
        }
      }
    }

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

// ============================================================================
// BOSS FACTORY
// ============================================================================
export function createBossForLevel(levelId, scene) {
  switch (parseInt(levelId, 10)) {
    case 1:
      // Level 1: Original Monkey (Preserved 100% untouched)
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
    default:
      return new MonkeyBoss(scene);
  }
}
