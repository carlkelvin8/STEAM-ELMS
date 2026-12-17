import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { buildCampusArchitectureModel, type CampusAssetKind } from '@/features/vr/campus-models';
import { buildCustomPartMesh } from '@/features/vr/custom-model-builder';
import { createArchMaterial } from '@/features/vr/pbr-textures';
import {
  VR_ENVIRONMENTS,
  type VrEnvironmentId,
  type VrMaterialStyle,
  type VrSceneObject,
  type VrWeatherMode,
  type VrWorldLighting
} from '@/features/vr/vr-types';

export function createVrMaterial(
  colorHex: string,
  style: VrMaterialStyle,
  emissiveIntensity: number
): THREE.Material {
  const color = new THREE.Color(colorHex);

  switch (style) {
    case 'metallic':
      return new THREE.MeshStandardMaterial({
        color,
        metalness: 0.9,
        roughness: 0.16,
        emissive: color,
        emissiveIntensity: Math.max(0.08, emissiveIntensity * 0.25)
      });
    case 'neon':
      return new THREE.MeshStandardMaterial({
        color,
        metalness: 0.2,
        roughness: 0.18,
        emissive: color,
        emissiveIntensity: Math.max(0.75, emissiveIntensity)
      });
    case 'hologram':
      return new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: Math.max(1.0, emissiveIntensity),
        transparent: true,
        opacity: 0.58,
        wireframe: true
      });
    case 'glass':
      return new THREE.MeshPhysicalMaterial({
        color,
        metalness: 0.1,
        roughness: 0.08,
        transmission: 0.55,
        transparent: true,
        opacity: 0.62,
        emissive: color,
        emissiveIntensity: emissiveIntensity * 0.35,
        side: THREE.DoubleSide
      });
    case 'standard':
    default:
      return new THREE.MeshStandardMaterial({
        color,
        metalness: 0.25,
        roughness: 0.42,
        emissive: color,
        emissiveIntensity: emissiveIntensity * 0.18
      });
  }
}

function createAccentGlowMaterial(colorHex: string, intensity = 1.7): THREE.MeshStandardMaterial {
  const color = new THREE.Color(colorHex);
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.2,
    metalness: 0.2
  });
}

