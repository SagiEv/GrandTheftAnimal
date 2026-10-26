import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { getCharacterAsset, getCharacterModelPath, getCharacterCalibration, hasCharacterAnimation } from '../config/charactersConfig.js';

export class Player {
  constructor(scene, onProgress, options = {}) {
    this.scene = scene;
    this.options = options;
    this.id = options.id || 'p1';
    this.characterId = options.characterId || options.character || 'george';
    this.calibration = getCharacterCalibration(this.characterId);
    // Crimson re-tint only makes sense when P2 reuses the George model (distinct characters keep their own textures)
    this.tint = options.tint !== undefined ? !!options.tint : (this.id === 'p2' && this.characterId === 'george');
    this.endPoseName = 'stop_run'; // Animation played when the run ends alive ('stop_run' or 'lose_1v1')
    this.initialLane = options.initialLane !== undefined ? options.initialLane : 1;
    this.color = options.color || (this.id === 'p2' ? 0xf43f5e : 0x38bdf8);
    this.maxHearts = options.hearts !== undefined ? options.hearts : 3;
    this.hearts = this.maxHearts;
    this.stumbleTimer = 0;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    // Lane configuration: Left (-2.6), Center (0), Right (2.6)
    this.lanes = [-2.6, 0, 2.6];
    this.lateralOffset = 0; // Sub-lane offset: -0.48 for P1 in 1v1, +0.48 for P2 in 1v1, 0 in solo
    this.currentLane = this.initialLane;
    this.targetX = this.lanes[this.currentLane] + this.lateralOffset;
    this.group.position.x = this.targetX;
    this.laneSpeed = 16; // Quick lateral response

    // Physics & State
    this.isGrounded = true;
    this.isJumping = false;
    this.isSliding = false;
    this.isFlying = false;
    this.isDead = false;
    this.crashType = null;
    this.crashTimer = 0;
    this.crashStartY = 0;
    this.crashYVelocity = 0;
    this.isStopping = false;

    this.yVelocity = 0;
    this.gravity = -34;
    this.jumpForce = 12.5;

    this.slideDuration = 0.8;
    this.slideTimer = 0;

    this.flyDuration = 6.0;
    this.flyTimer = 0;
    this.flyTargetY = 4.5;

    // Thunder Shield State
    this.isShielded = false;
    this.shieldDuration = 4.5;
    this.shieldTimer = 0;

    // Hitbox dimensions
    this.collider = new THREE.Box3();
    this.heightNormal = 1.9;
    this.heightSlide = 0.7;
    this.width = 0.7;
    this.depth = 0.7;

    // Ground compensation offsets
    this.baseModelY = 0;
    this.slideYOffset = 0;
    this.landingTimer = 0;

    // Animations & Model
    this.mixer = null;
    this.actions = {};
    this.actionTimeScales = {};
    this.currentActionName = 'run';
    this.modelLoaded = false;
    this.loader = new GLTFLoader();

    // Create immediate stylized placeholder while GLB loads
    this.createPlaceholderMesh();
    this.createShieldBubble();
    this.createOverheadBadge();

    // Load GLTF models & animations
    this.ready = this.loadModels(onProgress);
  }

  createOverheadBadge() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');

    const isP2 = (this.id === 'p2');
    const bgColor = isP2 ? '#f43f5e' : '#0284c7';
    const tag = isP2 ? 'P2' : 'P1';

    // Upward pointing pointer/chevron toward runner's feet
    ctx.beginPath();
    ctx.moveTo(56, 16);
    ctx.lineTo(72, 16);
    ctx.lineTo(64, 4);
    ctx.closePath();
    ctx.fillStyle = bgColor;
    ctx.fill();

    // Rounded pill
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(16, 16, 96, 42, 21);
    ctx.fill();

