import * as THREE from 'three';

export class MonkeyBoss {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    // Boss Stats
    this.maxHp = 100;
    this.hp = 100;
    this.isDead = false;
    this.deathTimer = 0;

    // Relative positioning ahead of player
    this.distanceAhead = 26; // units in front
    this.lanes = [-2.6, 0, 2.6];
    this.currentLane = 1;
    this.targetX = 0;
    this.laneChangeTimer = 2.5;

    // Visual feedback
    this.hitFlashTimer = 0;
    this.meshParts = [];

    // Create 3D stylized monkey
    this.createProceduralMonkey();
  }

  createProceduralMonkey() {
    this.monkeyModel = new THREE.Group();

    const furMat = new THREE.MeshStandardMaterial({
      color: 0x854d0e, // Rich golden-brown fur
      roughness: 0.8,
      metalness: 0.1
    });

    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xfde047, // Bright banana/tan face
      roughness: 0.6
    });

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.8,
      roughness: 0.2
    });

    // 1. Torso
    const bodyGeo = new THREE.SphereGeometry(0.5, 16, 16);
    this.body = new THREE.Mesh(bodyGeo, furMat);
    this.body.scale.set(0.85, 1.1, 0.75);
    this.body.position.y = 0.9;
    this.body.castShadow = true;
    this.monkeyModel.add(this.body);
    this.meshParts.push(this.body);

    // 2. Head
    const headGeo = new THREE.SphereGeometry(0.38, 16, 16);
    this.head = new THREE.Mesh(headGeo, furMat);
    this.head.position.set(0, 1.55, 0);
    this.head.castShadow = true;
    this.monkeyModel.add(this.head);
    this.meshParts.push(this.head);

    // Face / Snout
    const snoutGeo = new THREE.SphereGeometry(0.22, 12, 12);
    const snout = new THREE.Mesh(snoutGeo, skinMat);
    snout.scale.set(0.9, 0.7, 1.1);
    snout.position.set(0, 1.48, 0.22);
    this.monkeyModel.add(snout);
    this.meshParts.push(snout);

    // Eyes
    const eyeGeo = new THREE.SphereGeometry(0.06, 8, 8);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.12, 1.62, 0.32);
    this.monkeyModel.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.12, 1.62, 0.32);
    this.monkeyModel.add(rightEye);

    // Ears
    const earGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.05, 12);
    earGeo.rotateZ(Math.PI / 2);
    
    const leftEar = new THREE.Mesh(earGeo, skinMat);
    leftEar.position.set(-0.42, 1.6, 0);
    this.monkeyModel.add(leftEar);
    this.meshParts.push(leftEar);

    const rightEar = new THREE.Mesh(earGeo, skinMat);
    rightEar.position.set(0.42, 1.6, 0);
    this.monkeyModel.add(rightEar);
    this.meshParts.push(rightEar);

    // Stolen Golden Idol on back (Objective!)
    const idolGeo = new THREE.CylinderGeometry(0.12, 0.16, 0.45, 8);
    const idol = new THREE.Mesh(idolGeo, goldMat);
    idol.position.set(0, 1.05, -0.4);
    idol.rotation.x = 0.3;
    idol.castShadow = true;
    this.monkeyModel.add(idol);

    // Curled Tail (Toruses / curve)
    const tailGeo = new THREE.TorusGeometry(0.35, 0.08, 8, 24, Math.PI * 1.4);
    this.tail = new THREE.Mesh(tailGeo, furMat);
    this.tail.position.set(0, 0.8, -0.4);
    this.tail.rotation.y = Math.PI / 2;
    this.tail.rotation.x = -0.5;
    this.monkeyModel.add(this.tail);
    this.meshParts.push(this.tail);

    // Arms
    const armGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.55, 8);
    this.leftArm = new THREE.Mesh(armGeo, furMat);
    this.leftArm.position.set(-0.45, 0.95, 0.1);
    this.leftArm.castShadow = true;
    this.monkeyModel.add(this.leftArm);

    this.rightArm = new THREE.Mesh(armGeo, furMat);
    this.rightArm.position.set(0.45, 0.95, 0.1);
    this.rightArm.castShadow = true;
    this.monkeyModel.add(this.rightArm);

    // Legs
    const legGeo = new THREE.CylinderGeometry(0.1, 0.08, 0.45, 8);
    this.leftLeg = new THREE.Mesh(legGeo, furMat);
    this.leftLeg.position.set(-0.24, 0.35, 0);
    this.leftLeg.castShadow = true;
    this.monkeyModel.add(this.leftLeg);

    this.rightLeg = new THREE.Mesh(legGeo, furMat);
    this.rightLeg.position.set(0.24, 0.35, 0);
    this.rightLeg.castShadow = true;
    this.monkeyModel.add(this.rightLeg);

    // Face forward (-Z direction, facing away from player as it flees)
    this.monkeyModel.rotation.y = Math.PI;
    this.monkeyModel.scale.set(1.35, 1.35, 1.35);

    // Glowing golden aura ring floating above monkey head
    const haloGeo = new THREE.TorusGeometry(0.35, 0.04, 8, 20);
    haloGeo.rotateX(Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    this.halo = new THREE.Mesh(haloGeo, haloMat);
    this.halo.position.set(0, 2.05, 0);
    this.monkeyModel.add(this.halo);

    this.group.add(this.monkeyModel);
  }

  takeDamage(amount) {
    if (this.isDead) return 0;
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlashTimer = 0.25;

    // Flash white/red
    this.meshParts.forEach(part => {
      if (part.material && part.material.emissive) {
        part.material.emissive.setHex(0xff2222);
      }
    });

    if (this.hp <= 0 && !this.isDead) {
      this.isDead = true;
      this.deathTimer = 0;
    }

    return this.hp;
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

  update(delta, playerPos) {
    // 1. Position ahead of player along Z while alive
    if (!this.isDead) {
      this.group.position.z = playerPos.z - this.distanceAhead;
    }

    // 2. Monkey lane AI: weaves occasionally to taunt runner
    if (!this.isDead) {
      this.laneChangeTimer -= delta;
      if (this.laneChangeTimer <= 0) {
        // Switch to random adjacent lane
        const choices = [0, 1, 2].filter(l => l !== this.currentLane);
        this.currentLane = choices[Math.floor(Math.random() * choices.length)];
        this.targetX = this.lanes[this.currentLane];
        this.laneChangeTimer = 2.0 + Math.random() * 2.5;
      }

      this.group.position.x = THREE.MathUtils.lerp(
        this.group.position.x,
        this.targetX,
        4.0 * delta
      );
    }

    // 3. Running & bobbing animation
    const time = Date.now() * 0.012;
    if (!this.isDead) {
      // Bob up and down
      this.group.position.y = Math.abs(Math.sin(time * 1.5)) * 0.35;
      // Swing limbs
      this.leftArm.rotation.x = Math.sin(time) * 0.8;
      this.rightArm.rotation.x = -Math.sin(time) * 0.8;
      this.leftLeg.rotation.x = -Math.sin(time) * 0.8;
      this.rightLeg.rotation.x = Math.sin(time) * 0.8;
      this.tail.rotation.z = Math.sin(time * 0.8) * 0.3;
    } else {
      this.deathTimer += delta;
      // Topple over onto side and stay resting flat on the ground (no endless spinning)
      this.group.position.y = THREE.MathUtils.lerp(this.group.position.y, 0.22, 5 * delta);
      this.monkeyModel.rotation.z = THREE.MathUtils.lerp(this.monkeyModel.rotation.z, Math.PI * 0.48, 5 * delta);
      this.monkeyModel.rotation.x = THREE.MathUtils.lerp(this.monkeyModel.rotation.x, 0.2, 4 * delta);
      this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, 0.3, 4 * delta);
      this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, -0.3, 4 * delta);

      // Fade out after resting flat
      if (this.deathTimer > 1.6) {
        const fadeProgress = (this.deathTimer - 1.6) / 1.2;
        const opacity = Math.max(0, 1.0 - fadeProgress);
        this.setOpacity(opacity);
        if (this.deathTimer >= 2.8) {
          this.group.visible = false;
        }
      }
    }

    // 4. Hit flash recovery
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= delta;
      if (this.hitFlashTimer <= 0) {
        this.meshParts.forEach(part => {
          if (part.material && part.material.emissive) {
            part.material.emissive.setHex(0x000000);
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
    this.monkeyModel.rotation.set(0, Math.PI, 0);
    this.leftArm.rotation.set(0, 0, 0);
    this.rightArm.rotation.set(0, 0, 0);
    this.leftLeg.rotation.set(0, 0, 0);
    this.rightLeg.rotation.set(0, 0, 0);
    this.tail.rotation.set(-0.5, 0, 0);
  }

  destroy() {
    if (this.group && this.scene) {
      this.scene.remove(this.group);
      this.group.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach(m => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      });
    }
  }
}

