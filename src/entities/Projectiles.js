import * as THREE from 'three';

export class ProjectileManager {
  constructor(scene) {
    this.scene = scene;
    this.projectiles = [];

    // Shared geometry & glowing material for plasma bolts
    this.bulletGeo = new THREE.SphereGeometry(0.2, 12, 12);
    this.bulletGeo.scale(0.8, 0.8, 2.5); // Stretched plasma bolt

    this.bulletMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8 // Cyan plasma
    });

    // Outer glow
    this.glowMat = new THREE.MeshBasicMaterial({
      color: 0x0284c7,
      transparent: true,
      opacity: 0.4
    });

    // Heavy RPG Rocket materials
    this.rocketBodyMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      metalness: 0.8,
      roughness: 0.2
    });
    this.rocketFlameMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b
    });

    // Sky Bomb projectile materials
    this.bombMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.9,
      roughness: 0.2
    });
    this.bombCoreMat = new THREE.MeshBasicMaterial({
      color: 0xef4444
    });

    // Celestial Strike divine lightning materials
    this.celestialCoreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff
    });
    this.celestialGlowMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.7
    });
  }

  spawnBurst(startPos, target, count = 3, shooter = null) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        this.spawnSingleBolt(startPos, target, shooter);
      }, i * 140);
    }
  }

  spawnSingleBolt(startPos, target, shooter = null) {
    const group = new THREE.Group();
    group.position.set(startPos.x + (Math.random() - 0.5) * 0.4, startPos.y + 1.2, startPos.z - 0.8);

    const isP2 = (shooter?.id === 'p2');
    const boltColor = isP2 ? 0xf43f5e : 0x38bdf8;
    const glowColor = isP2 ? 0xe11d48 : 0x0284c7;

    const bMat = new THREE.MeshBasicMaterial({ color: boltColor });
    const gMat = new THREE.MeshBasicMaterial({ color: glowColor, transparent: true, opacity: 0.4 });

    const core = new THREE.Mesh(this.bulletGeo, bMat);
    group.add(core);

    const glow = new THREE.Mesh(this.bulletGeo, gMat);
    glow.scale.set(1.4, 1.4, 1.2);
    group.add(glow);

    this.scene.add(group);

    this.projectiles.push({
      mesh: group,
      target: target,
      speed: 65,
      life: 1.5,
      damage: 15,
      type: 'bolt',
      isRocket: false,
      shooter: shooter
    });
  }

  spawnRocket(startPos, target, damage = 45, shooter = null) {
    const group = new THREE.Group();
    group.position.set(startPos.x, startPos.y + 1.2, startPos.z - 0.8);

    // Rocket fuselage
    const isP2 = (shooter?.id === 'p2');
    const rMat = new THREE.MeshStandardMaterial({
      color: isP2 ? 0xbe123c : 0x0284c7,
      metalness: 0.8,
      roughness: 0.2
    });

    const bodyGeo = new THREE.CylinderGeometry(0.18, 0.18, 1.2, 8);
    bodyGeo.rotateX(Math.PI / 2);
    const body = new THREE.Mesh(bodyGeo, rMat);
    group.add(body);

    // Flame exhaust
    const flameGeo = new THREE.ConeGeometry(0.25, 0.8, 8);
    flameGeo.rotateX(-Math.PI / 2);
    const flame = new THREE.Mesh(flameGeo, this.rocketFlameMat);
    flame.position.z = 0.8;
    group.add(flame);

    this.scene.add(group);

    this.projectiles.push({
      mesh: group,
      target: target,
      speed: 55,
      life: 1.8,
      damage: damage,
      type: 'rocket',
      isRocket: true,
      shooter: shooter
    });
  }

  spawnBombDrop(startPos, target, damage = 35, shooter = null) {
    const group = new THREE.Group();
    group.position.set(startPos.x, startPos.y + 0.5, startPos.z - 0.5);

    const bombBody = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), this.bombMat);
    group.add(bombBody);

    const fuse = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), this.bombCoreMat);
    fuse.position.y = 0.32;
    group.add(fuse);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 6, 16), this.bombCoreMat);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);

    this.scene.add(group);

    this.projectiles.push({
      mesh: group,
      target: target,
      speed: 52,
      life: 2.0,
      damage: damage,
      type: 'bomb',
      isRocket: true,
      shooter: shooter
    });
  }

  spawnCelestialStrike(target, damage = 50, shooter = null) {
    if (!target || !target.group) return;
    const targetPos = target.group.position.clone();
    const group = new THREE.Group();
    // High sky origin directly above target
    group.position.set(targetPos.x, targetPos.y + 14, targetPos.z);

    // Vertical divine lightning beam
    const beamGeo = new THREE.CylinderGeometry(0.25, 0.6, 12, 8);
    const core = new THREE.Mesh(beamGeo, this.celestialCoreMat);
    group.add(core);

    const glow = new THREE.Mesh(beamGeo, this.celestialGlowMat);
    glow.scale.set(2.4, 1.1, 2.4);
    group.add(glow);

    this.scene.add(group);

    this.projectiles.push({
      mesh: group,
      target: target,
      speed: 85,
      life: 1.5,
      damage: damage,
      type: 'celestial',
      isRocket: true,
      shooter: shooter
    });
  }

  update(delta, onHitTarget) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= delta;

      if (!p.target || !p.target.group) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }

      // Homing trajectory towards target
      const targetPos = p.target.group.position.clone();
      targetPos.y += 1.2; // Aim at torso

      const dir = targetPos.clone().sub(p.mesh.position).normalize();
      p.mesh.position.addScaledVector(dir, p.speed * delta);
      p.mesh.lookAt(targetPos);

      // Distance to target
      const dist = p.mesh.position.distanceTo(targetPos);
      if (dist < 1.6) {
        // Impact! Pass shooter as third arg
        onHitTarget(p.damage, p.type || (p.isRocket ? 'rocket' : 'bolt'), p.shooter);
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  clear() {
    this.projectiles.forEach(p => this.scene.remove(p.mesh));
    this.projectiles = [];
  }
}