function createHoloBannerTexture(text: string, colorHex: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Translucent dark cyber frame
  ctx.fillStyle = 'rgba(4, 10, 24, 0.82)';
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(16, 16, canvas.width - 32, canvas.height - 32, 28);
  ctx.fill();
  ctx.stroke();

  // Subtle scanlines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  for (let y = 24; y < canvas.height - 24; y += 12) {
    ctx.fillRect(24, y, canvas.width - 48, 3);
  }

  // Glowing text
  ctx.font = '800 72px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = colorHex;
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#ffffff';
  ctx.fillText((text || 'STEAM-CCW VR').slice(0, 24), canvas.width / 2, canvas.height / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function buildVrObjectGroup(obj: VrSceneObject): THREE.Group {
  const group = new THREE.Group();
  group.name = obj.id;
  group.userData = {
    vrObjectId: obj.id,
    kind: obj.kind,
    baseY: obj.position[1],
    basePos: [...obj.position],
    orbitRadius: Math.hypot(obj.position[0], obj.position[2]) || 4.2,
    orbitAngle: Math.atan2(obj.position[2], obj.position[0])
  };

  const mainMat = createVrMaterial(obj.color, obj.material, obj.emissiveIntensity);
  const darkMetal = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    metalness: 0.88,
    roughness: 0.22
  });
  const glowMat = createAccentGlowMaterial(obj.color, Math.max(1.3, obj.emissiveIntensity));

  switch (obj.kind) {
    case 'cube': {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), mainMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      const edgeSource = new THREE.BoxGeometry(1.53, 1.53, 1.53);
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(edgeSource),
        new THREE.LineBasicMaterial({ color: obj.color, transparent: true, opacity: 0.65 })
      );
      edgeSource.dispose();
      group.add(edges);
      break;
    }

    case 'sphere': {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.95, 32, 24), mainMat);
      mesh.castShadow = true;
      group.add(mesh);
      break;
    }

    case 'pyramid': {
      const mesh = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.9, 4), mainMat);
      mesh.castShadow = true;
      group.add(mesh);
      const edgeSource = new THREE.ConeGeometry(1.17, 1.92, 4);
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(edgeSource),
        new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45 })
      );
      edgeSource.dispose();
      group.add(edges);
      break;
    }

    case 'pillar': {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 4.2, 8), mainMat);
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      group.add(shaft);

      const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.52, 0.3, 8), glowMat);
      capTop.position.y = 2.15;
      group.add(capTop);

      const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 0.35, 8), darkMetal);
      capBot.position.y = -2.05;
      group.add(capBot);
      break;
    }

    case 'platform': {
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.36, 8), mainMat);
      deck.receiveShadow = true;
      group.add(deck);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(2.26, 0.06, 12, 8), glowMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.16;
      group.add(rim);
      break;
    }

    case 'staircase': {
      for (let i = 0; i < 6; i++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.28, 0.55), darkMetal);
        step.position.set(0, 0.14 + i * 0.36, -i * 0.52);
        step.castShadow = true;
        step.receiveShadow = true;
        group.add(step);

        const strip = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.05, 0.05), glowMat);
        strip.position.set(0, 0.28 + i * 0.36, -i * 0.52 + 0.26);
        group.add(strip);
      }
      break;
    }

    case 'laser-bridge': {
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.12, 6.4),
        new THREE.MeshPhysicalMaterial({
          color: obj.color,
          emissive: obj.color,
          emissiveIntensity: Math.max(0.8, obj.emissiveIntensity * 0.7),
          transparent: true,
          opacity: 0.45,
          roughness: 0.1
        })
      );
      deck.receiveShadow = true;
      group.add(deck);

      [-1.08, 1.08].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 6.45), glowMat);
        rail.position.set(rx, 0.06, 0);
        group.add(rail);

        const topBeam = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 6.45), glowMat);
        topBeam.position.set(rx, 0.85, 0);
        group.add(topBeam);
      });
      break;
    }

    case 'torus-portal': {
      const outer = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.24, 20, 48), darkMetal);
      outer.castShadow = true;
      group.add(outer);

      const innerGlow = new THREE.Mesh(new THREE.TorusGeometry(1.82, 0.09, 16, 48), mainMat);
      group.add(innerGlow);

      const vortex = new THREE.Mesh(
        new THREE.CircleGeometry(1.75, 40),
        new THREE.MeshBasicMaterial({
          color: obj.color,
          transparent: true,
          opacity: 0.26,
          side: THREE.DoubleSide
        })
      );
      vortex.userData.subSpin = 1.6;
      group.add(vortex);
      break;
    }

    case 'glass-dome': {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(2.4, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        mainMat
      );
      group.add(dome);

      const frame = new THREE.Mesh(
        new THREE.IcosahedronGeometry(2.42, 1),
        new THREE.MeshBasicMaterial({
          color: obj.color,
          wireframe: true,
          transparent: true,
          opacity: 0.35
        })
      );
      frame.scale.set(1, 0.52, 1);
      frame.position.y = 1.18;
      group.add(frame);

      const baseRing = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.12, 12, 48), darkMetal);
      baseRing.rotation.x = Math.PI / 2;
      baseRing.position.y = 0.08;
      group.add(baseRing);
      break;
    }

    case 'neon-arch': {
      const left = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.8, 0.55), darkMetal);
      left.position.set(-1.9, 1.9, 0);
      left.castShadow = true;
      group.add(left);

      const right = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.8, 0.55), darkMetal);
      right.position.set(1.9, 1.9, 0);
      right.castShadow = true;
      group.add(right);

      const top = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.45, 0.55), darkMetal);
      top.position.set(0, 3.9, 0);
      group.add(top);

      const neonLeft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.6, 0.14), mainMat);
      neonLeft.position.set(-1.62, 1.9, 0);
      group.add(neonLeft);

      const neonRight = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.6, 0.14), mainMat);
      neonRight.position.set(1.62, 1.9, 0);
      group.add(neonRight);

      const neonTop = new THREE.Mesh(new THREE.BoxGeometry(3.34, 0.1, 0.14), mainMat);
      neonTop.position.set(0, 3.64, 0);
      group.add(neonTop);
      break;
    }

    case 'atom-model': {
      const nucleus = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 24), glowMat);
      group.add(nucleus);

      const ringTilts: Array<[number, number, number]> = [
        [Math.PI / 3, 0.2, 0],
        [-Math.PI / 3, 0.5, Math.PI / 3],
        [Math.PI / 2, -0.35, -Math.PI / 3]
      ];
      ringTilts.forEach(([rx, ry, rz], idx) => {
        const orbitHolder = new THREE.Group();
        orbitHolder.rotation.set(rx, ry, rz);
        orbitHolder.userData.subSpin = 1.15 + idx * 0.38;

        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.035, 12, 64), mainMat);
        orbitHolder.add(ring);

        const electron = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 16, 16),
          createAccentGlowMaterial('#ffffff', 2.4)
        );
        electron.position.set(1.55, 0, 0);
        orbitHolder.add(electron);
        group.add(orbitHolder);
      });
      break;
    }

    case 'dna-helix': {
      const secondaryMat = createAccentGlowMaterial('#38bdf8', Math.max(1.2, obj.emissiveIntensity));
      const rungMat = new THREE.MeshStandardMaterial({
        color: '#e2e8f0',
        emissive: obj.color,
        emissiveIntensity: 0.45,
        roughness: 0.3
      });
      const count = 14;
      for (let i = 0; i < count; i++) {
        const t = i * 0.52;
        const y = (i - count / 2) * 0.34;
        const r = 0.72;
        const x1 = Math.cos(t) * r;
        const z1 = Math.sin(t) * r;

        const nodeA = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), mainMat);
        nodeA.position.set(x1, y, z1);
        group.add(nodeA);

        const nodeB = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), secondaryMat);
        nodeB.position.set(-x1, y, -z1);
        group.add(nodeB);

        const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, r * 2, 8), rungMat);
        rung.position.set(0, y, 0);
        rung.rotation.z = Math.PI / 2;
        rung.rotation.y = -t;
        group.add(rung);
      }
      break;
    }

    case 'solar-orrery': {
      const sun = new THREE.Mesh(
        new THREE.SphereGeometry(0.58, 24, 24),
        createAccentGlowMaterial('#f59e0b', 2.4)
      );
      group.add(sun);

      const planets: Array<[number, number, string, number]> = [
        [1.1, 0.14, '#38bdf8', 2.2],
        [1.65, 0.19, '#10b981', 1.45],
        [2.25, 0.24, '#ec4899', 0.95]
      ];
      planets.forEach(([radius, pSize, pColor, speed]) => {
        const track = new THREE.Mesh(
          new THREE.TorusGeometry(radius, 0.02, 8, 56),
          new THREE.MeshBasicMaterial({ color: obj.color, transparent: true, opacity: 0.45 })
        );
        track.rotation.x = Math.PI / 2;
        group.add(track);

        const holder = new THREE.Group();
        holder.userData.subSpin = speed;
        const planet = new THREE.Mesh(
          new THREE.SphereGeometry(pSize, 18, 18),
          createAccentGlowMaterial(pColor, 1.3)
        );
        planet.position.set(radius, 0, 0);
        holder.add(planet);
        group.add(holder);
      });
      break;
    }

    case 'robot-arm': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.95, 0.45, 10), darkMetal);
      base.position.y = 0.22;
      base.castShadow = true;
      group.add(base);

      const turret = new THREE.Group();
      turret.position.y = 0.45;
      turret.userData.subSpin = 0.65;

      const lowerArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.65, 0.32), mainMat);
      lowerArm.position.set(0, 0.82, 0);
      lowerArm.rotation.z = -0.22;
      lowerArm.castShadow = true;
      turret.add(lowerArm);

      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 16), glowMat);
      elbow.position.set(0.2, 1.62, 0);
      turret.add(elbow);

      const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.45, 0.24), mainMat);
      upperArm.position.set(0.7, 2.05, 0);
      upperArm.rotation.z = -1.05;
      turret.add(upperArm);

      const claw = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 10, 20, Math.PI * 1.4), glowMat);
      claw.position.set(1.35, 2.38, 0);
      claw.rotation.z = -0.4;
      turret.add(claw);

      group.add(turret);
      break;
    }

    case 'rocket-ship': {
      const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 2.5, 20), mainMat);
      hull.castShadow = true;
      group.add(hull);

      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.05, 20), glowMat);
      nose.position.y = 1.77;
      group.add(nose);

      const windowMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 16, 16),
        createAccentGlowMaterial('#38bdf8', 2.0)
      );
      windowMesh.position.set(0, 0.45, 0.42);
      group.add(windowMesh);

      for (let i = 0; i < 4; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.55), darkMetal);
        const a = (i / 4) * Math.PI * 2;
        fin.position.set(Math.sin(a) * 0.62, -0.95, Math.cos(a) * 0.62);
        fin.rotation.y = a;
        group.add(fin);
      }

      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.38, 1.15, 16),
        createAccentGlowMaterial('#f97316', 2.6)
      );
      flame.rotation.x = Math.PI;
      flame.position.y = -1.78;
      group.add(flame);
      break;
    }

    case 'wind-turbine': {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 4.4, 12), mainMat);
      pole.position.y = 2.2;
      pole.castShadow = true;
      group.add(pole);

      const nacelle = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.72), darkMetal);
      nacelle.position.set(0, 4.45, 0);
      group.add(nacelle);

      const hub = new THREE.Group();
      hub.position.set(0, 4.45, 0.42);
      hub.userData.subSpinZ = 2.6;

      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 14), glowMat);
      hub.add(cap);

      for (let i = 0; i < 3; i++) {
        const bladeHolder = new THREE.Group();
        bladeHolder.rotation.z = (i / 3) * Math.PI * 2;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.75, 0.04), mainMat);
        blade.position.y = 0.92;
        bladeHolder.add(blade);
        hub.add(bladeHolder);
      }
      group.add(hub);
      break;
    }

    case 'tesla-coil': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.5, 8), darkMetal);
      base.position.y = 0.25;
      group.add(base);

      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 3.2, 14), darkMetal);
      core.position.y = 2.0;
      core.castShadow = true;
      group.add(core);

      for (let i = 0; i < 6; i++) {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.45 - i * 0.02, 0.045, 10, 24), glowMat);
        coil.rotation.x = Math.PI / 2;
        coil.position.y = 0.9 + i * 0.42;
        group.add(coil);
      }

      const toroid = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.16, 16, 36), mainMat);
      toroid.rotation.x = Math.PI / 2;
      toroid.position.y = 3.72;
      group.add(toroid);

      const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), glowMat);
      spark.position.y = 4.25;
      spark.userData.subSpin = 3.2;
      group.add(spark);
      break;
    }

    case 'text-banner': {
      const tex = createHoloBannerTexture(obj.bannerText || obj.name, obj.color);
      const planeMat = new THREE.MeshBasicMaterial({
        map: tex ?? undefined,
        color: tex ? '#ffffff' : obj.color,
        transparent: true,
        side: THREE.DoubleSide
      });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.1), planeMat);
      group.add(sign);
      break;
    }

    case 'ringed-planet': {
      const planet = new THREE.Mesh(new THREE.SphereGeometry(1.05, 32, 24), mainMat);
      planet.castShadow = true;
      group.add(planet);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.42, 2.25, 48),
        new THREE.MeshStandardMaterial({
          color: obj.color,
          emissive: obj.color,
          emissiveIntensity: 0.5,
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide
        })
      );
      ring.rotation.x = Math.PI / 2.3;
      group.add(ring);

      const moonHolder = new THREE.Group();
      moonHolder.userData.subSpin = 1.6;
      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 16, 16),
        new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.7 })
      );
      moon.position.set(2.55, 0.25, 0);
      moonHolder.add(moon);
      group.add(moonHolder);
      break;
    }

    case 'crystal-cluster': {
      const shards: Array<[number, number, number, number, number, number]> = [
        [0, 0.9, 0, 0.42, 2.2, 0],
        [0.45, 0.6, 0.2, 0.3, 1.6, 0.35],
        [-0.42, 0.65, -0.18, 0.32, 1.75, -0.32],
        [0.15, 0.45, -0.45, 0.26, 1.35, 0.25],
        [-0.22, 0.42, 0.44, 0.24, 1.25, -0.28]
      ];
      shards.forEach(([x, y, z, r, h, tilt]) => {
        const shard = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mainMat);
        shard.position.set(x, y, z);
        shard.rotation.z = tilt;
        shard.rotation.x = tilt * 0.6;
        shard.castShadow = true;
        group.add(shard);
      });
      break;
    }

    case 'lowpoly-tree': {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.28, 1.2, 7),
        new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 })
      );
      trunk.position.y = 0.6;
      trunk.castShadow = true;
      group.add(trunk);

      const foliage1 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.5, 7), mainMat);
      foliage1.position.y = 1.7;
      foliage1.castShadow = true;
      group.add(foliage1);

      const foliage2 = new THREE.Mesh(new THREE.ConeGeometry(0.88, 1.3, 7), mainMat);
      foliage2.position.y = 2.45;
      foliage2.castShadow = true;
      group.add(foliage2);

      const foliage3 = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.0, 7), mainMat);
      foliage3.position.y = 3.1;
      group.add(foliage3);
      break;
    }

    case 'holo-beacon': {
      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.85, 0.6, 6), darkMetal);
      pedestal.position.y = -1.2;
      group.add(pedestal);

      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), glowMat);
      core.userData.subSpin = 1.8;
      group.add(core);

      const cage = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.05, 0),
        new THREE.MeshBasicMaterial({
          color: obj.color,
          wireframe: true,
          transparent: true,
          opacity: 0.65
        })
      );
      cage.userData.subSpin = -1.1;
      group.add(cage);

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.45, 6.0, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: obj.color,
          transparent: true,
          opacity: 0.14,
          side: THREE.DoubleSide
        })
      );
      beam.position.y = 2.0;
      group.add(beam);
      break;
    }

    case 'cyber-drone': {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.55, 0.28, 6), mainMat);
      body.castShadow = true;
      group.add(body);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), glowMat);
      eye.position.set(0, 0, 0.52);
      group.add(eye);

      const rotorOffsets: Array<[number, number]> = [
        [0.82, 0.82],
        [-0.82, 0.82],
        [0.82, -0.82],
        [-0.82, -0.82]
      ];
      rotorOffsets.forEach(([rx, rz]) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 1.05), darkMetal);
        arm.position.set(rx * 0.5, 0, rz * 0.5);
        arm.rotation.y = Math.atan2(rx, rz);
        group.add(arm);

        const rotor = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 10, 24), glowMat);
        rotor.rotation.x = Math.PI / 2;
        rotor.position.set(rx, 0.08, rz);
        rotor.userData.subSpin = 6.0;
        group.add(rotor);
      });
      break;
    }

    case 'info-monolith': {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.6, 0.28), darkMetal);
      slab.castShadow = true;
      slab.receiveShadow = true;
      group.add(slab);

      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.55), mainMat);
      screen.position.set(0, 0.2, 0.15);
      group.add(screen);

      const screenBack = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.55), mainMat);
      screenBack.position.set(0, 0.2, -0.15);
      screenBack.rotation.y = Math.PI;
      group.add(screenBack);

      const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), glowMat);
      diamond.position.y = 1.75;
      diamond.userData.subSpin = 2.2;
      group.add(diamond);
      break;
    }

    case 'custom-model': {
      const parts = obj.customParts ?? [];
      for (const part of parts) {
        group.add(buildCustomPartMesh(part));
      }
      break;
    }

    case 'glb-model': {
      if (obj.glbDataUrl) {
        const loader = new GLTFLoader();
        loader.load(
          obj.glbDataUrl,
          (gltf) => {
            if (group.userData.disposed) {
              disposeObject3D(gltf.scene);
              return;
            }
            const loaded = gltf.scene;
            const box = new THREE.Box3().setFromObject(loaded);
            const size = box.getSize(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z) || 1;
            const normScale = 3.2 / maxDim;
            loaded.scale.setScalar(normScale);
            box.setFromObject(loaded);
            loaded.position.y -= box.min.y;
            loaded.traverse((n) => {
              if (n instanceof THREE.Mesh) {
                n.castShadow = true;
                n.receiveShadow = true;
              }
            });
            group.add(loaded);
          },
          undefined,
          () => {
            if (group.userData.disposed) return;
            // Fallback placeholder if invalid GLB
            const fallback = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), mainMat);
            fallback.position.y = 0.75;
            group.add(fallback);
          }
        );
      }
      break;
    }

    case 'campus-building':
    case 'glass-atrium':
    case 'campus-pergola':
    case 'campus-amphitheater':
    case 'campus-gate':
    case 'campus-fountain':
    case 'sports-court':
    case 'campus-tree':
    case 'campus-bench':
    case 'campus-lamp':
    case 'solar-canopy':
    case 'courtyard-plaza':
    case 'campus-classroom':
    case 'campus-gym':
    case 'campus-oval':
    case 'campus-flagpole':
    case 'campus-canteen':
    case 'campus-parking':
    case 'campus-fence': {
      const arch = buildCampusArchitectureModel(obj.kind as CampusAssetKind, {
        accentHex: obj.color,
        labelText: obj.bannerText || obj.name
      });
      group.add(arch);
      break;
    }
  }

  // Optional dynamic local PointLight emitter for glowing objects
  if (obj.castLight) {
    const light = new THREE.PointLight(obj.color, 2.6, 16, 1.6);
    light.position.set(0, 0.5, 0);
    group.add(light);
  }

  group.position.set(obj.position[0], obj.position[1], obj.position[2]);
  group.rotation.set(
    THREE.MathUtils.degToRad(obj.rotation[0]),
    THREE.MathUtils.degToRad(obj.rotation[1]),
    THREE.MathUtils.degToRad(obj.rotation[2])
  );
  group.scale.setScalar(obj.scale);

  return group;
}