    // Glowing border
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    // Text
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, 64, 38);

    const texture = new THREE.CanvasTexture(canvas);
    const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
    this.badgeSprite = new THREE.Sprite(spriteMat);
    // Position below legs / behind heels so it never obscures obstacles ahead
    this.badgeSprite.position.set(0, 0.15, 0.35);
    this.badgeSprite.scale.set(0.9, 0.45, 1);
    this.badgeSprite.visible = false; // Only visible in 1v1 mode
    this.group.add(this.badgeSprite);

    // Subtle neon ground ring around feet
    const ringGeo = new THREE.RingGeometry(0.38, 0.58, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringColor = isP2 ? 0xf43f5e : 0x0284c7;
    const ringMat = new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.footprintRing = new THREE.Mesh(ringGeo, ringMat);
    this.footprintRing.position.set(0, 0.03, 0);
    this.footprintRing.visible = false;
    this.group.add(this.footprintRing);
  }

  setBadgeVisible(visible) {
    if (this.badgeSprite) {
      this.badgeSprite.visible = !!visible;
    }
    if (this.footprintRing) {
      this.footprintRing.visible = !!visible;
    }
  }

  createShieldBubble() {
    const geo = new THREE.SphereGeometry(1.25, 16, 16);
    const shieldColor = (this.id === 'p2') ? 0xf43f5e : 0xfacc15;
    const mat = new THREE.MeshBasicMaterial({
      color: shieldColor,
      transparent: true,
      opacity: 0.35,
      wireframe: true
    });
    this.shieldBubbleMesh = new THREE.Mesh(geo, mat);
    this.shieldBubbleMesh.position.y = 1.0;
    this.shieldBubbleMesh.visible = false;
    this.group.add(this.shieldBubbleMesh);
  }

  startShield(duration = 4.5) {
    if (this.isDead) return;
    this.isShielded = true;
    this.shieldDuration = duration;
    this.shieldTimer = duration;
    if (this.shieldBubbleMesh) {
      this.shieldBubbleMesh.visible = true;
    }
  }

  createPlaceholderMesh() {
    this.placeholderGroup = new THREE.Group();

    // Torso (Adventurer jacket - styled with player color accent)
    const torsoColor = (this.id === 'p2') ? 0xbe123c : 0xb45309;
    const torsoGeo = new THREE.BoxGeometry(0.65, 0.85, 0.4);
    const torsoMat = new THREE.MeshStandardMaterial({ color: torsoColor, roughness: 0.6 });
    const torso = new THREE.Mesh(torsoGeo, torsoMat);
    torso.position.y = 1.15;
    torso.castShadow = true;
    this.placeholderGroup.add(torso);

    // Head with explorer fedora
    const headGeo = new THREE.SphereGeometry(0.24, 16, 16);
    const headMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.5 });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.y = 1.75;
    head.castShadow = true;
    this.placeholderGroup.add(head);

    const hatGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.08, 16);
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
    const hat = new THREE.Mesh(hatGeo, hatMat);
    hat.position.y = 1.95;
    hat.castShadow = true;
    this.placeholderGroup.add(hat);

    // Legs
    const legGeo = new THREE.BoxGeometry(0.2, 0.75, 0.25);
    const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    this.leftLeg = new THREE.Mesh(legGeo, legMat);
    this.leftLeg.position.set(-0.18, 0.4, 0);
    this.leftLeg.castShadow = true;
    this.placeholderGroup.add(this.leftLeg);

    this.rightLeg = new THREE.Mesh(legGeo, legMat);
    this.rightLeg.position.set(0.18, 0.4, 0);
    this.rightLeg.castShadow = true;
    this.placeholderGroup.add(this.rightLeg);

    this.group.add(this.placeholderGroup);
  }

  async loadModels(onProgress) {
    try {
      // 1. Load base runner mesh from run.glb
      const runnerModelPath = getCharacterModelPath(this.characterId, 'runner');
      const runGltf = await this.loadGLTF(runnerModelPath, onProgress);
      const character = runGltf.scene;

      // Face forward along -Z
      character.rotation.y = Math.PI;
      const s = this.calibration.runnerScale || 1.0;
      character.scale.set(s, s, s);

      character.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            child.material = child.material.clone();
            child.material.side = THREE.DoubleSide;
            child.material.roughness = 0.7;
            child.material.metalness = 0.1;
            child.material.transparent = false;
            child.material.depthWrite = true;
            if (this.tint) {
              // Vibrant crimson outfit for Player 2
              child.material.color.setRGB(0.95, 0.32, 0.42);
            }
            child.material.needsUpdate = true;
          }
        }
      });

      // The armature animation track pulls the hips down by ~85cm (George rig).
      // baseModelY places the runner's feet right on the road surface (Y = 0); calibrated per character.
      this.baseModelY = this.calibration.runnerBaseY;
      character.position.y = this.baseModelY;

      this.mixer = new THREE.AnimationMixer(character);

      // Register run clip
      if (runGltf.animations.length > 0) {
        const runClip = this.sanitizeClip('run', runGltf.animations[0]);
        this.actions['run'] = this.mixer.clipAction(runClip);
        this.actions['run'].play();
      }

      // Remove placeholder and add real character
      if (this.placeholderGroup) {
        this.group.remove(this.placeholderGroup);
      }
      this.characterModel = character;
      this.group.add(character);
      this.modelLoaded = true;

      // 2. Load auxiliary animations asynchronously
      this.loadExtraAnimation('jump', getCharacterAsset(this.characterId, 'jump'), false);
      this.loadExtraAnimation('slide', getCharacterAsset(this.characterId, 'slide'), false);
      this.loadExtraAnimation('gun', getCharacterAsset(this.characterId, 'gun'), false);
      this.loadExtraAnimation('fall', getCharacterAsset(this.characterId, 'fall'), false);
      this.loadExtraAnimation('fall_high', getCharacterAsset(this.characterId, 'fall_high'), false);
      this.loadExtraAnimation('fall_full', getCharacterAsset(this.characterId, 'fall_full'), false);
      this.loadExtraAnimation('stop_run', getCharacterAsset(this.characterId, 'stop_run'), false);
      this.loadExtraAnimation('fly', getCharacterAsset(this.characterId, 'fly'), true);
      if (hasCharacterAnimation(this.characterId, 'lose_1v1')) {
        this.loadExtraAnimation('lose_1v1', getCharacterAsset(this.characterId, 'lose_1v1'), false);
      }
    } catch (err) {
      console.warn('Could not load character GLB models, using stylized runner:', err);
    }
  }

  loadGLTF(url, onProgress) {
    return new Promise((resolve, reject) => {
      this.loader.load(url, resolve, onProgress, reject);
    });
  }

  async loadExtraAnimation(name, url, loop = false) {
    try {
      const gltf = await this.loadGLTF(url);
      if (gltf.animations && gltf.animations.length > 0) {
        const clip = this.sanitizeClip(name, gltf.animations[0]);
        const action = this.mixer.clipAction(clip);
        if (!loop) {
          action.setLoop(THREE.LoopOnce);
          action.clampWhenFinished = true;
        } else {
          action.setLoop(THREE.LoopRepeat);
        }

        // Tailor playback speed so full animations play completely across physics durations:
        if (name === 'jump') {
          const airTime = (2 * this.jumpForce) / Math.abs(this.gravity);
          this.actionTimeScales[name] = clip.duration / airTime;
        } else if (name === 'slide') {
          this.actionTimeScales[name] = clip.duration / this.slideDuration;
        }

        this.actions[name] = action;

        // If the run ended while the end-pose animation was still loading, play it immediately
        if (this.isStopping && !this.isDead) {
          if (name === this.endPoseName) {
            this.playStopRunAnimation();
          } else if (name === 'stop_run' && !this.actions[this.endPoseName]) {
            this.playStopRunAnimation();
          }
        }
      }
    } catch (e) {
      console.warn(`Failed loading extra animation ${name}:`, e);
    }
  }

  sanitizeClip(name, clip) {
    const cloned = clip.clone();

    // Dedicated track sanitization and position normalization for Karako rig
    if (this.characterId === 'karako') {
      const BASE_X = -0.0019;
      const BASE_Y = 0.0002;
      const BASE_Z = -0.8303;

      cloned.tracks.forEach(track => {
        const trackName = track.name.toLowerCase();
        if (trackName.includes('hips.position')) {
          const vals = track.values;
          if (vals.length >= 3) {
            const firstX = vals[0];
            const firstY = vals[1];
            const firstZ = vals[2];
            const zOffset = BASE_Z - firstZ;

            for (let i = 0; i < vals.length; i += 3) {
              // 1. Lock lateral sway so runner is always centered on the lane
              vals[i] = BASE_X;

              // 2. Normalize forward/backward root translation across all actions
              if (name === 'run' || name === 'jump' || name === 'slide' || name === 'fly' || name === 'gun') {
                vals[i + 1] = BASE_Y;
              } else if (name === 'stop_run' || name === 'lose_1v1') {
                // Eliminate the 1.25m backward translation artifact so character stops cleanly in place
                vals[i + 1] = BASE_Y;
              } else {
                // For crash animations (fall, fall_high, fall_full), retain relative stumble without huge jumps
                vals[i + 1] = BASE_Y + (vals[i + 1] - firstY) * 0.4;
              }

              // 3. Normalize vertical hips height:
              // Align starting frame to BASE_Z so crossfades between ANY animations are silky smooth!
              vals[i + 2] += zOffset;
            }
          }
        }
      });
      return cloned;
    }

    // George rig calibration
    cloned.tracks.forEach(track => {
      const trackName = track.name.toLowerCase();
      if (trackName.includes('hips.position')) {
        const vals = track.values;
        // Fix rogue first keyframe with invalid coordinates
        if (vals.length >= 6) {
          if (Math.sign(vals[1]) !== Math.sign(vals[4]) && Math.abs(vals[1]) < 5) {
            vals[0] = vals[3];
            vals[1] = vals[4];
            vals[2] = vals[5];
          }
        }

        // Zero out lateral X and Z drift
        for (let i = 0; i < vals.length; i += 3) {
          vals[i] = 0;     // X = 0
          vals[i + 2] = 0; // Z = 0

          // For jump, prevent excessive squat drop below normal running height
          if (name === 'jump') {
            if (vals[i + 1] < -95) {
              vals[i + 1] = THREE.MathUtils.lerp(vals[i + 1], -88, 0.75);
            }
          }
        }
      }
    });
    return cloned;
  }

  playAnimation(name, duration = 0.2) {
    if (!this.mixer || !this.actions[name]) return;
    if (this.currentActionName === name && this.actions[name].isRunning()) return;

    const prevAction = this.actions[this.currentActionName];
    const newAction = this.actions[name];

    if (prevAction && prevAction !== newAction) {
      prevAction.fadeOut(duration);
    }

    newAction.reset();
    newAction.setEffectiveWeight(1.0);
    const timeScale = this.actionTimeScales?.[name] || 1.0;
    newAction.setEffectiveTimeScale(timeScale);
    newAction.fadeIn(duration).play();
    this.currentActionName = name;
  }

  playCrashAnimation(name) {
    if (!this.mixer) return;
    const targetAction = this.actions[name] || this.actions['fall'];
    if (!targetAction) return;

    // Immediately stop other running actions cleanly (without zeroing effectiveWeight)
    for (const key in this.actions) {
      const act = this.actions[key];
      if (act && act !== targetAction) {
        act.stop();
      }
    }

    targetAction.reset();
    targetAction.setEffectiveWeight(1.0);
    targetAction.setEffectiveTimeScale(1.0);
    targetAction.play();
    this.currentActionName = name;

    // Immediately evaluate frame 0 so bones update before sceneManager.render()
    this.mixer.update(0.001);
  }

  playStopRunAnimation() {
    if (!this.mixer) return;
    let poseName = this.endPoseName;
    if (!this.actions[poseName]) poseName = 'stop_run';
    if (!this.actions[poseName]) poseName = 'run';
    const targetAction = this.actions[poseName];
    if (!targetAction) return;

    // Cleanly stop any auxiliary or transient actions (gun, jump, slide, fly)
    // while allowing run to smoothly fade out
    for (const key in this.actions) {
      const act = this.actions[key];
      if (act && act !== targetAction && key !== 'run') {
        act.stop();
      }
    }

    const runAction = this.actions['run'];
    if (runAction && runAction !== targetAction && runAction.isRunning()) {
      runAction.fadeOut(0.15);
    }

    targetAction.reset();
    targetAction.setEffectiveWeight(1.0);
    targetAction.setEffectiveTimeScale(1.0);
    targetAction.play();
    this.currentActionName = poseName;

    // Immediately evaluate frame 0 so bones update before sceneManager.render()
    // Eliminates any single-frame unweighted mesh collapse / white sky backdrop flash!
    this.mixer.update(0.001);
  }

  setLateralOffset(offset) {
    this.lateralOffset = offset;
    this.targetX = this.lanes[this.currentLane] + this.lateralOffset;
  }

  // --- ACTIONS ---
  moveLeft() {
    if (this.isDead || this.isStopping) return;
    if (this.currentLane > 0) {
      this.currentLane--;
      this.targetX = this.lanes[this.currentLane] + this.lateralOffset;
    }
  }

  moveRight() {
    if (this.isDead || this.isStopping) return;
    if (this.currentLane < this.lanes.length - 1) {
      this.currentLane++;
      this.targetX = this.lanes[this.currentLane] + this.lateralOffset;
    }
  }

  jump() {
    if (this.isDead || this.isStopping || this.isFlying) return;
    if (this.isGrounded && !this.isSliding) {
      this.isJumping = true;
      this.isGrounded = false;
      this.yVelocity = this.jumpForce;
      this.playAnimation('jump', 0.15);
      return true;
    }
    return false;
  }

  slide() {
    if (this.isDead || this.isStopping || this.isFlying) return;
    if (this.isGrounded && !this.isSliding) {
      this.isSliding = true;
      this.slideTimer = this.slideDuration;
      this.playAnimation('slide', 0.1);
      return true;
    } else if (this.isJumping) {
      // Fast slam down from jump into slide
      this.yVelocity = -18;
      this.isSliding = true;
      this.slideTimer = this.slideDuration;
      this.playAnimation('slide', 0.1);
      return true;
    }
    return false;
  }

  triggerGunShoot() {
    if (this.isDead || this.isStopping) return;
    if (this.actions['gun']) {
      this.playAnimation('gun', 0.1);
      setTimeout(() => {
        if (!this.isDead && !this.isStopping && !this.isFlying && !this.isJumping && !this.isSliding) {
          this.playAnimation('run', 0.2);
        }
      }, 600);
    }
  }

  startFlight(duration = 6.0) {
    if (this.isDead || this.isStopping) return;
    this.isFlying = true;
    this.flyDuration = duration;
    this.flyTimer = duration;
    this.isJumping = false;
    this.isSliding = false;
    this.playAnimation('fly', 0.25);
  }

  extendFlight(seconds = 1.0, maxCap = 8.5) {
    if (this.isDead || this.isStopping || !this.isFlying) return;
    this.flyTimer = Math.min(maxCap, this.flyTimer + seconds);
    this.flyDuration = Math.max(this.flyDuration, this.flyTimer);
  }

  resetAbilities() {
    this.isFlying = false;
    this.flyTimer = 0;
    this.flyDuration = 6.0;
    this.isShielded = false;
    this.shieldTimer = 0;
    this.shieldDuration = 4.5;
    if (this.shieldBubbleMesh) {
      this.shieldBubbleMesh.visible = false;
    }
    this.stumbleTimer = 0;
    this.isSliding = false;
    this.slideTimer = 0;
  }

  crash(obstacleType = 'low', obsZ = null) {
    if (this.isDead) return;
    this.isDead = true;
    this.crashType = obstacleType;
    this.crashTimer = 0;

    // Handle mid-air collision height:
    // If the runner was jumping when hitting the obstacle, start the fall animation
    // from the exact jump collision height instead of teleporting to the floor!
    this.crashStartY = Math.max(0, this.group.position.y);
    if (this.crashStartY > 0.05) {
      // Arrest upward jump momentum immediately so character doesn't keep soaring upward
      this.crashYVelocity = Math.min(0, this.yVelocity * 0.2);
    } else {
      this.group.position.y = 0;
      this.crashYVelocity = 0;
    }

    this.isJumping = false;
    this.resetAbilities();
    this.slideYOffset = 0;
    this.landingTimer = 0;

    // Height alignment:
    // Low obstacle and full obstacle stay at baseModelY (0.85) exactly as originally configured.
    // High obstacle starts at baseModelY (0.85) so the head strikes the overhead spiked beam at normal running height,
    // then smoothly settles to the pavement as the character collapses backward.
    if (this.characterModel) {
      this.characterModel.position.y = this.baseModelY;
    }

    // Prevent clipping/vanishing into obstacle meshes:
    // Position runner right at the impact front face so the hit and recoil are clearly visible
    if (obsZ !== null && obsZ !== undefined) {
      if (obstacleType === 'full') {
        // Monolith totem cylinder has radius 0.75m. Position runner at obsZ + 1.40m
        // so the chest impacts the front face and rebounds backwards in full view!
        this.group.position.z = Math.max(this.group.position.z, obsZ + 1.40);
      } else if (obstacleType === 'high') {
        // High arch beam has depth 0.65m. Position runner at obsZ + 1.05m
        this.group.position.z = Math.max(this.group.position.z, obsZ + 1.05);
      } else {
        // Low log hurdle has radius 0.40m. Position runner at obsZ + 0.90m
        this.group.position.z = Math.max(this.group.position.z, obsZ + 0.90);
      }
    }

    // Select obstacle-specific failure animation:
    let anim = 'fall';
    if (obstacleType === 'high' && this.actions['fall_high']) {
      anim = 'fall_high';
    } else if (obstacleType === 'full' && this.actions['fall_full']) {
      anim = 'fall_full';
    } else if (this.actions['fall']) {
      anim = 'fall';
    }

    this.playCrashAnimation(anim);
  }

  stopRun() {
    this.endRun('stop_run');
  }

  /**
   * End the run alive after the rival landed the killing shot on the animal.
   * Plays 'lose_1v1' when the character provides it, otherwise falls back to 'stop_run'.
   */
  loseDuel() {
    this.endRun('lose_1v1');
  }

  endRun(poseName = 'stop_run') {
    if (this.isDead || this.isStopping) return;
    this.endPoseName = poseName;
    this.isStopping = true;
    this.isJumping = false;
    this.resetAbilities();
    this.slideYOffset = 0;

    // If runner was on ground, ensure group position is 0
    if (this.group.position.y < 0.1) {
      this.group.position.y = 0;
    }

    if (this.characterModel) {
      this.characterModel.position.y = this.baseModelY;
    }

    if (this.actions[this.endPoseName] || this.actions['stop_run']) {
      this.playStopRunAnimation();
    }
  }

  update(delta, forwardSpeed) {
    if (this.isDead) {
      if (this.mixer) this.mixer.update(delta);

      // Mid-air fall physics: if collided while jumping, pull runner down to the road under gravity
      if (this.group.position.y > 0) {
        this.crashYVelocity = (this.crashYVelocity || 0) + this.gravity * delta;
        this.group.position.y += this.crashYVelocity * delta;
        if (this.group.position.y <= 0) {
          this.group.position.y = 0;
          this.crashYVelocity = 0;
        }
      }

      if (this.characterModel) {
        const usesHighFall = (this.crashType === 'high') || (this.characterId === 'karako');
        if (usesHighFall) {
          this.crashTimer = (this.crashTimer || 0) + delta;
          // Impact phase (t <= 0.25s): stay upright at beam height (0.85m)
          // Collapse phase (t = 0.25s to 1.20s): smoothstep lerp from 0.85m down to 0.0m as body hits pavement
          // Settled phase (t >= 1.20s): stay at 0.0m flat on road
          const progress = Math.min(1.0, Math.max(0.0, (this.crashTimer - 0.25) / 0.95));
          const ease = progress * progress * (3 - 2 * progress);
          this.characterModel.position.y = THREE.MathUtils.lerp(this.baseModelY, 0, ease);
        } else {
          // Low obstacle and full obstacle stay at baseModelY (0.85) exactly as originally configured
          this.characterModel.position.y = this.baseModelY;
        }
      }
      return;
    }

    // Stumble effect from obstacle hit (temporary speed penalty so rival can pass)
    let effectiveForwardSpeed = forwardSpeed;
    if (this.stumbleTimer > 0) {
      this.stumbleTimer -= delta;
      effectiveForwardSpeed *= 0.55;
    }

    // 1. Move forward in world Z (running towards negative Z)
    this.group.position.z -= effectiveForwardSpeed * delta;

    if (this.isStopping) {
      // Smoothly touch down if airborne when animal died
      if (this.group.position.y > 0) {
        this.group.position.y = Math.max(0, this.group.position.y - 12 * delta);
      }
      if (this.characterModel) {
        this.characterModel.position.y = this.baseModelY;
      }
      if (this.mixer) this.mixer.update(delta);
      return;
    }

    // 2. Smooth lane switching (X lerp)
    this.group.position.x = THREE.MathUtils.lerp(
      this.group.position.x,
      this.targetX,
      this.laneSpeed * delta
    );

    // 3. Flight physics & countdown
    if (this.isFlying) {
      this.flyTimer -= delta;
      // Ascend smoothly to sky flight lane
      this.group.position.y = THREE.MathUtils.lerp(this.group.position.y, this.flyTargetY, 5 * delta);

      if (this.flyTimer <= 0) {
        this.isFlying = false;
        this.playAnimation('run', 0.3);
      }
    }
    // 4. Ground/Jump physics
    else {
      if (!this.isGrounded) {
        this.yVelocity += this.gravity * delta;
        this.group.position.y += this.yVelocity * delta;

        if (this.group.position.y <= 0) {
          this.group.position.y = 0;
          this.yVelocity = 0;
          this.isGrounded = true;
          this.isJumping = false;
          this.landingTimer = 0.22; // Activate landing cushion

          if (!this.isSliding) {
            this.playAnimation('run', 0.15);
          }
        }
      } else {
        // Smooth return to ground
        this.group.position.y = THREE.MathUtils.lerp(this.group.position.y, 0, 15 * delta);
      }

      // 5. Slide timer
      if (this.isSliding) {
        this.slideTimer -= delta;
        if (this.slideTimer <= 0) {
          this.isSliding = false;
          if (this.isGrounded) {
            this.playAnimation('run', 0.15);
          }
        }
      }
    }

    // 6. Ground Compensation Offsets for Slide & Jump Landing
    if (this.landingTimer > 0) {
      this.landingTimer -= delta;
    }

    // Slide height adjustment: lowers the model so the sliding body rests directly on the road surface
    const targetSlideOffset = this.isSliding ? this.calibration.slideOffsetY : 0;
    this.slideYOffset = THREE.MathUtils.lerp(this.slideYOffset, targetSlideOffset, 25 * delta);

    // Jump landing cushion prevents the landing squat from dipping below floor
    const landingOffset = (this.isGrounded && this.landingTimer > 0)
      ? 0.15 * Math.sin((this.landingTimer / 0.22) * Math.PI)
      : 0;

    if (this.characterModel) {
      this.characterModel.position.y = this.baseModelY + this.slideYOffset + landingOffset;
    }

    // Update animations
    if (this.mixer) {
      this.mixer.update(delta);
    } else if (this.placeholderGroup) {
      // Fallback procedural running leg swing
      const runCycle = Date.now() * 0.012;
      this.leftLeg.rotation.x = Math.sin(runCycle) * 0.6;
      this.rightLeg.rotation.x = -Math.sin(runCycle) * 0.6;
    }

    // Shield bubble update & rotation
    if (this.isShielded) {
      this.shieldTimer -= delta;
      if (this.shieldBubbleMesh) {
        this.shieldBubbleMesh.visible = true;
        this.shieldBubbleMesh.rotation.y += 3.5 * delta;
        this.shieldBubbleMesh.rotation.x += 1.8 * delta;
      }
      if (this.shieldTimer <= 0) {
        this.isShielded = false;
        if (this.shieldBubbleMesh) this.shieldBubbleMesh.visible = false;
      }
    } else {
      if (this.shieldBubbleMesh) this.shieldBubbleMesh.visible = false;
    }

    // Update Bounding Box Collider
    const curHeight = this.isSliding ? this.heightSlide : this.heightNormal;
    const posY = this.group.position.y;
    const posX = this.group.position.x;
    const posZ = this.group.position.z;

    this.collider.min.set(posX - this.width / 2, posY, posZ - this.depth / 2);
    this.collider.max.set(posX + this.width / 2, posY + curHeight, posZ + this.depth / 2);
  }

  takeDamageOrStumble(obstacleType = 'low', obsZ = null) {
    if (this.isDead) return { died: true, remainingHearts: 0 };
    if (this.hearts > 1) {
      this.hearts--;
      this.stumbleTimer = 1.25;
      // Stumble setback: drop back ~3.2m along Z so the other player can overtake
      this.group.position.z += 3.2;

      // Brief flash invulnerability / feedback
      if (this.characterModel) {
        let count = 0;
        const interval = setInterval(() => {
          count++;
          if (this.characterModel) {
            this.characterModel.visible = !this.characterModel.visible;
          }
          if (count >= 6) {
            clearInterval(interval);
            if (this.characterModel) this.characterModel.visible = true;
          }
        }, 110);
      }
      return { died: false, remainingHearts: this.hearts };
    } else {
      this.hearts = 0;
      this.crash(obstacleType, obsZ);
      return { died: true, remainingHearts: 0 };
    }
  }

  reset(is1v1 = false) {
    if (is1v1) {
      this.lateralOffset = (this.id === 'p2') ? 0.48 : -0.48;
      this.currentLane = (this.id === 'p2') ? 2 : 0;
    } else {
      this.lateralOffset = 0.0;
      this.currentLane = 1; // Always start in center lane for regular game
    }
    this.targetX = this.lanes[this.currentLane] + this.lateralOffset;
    this.group.position.set(this.targetX, 0, 0);
    this.hearts = this.maxHearts;
    this.stumbleTimer = 0;
    this.isDead = false;
    this.crashType = null;
    this.crashTimer = 0;
    this.crashStartY = 0;
    this.crashYVelocity = 0;
    this.isStopping = false;
    this.endPoseName = 'stop_run';
    this.isJumping = false;
    this.resetAbilities();
    if (this.badgeSprite) this.badgeSprite.visible = !!is1v1;
    if (this.footprintRing) this.footprintRing.visible = !!is1v1;
    this.isGrounded = true;
    this.yVelocity = 0;
    this.slideYOffset = 0;
    this.landingTimer = 0;
    if (this.characterModel) {
      this.characterModel.position.y = this.baseModelY;
    }

    // Stop all other actions (especially any clamped fall/death animations)
    if (this.mixer) {
      this.mixer.stopAllAction();
    }

    // Cleanly re-arm and play the run action with full weight
    const runAction = this.actions['run'];
    if (runAction) {
      runAction.reset();
      runAction.setEffectiveWeight(1.0);
      runAction.setEffectiveTimeScale(1.0);
      runAction.play();
      this.currentActionName = 'run';
    }
  }
}
