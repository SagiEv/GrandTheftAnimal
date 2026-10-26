import { FileLoader, LoaderUtils } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/**
 * Shared GLB loading pipeline.
 *
 * - One GLTFLoader configured with the Meshopt decoder (optimized model files use
 *   EXT_meshopt_compression, see scripts/optimize-animations.mjs).
 * - Raw file bytes are downloaded ONCE per URL and shared between every consumer
 *   (Player, LobbyCharacter, TutorialModal, Poker, ...). Each consumer still gets its
 *   own freshly parsed scene/clips, so no Object3D/material is ever shared by accident.
 * - Failed downloads are retried, and evicted from the cache so a later call can try again.
 */

const gltfLoader = new GLTFLoader();
gltfLoader.setMeshoptDecoder(MeshoptDecoder);

const fileLoader = new FileLoader();
fileLoader.setResponseType('arraybuffer');

const MAX_ATTEMPTS = 3;

/** url -> { promise: Promise<ArrayBuffer>, listeners: Set<Function> } */
const bufferCache = new Map();

function downloadOnce(url, entry) {
  return new Promise((resolve, reject) => {
    fileLoader.load(
      url,
      resolve,
      (event) => entry.listeners.forEach((fn) => {
        try { fn(event); } catch (_) { /* progress listeners must never break loading */ }
      }),
      reject
    );
  });
}

async function downloadWithRetry(url, entry) {
  let lastError;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      return await downloadOnce(url, entry);
    } catch (err) {
      lastError = err;
      if (attempt < MAX_ATTEMPTS) {
        await new Promise((r) => setTimeout(r, 400 * attempt));
      }
    }
  }
  throw lastError;
}

function fetchBuffer(url, onProgress) {
  let entry = bufferCache.get(url);
  if (!entry) {
    entry = { listeners: new Set(), promise: null };
    entry.promise = downloadWithRetry(url, entry).catch((err) => {
      bufferCache.delete(url);
      throw err;
    });
    bufferCache.set(url, entry);
  }
  if (onProgress) entry.listeners.add(onProgress);
  return entry.promise;
}

/**
 * Load and parse a GLB/GLTF file.
 * @param {string} url
 * @param {(event: ProgressEvent) => void} [onProgress]
 * @returns {Promise<import('three/examples/jsm/loaders/GLTFLoader.js').GLTF>}
 */
export async function loadGLTF(url, onProgress) {
  const buffer = await fetchBuffer(url, onProgress);
  const resourcePath = LoaderUtils.extractUrlBase(url.split('?')[0]);
  return new Promise((resolve, reject) => {
    gltfLoader.parse(buffer, resourcePath, resolve, (err) => {
      reject(err instanceof Error ? err : new Error(`Failed to parse ${url}: ${err}`));
    });
  });
}