export function buildSkyDome(envId: VrEnvironmentId, lighting?: VrWorldLighting): THREE.Object3D {
  // Real physically-based Rayleigh/Mie atmospheric Sky shader for photorealistic Australian Campus environments!
  if (envId === 'aus-campus' || envId === 'aus-sunset') {
    const sky = new Sky();
    sky.scale.setScalar(300);
    const uniforms = sky.material.uniforms;
    const isSunset = envId === 'aus-sunset';
    uniforms['turbidity'].value = isSunset ? 8.5 : 3.2;
    uniforms['rayleigh'].value = isSunset ? 3.2 : 1.45;
    uniforms['mieCoefficient'].value = isSunset ? 0.008 : 0.004;
    uniforms['mieDirectionalG'].value = 0.82;

    const elev = lighting?.sunElevation ?? (isSunset ? 10 : 42);
    const azim = lighting?.sunAzimuth ?? 52;
    const phi = THREE.MathUtils.degToRad(90 - (isSunset ? Math.min(elev, 16) : elev));
    const theta = THREE.MathUtils.degToRad(azim);
    const sunVec = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
    uniforms['sunPosition'].value.copy(sunVec);
    return sky;
  }

  const preset = VR_ENVIRONMENTS[envId];
  const geo = new THREE.SphereGeometry(135, 32, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(preset.skyTop) },
      bottomColor: { value: new THREE.Color(preset.skyHorizon) },
      accentColor: { value: new THREE.Color(preset.accentColor) }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform vec3 accentColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        float t = clamp(pow(max(h, 0.0), 0.62), 0.0, 1.0);
        vec3 col = mix(bottomColor, topColor, t);
        float horizonGlow = exp(-abs(h) * 7.5) * 0.28;
        col += accentColor * horizonGlow;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  return new THREE.Mesh(geo, mat);
}

