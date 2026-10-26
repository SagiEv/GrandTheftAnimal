import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { getCharacterAsset, getCharacterModelPath, getCharacterCalibration } from '../config/charactersConfig.js';

export class LobbyCharacter {
  constructor(scene, onProgress, options = {}) {
    this.scene = scene;
    this.options = options;
    this.characterId = options.characterId || options.character || 'george';
    this.id = options.id || 'p1';
    this.calibration = getCharacterCalibration(this.characterId);
    // Red multiply only when P2 reuses the George model (distinct characters keep their own textures)
    this.tint = options.tint !== undefined ? !!options.tint : (this.id === 'p2' && this.characterId === 'george');
    this.baseRotationY = options.baseRotationY !== undefined ? options.baseRotationY : (this.id === 'p2' ? -0.25 : 0.15);
    this.group = new THREE.Group();
    this.group.name = options.name || (this.id === 'p2' ? 'hero-showcase-p2' : 'hero-showcase-group');
    this.scene.add(this.group);

    this.mixer = null;
    this.actions = {};
    this.currentActionName = 'lobby';
    this.loader = new GLTFLoader();
    this.characterModel = null;
    this.visible = false;
    this.group.visible = false;
    this.mode = 'lobby'; // 'lobby', 'defeat', 'win'
    this.isReady = false;

    // Pedestal for the character to stand on
    this.createPedestal();

    if (this.options.badgeTag) {
      this.createOverheadBadge(this.options.badgeTag);
    }

    // Load models and animation clips with real progress tracking
    this.ready = this.loadModels(onProgress);
  }

  createPedestal() {
    this.pedestalGroup = new THREE.Group();

    // Ancient circular temple dais
    const daisGeo = new THREE.CylinderGeometry(1.6, 1.8, 0.35, 32);
    const daisMat = new THREE.MeshStandardMaterial({
      color: 0x1c2b22,
      roughness: 0.85,
      metalness: 0.15
    });
    const dais = new THREE.Mesh(daisGeo, daisMat);
    dais.position.y = -0.18;
    dais.receiveShadow = true;
    this.pedestalGroup.add(dais);

    // Glowing golden/blue/red runic ring
    const ringGeo = new THREE.TorusGeometry(1.5, 0.04, 12, 32);
    ringGeo.rotateX(Math.PI / 2);
    const ringColor = this.options.ringColor !== undefined ? this.options.ringColor : (this.id === 'p2' ? 0xf43f5e : 0xf59e0b);
    this.ringMat = new THREE.MeshBasicMaterial({ color: ringColor });
    this.ring = new THREE.Mesh(ringGeo, this.ringMat);
    this.ring.position.y = 0.01;
    this.pedestalGroup.add(this.ring);

    // Front spot light
    const lightColor = this.options.lightColor !== undefined ? this.options.lightColor : (this.id === 'p2' ? 0xffe4e6 : 0xfffae0);
    this.lobbyLight = new THREE.SpotLight(lightColor, 3.5, 12, Math.PI / 4, 0.4);
    this.lobbyLight.position.set(0, 3.2, 3.8);
    this.lobbyLight.target = dais;
    this.lobbyLight.castShadow = true;
    this.pedestalGroup.add(this.lobbyLight);

    // Rim back light
    const rimColor = this.options.rimColor !== undefined ? this.options.rimColor : (this.id === 'p2' ? 0xf43f5e : 0x10b981);
    this.rimLight = new THREE.PointLight(rimColor, 2.5, 8);
    this.rimLight.position.set(0, 2.0, -2.0);
    this.pedestalGroup.add(this.rimLight);

    this.group.add(this.pedestalGroup);
  }

  createOverheadBadge(tagText) {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 120;
    const ctx = canvas.getContext('2d');
    const isP2 = (this.id === 'p2');
    const bgColor = isP2 ? '#f43f5e' : '#0284c7';
    const tag = tagText || (isP2 ? '🔴 P2 KARAKO' : '🔵 P1 GEORGE');

    // High-res pill badge
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(14, 16, 292, 88, 24);
    ctx.fill();

    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 36px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, 160, 60);

