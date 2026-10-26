import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { PickupFactory } from '../world/Pickups.js';
import { ObstacleFactory } from '../world/Obstacles.js';
import { GAME_STRINGS } from '../config/gameStrings.js';
import { getCharacterAsset, getCharacterModelPath } from '../config/charactersConfig.js';

export class TutorialModal {
  constructor(audio) {
    this.audio = audio;
    this.modal = document.getElementById('tutorial-modal');
    this.closeBtn = document.getElementById('tutorial-close-btn');

    this.pickupFactory = new PickupFactory();
    this.obstacleFactory = new ObstacleFactory();
    this.loader = new GLTFLoader();

    this.isOpen = false;
    this.activeTab = 'controls'; // 'controls', 'abilities', 'obstacles'
    this.selectedAbilityKey = 'fly';
    this.selectedObstacleKey = 'low';

    // Turntable interaction state
    this.autoSpinTurntable = true;
    this.isDraggingTurntable = false;
    this.previousPointerPosition = { x: 0, y: 0 };
    this.turntableRotationVelocity = { x: 0, y: 0 };
    this.obstacleRotationVelocity = 0;

    // Runner 3D state (Facing player)
    this.runnerMixer = null;
    this.runnerActions = {};
    this.currentRunnerAction = 'run';
    this.runnerCharacter = null;
    this.runnerLoaded = false;

    // Movement & physics for facing runner
    this.lanes = [-1.5, 0, 1.5]; // Left, Center, Right
    this.currentLane = 1;        // Center
    this.targetX = 0;
    this.laneSpeed = 15;

    this.isGrounded = true;
    this.isJumping = false;
    this.isSliding = false;
    this.yVelocity = 0;
    this.gravity = -34;
    this.jumpForce = 12.0;
    this.slideDuration = 0.8;
    this.slideTimer = 0;
    this.baseModelY = 0.85;

    // DOM Elements
    this.feedbackBadge = document.getElementById('tut-feedback-badge');
    this.feedbackTimeout = null;

    // Build catalogs
    this.initCatalogs();

    // Setup Three.js scenes
    this.initRunner3D();
    this.initTurntable3D();
    this.initObstacle3D();

    // Setup event listeners
    this.initEventListeners();
    this.renderAbilitiesCatalog();
    this.renderObstaclesCatalog();

    // Preload runner model asynchronously
    this.preloadRunnerModel();
  }