export function buildEnvironmentGround(
  envId: VrEnvironmentId,
  lighting: VrWorldLighting
): THREE.Group {
  const preset = VR_ENVIRONMENTS[envId];
  const group = new THREE.Group();

  const groundGeo = new THREE.PlaneGeometry(170, 170, 52, 52);
  groundGeo.rotateX(-Math.PI / 2);

  if (
    envId === 'mars-outpost' ||
    envId === 'alpine-aurora' ||
    envId === 'ocean-abyss' ||
    envId === 'volcanic-forge' ||
    envId === 'cyber-temple'
  ) {
    const pos = groundGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const dist = Math.hypot(x, z);
      const mask = THREE.MathUtils.smoothstep(dist, 12, 30);
      const amp = envId === 'volcanic-forge' || envId === 'alpine-aurora' ? 4.4 : 3.2;
      const wave =
        Math.sin(x * 0.085) * Math.cos(z * 0.085) * amp +
        Math.sin(x * 0.21 + z * 0.16) * 1.15;
      pos.setY(i, wave * mask);
    }
    groundGeo.computeVertexNormals();
  }

  const groundMat =
    envId === 'aus-campus' || envId === 'aus-sunset'
      ? createArchMaterial('grass', { repeatX: 28, repeatY: 28 })
      : new THREE.MeshStandardMaterial({
          color: preset.groundColor,
          roughness: envId === 'cyber-neon' || envId === 'holo-lab' ? 0.28 : 0.86,
          metalness: envId === 'cyber-neon' || envId === 'volcanic-forge' ? 0.45 : 0.1
        });

  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.receiveShadow = true;
  groundMesh.name = '__ground__';
  group.add(groundMesh);

  if (lighting.showGrid) {
    const grid = new THREE.GridHelper(130, 65, preset.accentColor, preset.gridColor);
    grid.position.y = 0.02;
    const gridMat = grid.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = envId === 'holo-lab' ? 0.22 : 0.4;
    group.add(grid);
  }

  return group;
}