    const texture = new THREE.CanvasTexture(canvas);
    const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
    this.badgeSprite = new THREE.Sprite(spriteMat);
    this.badgeSprite.position.set(0, 0.28, 0.90);
    this.badgeSprite.scale.set(1.35, 0.52, 1);
    this.pedestalGroup.add(this.badgeSprite);
  }

  setBadgeVisible(visible) {
    if (this.badgeSprite) {
      this.badgeSprite.visible = !!visible;
    }
  }

  loadGLTF(url, onProgress) {
    return new Promise((resolve, reject) => {
      this.loader.load(url, resolve, onProgress, reject);
    });
  }

  async loadModels(onProgress) {
    try {
      // 1. Load base showcase model from character configuration
      const lobbyModelPath = getCharacterModelPath(this.characterId, 'lobby');
      const lobbyGltf = await this.loadGLTF(lobbyModelPath, onProgress);
      const character = lobbyGltf.scene;

      // Position character facing camera
      character.rotation.y = this.baseRotationY;
      const s = this.calibration.lobbyScale;
      character.scale.set(s, s, s); // Large hero presentation

      character.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            if (this.tint) {
              child.material = child.material.clone();
              if (child.material.color) {
                child.material.color.multiply(new THREE.Color(1.25, 0.75, 0.75));
              }
            }
            child.material.roughness = 0.65;
            child.material.metalness = 0.1;
            child.material.transparent = false;
            child.material.depthWrite = true;
            child.material.needsUpdate = true;
          }
        }
      });

      // Ground alignment: feet rest directly on dais surface
      character.position.y = this.calibration.lobbyOffsetY;

      this.mixer = new THREE.AnimationMixer(character);

      // Register lobby action
      if (lobbyGltf.animations.length > 0) {
        const clip = this.sanitizeClip('lobby', lobbyGltf.animations[0]);
        this.actions['lobby'] = this.mixer.clipAction(clip);
        this.actions['lobby'].setLoop(THREE.LoopRepeat);
      }

      this.characterModel = character;
      this.group.add(character);

      // Pre-warm the animation mixer so skeleton is instantly positioned at frame 0
      if (this.actions['lobby']) {
        this.actions['lobby'].play();
        this.actions['lobby'].setEffectiveWeight(1.0);
        this.mixer.update(0.001);
      }

      this.isReady = true;

      // 2. Load defeat.glb and win.glb clips asynchronously in the background
      this.loadExtraClip('defeat', getCharacterAsset(this.characterId, 'defeat'), true);
      this.loadExtraClip('win', getCharacterAsset(this.characterId, 'win'), true);

      // If already shown before models finished loading
      if (this.visible) {
        this.playAction(this.mode, 0);
      }
      return true;
    } catch (err) {
      console.warn('Could not load showcase models:', err);
      this.isReady = false;
      return false;
    }
  }

  async loadExtraClip(name, url, loop = true) {
    try {
      const gltf = await this.loadGLTF(url);
      if (gltf.animations && gltf.animations.length > 0 && this.mixer) {
        const clip = this.sanitizeClip(name, gltf.animations[0]);
        const action = this.mixer.clipAction(clip);
        if (loop) {
          action.setLoop(THREE.LoopRepeat);
        } else {
          action.setLoop(THREE.LoopOnce);
          action.clampWhenFinished = true;
        }
        this.actions[name] = action;
        if (this.visible && this.mode === name) {
          this.playAction(name, 0);
        }
      }
    } catch (e) {
      console.warn(`Failed loading clip ${name}:`, e);
    }
  }

  sanitizeClip(name, clip) {
    const cloned = clip.clone();
    cloned.tracks.forEach(track => {
      const trackName = track.name.toLowerCase();
      if (trackName.includes('hips.position')) {
        const vals = track.values;
        if (vals.length >= 3) {
          const rootX = vals[0];
          const rootY = vals[1];
          // Lock horizontal lateral/forward drift to root so character stays planted on dais
          // Keep vals[i + 2] (local Z vertical height) completely intact to prevent hips collapse!
          for (let i = 0; i < vals.length; i += 3) {
            vals[i] = rootX;
            vals[i + 1] = rootY;
          }
        }
      }
    });
    return cloned;
  }

  playAction(name, fadeDuration = 0) {
    if (!this.mixer || !this.actions[name]) return;
    if (this.currentActionName === name && this.actions[name].isRunning()) return;

    const prevAction = this.actions[this.currentActionName];
    const newAction = this.actions[name];

    if (prevAction && prevAction !== newAction && prevAction.isRunning() && fadeDuration > 0) {
      prevAction.fadeOut(fadeDuration);
      newAction.reset().fadeIn(fadeDuration).play();
    } else {
      if (prevAction && prevAction !== newAction) {
        prevAction.stop();
      }
      newAction.reset().play();
      newAction.setEffectiveWeight(1.0);
    }
    this.currentActionName = name;
  }

  show(mode = 'lobby') {
    if (mode === 'lose') mode = 'defeat';
    this.mode = mode;
    this.visible = true;
    this.group.visible = true;

    // Adjust lighting atmosphere based on mode (or preserve custom options)
    if (this.options && this.options.ringColor !== undefined) {
      this.ringMat.color.setHex(this.options.ringColor);
      this.lobbyLight.color.setHex(this.options.lightColor !== undefined ? this.options.lightColor : 0xfffae0);
      this.rimLight.color.setHex(this.options.rimColor !== undefined ? this.options.rimColor : 0x10b981);
    } else if (mode === 'defeat') {
      // Crimson / red mood for defeat
      this.lobbyLight.color.setHex(0xf87171);
      this.rimLight.color.setHex(0xef4444);
      this.ringMat.color.setHex(0xef4444);
    } else if (mode === 'win') {
      // Golden / emerald victory glow
      this.lobbyLight.color.setHex(0xfbbf24);
      this.rimLight.color.setHex(0x10b981);
      this.ringMat.color.setHex(0xf59e0b);
    } else {
      // Warm amber / emerald lobby
      this.lobbyLight.color.setHex(0xfffae0);
      this.rimLight.color.setHex(0x10b981);
      this.ringMat.color.setHex(0xf59e0b);
    }

    // Play action immediately at full weight with 0 fade duration when becoming visible
    this.playAction(mode, 0);
    if (this.mixer) {
      this.mixer.update(0.001);
    }
  }

  hide() {
    this.visible = false;
    this.group.visible = false;
    if (this.mixer) {
      this.mixer.stopAllAction();
    }
  }

  /**
   * Show the duel result pose: 'win' plays the victory clip, 'lose' plays the defeat clip.
   * @param {'win'|'lose'} result
   */
  setDuelPose(result) {
    this.show(result === 'win' ? 'win' : 'defeat');
  }

  update(delta) {
    if (!this.visible) return;

    if (this.mixer) {
      this.mixer.update(delta);
    }

    // Subtle gentle breathing turntable sway centered around baseRotationY
    if (this.characterModel) {
      const time = Date.now() * 0.001;
      const baseRot = this.baseRotationY;
      if (this.mode === 'lobby') {
        this.characterModel.rotation.y = baseRot + Math.sin(time * 0.7) * 0.08;
      } else if (this.mode === 'win') {
        this.characterModel.rotation.y = baseRot + Math.sin(time * 1.2) * 0.12;
      } else {
        this.characterModel.rotation.y = baseRot;
      }
    }
  }
}