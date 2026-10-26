import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export class NetaDefeatCharacter {
  constructor(scene, onProgress, options = {}) {
    this.scene = scene;
    this.options = options;
    this.loader = new GLTFLoader();

    this.group = new THREE.Group();
    this.group.name = 'neta-defeat-showcase';
    this.group.visible = false;
    this.scene.add(this.group);

    // Right lane coordinates (TrackManager right lane is X = 2.6)
    // Positioned behind George (Z = -2.1 vs George at Z = 0)
    // Angled inward towards George and the camera
    this.basePosition = new THREE.Vector3(2.5, 0.0, -2.1);
    this.baseRotationY = -0.38; // Angled ~22° toward George & camera
    this.scale = 1.15; // Match George showcase scale

    this.group.position.copy(this.basePosition);
    this.group.rotation.y = this.baseRotationY;

    this.mixer = null;
    this.action = null;
    this.characterModel = null;
    this.visible = false;
    this.isReady = false;

    // Dedicated cinematic lighting for defeat mood
    this.setupLighting();

    this.ready = this.loadModel(onProgress);
  }

  setupLighting() {
    this.lightsGroup = new THREE.Group();
    this.lightsGroup.name = 'neta-defeat-lights';

    // Front warm/crimson key spotlight angled at Neta's torso
    this.spotLight = new THREE.SpotLight(0xffe2e2, 3.8, 12, Math.PI / 4, 0.45);
    this.spotLight.position.set(0, 3.2, 2.5); // Local to Neta
    this.spotLight.castShadow = true;
    this.spotLight.shadow.bias = -0.0005;
    this.spotLight.shadow.mapSize.width = 1024;
    this.spotLight.shadow.mapSize.height = 1024;

    const targetObj = new THREE.Object3D();
    targetObj.position.set(0, 0.9, 0);
    this.lightsGroup.add(targetObj);
    this.spotLight.target = targetObj;
    this.lightsGroup.add(this.spotLight);

    // Crimson rim backlight giving crisp silhouette separation
    this.rimLight = new THREE.PointLight(0xef4444, 2.6, 7);
    this.rimLight.position.set(0, 1.8, -1.8);
    this.lightsGroup.add(this.rimLight);

    this.group.add(this.lightsGroup);
  }

  loadGLTF(url, onProgress) {
    return new Promise((resolve, reject) => {
      this.loader.load(url, resolve, onProgress, reject);
    });
  }

  async loadModel(onProgress) {
    try {
      const gltf = await this.loadGLTF('/animations/neta/angry.glb', onProgress);
      const character = gltf.scene;

      // Hero scale calibration
      character.scale.set(this.scale, this.scale, this.scale);
      character.position.set(0, 0, 0);

      character.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            child.material.roughness = 0.65;
            child.material.metalness = 0.1;
            child.material.transparent = false;
            child.material.depthWrite = true;
            child.material.needsUpdate = true;
          }
        }
      });

      this.mixer = new THREE.AnimationMixer(character);

      if (gltf.animations && gltf.animations.length > 0) {
        const clip = gltf.animations[0];
        this.action = this.mixer.clipAction(clip);
        this.action.setLoop(THREE.LoopRepeat);
      }

      this.characterModel = character;
      this.group.add(character);

      // Pre-warm mixer frame 0
      if (this.action) {
        this.action.play();
        this.action.setEffectiveWeight(1.0);
        this.mixer.update(0.001);
      }

      this.isReady = true;

      if (this.visible) {
        this.show();
      }
      return true;
    } catch (err) {
      console.warn('Could not load Neta angry animation:', err);
      this.isReady = false;
      return false;
    }
  }

  show() {
    this.visible = true;
    this.group.visible = true;

    if (this.action) {
      this.action.reset();
      this.action.play();
      this.action.setEffectiveWeight(1.0);
    }
    if (this.mixer) {
      this.mixer.update(0.001);
    }
  }

  hide() {
    this.visible = false;
    this.group.visible = false;
    if (this.action) {
      this.action.stop();
    }
  }

  update(delta) {
    if (!this.visible) return;

    if (this.mixer) {
      this.mixer.update(delta);
    }
  }

  destroy() {
    this.hide();
    if (this.group && this.scene) {
      this.scene.remove(this.group);
    }
    if (this.characterModel) {
      this.characterModel.traverse((child) => {
        if (child.isMesh) {
          if (child.geometry) child.geometry.dispose();
          if (child.material) {
            if (Array.isArray(child.material)) {
              child.material.forEach((m) => m.dispose());
            } else {
              child.material.dispose();
            }
          }
        }
      });
    }
  }
}
