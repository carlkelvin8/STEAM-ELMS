import * as THREE from 'three';
import {
  VR_ENVIRONMENTS,
  type VrEnvironmentId,
  type VrMaterialStyle,
  type VrSceneObject,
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
        metalness: 0.88,
        roughness: 0.18,
        emissive: color,
        emissiveIntensity: Math.max(0.08, emissiveIntensity * 0.25)
      });
    case 'neon':
      return new THREE.MeshStandardMaterial({
        color,
        metalness: 0.2,
        roughness: 0.2,
        emissive: color,
        emissiveIntensity: Math.max(0.65, emissiveIntensity)
      });
    case 'hologram':
      return new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: Math.max(0.9, emissiveIntensity),
        transparent: true,
        opacity: 0.55,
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

function createAccentGlowMaterial(colorHex: string, intensity = 1.6): THREE.MeshStandardMaterial {
  const color = new THREE.Color(colorHex);
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.2,
    metalness: 0.2
  });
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
    metalness: 0.85,
    roughness: 0.25
  });
  const glowMat = createAccentGlowMaterial(obj.color, Math.max(1.2, obj.emissiveIntensity));

  switch (obj.kind) {
    case 'cube': {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), mainMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(1.53, 1.53, 1.53)),
        new THREE.LineBasicMaterial({ color: obj.color, transparent: true, opacity: 0.65 })
      );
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
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.ConeGeometry(1.17, 1.92, 4)),
        new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45 })
      );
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
          opacity: 0.24,
          side: THREE.DoubleSide
        })
      );
      vortex.userData.subSpin = 1.4;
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
      // Clip bottom half visually by scaling/offsetting or keep geodesic ring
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
        orbitHolder.userData.subSpin = 1.1 + idx * 0.35;

        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.035, 12, 64), mainMat);
        orbitHolder.add(ring);

        const electron = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 16, 16),
          createAccentGlowMaterial('#ffffff', 2.2)
        );
        electron.position.set(1.55, 0, 0);
        orbitHolder.add(electron);
        group.add(orbitHolder);
      });
      break;
    }

    case 'dna-helix': {
      const secondaryMat = createAccentGlowMaterial('#38bdf8', Math.max(1.1, obj.emissiveIntensity));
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
        const x2 = -x1;
        const z2 = -z1;

        const nodeA = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), mainMat);
        nodeA.position.set(x1, y, z1);
        group.add(nodeA);

        const nodeB = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), secondaryMat);
        nodeB.position.set(x2, y, z2);
        group.add(nodeB);

        const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, r * 2, 8), rungMat);
        rung.position.set(0, y, 0);
        rung.rotation.z = Math.PI / 2;
        rung.rotation.y = -t;
        group.add(rung);
      }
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

export function buildSkyDome(envId: VrEnvironmentId): THREE.Mesh {
  const preset = VR_ENVIRONMENTS[envId];
  const geo = new THREE.SphereGeometry(120, 32, 24);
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
        float t = clamp(pow(max(h, 0.0), 0.65), 0.0, 1.0);
        vec3 col = mix(bottomColor, topColor, t);
        float horizonGlow = exp(-abs(h) * 8.0) * 0.22;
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

  const groundGeo = new THREE.PlaneGeometry(160, 160, 48, 48);
  groundGeo.rotateX(-Math.PI / 2);

  // Add subtle procedural terrain undulations for natural environments
  if (envId === 'mars-outpost' || envId === 'alpine-aurora' || envId === 'ocean-abyss') {
    const pos = groundGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const dist = Math.hypot(x, z);
      // Keep central building plaza flat (radius < 12)
      const mask = THREE.MathUtils.smoothstep(dist, 11, 28);
      const wave =
        Math.sin(x * 0.09) * Math.cos(z * 0.09) * 3.2 +
        Math.sin(x * 0.22 + z * 0.17) * 1.1;
      pos.setY(i, wave * mask);
    }
    groundGeo.computeVertexNormals();
  }

  const groundMat = new THREE.MeshStandardMaterial({
    color: preset.groundColor,
    roughness: envId === 'cyber-neon' || envId === 'holo-lab' ? 0.32 : 0.88,
    metalness: envId === 'cyber-neon' ? 0.45 : 0.08
  });

  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.receiveShadow = true;
  groundMesh.name = '__ground__';
  group.add(groundMesh);

  if (lighting.showGrid) {
    const grid = new THREE.GridHelper(120, 60, preset.accentColor, preset.gridColor);
    grid.position.y = 0.02;
    const gridMat = grid.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = envId === 'holo-lab' ? 0.22 : 0.38;
    group.add(grid);
  }

  return group;
}

export function buildAtmosphereParticles(
  envId: VrEnvironmentId,
  count: number
): THREE.Points {
  const preset = VR_ENVIRONMENTS[envId];
  const safeCount = Math.max(50, Math.min(2000, Math.floor(count)));
  const positions = new Float32Array(safeCount * 3);

  for (let i = 0; i < safeCount; i++) {
    const radius = 6 + Math.random() * 68;
    const theta = Math.random() * Math.PI * 2;
    positions[i * 3] = Math.cos(theta) * radius;
    positions[i * 3 + 1] = 0.5 + Math.random() * (envId === 'deep-space' ? 42 : 24);
    positions[i * 3 + 2] = Math.sin(theta) * radius;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    color: preset.particleColor,
    size: envId === 'deep-space' ? 0.28 : 0.2,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const points = new THREE.Points(geo, mat);
  points.name = '__particles__';
  return points;
}

export function buildSelectionRing(): THREE.Mesh {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.35, 1.55, 40),
    new THREE.MeshBasicMaterial({
      color: '#00f0ff',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  return ring;
}

export function disposeObject3D(root: THREE.Object3D) {
  root.traverse((node) => {
    if (node instanceof THREE.Mesh || node instanceof THREE.LineSegments || node instanceof THREE.Points) {
      node.geometry?.dispose();
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      mats.forEach((m) => m?.dispose());
    }
  });
}
