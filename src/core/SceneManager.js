import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { SKY_PRESETS, getRandomSkyPresetKey, getSkyPreset } from '../config/skyPresets.js';
import { CloudManager } from '../world/CloudManager.js';

export class SceneManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    // Scene & Fog (Fog color and density dynamically updated per sky preset)
    this.scene = new THREE.Scene();
    this.scene.background = null;
    this.scene.fog = new THREE.FogExp2(0x2b151b, 0.013);

    // Camera with Subway Surfers / Temple Run classic framing (far plane expanded for procedural Sky)
    this.camera = new THREE.PerspectiveCamera(65, this.width / this.height, 0.1, 4000);
    this.cameraBaseOffset = new THREE.Vector3(0, 2.8, 5.6);
    this.cameraLookOffset = new THREE.Vector3(0, 1.2, -8.5);
    this.camera.position.copy(this.cameraBaseOffset);

    // Camera 2 for 1v1 Split-Screen Duel Mode (Player 2)
    this.is1v1Mode = false;
    this.camera2 = new THREE.PerspectiveCamera(65, (this.width * 0.5) / this.height, 0.1, 4000);
    this.camera2.position.copy(this.cameraBaseOffset);

    // Camera modes: LOBBY vs IN-GAME vs 1V1 DUEL SETUP
    this.isLobby = true;
    this.isDuelSetup = false;
    this.lobbyCameraPos = new THREE.Vector3(0.5, 1.45, 3.3);
    this.lobbyLookTarget = new THREE.Vector3(-0.15, 1.15, 0);
    this.lobbyPortraitCameraPos = new THREE.Vector3(0, 1.45, 3.25);
    this.lobbyPortraitLookTarget = new THREE.Vector3(0, 1.25, 0);
    this.duelSetupCameraPos = new THREE.Vector3(0, 1.35, 4.5);
    this.duelSetupLookTarget = new THREE.Vector3(0, 1.05, 0.4);

    // Screen Shake
    this.shakeIntensity = 0;
    this.shakeDecay = 5;

    // Device profile detection for optimized mobile GPU buffers
    const isMobileUA = /Android|iPhone|iPad|iPod|Mobile|Silk|Windows Phone|BlackBerry/i.test(navigator.userAgent) ||
                       (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1 && !window.MSStream);
    const forceTouch = typeof window !== 'undefined' && window.location && new URLSearchParams(window.location.search).get('touch') === 'true';
    this.isTouchDevice = forceTouch || isMobileUA;
    this.currentPixelRatio = Math.min(window.devicePixelRatio || 1, this.isTouchDevice ? 1.5 : 2);
    this.resizeRaf = null;
    this._forceResizeNext = false;

    // Renderer with ACES Filmic Tone Mapping for rich sky dynamics
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(this.currentPixelRatio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;

    this.setupLighting();
    this.setupSky();
    this.setupStarfield();
    this.setupClouds();

    // Start with a randomized sky preset (later can be overridden per level)
    this.setRandomSky();

    this.handleResize = this.handleResize.bind(this);
    window.addEventListener('resize', this.handleResize);
  }

  setupLighting() {
    // Ambient light - base atmosphere
    this.ambientLight = new THREE.AmbientLight(0x2d523f, 2.0);
    this.scene.add(this.ambientLight);

    // Hemisphere light - sky to earth canopy undertone
    this.hemiLight = new THREE.HemisphereLight(0x86efac, 0x143422, 1.4);
    this.hemiLight.position.set(0, 50, 0);
    this.scene.add(this.hemiLight);

    // Directional Sunlight with real-time shadow map (adaptive resolution: 1024 on mobile to save VRAM, 2048 on desktop)
    const shadowMapSize = this.isTouchDevice ? 1024 : 2048;
    this.sunLight = new THREE.DirectionalLight(0xfffae0, 2.8);
    this.sunLight.position.set(16, 40, 12);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = shadowMapSize;
    this.sunLight.shadow.mapSize.height = shadowMapSize;
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 130;
    this.sunLight.shadow.bias = -0.0005;

    const d = 28;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;

    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Dedicated camera-side fill/rim light ensuring character is clearly visible at night
    this.characterNightLight = new THREE.PointLight(0xd4e8ff, 0, 22, 0.7);
    this.scene.add(this.characterNightLight);

    // Warm street lantern / road bounce light bringing out vibrant character outfit tones at night
    this.characterWarmFillLight = new THREE.PointLight(0xffbf6b, 0, 16, 0.8);
    this.scene.add(this.characterWarmFillLight);
  }

  setupSky() {
    this.sky = new Sky();
    this.sky.scale.setScalar(3000);
    this.scene.add(this.sky);

    this.sunPosition = new THREE.Vector3();
    this.sunDirectionNormalized = new THREE.Vector3(0.2, 0.7, -0.6).normalize();
  }

  setupClouds() {
    this.cloudManager = new CloudManager(this.scene);
  }

  setupStarfield() {
    const count = 750;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0) * 0.45; // Upper celestial dome
      const r = 2200 + Math.random() * 300;

      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 60; // strictly above horizon
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const tint = Math.random();
      if (tint < 0.65) {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 1.0; colors[i * 3 + 2] = 1.0;
      } else if (tint < 0.88) {
        colors[i * 3] = 0.72; colors[i * 3 + 1] = 0.86; colors[i * 3 + 2] = 1.0;
      } else {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.92; colors[i * 3 + 2] = 0.7;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 4.2,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false
    });

    this.starfield = new THREE.Points(geo, mat);
    this.starfield.visible = false;
    this.scene.add(this.starfield);
  }

  /**
   * Applies an atmosphere & sky preset.
   * Updates Sky uniforms, matching sun angle, directional light, ambient/hemi lights, and horizon fog.
   */
  applySkyPreset(presetKeyOrObj) {
    const preset = typeof presetKeyOrObj === 'string'
      ? getSkyPreset(presetKeyOrObj)
      : presetKeyOrObj || getSkyPreset('GOLDEN_SUNSET');

    this.currentSkyPreset = preset;

    if (!this.sky) return;

    // 1. Procedural Sky Shader Uniforms (Preetham model)
    const { turbidity, rayleigh, mieCoefficient, mieDirectionalG, elevation, azimuth } = preset.sky;
    const uniforms = this.sky.material.uniforms;
    uniforms['turbidity'].value = turbidity;
    uniforms['rayleigh'].value = rayleigh;
    uniforms['mieCoefficient'].value = mieCoefficient;
    uniforms['mieDirectionalG'].value = mieDirectionalG;

    // Calculate spherical coords for sunPosition
    const phi = THREE.MathUtils.degToRad(90 - elevation);
    const theta = THREE.MathUtils.degToRad(azimuth);
    this.sunPosition.setFromSphericalCoords(1, phi, theta);
    uniforms['sunPosition'].value.copy(this.sunPosition);

    // Normalized direction vector for lighting
    this.sunDirectionNormalized.copy(this.sunPosition).normalize();

    // 2. Cohesive Dynamic Lighting
    const { lighting } = preset;
    if (this.sunLight) {
      this.sunLight.color.setHex(lighting.sunColor);
      this.sunLight.intensity = lighting.sunIntensity;
    }
    if (this.ambientLight) {
      this.ambientLight.color.setHex(lighting.ambientColor);
      this.ambientLight.intensity = lighting.ambientIntensity;
    }
    if (this.hemiLight) {
      this.hemiLight.color.setHex(lighting.hemiSkyColor);
      this.hemiLight.groundColor.setHex(lighting.hemiGroundColor);
      this.hemiLight.intensity = lighting.hemiIntensity;
    }
    if (lighting.exposure !== undefined) {
      this.renderer.toneMappingExposure = lighting.exposure;
    }

    // 3. Match Fog to Horizon color
    if (this.scene.fog && preset.fog) {
      this.scene.fog.color.setHex(preset.fog.color);
      this.scene.fog.density = preset.fog.density;
    }

    // 4. Update Cloud Layers (Wispy ceiling + 3D Fluffy puffs)
    if (this.cloudManager) {
      this.cloudManager.applySkyPreset(preset);
    }

    // 5. Starfield Visibility in Night Mode
    if (this.starfield) {
      this.starfield.visible = !!preset.isNight;
    }

    // 6. Callback for world/scenery listeners (e.g. lighting poles on tracks)
    if (this.onSkyPresetChange) {
      this.onSkyPresetChange(preset);
    }
  }

  /**
   * Returns true if current sky is configured as night mode.
   */
  isNightMode() {
    return !!this.currentSkyPreset?.isNight;
  }

  /**
   * Randomly selects and applies one of the sky presets.
   */
  setRandomSky() {
    const randomKey = getRandomSkyPresetKey();
    this.applySkyPreset(randomKey);
    return this.currentSkyPreset;
  }

  getCurrentSkyPreset() {
    return this.currentSkyPreset;
  }

  /**
   * Dynamically adjust individual sky parameters (used by DEV panel).
   */
  setSkyParam(param, value) {
    if (!this.sky) return;
    if (!this.currentSkyPreset) {
      this.currentSkyPreset = { sky: {} };
    }
    if (!this.currentSkyPreset.sky) {
      this.currentSkyPreset.sky = {};
    }
    this.currentSkyPreset.sky[param] = value;

    const uniforms = this.sky.material.uniforms;
    if (uniforms[param]) {
      uniforms[param].value = value;
    }

    if (param === 'elevation' || param === 'azimuth') {
      const elevation = this.currentSkyPreset.sky.elevation ?? 40;
      const azimuth = this.currentSkyPreset.sky.azimuth ?? 70;
      const phi = THREE.MathUtils.degToRad(90 - elevation);
      const theta = THREE.MathUtils.degToRad(azimuth);
      this.sunPosition.setFromSphericalCoords(1, phi, theta);
      uniforms['sunPosition'].value.copy(this.sunPosition);
      this.sunDirectionNormalized.copy(this.sunPosition).normalize();
    }
  }

  set1v1Mode(enable) {
    this.is1v1Mode = !!enable;
    this._forceResizeNext = true;
    this.applyResize();
  }

  handleResize() {
    if (this.resizeRaf) {
      cancelAnimationFrame(this.resizeRaf);
    }
    this.resizeRaf = requestAnimationFrame(() => {
      this.resizeRaf = null;
      this.applyResize();
    });
  }

  applyResize() {
    const vv = window.visualViewport;
    const newWidth = vv ? Math.round(vv.width) : window.innerWidth;
    const newHeight = vv ? Math.round(vv.height) : window.innerHeight;
    const targetPixelRatio = Math.min(window.devicePixelRatio || 1, this.isTouchDevice ? 1.5 : 2);

    const aspectChanged = this.width !== newWidth || this.height !== newHeight;
    const dprChanged = this.currentPixelRatio !== targetPixelRatio;

    // Skip redundant WebGL surface reallocation if metrics have not changed
    if (!aspectChanged && !dprChanged && !this._forceResizeNext) {
      return;
    }
    this._forceResizeNext = false;

    this.width = newWidth;
    this.height = newHeight;
    this.currentPixelRatio = targetPixelRatio;

    if (this.is1v1Mode && !this.isLobby && !this.isDuelSetup) {
      this.camera.aspect = (this.width * 0.5) / this.height;
      if (this.camera2) this.camera2.aspect = (this.width * 0.5) / this.height;
    } else {
      this.camera.aspect = this.width / this.height;
      if (this.camera2) this.camera2.aspect = this.width / this.height;
    }
    this.camera.updateProjectionMatrix();
    if (this.camera2) this.camera2.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(targetPixelRatio);
  }

  triggerShake(intensity = 0.35) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  setLobbyMode(enable, snap = false) {
    this.isLobby = enable;
    if (enable) {
      if (snap) {
        const isPortrait = this.width < this.height;
        const targetPos = isPortrait ? this.lobbyPortraitCameraPos : this.lobbyCameraPos;
        const targetLook = isPortrait ? this.lobbyPortraitLookTarget : this.lobbyLookTarget;
        this.camera.position.copy(targetPos);
        this.camera.lookAt(targetLook);
        if (this.sky) {
          this.sky.position.copy(this.camera.position);
        }
      }
      if (this.sunLight) {
        const sunDist = 70;
        const lightY = Math.max(75, this.sunDirectionNormalized.y * sunDist);
        this.sunLight.position.set(
          this.sunDirectionNormalized.x * 35,
          lightY,
          this.sunDirectionNormalized.z * 25
        );
        this.sunLight.target.position.set(0, 0, -12);
        this.sunLight.target.updateMatrixWorld();
      }
    }
    this.handleResize();
  }

  setDuelSetupMode(enable, snap = false) {
    this.isDuelSetup = enable;
    if (enable) {
      this.isLobby = false;
      if (snap) {
        this.camera.position.copy(this.duelSetupCameraPos);
        this.camera.lookAt(this.duelSetupLookTarget);
        if (this.sky) {
          this.sky.position.copy(this.camera.position);
        }
      }
      if (this.sunLight) {
        const sunDist = 70;
        const lightY = Math.max(75, this.sunDirectionNormalized.y * sunDist);
        this.sunLight.position.set(0, lightY, 25);
        this.sunLight.target.position.set(0, 0, 0);
        this.sunLight.target.updateMatrixWorld();
      }
    }
    this.handleResize();
  }

  updateCamera(playerPos, isFlying = false, delta = 0.016, player2Pos = null, isFlying2 = false) {
    if (this.isPoker) return;
    if (this.isDuelSetup) {
      this.camera.position.lerp(this.duelSetupCameraPos, 5 * delta);
      this.camera.lookAt(this.duelSetupLookTarget);
      if (this.sky) {
        this.sky.position.copy(this.camera.position);
      }
      if (this.starfield) {
        this.starfield.position.copy(this.camera.position);
      }
      if (this.cloudManager) {
        this.cloudManager.update(delta, 0, this.camera.position);
      }
      return;
    }
    if (this.isLobby) {
      const isPortrait = this.width < this.height;
      const targetPos = isPortrait ? this.lobbyPortraitCameraPos : this.lobbyCameraPos;
      const targetLook = isPortrait ? this.lobbyPortraitLookTarget : this.lobbyLookTarget;
      // Smoothly frame character in lobby (centered in portrait, on right side in landscape/desktop)
      this.camera.position.lerp(targetPos, 5 * delta);
      this.camera.lookAt(targetLook);
      if (this.sky) {
        this.sky.position.copy(this.camera.position);
      }
      if (this.starfield) {
        this.starfield.position.copy(this.camera.position);
      }
      if (this.cloudManager) {
        this.cloudManager.update(delta, 0, this.camera.position);
      }
      if (this.sunLight) {
        const sunDist = 70;
        const lightY = Math.max(75, this.sunDirectionNormalized.y * sunDist);
        this.sunLight.position.set(
          this.sunDirectionNormalized.x * 35,
          lightY,
          this.sunDirectionNormalized.z * 25
        );
        this.sunLight.target.position.set(0, 0, -12);
        this.sunLight.target.updateMatrixWorld();
      }
      if (this.characterNightLight && this.characterWarmFillLight) {
        if (this.isNightMode()) {
          this.characterNightLight.position.set(0.35, 1.85, 2.2);
          this.characterNightLight.intensity = 13.0;
          this.characterWarmFillLight.position.set(-0.45, 1.1, 1.2);
          this.characterWarmFillLight.intensity = 9.0;
        } else {
          this.characterNightLight.intensity = 0;
          this.characterWarmFillLight.intensity = 0;
        }
      }
      return;
    }

    // Follow player 1 smoothly in game
    const targetY = isFlying ? this.cameraBaseOffset.y + 2.0 : this.cameraBaseOffset.y;
    const targetX = this.is1v1Mode ? (playerPos.x * 0.75) : (playerPos.x * 0.45);
    const targetZ = playerPos.z + this.cameraBaseOffset.z;

    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, targetX, 0.12);
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, targetY + playerPos.y * 0.4, 0.1);
    this.camera.position.z = targetZ;

    // Follow player 2 in split-screen mode
    if (this.is1v1Mode && player2Pos && this.camera2) {
      const targetY2 = isFlying2 ? this.cameraBaseOffset.y + 2.0 : this.cameraBaseOffset.y;
      const targetX2 = player2Pos.x * 0.75;
      const targetZ2 = player2Pos.z + this.cameraBaseOffset.z;

      this.camera2.position.x = THREE.MathUtils.lerp(this.camera2.position.x, targetX2, 0.12);
      this.camera2.position.y = THREE.MathUtils.lerp(this.camera2.position.y, targetY2 + player2Pos.y * 0.4, 0.1);
      this.camera2.position.z = targetZ2;

      const lookTarget2 = new THREE.Vector3(
        player2Pos.x * 0.65,
        player2Pos.y * 0.4 + this.cameraLookOffset.y + (isFlying2 ? 1.5 : 0),
        player2Pos.z + this.cameraLookOffset.z
      );
      this.camera2.lookAt(lookTarget2);
    }

    // Screen Shake offset
    if (this.shakeIntensity > 0.001) {
      const sx = (Math.random() - 0.5) * this.shakeIntensity;
      const sy = (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.x += sx;
      this.camera.position.y += sy;
      if (this.camera2) {
        this.camera2.position.x += sx;
        this.camera2.position.y += sy;
      }
      this.shakeIntensity = Math.max(0, this.shakeIntensity - this.shakeDecay * delta);
    }

    // Look at target point ahead of runner
    const lookTargetX = this.is1v1Mode ? (playerPos.x * 0.65) : (playerPos.x * 0.3);
    const lookTarget = new THREE.Vector3(
      lookTargetX,
      playerPos.y * 0.4 + this.cameraLookOffset.y + (isFlying ? 1.5 : 0),
      playerPos.z + this.cameraLookOffset.z
    );
    this.camera.lookAt(lookTarget);

    // Keep procedural sky & starfield centered on camera (infinite distance illusion)
    if (this.sky) {
      this.sky.position.copy(this.camera.position);
    }
    if (this.starfield) {
      this.starfield.position.copy(this.camera.position);
    }

    // Update dual-layer cloud system (wispy noise ceiling + 3D fluffy instanced puffs)
    if (this.cloudManager) {
      this.cloudManager.update(delta, playerPos.z, this.camera.position);
    }

    // Keep sunlight tracking players with angle matching sun
    const sunDist = 70;
    const lightY = Math.max(75, this.sunDirectionNormalized.y * sunDist);
    this.sunLight.position.set(
      playerPos.x + this.sunDirectionNormalized.x * 35,
      lightY,
      playerPos.z + this.sunDirectionNormalized.z * 25
    );
    this.sunLight.target.position.set(playerPos.x, 0, playerPos.z - 12);
    this.sunLight.target.updateMatrixWorld();

    // Update dual character night lights so hero runner is crystal clear and vivid at night
    if (this.characterNightLight && this.characterWarmFillLight) {
      if (this.isNightMode()) {
        this.characterNightLight.position.set(
          playerPos.x,
          playerPos.y + 2.5,
          playerPos.z + 2.6
        );
        this.characterNightLight.intensity = 14.0;

        this.characterWarmFillLight.position.set(
          playerPos.x,
          playerPos.y + 1.0,
          playerPos.z - 0.4
        );
        this.characterWarmFillLight.intensity = 10.0;
      } else {
        this.characterNightLight.intensity = 0;
        this.characterWarmFillLight.intensity = 0;
      }
    }
  }

  render() {
    if (this.is1v1Mode && !this.isLobby && !this.isDuelSetup) {
      const halfW = Math.floor(this.width / 2);
      this.renderer.setScissorTest(true);

      // Left Viewport: Player 1 (Blue)
      this.renderer.setViewport(0, 0, halfW, this.height);
      this.renderer.setScissor(0, 0, halfW, this.height);
      this.camera.aspect = halfW / this.height;
      this.camera.updateProjectionMatrix();
      this.renderer.render(this.scene, this.camera);

      // Right Viewport: Player 2 (Red)
      this.renderer.setViewport(halfW, 0, this.width - halfW, this.height);
      this.renderer.setScissor(halfW, 0, this.width - halfW, this.height);
      this.camera2.aspect = (this.width - halfW) / this.height;
      this.camera2.updateProjectionMatrix();
      this.renderer.render(this.scene, this.camera2);

      this.renderer.setScissorTest(false);
    } else {
      this.renderer.setViewport(0, 0, this.width, this.height);
      this.renderer.setScissorTest(false);
      this.renderer.render(this.scene, this.camera);
    }
  }
}