  // ==========================================================================
  // CATALOGS CONFIGURATION
  // ==========================================================================
  initCatalogs() {
    this.abilitiesCatalog = {
      fly: {
        key: 'fly',
        name: 'FLIGHT MODE',
        sub: '🦅 MYSTIC WINGS',
        badge: 'AERIAL RECON',
        icon: '🦅',
        color: '#38bdf8',
        desc: 'Sprouts celestial glowing wings, lifting the runner high into the sky above all ground obstacles. Automatically attracts and vacuums high-value aerial casino chips. Passing through cyan Aerial Boost Rings surges momentum and extends flight time!',
        proTip: 'While airborne, look out for obsidian Sky Bombs floating in high altitude! Steer left and right to dodge them safely.',
        createMesh: () => this.pickupFactory.createFlyToken(0, 0, 0).mesh
      },
      gun: {
        key: 'gun',
        name: 'BLASTER BURST',
        sub: '🔫 AUTO-TARGET PLASMA',
        badge: 'OFFENSIVE FIREPOWER',
        icon: '🔫',
        color: '#f59e0b',
        desc: 'Overcharges your plasma sidearm to fire continuous rapid-fire energy bursts directly at the fleeing animal boss ahead. Rapidly depletes boss health and staggers its forward escape!',
        proTip: 'Collect gun tokens in succession to maintain continuous fire on the target.',
        createMesh: () => this.pickupFactory.createGunToken(0, 0, 0).mesh
      },
      shield: {
        key: 'shield',
        name: 'THUNDER SHIELD',
        sub: '🛡️ LIGHTNING BARRIER',
        badge: 'INVULNERABILITY',
        icon: '🛡️',
        color: '#facc15',
        desc: 'Envelops the runner in an impenetrable spherical lightning barrier. Completely absorbs the next lethal obstacle collision or hazard impact without ending your expedition!',
        proTip: 'Essential insurance when navigating dense obstacle clusters and high-speed turns.',
        createMesh: () => this.pickupFactory.createShieldToken(0, 0, 0).mesh
      },
      rocket: {
        key: 'rocket',
        name: 'HEAVY RPG ROCKET',
        sub: '🚀 HIGH-EXPLOSIVE MISSILE',
        badge: 'DEVASTATING IMPACT',
        icon: '🚀',
        color: '#ef4444',
        desc: 'Launches a high-caliber seeking warhead rocket directly into the animal boss, detonating for an immense -45 HP direct strike with fiery blast feedback!',
        proTip: 'Two direct RPG strikes are often enough to bring a boss to its knees.',
        createMesh: () => this.pickupFactory.createRocketToken(0, 0, 0).mesh
      },
      slowmo: {
        key: 'slowmo',
        name: 'CHRONO SLOW-MO',
        sub: '⏳ TIME WARP MATRIX',
        badge: 'BULLET TIME',
        icon: '⏳',
        color: '#10b981',
        desc: 'Shatters an emerald chrono crystal that decelerates the entire world around you into 60% matrix bullet-time for 5 seconds. Gives you precision control to dodge tight hazards effortlessly.',
        proTip: 'Your movement inputs stay 100% snappy while hazards and bosses crawl in slow motion.',
        createMesh: () => this.pickupFactory.createSlowMoToken(0, 0, 0).mesh
      },
      chips: {
        key: 'chips',
        name: 'POKER CHIPS',
        sub: '💰 CASINO CHIPS ($1 - $100)',
        badge: 'GOLD VAULT CURRENCY',
        icon: '💰',
        color: '#fbbf24',
        desc: 'Authentic 3D casino clay chips scattered along lanes and airborne flight paths. 4 rarity tiers: White ($1), Red ($5), Green ($25), and Black ($100 with golden aura). Added to your permanent Cash Vault upon completing runs or cashing out!',
        proTip: 'Accumulate chips to buy into high-roller Texas Hold\'em tables in the underground saloon!',
        createMesh: () => this.pickupFactory.createChip(0, 0, 0, 'black').mesh
      },
      cards: {
        key: 'cards',
        name: 'ROYAL GLYPH CARDS',
        sub: '👑 A · K · Q · J COMBO DECK',
        badge: 'CELESTIAL STRIKE',
        icon: '👑',
        color: '#a855f7',
        desc: 'Four sacred playing cards (Ace ♠, King ♥, Queen ♦, Jack ♣) appearing in Stage 3 and beyond. Collect the entire royal sequence in a single expedition to unleash the legendary Celestial Flush strike upon the boss!',
        proTip: 'Check the top HUD cards bar to track which glyphs you need to complete the royal combo.',
        createMesh: () => this.pickupFactory.createCardGlyph(0, 0, 0, 'A').mesh
      },
      sky_bomb: {
        key: 'sky_bomb',
        name: 'SKY-DROP BOMB',
        sub: '💣 AERIAL ORDNANCE',
        badge: 'HIGH EXPLOSIVE',
        icon: '💣',
        color: '#ea580c',
        desc: 'Heavy obsidian aerial bombs suspended in the sky during flight sequences. Can be intercepted and dropped onto the boss below for heavy splash damage!',
        proTip: 'Watch for the pulsing orange hazard stripe when soaring through cloud banks.',
        createMesh: () => this.pickupFactory.createSkyBomb(0, 0, 0).mesh
      },
      aerial_ring: {
        key: 'aerial_ring',
        name: 'AERIAL BOOST RING',
        sub: '🌀 SONIC ACCELERATOR',
        badge: 'FLIGHT SURGE',
        icon: '🌀',
        color: '#06b6d4',
        desc: 'Giant glowing cyan energy torus floating in the clouds. Flying through it triggers a surge of supersonic acceleration and adds +1.0 second to your remaining Flight Mode timer!',
        proTip: 'Chain consecutive aerial rings together to stay airborne across an entire section of the stage.',
        createMesh: () => this.pickupFactory.createAerialRing(0, 0, 0).mesh
      }
    };

    this.obstaclesCatalog = {
      low: {
        key: 'low',
        name: 'FALLEN JUNGLE TRUNK',
        sub: '🪵 LOW HURDLE',
        badge: 'COUNTER: JUMP (W / ↑)',
        actionBadge: '⬆️ JUMP OVER',
        icon: '🪵',
        color: '#d97706',
        desc: 'Ancient mossy tree trunks and sun-bleached desert driftwood fallen across the pathway. Striking them causes the runner to trip and tumble violently face-first. Must be cleared with a clean JUMP.',
        proTip: 'Time your jump just before reaching the trunk. You can also pick up floating chips above the hurdle.',
        createMesh: () => this.obstacleFactory.createLowObstacle(0, 0).mesh
      },
      high: {
        key: 'high',
        name: 'SPIKED TEMPLE ARCH',
        sub: '⛩️ HIGH ARCHWAY',
        badge: 'COUNTER: SLIDE (S / ↓)',
        actionBadge: '⬇️ SLIDE UNDER',
        icon: '⛩️',
        color: '#dc2626',
        desc: 'Heavy carved stone lintels reinforced with hanging spiked vines, leaving only 0.85m of clearance above the ground. Smashes runners who stay standing. Must be cleared with a low SLIDE.',
        proTip: 'If you jumped prematurely and see a high arch approaching, tap SLIDE mid-air to instantly drop into a ground slide!',
        createMesh: () => this.obstacleFactory.createHighObstacle(0, 0).mesh
      },
      full: {
        key: 'full',
        name: 'CARVED TOTEM IDOL',
        sub: '🗿 IMPASSABLE MONOLITH',
        badge: 'COUNTER: DODGE LANE (A / D)',
        actionBadge: '↔️ CHANGE LANE',
        icon: '🗿',
        color: '#9333ea',
        desc: 'Towering monolithic stone totem carved with ancient warning runes. Completely blocks the lane from ground to sky. Cannot be jumped over or slid under. You MUST change lanes to pass safely.',
        proTip: 'Keep your eyes scanned ahead to spot full blocker idols early and transition cleanly into an open lane.',
        createMesh: () => this.obstacleFactory.createFullObstacle(0, 0).mesh
      }
    };
  }

  // ==========================================================================
  // MODEL NORMALIZATION & CENTERING (PREVENTS SINKING / CLIPPING)
  // ==========================================================================
  normalizeAndCenterModel(mesh, isObstacle = false) {
    if (!mesh) return;

    // Reset base transform
    mesh.position.set(0, 0, 0);
    mesh.rotation.set(0, 0, 0);
    mesh.scale.set(1, 1, 1);
    mesh.updateMatrixWorld(true);

    // Measure raw bounding box
    const box = new THREE.Box3().setFromObject(mesh);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    // Target height/width for optimal turntable framing
    const maxDim = Math.max(size.x, size.y, size.z);
    const targetDim = isObstacle ? 1.45 : 1.35;
    if (maxDim > 0.01) {
      const scaleFactor = targetDim / maxDim;
      mesh.scale.setScalar(scaleFactor);
    }

    // Re-evaluate bounding box after scaling
    mesh.updateMatrixWorld(true);
    box.setFromObject(mesh);
    box.getCenter(center);

    // Center horizontally right above dais center
    mesh.position.x -= center.x;
    mesh.position.z -= center.z;

    // Vertical alignment:
    // The dais surface sits right at Y = 0.00.
    // For abilities: hover cleanly at Y = 0.16 above dais so the bottom is 100% visible!
    // For obstacles: rest cleanly at Y = 0.02 atop dais surface!
    const desiredBottomY = isObstacle ? 0.03 : 0.16;
    mesh.position.y += (desiredBottomY - box.min.y);
    mesh.updateMatrixWorld(true);
  }