export function buildAtmosphereParticles(
  envId: VrEnvironmentId,
  count: number,
  weather: VrWeatherMode
): THREE.Points {
  const preset = VR_ENVIRONMENTS[envId];
  const safeCount = Math.max(80, Math.min(2000, Math.floor(count)));
  const positions = new Float32Array(safeCount * 3);

  for (let i = 0; i < safeCount; i++) {
    const radius = 3 + Math.random() * 68;
    const theta = Math.random() * Math.PI * 2;
    positions[i * 3] = Math.cos(theta) * radius;
    positions[i * 3 + 1] = 0.5 + Math.random() * (envId === 'deep-space' ? 45 : 28);
    positions[i * 3 + 2] = Math.sin(theta) * radius;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const color =
    weather === 'snowstorm'
      ? '#f8fafc'
      : weather === 'embers'
        ? '#fb923c'
        : weather === 'neon-rain'
          ? '#22d3ee'
          : weather === 'meteors'
            ? '#c7d2fe'
            : preset.particleColor;

  const size =
    weather === 'snowstorm'
      ? 0.24
      : weather === 'embers'
        ? 0.22
        : weather === 'meteors'
          ? 0.34
          : 0.2;

  const mat = new THREE.PointsMaterial({
    color,
    size,
    transparent: true,
    opacity: 0.84,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const points = new THREE.Points(geo, mat);
  points.name = '__particles__';
  points.userData = { weather };
  return points;
}

export function buildSelectionRing(): THREE.Mesh {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.35, 1.56, 44),
    new THREE.MeshBasicMaterial({
      color: '#00f0ff',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  return ring;
}

export function buildShockwaveRing(colorHex: string): THREE.Mesh {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 0.72, 40),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95
    })
  );
  ring.rotation.x = -Math.PI / 2;
  return ring;
}

const MATERIAL_TEXTURE_KEYS = [
  'map',
  'bumpMap',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'emissiveMap',
  'aoMap',
  'alphaMap',
  'envMap'
] as const;

export function disposeObject3D(root: THREE.Object3D) {
  root.userData = { ...(root.userData ?? {}), disposed: true };
  root.traverse((node) => {
    if (node instanceof THREE.Light) {
      const shadowed = node as THREE.Light & { shadow?: { map?: THREE.WebGLRenderTarget | null } };
      shadowed.shadow?.map?.dispose();
      node.dispose();
      return;
    }
    if (
      node instanceof THREE.Mesh ||
      node instanceof THREE.LineSegments ||
      node instanceof THREE.Points
    ) {
      node.geometry?.dispose();
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      mats.forEach((m) => {
        if (!m) return;
        const matRecord = m as unknown as Record<string, unknown>;
        for (const key of MATERIAL_TEXTURE_KEYS) {
          const tex = matRecord[key];
          if (tex instanceof THREE.Texture && !tex.userData?.sharedTexture) {
            tex.dispose();
          }
        }
        m.dispose();
      });
    }
  });
}
