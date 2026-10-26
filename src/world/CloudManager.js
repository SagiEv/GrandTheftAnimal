/**
 * CloudManager.js
 * High-performance dual-layer cloud system for Jungle Runner 3D.
 *
 * Architecture (Max 2 Draw Calls):
 * Layer 1: High-Altitude Wispy Cloud Ceiling (Procedural GLSL Noise Shader, 1 Draw Call)
 * Layer 2: Stylized 3D Fluffy Low-Poly Clouds (THREE.InstancedMesh, 1 Draw Call)
 *
 * Features:
 * - Dynamic color synchronization with sky presets (Sunset, Midday, Dawn, Twilight, Eclipse)
 * - Zero GC allocation per-frame loop with endless Z-recycling
 * - Real-time dev tuning controls
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export class CloudManager {
  constructor(scene) {
    this.scene = scene;
    this.enabled = true;
    this.windSpeed = 1.0;
    this.cloudBaseY = 55;
    this.wispyBaseY = 110;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.initWispyCeiling();
    this.initFluffyPuffs();
  }

  // ==========================================================================
  // LAYER 1: High-Altitude Wispy Procedural Cloud Ceiling (1 Draw Call)
  // ==========================================================================
  initWispyCeiling() {
    const radius = 650;
    const geometry = new THREE.CircleGeometry(radius, 40);
    geometry.rotateX(-Math.PI / 2); // Lay horizontal

    // Lightweight GLSL analytical noise shader
    const vertexShader = /* glsl */`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;

    const fragmentShader = /* glsl */`
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uCloudColor;
      uniform float uOpacity;

      // Compact, fast 2D hash/noise
      vec2 hash(vec2 p) {
        p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
        return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(dot(hash(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0)),
                       dot(hash(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
                   mix(dot(hash(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)),
                       dot(hash(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x), u.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        v += 0.55 * noise(p); p *= 2.02;
        v += 0.32 * noise(p); p *= 2.03;
        v += 0.13 * noise(p);
        return v;
      }

      void main() {
        vec2 uv = (vUv - 0.5) * 7.5;
        vec2 drift = vec2(uTime * 0.008, uTime * 0.004);
        float n = fbm(uv + drift);

        // Soft cloud edge threshold
        float density = smoothstep(-0.15, 0.45, n);

        // Radial fadeout at horizon edges (no hard seam)
        float distFromCenter = length(vUv - 0.5) * 2.0;
        float vignette = smoothstep(1.0, 0.35, distFromCenter);

        float alpha = density * vignette * uOpacity;
        if (alpha < 0.005) discard;

        gl_FragColor = vec4(uCloudColor, alpha);
      }
    `;

    this.wispyUniforms = {
      uTime: { value: 0 },
      uCloudColor: { value: new THREE.Color(0xe0f2fe) },
      uOpacity: { value: 0.42 }
    };

    this.wispyMaterial = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: this.wispyUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    this.wispyMesh = new THREE.Mesh(geometry, this.wispyMaterial);
    this.wispyMesh.position.y = this.wispyBaseY;
    this.group.add(this.wispyMesh);
  }

  // ==========================================================================
  // LAYER 2: Stylized 3D Fluffy Low-Poly Clouds (1 Draw Call via InstancedMesh)
  // ==========================================================================
  initFluffyPuffs() {
    const puffGeometry = this.createCompoundCloudGeometry();

    this.puffMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.45, // Internal light scattering keeps daylight clouds bright white
      roughness: 0.55,
      metalness: 0.0,
      flatShading: true,
      transparent: true,
      opacity: 0.98,
      fog: false // Prevent high-altitude clouds from being swallowed by dense ground distance fog
    });

    this.cloudCount = 28;
    this.instancedMesh = new THREE.InstancedMesh(puffGeometry, this.puffMaterial, this.cloudCount);
    this.instancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.instancedMesh.frustumCulled = false; // Prevent Three.js from culling when runner advances beyond initial bounding sphere
    this.instancedMesh.castShadow = false;
    this.instancedMesh.receiveShadow = false;

    this.dummy = new THREE.Object3D();
    this.cloudsData = [];

    // Distribute clouds evenly over runner track
    for (let i = 0; i < this.cloudCount; i++) {
      const x = (Math.random() - 0.5) * 240;
      const y = this.cloudBaseY + (Math.random() - 0.5) * 20;
      const z = -Math.random() * 320 + 30; // Z: +30 to -290

      const scale = 0.85 + Math.random() * 0.95;
      const rotY = Math.random() * Math.PI * 2;
      const driftSpeed = 0.6 + Math.random() * 0.8;

      this.cloudsData.push({
        pos: new THREE.Vector3(x, y, z),
        scale: new THREE.Vector3(scale, scale * 0.65, scale),
        rotY,
        driftSpeed
      });

      this.dummy.position.set(x, y, z);
      this.dummy.rotation.y = rotY;
      this.dummy.scale.set(scale, scale * 0.65, scale);
      this.dummy.updateMatrix();
      this.instancedMesh.setMatrixAt(i, this.dummy.matrix);
    }

    this.instancedMesh.instanceMatrix.needsUpdate = true;
    this.group.add(this.instancedMesh);
  }

  /**
   * Generates a single merged compound low-poly cloud puff geometry.
   */
  createCompoundCloudGeometry() {
    const sphereConfigs = [
      { x: 0, y: 0, z: 0, r: 6.2 },
      { x: -4.8, y: -0.9, z: 0.8, r: 4.8 },
      { x: 5.2, y: -0.7, z: -0.6, r: 5.0 },
      { x: -2.4, y: 2.2, z: 0.3, r: 4.4 },
      { x: 2.6, y: 2.0, z: -0.4, r: 4.6 },
      { x: 0, y: -1.2, z: 2.2, r: 4.2 }
    ];

    const geometries = [];
    for (const cfg of sphereConfigs) {
      const geo = new THREE.SphereGeometry(cfg.r, 8, 6);
      geo.scale(1.0, 0.65, 1.0);
      geo.translate(cfg.x, cfg.y, cfg.z);
      geometries.push(geo);
    }

    const merged = mergeGeometries(geometries);
    merged.computeVertexNormals();
    return merged;
  }

  // ==========================================================================
  // Real-time Update & Endless Z-Recycling Loop (0 allocations)
  // ==========================================================================
  update(delta = 0.016, playerZ = 0, cameraPos = null) {
    if (!this.enabled) return;

    // 1. Update Wispy Cloud Ceiling
    if (this.wispyMesh) {
      this.wispyUniforms.uTime.value += delta * this.windSpeed;
      if (cameraPos) {
        this.wispyMesh.position.x = cameraPos.x;
        this.wispyMesh.position.z = cameraPos.z;
      }
    }

    // 2. Update 3D Fluffy Clouds
    if (this.instancedMesh) {
      const windX = 1.8 * this.windSpeed;

      for (let i = 0; i < this.cloudCount; i++) {
        const cloud = this.cloudsData[i];

        // Lateral wind drift
        cloud.pos.x += windX * cloud.driftSpeed * delta;
        if (cloud.pos.x > 150) cloud.pos.x = -150;
        else if (cloud.pos.x < -150) cloud.pos.x = 150;

        // Endless Z-Recycle: If passed behind camera, recycle forward ahead of player
        if (cloud.pos.z > playerZ + 45) {
          cloud.pos.z = playerZ - 270 - Math.random() * 45;
          cloud.pos.x = (Math.random() - 0.5) * 240;
          cloud.pos.y = this.cloudBaseY + (Math.random() - 0.5) * 20;
        }

        this.dummy.position.copy(cloud.pos);
        this.dummy.rotation.y = cloud.rotY;
        this.dummy.scale.copy(cloud.scale);
        this.dummy.updateMatrix();

        this.instancedMesh.setMatrixAt(i, this.dummy.matrix);
      }

      this.instancedMesh.instanceMatrix.needsUpdate = true;
    }
  }

  // ==========================================================================
  // Color & Atmosphere Synchronization with Sky Presets
  // ==========================================================================
  applySkyPreset(preset) {
    if (!preset || !preset.clouds) return;
    const { clouds } = preset;

    if (this.puffMaterial) {
      this.puffMaterial.color.setHex(clouds.puffColor);
      if (clouds.puffEmissive !== undefined) {
        this.puffMaterial.emissive.setHex(clouds.puffEmissive);
        this.puffMaterial.emissiveIntensity = clouds.puffEmissiveIntensity ?? 0.45;
      }
      this.puffMaterial.opacity = clouds.puffOpacity ?? 0.98;
    }

    if (this.wispyUniforms) {
      this.wispyUniforms.uCloudColor.value.setHex(clouds.wispyColor);
      this.wispyUniforms.uOpacity.value = clouds.wispyOpacity ?? 0.55;
    }
  }

  // ==========================================================================
  // Live Dev & Gameplay Setters
  // ==========================================================================
  setEnabled(val) {
    this.enabled = !!val;
    this.group.visible = this.enabled;
  }

  setWindSpeed(val) {
    this.windSpeed = Math.max(0, val);
  }

  setHeight(baseY) {
    this.cloudBaseY = baseY;
  }

  setWispyOpacity(val) {
    if (this.wispyUniforms) {
      this.wispyUniforms.uOpacity.value = THREE.MathUtils.clamp(val, 0, 1);
    }
  }

  setCloudBrightness(val) {
    if (this.puffMaterial) {
      this.puffMaterial.emissiveIntensity = THREE.MathUtils.clamp(val, 0, 1.5);
    }
  }

  reset() {
    if (!this.instancedMesh || !this.cloudsData) return;
    for (let i = 0; i < this.cloudCount; i++) {
      const x = (Math.random() - 0.5) * 240;
      const y = this.cloudBaseY + (Math.random() - 0.5) * 20;
      const z = -Math.random() * 320 + 30; // Z: +30 to -290

      const scale = 0.85 + Math.random() * 0.95;
      const rotY = Math.random() * Math.PI * 2;
      const driftSpeed = 0.6 + Math.random() * 0.8;

      this.cloudsData[i] = {
        pos: new THREE.Vector3(x, y, z),
        scale: new THREE.Vector3(scale, scale * 0.65, scale),
        rotY,
        driftSpeed
      };

      this.dummy.position.set(x, y, z);
      this.dummy.rotation.y = rotY;
      this.dummy.scale.set(scale, scale * 0.65, scale);
      this.dummy.updateMatrix();
      this.instancedMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.instancedMesh.instanceMatrix.needsUpdate = true;
  }
}