  // ==========================================================================
  // THREE.JS: RUNNER 3D SCENE (FACING PLAYER)
  // ==========================================================================
  initRunner3D() {
    this.runnerCanvas = document.getElementById('tut-runner-canvas');
    if (!this.runnerCanvas) return;

    this.runnerScene = new THREE.Scene();
    this.runnerScene.background = new THREE.Color(0x0a1610);
    this.runnerScene.fog = new THREE.FogExp2(0x0a1610, 0.04);

    const width = this.runnerCanvas.clientWidth || 400;
    const height = this.runnerCanvas.clientHeight || 260;

    this.runnerCamera = new THREE.PerspectiveCamera(52, width / height, 0.1, 50);
    this.runnerCamera.position.set(0, 1.82, 4.3);
    this.runnerCamera.lookAt(new THREE.Vector3(0, 1.05, 0));

    this.runnerRenderer = new THREE.WebGLRenderer({
      canvas: this.runnerCanvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    this.runnerRenderer.setSize(width, height);
    this.runnerRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.runnerRenderer.shadowMap.enabled = true;
    this.runnerRenderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.setupRunnerLighting();
    this.setupRunnerRunway();

    // Runner character root group
    this.runnerGroup = new THREE.Group();
    this.runnerScene.add(this.runnerGroup);

    // Initial placeholder runner while GLTF loads
    this.createRunnerPlaceholder();
  }

  setupRunnerLighting() {
    const amb = new THREE.AmbientLight(0xdcfce7, 1.4);
    this.runnerScene.add(amb);

    const frontSpot = new THREE.SpotLight(0xfffae0, 3.2, 18, Math.PI / 4, 0.3);
    frontSpot.position.set(0, 4.5, 4.8);
    frontSpot.target.position.set(0, 1.0, 0);
    frontSpot.castShadow = true;
    this.runnerScene.add(frontSpot);
    this.runnerScene.add(frontSpot.target);

    const backRim = new THREE.PointLight(0x10b981, 2.5, 10);
    backRim.position.set(0, 2.2, -3.0);
    this.runnerScene.add(backRim);

    const floorBounce = new THREE.PointLight(0xf59e0b, 1.6, 8);
    floorBounce.position.set(0, 0.3, 1.5);
    this.runnerScene.add(floorBounce);
  }

  setupRunnerRunway() {
    this.runwayGroup = new THREE.Group();
    this.runnerScene.add(this.runwayGroup);

    const roadGeo = new THREE.PlaneGeometry(5.2, 24);
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x16261c,
      roughness: 0.85,
      metalness: 0.1
    });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -2);
    road.receiveShadow = true;
    this.runwayGroup.add(road);

