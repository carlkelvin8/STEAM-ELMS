'use client';

import * as THREE from 'three';
import type { Custom3DModel } from '@/features/vr/custom-model-types';
import { buildVrObjectGroup, disposeObject3D } from '@/features/vr/vr-scene-builder';
import type { VrAssetCatalogItem, VrSceneObject } from '@/features/vr/vr-types';

const THUMB_WIDTH = 224;
const THUMB_HEIGHT = 148;

const thumbnailCache = new Map<string, string>();
const thumbnailVersions = new Map<string, string>();

function makePreviewSceneObject(asset: VrAssetCatalogItem): VrSceneObject {
  return {
    id: `thumb-${asset.kind}`,
    name: asset.label,
    kind: asset.kind,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: 1,
    color: asset.defaultColor,
    material: asset.defaultMaterial,
    emissiveIntensity: asset.defaultMaterial === 'neon' || asset.defaultMaterial === 'hologram' ? 1.2 : 0.35,
    animation: 'none',
    animationSpeed: 1,
    interaction: 'none',
    bannerText: asset.kind === 'text-banner' ? 'STEAM-CCW' : undefined
  };
}

function makeCustomModelPreviewObject(model: Custom3DModel): VrSceneObject {
  return {
    id: `thumb-custom-${model.id}`,
    name: model.name,
    kind: 'custom-model',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: 1,
    color: model.parts[0]?.color || '#00f0ff',
    material: 'standard',
    emissiveIntensity: 0.35,
    animation: 'none',
    animationSpeed: 1,
    interaction: 'none',
    customParts: model.parts
  };
}

function renderObjectSnapshot(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  obj: VrSceneObject
): string | null {
  let group: THREE.Group | null = null;
  try {
    group = buildVrObjectGroup(obj);
    group.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(group);
    if (box.isEmpty()) {
      return null;
    }

    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    // Center the object at the origin for clean framing
    group.position.sub(center);
    group.updateMatrixWorld(true);

    const sphere = new THREE.Sphere();
    new THREE.Box3().setFromObject(group).getBoundingSphere(sphere);
    const radius = Math.max(sphere.radius, 0.35);

    const fovRad = THREE.MathUtils.degToRad(camera.fov);
    const fitHeightDist = radius / Math.sin(fovRad / 2);
    const fitWidthDist = fitHeightDist / camera.aspect;
    const distance = Math.max(fitHeightDist, fitWidthDist) * 0.86;

    // Slight top-down angle for flat items (plazas, courts, ovals), 3/4 isometric for buildings/props
    const isFlat = size.y > 0 && Math.max(size.x, size.z) / Math.max(size.y, 0.01) > 4.5;
    const viewDir = isFlat
      ? new THREE.Vector3(0.75, 1.35, 0.95).normalize()
      : new THREE.Vector3(1.05, 0.68, 1.12).normalize();

    camera.position.copy(viewDir.multiplyScalar(distance));
    camera.near = Math.max(0.01, distance / 100);
    camera.far = Math.max(100, distance * 20);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();

    scene.add(group);
    renderer.render(scene, camera);
    const dataUrl = renderer.domElement.toDataURL('image/png');
    scene.remove(group);
    return dataUrl;
  } catch {
    return null;
  } finally {
    if (group) {
      scene.remove(group);
      disposeObject3D(group);
    }
  }
}

function createOffscreenStudio() {
  const canvas = document.createElement('canvas');
  canvas.width = THUMB_WIDTH;
  canvas.height = THUMB_HEIGHT;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
    powerPreference: 'low-power'
  });
  renderer.setSize(THUMB_WIDTH, THUMB_HEIGHT, false);
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();

  const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 1.15);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.9);
  keyLight.position.set(12, 18, 14);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
  rimLight.position.set(-12, 8, -10);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xfef3c7, 0.45);
  fillLight.position.set(-6, -4, 10);
  scene.add(fillLight);

  const camera = new THREE.PerspectiveCamera(34, THUMB_WIDTH / THUMB_HEIGHT, 0.05, 500);

  return { renderer, scene, camera };
}

export function getCachedAssetThumbnail(key: string): string | undefined {
  return thumbnailCache.get(key);
}

/**
 * Progressively renders real 3D model thumbnails for built-in VR assets and custom models
 * using a single short-lived offscreen WebGLRenderer, then disposes the WebGL context.
 */
export function renderVrAssetThumbnailsBatch(
  assets: readonly VrAssetCatalogItem[],
  customModels: readonly Custom3DModel[],
  onProgress: (thumbnails: Record<string, string>) => void
): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const queue: Array<{ key: string; obj: VrSceneObject }> = [];

  for (const model of customModels) {
    const key = `custom:${model.id}`;
    const version = `${model.updatedAt ?? ''}:${model.parts.length}`;
    if (!thumbnailCache.has(key) || thumbnailVersions.get(key) !== version) {
      thumbnailVersions.set(key, version);
      queue.push({ key, obj: makeCustomModelPreviewObject(model) });
    }
  }

  for (const asset of assets) {
    const key = asset.kind;
    if (!thumbnailCache.has(key)) {
      queue.push({ key, obj: makePreviewSceneObject(asset) });
    }
  }

  const emitSnapshot = () => {
    const result: Record<string, string> = {};
    for (const [k, v] of thumbnailCache.entries()) {
      result[k] = v;
    }
    onProgress(result);
  };

  if (queue.length === 0) {
    emitSnapshot();
    return () => {};
  }

  // Emit anything already cached immediately
  if (thumbnailCache.size > 0) {
    emitSnapshot();
  }

  let cancelled = false;
  let rafId: number | null = null;
  let studio: ReturnType<typeof createOffscreenStudio> | null = null;

  try {
    studio = createOffscreenStudio();
  } catch {
    return () => {};
  }

  const cleanup = () => {
    cancelled = true;
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (studio) {
      studio.renderer.dispose();
      studio.renderer.forceContextLoss();
      studio = null;
    }
  };

  let index = 0;
  const CHUNK_SIZE = 4;

  const processChunk = () => {
    if (cancelled || !studio) return;

    const end = Math.min(index + CHUNK_SIZE, queue.length);
    for (let i = index; i < end; i += 1) {
      const item = queue[i];
      const url = renderObjectSnapshot(studio.renderer, studio.scene, studio.camera, item.obj);
      if (url) {
        thumbnailCache.set(item.key, url);
      }
    }
    index = end;
    emitSnapshot();

    if (index < queue.length && !cancelled) {
      rafId = window.requestAnimationFrame(processChunk);
    } else {
      cleanup();
    }
  };

  rafId = window.requestAnimationFrame(processChunk);

  return cleanup;
}
