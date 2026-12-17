import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import type { Custom3DModel, CustomModelPart, ModelPartShape } from '@/features/vr/custom-model-types';
import { createVrMaterial } from '@/features/vr/vr-scene-builder';

function createPartGeometry(shape: ModelPartShape): THREE.BufferGeometry {
  switch (shape) {
    case 'sphere':
      return new THREE.SphereGeometry(0.55, 28, 20);
    case 'cylinder':
      return new THREE.CylinderGeometry(0.5, 0.5, 1.0, 24);
    case 'cone':
      return new THREE.ConeGeometry(0.55, 1.0, 24);
    case 'torus':
      return new THREE.TorusGeometry(0.5, 0.16, 16, 40);
    case 'pyramid':
      return new THREE.ConeGeometry(0.65, 1.0, 4);
    case 'capsule':
      return new THREE.CapsuleGeometry(0.32, 0.52, 8, 16);
    case 'octahedron':
      return new THREE.OctahedronGeometry(0.6, 0);
    case 'hex-prism':
      return new THREE.CylinderGeometry(0.55, 0.55, 1.0, 6);
    case 'ring': {
      const geo = new THREE.RingGeometry(0.36, 0.6, 36);
      geo.rotateX(-Math.PI / 2);
      return geo;
    }
    case 'dome':
      return new THREE.SphereGeometry(0.6, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    case 'panel':
      return new THREE.BoxGeometry(1.0, 1.0, 1.0);
    case 'box':
    default:
      return new THREE.BoxGeometry(1.0, 1.0, 1.0);
  }
}

export function buildCustomPartMesh(part: CustomModelPart): THREE.Mesh {
  const geo = createPartGeometry(part.shape);
  const mat = createVrMaterial(part.color, part.material, part.emissiveIntensity);
  if (part.shape === 'ring' && 'side' in mat) {
    (mat as THREE.Material).side = THREE.DoubleSide;
  }

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = part.id;
  mesh.userData = { partId: part.id };
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.position.set(part.position[0], part.position[1], part.position[2]);
  mesh.rotation.set(
    THREE.MathUtils.degToRad(part.rotation[0]),
    THREE.MathUtils.degToRad(part.rotation[1]),
    THREE.MathUtils.degToRad(part.rotation[2])
  );
  mesh.scale.set(part.scale[0], part.scale[1], part.scale[2]);
  return mesh;
}

export function buildCustomModelGroup(model: Custom3DModel): THREE.Group {
  const group = new THREE.Group();
  group.name = model.id;
  for (const part of model.parts) {
    group.add(buildCustomPartMesh(part));
  }
  return group;
}

export function exportCustomModelToGlb(model: Custom3DModel): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const group = buildCustomModelGroup(model);
    const cleanup = () => {
      group.traverse((node) => {
        if (node instanceof THREE.Mesh) {
          node.geometry?.dispose();
          const mats = Array.isArray(node.material) ? node.material : [node.material];
          mats.forEach((m) => m?.dispose());
        }
      });
    };
    const exporter = new GLTFExporter();
    exporter.parse(
      group,
      (result) => {
        cleanup();
        if (result instanceof ArrayBuffer) {
          resolve(new Blob([result], { type: 'model/gltf-binary' }));
        } else {
          resolve(new Blob([JSON.stringify(result)], { type: 'application/json' }));
        }
      },
      (err) => {
        cleanup();
        reject(err);
      },
      { binary: true }
    );
  });
}