    [-0.75, 0.75].forEach(x => {
      const lineGeo = new THREE.PlaneGeometry(0.06, 24);
      const lineMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.4 });
      const line = new THREE.Mesh(lineGeo, lineMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(x, 0.005, -2);
      this.runwayGroup.add(line);
    });

    [-2.6, 2.6].forEach(x => {
      const curbGeo = new THREE.BoxGeometry(0.18, 0.15, 24);
      const curbMat = new THREE.MeshStandardMaterial({
        color: 0x0f1f15,
        roughness: 0.6,
        metalness: 0.3
      });
      const curb = new THREE.Mesh(curbGeo, curbMat);
      curb.position.set(x, 0.075, -2);
      this.runwayGroup.add(curb);

      const curbGlowGeo = new THREE.PlaneGeometry(0.08, 24);
      const curbGlowMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
      const curbGlow = new THREE.Mesh(curbGlowGeo, curbGlowMat);
      curbGlow.rotation.x = -Math.PI / 2;
      curbGlow.position.set(x, 0.155, -2);
      this.runwayGroup.add(curbGlow);
    });

    this.chevrons = [];
    const chevGeo = new THREE.ConeGeometry(0.18, 0.45, 3);
    chevGeo.rotateX(Math.PI / 2);
    const chevMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.65
    });

    for (let z = -12; z <= 8; z += 2.5) {
      [-1.5, 0, 1.5].forEach(x => {
        const chev = new THREE.Mesh(chevGeo, chevMat);
        chev.position.set(x, 0.02, z);
        this.runwayGroup.add(chev);
        this.chevrons.push(chev);
      });
    }
  }

  createRunnerPlaceholder() {
    this.placeholderGroup = new THREE.Group();

    const torsoGeo = new THREE.BoxGeometry(0.65, 0.85, 0.4);
    const torsoMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.6 });
    const torso = new THREE.Mesh(torsoGeo, torsoMat);
    torso.position.y = 1.15;
    torso.castShadow = true;
    this.placeholderGroup.add(torso);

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

    const legGeo = new THREE.BoxGeometry(0.24, 0.75, 0.24);
    const legMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.7 });
    
    const leftLeg = new THREE.Mesh(legGeo, legMat);
    leftLeg.position.set(-0.18, 0.4, 0);
    this.placeholderGroup.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeo, legMat);
    rightLeg.position.set(0.18, 0.4, 0);
    this.placeholderGroup.add(rightLeg);

    this.runnerGroup.add(this.placeholderGroup);
  }

  async preloadRunnerModel() {
    try {
      const runnerModelPath = getCharacterModelPath('george', 'runner');
      const runGltf = await new Promise((resolve, reject) => {
        this.loader.load(runnerModelPath, resolve, undefined, reject);
      });

      const character = runGltf.scene;
      character.rotation.y = 0; // Faces directly towards camera/player!
      character.scale.set(1.05, 1.05, 1.05);

      character.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            child.material.roughness = 0.65;
            child.material.metalness = 0.1;
            child.material.transparent = false;
            child.material.depthWrite = true;
          }
        }
      });

      character.position.y = this.baseModelY;
      this.runnerMixer = new THREE.AnimationMixer(character);

      if (runGltf.animations.length > 0) {
        const runClip = this.sanitizeClip('run', runGltf.animations[0]);
        this.runnerActions['run'] = this.runnerMixer.clipAction(runClip);
        this.runnerActions['run'].play();
      }

      if (this.placeholderGroup) {
        this.runnerGroup.remove(this.placeholderGroup);
      }
      this.runnerCharacter = character;
      this.runnerGroup.add(character);
      this.runnerLoaded = true;

      this.loadAuxiliaryRunnerAnimation('jump', getCharacterAsset('george', 'jump'));
      this.loadAuxiliaryRunnerAnimation('slide', getCharacterAsset('george', 'slide'));
    } catch (err) {
      console.warn('Could not load runner GLB for tutorial, keeping stylized runner:', err);
    }
  }

  async loadAuxiliaryRunnerAnimation(name, url) {
    try {
      const gltf = await new Promise((resolve, reject) => {
        this.loader.load(url, resolve, undefined, reject);
      });

      if (gltf.animations && gltf.animations.length > 0 && this.runnerMixer) {
        const clip = this.sanitizeClip(name, gltf.animations[0]);
        const action = this.runnerMixer.clipAction(clip);
        action.setLoop(THREE.LoopOnce);
        action.clampWhenFinished = true;
        this.runnerActions[name] = action;
      }
    } catch (err) {
      console.warn(`Could not load tutorial animation ${name}:`, err);
    }
  }

  sanitizeClip(name, clip) {
    const cloned = clip.clone();
    cloned.tracks.forEach(track => {
      const trackName = track.name.toLowerCase();
      if (trackName.includes('hips.position')) {
        const vals = track.values;
        if (vals.length >= 6) {
          if (Math.sign(vals[1]) !== Math.sign(vals[4]) && Math.abs(vals[1]) < 5) {
            vals[0] = vals[3];
            vals[1] = vals[4];
            vals[2] = vals[5];
          }
        }
        for (let i = 0; i < vals.length; i += 3) {
          vals[i] = 0;     // Lock lateral X
          vals[i + 2] = 0; // Lock Z drift
          if (name === 'jump' && vals[i + 1] < -95) {
            vals[i + 1] = THREE.MathUtils.lerp(vals[i + 1], -88, 0.75);
          }
        }
      }
    });
    return cloned;
  }

  playRunnerAnimation(name, duration = 0.15) {
    if (!this.runnerMixer || !this.runnerActions[name]) return;
    if (this.currentRunnerAction === name && this.runnerActions[name].isRunning()) return;

    const prevAction = this.runnerActions[this.currentRunnerAction];
    const newAction = this.runnerActions[name];

    if (prevAction && prevAction !== newAction) {
      prevAction.fadeOut(duration);
    }

    newAction.reset();
    newAction.setEffectiveWeight(1.0);
    newAction.setEffectiveTimeScale(1.0);
    newAction.fadeIn(duration).play();
    this.currentRunnerAction = name;
  }

  // ==========================================================================
  // RUNNER CONTROLS (JUMP, SLIDE, MOVE LANES)
  // ==========================================================================
  runnerJump() {
    if (this.isGrounded && !this.isSliding) {
      this.isJumping = true;
      this.isGrounded = false;
      this.yVelocity = this.jumpForce;
      this.playRunnerAnimation('jump', 0.12);
      if (this.audio) this.audio.playJump();
      this.showFeedbackBadge('⬆️ JUMP! Vaulting over low obstacles', 'badge-jump');
      return true;
    }
    return false;
  }

  runnerSlide() {
    if (this.isGrounded && !this.isSliding) {
      this.isSliding = true;
      this.slideTimer = this.slideDuration;
      this.playRunnerAnimation('slide', 0.1);
      if (this.audio) this.audio.playSlide();
      this.showFeedbackBadge('⬇️ SLIDE! Ducking under high spiked arches', 'badge-slide');
      return true;
    } else if (this.isJumping) {
      this.yVelocity = -18;
      this.isSliding = true;
      this.slideTimer = this.slideDuration;
      this.playRunnerAnimation('slide', 0.1);
      if (this.audio) this.audio.playSlide();
      this.showFeedbackBadge('⬇️ FAST DROP SLIDE!', 'badge-slide');
      return true;
    }
    return false;
  }

  runnerMoveLeft() {
    if (this.currentLane > 0) {
      this.currentLane--;
      this.targetX = this.lanes[this.currentLane];
      const laneNames = ['LEFT LANE', 'CENTER LANE', 'RIGHT LANE'];
      this.showFeedbackBadge(`⬅️ ${laneNames[this.currentLane]}! Evading obstacles`, 'badge-lane');
    }
  }

  runnerMoveRight() {
    if (this.currentLane < this.lanes.length - 1) {
      this.currentLane++;
      this.targetX = this.lanes[this.currentLane];
      const laneNames = ['LEFT LANE', 'CENTER LANE', 'RIGHT LANE'];
      this.showFeedbackBadge(`➡️ ${laneNames[this.currentLane]}! Evading obstacles`, 'badge-lane');
    }
  }

  showFeedbackBadge(text, className = '') {
    if (!this.feedbackBadge) return;
    this.feedbackBadge.textContent = text;
    this.feedbackBadge.className = `tut-feedback-badge active ${className}`;
    
    if (this.feedbackTimeout) clearTimeout(this.feedbackTimeout);
    this.feedbackTimeout = setTimeout(() => {
      if (this.feedbackBadge) {
        this.feedbackBadge.textContent = '🏃 RUNNING FORWARD';
        this.feedbackBadge.className = 'tut-feedback-badge';
      }
    }, 1800);
  }

  updateRunner(delta) {
    if (this.runnerMixer) {
      this.runnerMixer.update(delta);
    }

    if (this.runnerGroup) {
      this.runnerGroup.position.x = THREE.MathUtils.lerp(
        this.runnerGroup.position.x,
        this.targetX,
        Math.min(1, delta * this.laneSpeed)
      );
    }

    if (this.isJumping) {
      this.runnerGroup.position.y += this.yVelocity * delta;
      this.yVelocity += this.gravity * delta;

      if (this.runnerGroup.position.y <= 0) {
        this.runnerGroup.position.y = 0;
        this.yVelocity = 0;
        this.isGrounded = true;
        this.isJumping = false;
        if (!this.isSliding) {
          this.playRunnerAnimation('run', 0.15);
        }
      }
    }

    if (this.isSliding) {
      this.slideTimer -= delta;
      if (this.slideTimer <= 0) {
        this.isSliding = false;
        if (this.isGrounded && !this.isJumping) {
          this.playRunnerAnimation('run', 0.18);
        }
      }
    }

    const speed = 14;
    if (this.chevrons) {
      for (let i = 0; i < this.chevrons.length; i++) {
        const c = this.chevrons[i];
        c.position.z += speed * delta;
        if (c.position.z > 8) {
          c.position.z = -12;
        }
      }
    }
  }

  // ==========================================================================
  // THREE.JS: 3D TURNTABLE MODEL INSPECTOR (ABILITIES)
  // ==========================================================================
  initTurntable3D() {
    this.turntableCanvas = document.getElementById('tut-turntable-canvas');
    if (!this.turntableCanvas) return;

    this.turntableScene = new THREE.Scene();
    this.turntableScene.background = new THREE.Color(0x0a1610);

    const width = this.turntableCanvas.clientWidth || 400;
    const height = this.turntableCanvas.clientHeight || 260;

    // Camera angled to capture dais and floating object with ample breathing room
    this.turntableCamera = new THREE.PerspectiveCamera(46, width / height, 0.1, 50);
    this.turntableCamera.position.set(0, 1.05, 3.8);
    this.turntableCamera.lookAt(new THREE.Vector3(0, 0.75, 0));

    this.turntableRenderer = new THREE.WebGLRenderer({
      canvas: this.turntableCanvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    this.turntableRenderer.setSize(width, height);
    this.turntableRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.turntableRenderer.shadowMap.enabled = true;

    this.setupTurntableLighting();
    this.setupTurntableDais();

    this.turntableModelGroup = new THREE.Group();
    this.turntableScene.add(this.turntableModelGroup);

    this.setupTurntableInteractions();

    // Initial load: Flight Mode
    this.loadTurntableAbility('fly');
  }

  setupTurntableLighting() {
    const amb = new THREE.AmbientLight(0xd1fae5, 1.5);
    this.turntableScene.add(amb);

    const keyLight = new THREE.SpotLight(0xfffae0, 3.5, 12, Math.PI / 4, 0.35);
    keyLight.position.set(2, 4, 3.5);
    keyLight.castShadow = true;
    this.turntableScene.add(keyLight);

    const rimLight = new THREE.PointLight(0x10b981, 2.2, 8);
    rimLight.position.set(-2, 2, -2.5);
    this.turntableScene.add(rimLight);

    const daisGlow = new THREE.PointLight(0xf59e0b, 1.8, 6);
    daisGlow.position.set(0, 0.3, 0);
    this.turntableScene.add(daisGlow);
  }

  setupTurntableDais() {
    this.daisGroup = new THREE.Group();
    this.turntableScene.add(this.daisGroup);

    const daisGeo = new THREE.CylinderGeometry(1.2, 1.35, 0.28, 32);
    const daisMat = new THREE.MeshStandardMaterial({
      color: 0x14271c,
      roughness: 0.85,
      metalness: 0.15
    });
    const dais = new THREE.Mesh(daisGeo, daisMat);
    dais.position.y = -0.14; // Dais surface sits right at Y = 0.00
    dais.receiveShadow = true;
    this.daisGroup.add(dais);

    const ringGeo = new THREE.TorusGeometry(1.15, 0.035, 12, 32);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.01;
    this.daisGroup.add(ring);
  }

  setupTurntableInteractions() {
    if (!this.turntableCanvas) return;

    const onPointerDown = (e) => {
      this.isDraggingTurntable = true;
      this.previousPointerPosition = {
        x: e.clientX || (e.touches && e.touches[0].clientX) || 0,
        y: e.clientY || (e.touches && e.touches[0].clientY) || 0
      };
      this.turntableRotationVelocity = { x: 0, y: 0 };
    };

    const onPointerMove = (e) => {
      if (!this.isDraggingTurntable) return;
      const clientX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
      const clientY = e.clientY || (e.touches && e.touches[0].clientY) || 0;

      const deltaX = clientX - this.previousPointerPosition.x;
      const deltaY = clientY - this.previousPointerPosition.y;

      if (this.turntableModelGroup) {
        this.turntableModelGroup.rotation.y += deltaX * 0.015;
      }

      this.turntableRotationVelocity = {
        x: deltaX * 0.015,
        y: deltaY * 0.015
      };

      this.previousPointerPosition = { x: clientX, y: clientY };
    };

    const onPointerUp = () => {
      this.isDraggingTurntable = false;
    };

    this.turntableCanvas.addEventListener('mousedown', onPointerDown);
    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', onPointerUp);

    this.turntableCanvas.addEventListener('touchstart', onPointerDown, { passive: true });
    window.addEventListener('touchmove', onPointerMove, { passive: true });
    window.addEventListener('touchend', onPointerUp);

    const spinBtn = document.getElementById('tut-spin-toggle');
    if (spinBtn) {
      spinBtn.addEventListener('click', () => {
        this.autoSpinTurntable = !this.autoSpinTurntable;
        spinBtn.textContent = this.autoSpinTurntable ? '🔄 AUTO-SPIN: ON' : '⏸️ AUTO-SPIN: PAUSED';
        spinBtn.classList.toggle('active', this.autoSpinTurntable);
      });
    }
  }

  loadTurntableAbility(key) {
    const item = this.abilitiesCatalog[key];
    if (!item || !this.turntableModelGroup) return;

    this.selectedAbilityKey = key;

    while (this.turntableModelGroup.children.length > 0) {
      this.turntableModelGroup.remove(this.turntableModelGroup.children[0]);
    }

    const mesh = item.createMesh();
    // Normalize scale and elevate so bottom is 100% visible hovering above the dais!
    this.normalizeAndCenterModel(mesh, false);
    this.turntableModelGroup.add(mesh);
    this.turntableModelGroup.rotation.set(0, 0, 0);

    const titleEl = document.getElementById('turntable-model-name');
    const subEl = document.getElementById('turntable-model-sub');
    if (titleEl) titleEl.textContent = item.name;
    if (subEl) subEl.textContent = item.sub;

    this.renderAbilityDetail(item);

    document.querySelectorAll('#tut-abilities-grid .tut-catalog-card').forEach(card => {
      card.classList.toggle('active', card.dataset.key === key);
    });
  }

  updateTurntable(delta) {
    if (!this.turntableModelGroup) return;

    if (this.autoSpinTurntable && !this.isDraggingTurntable) {
      this.turntableModelGroup.rotation.y += delta * 1.15;
    } else if (!this.isDraggingTurntable) {
      this.turntableModelGroup.rotation.y += this.turntableRotationVelocity.x;
      this.turntableRotationVelocity.x *= 0.92;
    }
  }

  // ==========================================================================
  // THREE.JS: 3D OBSTACLE MODEL INSPECTOR (HAZARDS)
  // ==========================================================================
  initObstacle3D() {
    this.obstacleCanvas = document.getElementById('tut-obstacle-canvas');
    if (!this.obstacleCanvas) return;

    this.obstacleScene = new THREE.Scene();
    this.obstacleScene.background = new THREE.Color(0x0a1610);

    const width = this.obstacleCanvas.clientWidth || 400;
    const height = this.obstacleCanvas.clientHeight || 260;

    this.obstacleCamera = new THREE.PerspectiveCamera(46, width / height, 0.1, 50);
    this.obstacleCamera.position.set(0, 1.05, 3.8);
    this.obstacleCamera.lookAt(new THREE.Vector3(0, 0.72, 0));

    this.obstacleRenderer = new THREE.WebGLRenderer({
      canvas: this.obstacleCanvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    this.obstacleRenderer.setSize(width, height);
    this.obstacleRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.obstacleRenderer.shadowMap.enabled = true;

    // Lighting
    const amb = new THREE.AmbientLight(0xd1fae5, 1.5);
    this.obstacleScene.add(amb);

    const keyLight = new THREE.SpotLight(0xfffae0, 3.5, 12, Math.PI / 4, 0.35);
    keyLight.position.set(2, 4, 3.5);
    keyLight.castShadow = true;
    this.obstacleScene.add(keyLight);

    const rimLight = new THREE.PointLight(0xef4444, 2.4, 8); // Danger ruby rim
    rimLight.position.set(-2, 2, -2.5);
    this.obstacleScene.add(rimLight);

    const daisGlow = new THREE.PointLight(0xf59e0b, 1.8, 6);
    daisGlow.position.set(0, 0.3, 0);
    this.obstacleScene.add(daisGlow);

    // Dais for Obstacles (with danger warning band)
    const daisGroup = new THREE.Group();
    this.obstacleScene.add(daisGroup);

    const daisGeo = new THREE.CylinderGeometry(1.2, 1.35, 0.28, 32);
    const daisMat = new THREE.MeshStandardMaterial({
      color: 0x14271c,
      roughness: 0.85,
      metalness: 0.15
    });
    const dais = new THREE.Mesh(daisGeo, daisMat);
    dais.position.y = -0.14;
    dais.receiveShadow = true;
    daisGroup.add(dais);

    const ringGeo = new THREE.TorusGeometry(1.15, 0.035, 12, 32);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xef4444 }); // Danger red ring
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.01;
    daisGroup.add(ring);

    this.obstacleModelGroup = new THREE.Group();
    this.obstacleScene.add(this.obstacleModelGroup);

    this.setupObstacleInteractions();

    // Initial load: Low obstacle
    this.loadTurntableObstacle('low');
  }

  setupObstacleInteractions() {
    if (!this.obstacleCanvas) return;

    let isDragging = false;
    let prevPointer = { x: 0, y: 0 };

    const onPointerDown = (e) => {
      isDragging = true;
      prevPointer = {
        x: e.clientX || (e.touches && e.touches[0].clientX) || 0,
        y: e.clientY || (e.touches && e.touches[0].clientY) || 0
      };
      this.obstacleRotationVelocity = 0;
    };

    const onPointerMove = (e) => {
      if (!isDragging || !this.obstacleModelGroup) return;
      const clientX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
      const deltaX = clientX - prevPointer.x;
      this.obstacleModelGroup.rotation.y += deltaX * 0.015;
      this.obstacleRotationVelocity = deltaX * 0.015;
      prevPointer.x = clientX;
    };

    const onPointerUp = () => { isDragging = false; };

    this.obstacleCanvas.addEventListener('mousedown', onPointerDown);
    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', onPointerUp);

    this.obstacleCanvas.addEventListener('touchstart', onPointerDown, { passive: true });
    window.addEventListener('touchmove', onPointerMove, { passive: true });
    window.addEventListener('touchend', onPointerUp);

    this.isDraggingObstacle = () => isDragging;

    const obsSpinBtn = document.getElementById('tut-obs-spin-toggle');
    if (obsSpinBtn) {
      obsSpinBtn.addEventListener('click', () => {
        this.autoSpinTurntable = !this.autoSpinTurntable;
        obsSpinBtn.textContent = this.autoSpinTurntable ? '🔄 AUTO-SPIN: ON' : '⏸️ AUTO-SPIN: PAUSED';
        obsSpinBtn.classList.toggle('active', this.autoSpinTurntable);
      });
    }
  }

  loadTurntableObstacle(key) {
    const item = this.obstaclesCatalog[key];
    if (!item || !this.obstacleModelGroup) return;

    this.selectedObstacleKey = key;

    while (this.obstacleModelGroup.children.length > 0) {
      this.obstacleModelGroup.remove(this.obstacleModelGroup.children[0]);
    }

    const mesh = item.createMesh();
    // Normalize and align so entire obstacle rests atop the dais without clipping
    this.normalizeAndCenterModel(mesh, true);
    this.obstacleModelGroup.add(mesh);
    this.obstacleModelGroup.rotation.set(0, 0, 0);

    const titleEl = document.getElementById('turntable-obstacle-name');
    const subEl = document.getElementById('turntable-obstacle-sub');
    if (titleEl) titleEl.textContent = item.name;
    if (subEl) subEl.textContent = item.sub;

    this.renderObstacleDetail(item);

    document.querySelectorAll('#tut-obstacles-grid .tut-catalog-card').forEach(card => {
      card.classList.toggle('active', card.dataset.key === key);
    });
  }

  updateObstacleTurntable(delta) {
    if (!this.obstacleModelGroup) return;

    if (this.autoSpinTurntable && (!this.isDraggingObstacle || !this.isDraggingObstacle())) {
      this.obstacleModelGroup.rotation.y += delta * 1.15;
    } else if (this.obstacleRotationVelocity) {
      this.obstacleModelGroup.rotation.y += this.obstacleRotationVelocity;
      this.obstacleRotationVelocity *= 0.92;
    }
  }

  // ==========================================================================
  // CATALOG RENDERING & UI UPDATES
  // ==========================================================================
  renderAbilitiesCatalog() {
    const grid = document.getElementById('tut-abilities-grid');
    if (!grid) return;

    grid.innerHTML = '';
    Object.values(this.abilitiesCatalog).forEach(item => {
      const card = document.createElement('div');
      card.className = `tut-catalog-card ${item.key === this.selectedAbilityKey ? 'active' : ''}`;
      card.dataset.key = item.key;
      card.innerHTML = `
        <span class="card-icon">${item.icon}</span>
        <div class="card-text">
          <span class="card-title">${item.name}</span>
          <span class="card-badge" style="color:${item.color}">${item.badge}</span>
        </div>
      `;

      card.addEventListener('click', () => {
        if (this.audio) this.audio.playCoin();
        this.loadTurntableAbility(item.key);
      });

      grid.appendChild(card);
    });

    this.renderAbilityDetail(this.abilitiesCatalog[this.selectedAbilityKey]);
  }

  renderAbilityDetail(item) {
    const detail = document.getElementById('tut-ability-detail-card');
    if (!detail || !item) return;

    detail.innerHTML = `
      <div class="detail-header">
        <span class="detail-icon">${item.icon}</span>
        <div>
          <h4 class="detail-title">${item.name}</h4>
          <span class="detail-sub">${item.sub} &bull; <strong style="color:${item.color}">${item.badge}</strong></span>
        </div>
      </div>
      <p class="detail-desc">${item.desc}</p>
      <div class="detail-tip-box">
        <span class="tip-icon">💡</span>
        <span class="tip-text">${item.proTip}</span>
      </div>
    `;
  }

  renderObstaclesCatalog() {
    const grid = document.getElementById('tut-obstacles-grid');
    if (!grid) return;

    grid.innerHTML = '';
    Object.values(this.obstaclesCatalog).forEach(item => {
      const card = document.createElement('div');
      card.className = `tut-catalog-card obstacle-card ${item.key === this.selectedObstacleKey ? 'active' : ''}`;
      card.dataset.key = item.key;
      card.innerHTML = `
        <span class="card-icon">${item.icon}</span>
        <div class="card-text">
          <span class="card-title">${item.name}</span>
          <span class="card-action-badge">${item.actionBadge}</span>
        </div>
      `;

      card.addEventListener('click', () => {
        if (this.audio) this.audio.playSlide();
        this.loadTurntableObstacle(item.key);
      });

      grid.appendChild(card);
    });

    this.renderObstacleDetail(this.obstaclesCatalog[this.selectedObstacleKey]);
  }

  renderObstacleDetail(item) {
    const detail = document.getElementById('tut-obstacle-detail-card');
    if (!detail || !item) return;

    detail.innerHTML = `
      <div class="detail-header">
        <span class="detail-icon">${item.icon}</span>
        <div>
          <h4 class="detail-title">${item.name}</h4>
          <span class="detail-sub">${item.sub} &bull; <strong style="color:${item.color}">${item.badge}</strong></span>
        </div>
      </div>
      <p class="detail-desc">${item.desc}</p>
      <div class="detail-tip-box hazard-tip">
        <span class="tip-icon">⚠️</span>
        <span class="tip-text">${item.proTip}</span>
      </div>
    `;
  }

  // ==========================================================================
  // EVENT LISTENERS & MODAL MANAGEMENT
  // ==========================================================================
  initEventListeners() {
    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => this.close());
    }

    if (this.modal) {
      this.modal.addEventListener('click', (e) => {
        if (e.target === this.modal) this.close();
      });
    }

    const tabs = [
      { id: 'tut-tab-btn-controls', tab: 'controls' },
      { id: 'tut-tab-btn-abilities', tab: 'abilities' },
      { id: 'tut-tab-btn-obstacles', tab: 'obstacles' }
    ];

    tabs.forEach(({ id, tab }) => {
      const btn = document.getElementById(id);
      if (btn) {
        btn.addEventListener('click', () => {
          if (this.audio) this.audio.playCoin();
          this.switchTab(tab);
        });
      }
    });

    const btnLeft = document.getElementById('tut-ctrl-left');
    const btnRight = document.getElementById('tut-ctrl-right');
    const btnJump = document.getElementById('tut-ctrl-jump');
    const btnSlide = document.getElementById('tut-ctrl-slide');

    if (btnLeft) btnLeft.addEventListener('click', () => this.runnerMoveLeft());
    if (btnRight) btnRight.addEventListener('click', () => this.runnerMoveRight());
    if (btnJump) btnJump.addEventListener('click', () => this.runnerJump());
    if (btnSlide) btnSlide.addEventListener('click', () => this.runnerSlide());

    if (this.runnerCanvas) {
      let touchStartX = 0;
      let touchStartY = 0;

      this.runnerCanvas.addEventListener('touchstart', (e) => {
        if (e.touches.length > 0) {
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
        }
      }, { passive: true });

      this.runnerCanvas.addEventListener('touchend', (e) => {
        if (e.changedTouches.length > 0) {
          const deltaX = e.changedTouches[0].clientX - touchStartX;
          const deltaY = e.changedTouches[0].clientY - touchStartY;
          const absX = Math.abs(deltaX);
          const absY = Math.abs(deltaY);

          if (Math.max(absX, absY) > 25) {
            if (absY > absX) {
              if (deltaY < 0) this.runnerJump();
              else this.runnerSlide();
            } else {
              if (deltaX < 0) this.runnerMoveLeft();
              else this.runnerMoveRight();
            }
          }
        }
      }, { passive: true });
    }

    window.addEventListener('keydown', (e) => {
      if (!this.isOpen) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        this.close();
        return;
      }

      if (this.activeTab === 'controls') {
        if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') {
          e.preventDefault();
          this.runnerJump();
        } else if (e.code === 'KeyS' || e.code === 'ArrowDown') {
          e.preventDefault();
          this.runnerSlide();
        } else if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
          e.preventDefault();
          this.runnerMoveLeft();
        } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
          e.preventDefault();
          this.runnerMoveRight();
        }
      }
    });

    const objEl = document.getElementById('tutorial-objective-text');
    if (objEl && GAME_STRINGS.tutorial?.objective?.placeholder) {
      objEl.textContent = GAME_STRINGS.tutorial.objective.placeholder;
    }
  }

  switchTab(tab) {
    this.activeTab = tab;

    document.querySelectorAll('.tut-tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });

    const paneControls = document.getElementById('tut-tab-content-controls');
    const paneAbilities = document.getElementById('tut-tab-content-abilities');
    const paneObstacles = document.getElementById('tut-tab-content-obstacles');

    if (paneControls) paneControls.classList.toggle('hidden', tab !== 'controls');
    if (paneAbilities) paneAbilities.classList.toggle('hidden', tab !== 'abilities');
    if (paneObstacles) paneObstacles.classList.toggle('hidden', tab !== 'obstacles');

    if (tab === 'abilities') {
      this.loadTurntableAbility(this.selectedAbilityKey);
    } else if (tab === 'obstacles') {
      this.loadTurntableObstacle(this.selectedObstacleKey);
    }

    setTimeout(() => this.resizeCanvases(), 40);
  }

  resizeCanvases() {
    if (this.runnerCanvas && this.runnerRenderer && this.runnerCamera) {
      const w = this.runnerCanvas.clientWidth;
      const h = this.runnerCanvas.clientHeight;
      if (w > 0 && h > 0) {
        this.runnerCamera.aspect = w / h;
        this.runnerCamera.updateProjectionMatrix();
        this.runnerRenderer.setSize(w, h);
      }
    }

    if (this.turntableCanvas && this.turntableRenderer && this.turntableCamera) {
      const w = this.turntableCanvas.clientWidth;
      const h = this.turntableCanvas.clientHeight;
      if (w > 0 && h > 0) {
        this.turntableCamera.aspect = w / h;
        this.turntableCamera.updateProjectionMatrix();
        this.turntableRenderer.setSize(w, h);
      }
    }

    if (this.obstacleCanvas && this.obstacleRenderer && this.obstacleCamera) {
      const w = this.obstacleCanvas.clientWidth;
      const h = this.obstacleCanvas.clientHeight;
      if (w > 0 && h > 0) {
        this.obstacleCamera.aspect = w / h;
        this.obstacleCamera.updateProjectionMatrix();
        this.obstacleRenderer.setSize(w, h);
      }
    }
  }

  open(onCloseCallback = null) {
    this.isOpen = true;
    this.onCloseCallback = onCloseCallback;
    if (this.modal) {
      this.modal.classList.remove('hidden');
    }

    this.currentLane = 1;
    this.targetX = 0;
    if (this.runnerGroup) {
      this.runnerGroup.position.set(0, 0, 0);
    }
    this.isJumping = false;
    this.isSliding = false;
    this.isGrounded = true;
    this.playRunnerAnimation('run', 0.1);

    setTimeout(() => this.resizeCanvases(), 50);

    this.lastTime = performance.now();
    this.animateLoop = this.animateLoop.bind(this);
    requestAnimationFrame(this.animateLoop);
  }

  close() {
    this.isOpen = false;
    if (this.modal) {
      this.modal.classList.add('hidden');
    }
    if (typeof this.onCloseCallback === 'function') {
      this.onCloseCallback();
    }
  }

  animateLoop(time) {
    if (!this.isOpen) return;
    requestAnimationFrame(this.animateLoop);

    const delta = Math.min((time - (this.lastTime || time)) / 1000, 0.1);
    this.lastTime = time;

    if (this.activeTab === 'controls') {
      this.updateRunner(delta);
      if (this.runnerRenderer && this.runnerScene && this.runnerCamera) {
        this.runnerRenderer.render(this.runnerScene, this.runnerCamera);
      }
    } else if (this.activeTab === 'abilities') {
      this.updateTurntable(delta);
      if (this.turntableRenderer && this.turntableScene && this.turntableCamera) {
        this.turntableRenderer.render(this.turntableScene, this.turntableCamera);
      }
    } else if (this.activeTab === 'obstacles') {
      this.updateObstacleTurntable(delta);
      if (this.obstacleRenderer && this.obstacleScene && this.obstacleCamera) {
        this.obstacleRenderer.render(this.obstacleScene, this.obstacleCamera);
      }
    }
  }
}
