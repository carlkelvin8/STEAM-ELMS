import * as THREE from 'three';
import { createArchMaterial } from '@/features/vr/pbr-textures';

export type CampusAssetKind =
  | 'campus-building'
  | 'glass-atrium'
  | 'campus-pergola'
  | 'campus-amphitheater'
  | 'campus-gate'
  | 'campus-fountain'
  | 'sports-court'
  | 'campus-tree'
  | 'campus-bench'
  | 'campus-lamp'
  | 'solar-canopy'
  | 'courtyard-plaza'
  | 'campus-classroom'
  | 'campus-gym'
  | 'campus-oval'
  | 'campus-flagpole'
  | 'campus-canteen'
  | 'campus-parking'
  | 'campus-fence';

function createSignTexture(text: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  ctx.font = '700 62px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText((text || 'STEAM-CCW CAMPUS').slice(0, 26), canvas.width / 2, canvas.height / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildCampusArchitectureModel(
  kind: CampusAssetKind,
  opts?: { accentHex?: string; labelText?: string }
): THREE.Group {
  const group = new THREE.Group();
  const customTint = opts?.accentHex;
  const concreteMat = createArchMaterial('concrete', { repeatX: 2, repeatY: 1 });
  const brickMat = createArchMaterial('brick', {
    repeatX: 3,
    repeatY: 1,
    tint: customTint && customTint.toLowerCase() !== '#c28562' ? customTint : undefined
  });
  const timberMat = createArchMaterial('timber', { repeatX: 2, repeatY: 1 });
  const glassMat = createArchMaterial('glass-facade', { repeatX: 3, repeatY: 1 });
  const paverMat = createArchMaterial('paver', { repeatX: 4, repeatY: 4 });
  const solarMat = createArchMaterial('solar', { repeatX: 3, repeatY: 2 });
  const accentTrimMat = new THREE.MeshStandardMaterial({
    color: customTint || '#1e3a8a',
    metalness: 0.45,
    roughness: 0.38
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    metalness: 0.85,
    roughness: 0.28
  });
  const warmLightMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#fde68a',
    emissiveIntensity: 1.4,
    roughness: 0.2
  });

  switch (kind) {
    case 'campus-building': {
      // 2-story modern Australian academic wing: sandstone brick base + glass upper + timber louvres + concrete cantilever
      const foundation = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.35, 6.2), concreteMat);
      foundation.position.y = 0.175;
      foundation.receiveShadow = true;
      foundation.castShadow = true;
      group.add(foundation);

      const groundFloor = new THREE.Mesh(new THREE.BoxGeometry(10.0, 2.8, 5.4), brickMat);
      groundFloor.position.y = 1.75;
      groundFloor.castShadow = true;
      groundFloor.receiveShadow = true;
      group.add(groundFloor);

      // Ground floor glass entrance vestibule
      const entryGlass = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.4, 0.35), glassMat);
      entryGlass.position.set(0, 1.55, 2.75);
      group.add(entryGlass);

      const entryCanopy = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 1.6), concreteMat);
      entryCanopy.position.set(0, 2.95, 3.3);
      entryCanopy.castShadow = true;
      group.add(entryCanopy);

      // Mid concrete slab cornice
      const midSlab = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.32, 6.0), concreteMat);
      midSlab.position.y = 3.25;
      midSlab.castShadow = true;
      midSlab.receiveShadow = true;
      group.add(midSlab);

      // Second story full glass curtain wall
      const upperFloor = new THREE.Mesh(new THREE.BoxGeometry(9.8, 2.8, 5.2), glassMat);
      upperFloor.position.y = 4.8;
      upperFloor.castShadow = true;
      group.add(upperFloor);

      // Architectural Australian eucalyptus timber sun-shading louvres on front facade
      for (let x = -4.2; x <= 4.2; x += 0.84) {
        const louvre = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.65, 0.32), timberMat);
        louvre.position.set(x, 4.8, 2.78);
        louvre.castShadow = true;
        group.add(louvre);
      }

      // Cantilevered architectural concrete roof overhang
      const roof = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.36, 6.6), concreteMat);
      roof.position.y = 6.38;
      roof.castShadow = true;
      roof.receiveShadow = true;
      group.add(roof);

      // Rooftop solar bank
      const solar = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.08, 3.2), solarMat);
      solar.position.set(0, 6.72, -0.2);
      solar.rotation.x = 0.14;
      group.add(solar);
      break;
    }

    case 'glass-atrium': {
      // Modern University Library / STEM Glass Pavilion
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.4, 7.6), paverMat);
      plinth.position.y = 0.2;
      plinth.receiveShadow = true;
      group.add(plinth);

      // Interior warm timber mezzanine core visible through glass
      const core = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.8, 4.0), timberMat);
      core.position.set(0, 2.8, -0.6);
      core.castShadow = true;
      group.add(core);

      const mezzanine = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.26, 6.2), concreteMat);
      mezzanine.position.y = 3.2;
      group.add(mezzanine);

      // Translucent architectural glass shell
      const glassShell = new THREE.Mesh(
        new THREE.BoxGeometry(8.8, 6.2, 6.8),
        new THREE.MeshPhysicalMaterial({
          color: '#bfdbfe',
          metalness: 0.15,
          roughness: 0.08,
          transmission: 0.58,
          transparent: true,
          opacity: 0.58
        })
      );
      glassShell.position.y = 3.5;
      group.add(glassShell);

      // Structural steel perimeter columns
      const cols: Array<[number, number]> = [
        [-4.4, -3.4], [0, -3.4], [4.4, -3.4],
        [-4.4, 3.4], [0, 3.4], [4.4, 3.4]
      ];
      cols.forEach(([cx, cz]) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 6.5, 12), steelMat);
        col.position.set(cx, 3.6, cz);
        col.castShadow = true;
        group.add(col);
      });

      // Floating overhanging timber-soffit roof
      const roofTop = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.34, 8.2), concreteMat);
      roofTop.position.y = 6.85;
      roofTop.castShadow = true;
      group.add(roofTop);

      const soffit = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.08, 7.8), timberMat);
      soffit.position.y = 6.65;
      group.add(soffit);
      break;
    }

    case 'campus-pergola': {
      // Shaded Australian timber & steel courtyard walkway
      const floor = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 8.4), paverMat);
      floor.position.y = 0.06;
      floor.receiveShadow = true;
      group.add(floor);

      const postCoords: Array<[number, number]> = [
        [-1.6, -3.6], [1.6, -3.6],
        [-1.6, 0], [1.6, 0],
        [-1.6, 3.6], [1.6, 3.6]
      ];
      postCoords.forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.1, 0.16), steelMat);
        post.position.set(px, 1.6, pz);
        post.castShadow = true;
        group.add(post);
      });

      // Side steel beams
      [-1.6, 1.6].forEach((bx) => {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 8.2), steelMat);
        beam.position.set(bx, 3.15, 0);
        beam.castShadow = true;
        group.add(beam);
      });

      // Warm eucalyptus timber shade slats
      for (let z = -3.9; z <= 3.9; z += 0.42) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.12, 0.14), timberMat);
        slat.position.set(0, 3.3, z);
        slat.castShadow = true;
        group.add(slat);
      }
      break;
    }

    case 'campus-amphitheater': {
      // Curved concrete & timber outdoor lecture tiers
      for (let tier = 0; tier < 4; tier++) {
        const rInner = 2.4 + tier * 1.15;
        const rOuter = rInner + 1.05;
        const h = 0.42 + tier * 0.42;
        const stepGeo = new THREE.CylinderGeometry(
          rOuter,
          rOuter,
          h,
          24,
          1,
          false,
          -Math.PI * 0.42,
          Math.PI * 0.84
        );
        const step = new THREE.Mesh(stepGeo, concreteMat);
        step.position.y = h / 2;
        step.castShadow = true;
        step.receiveShadow = true;
        group.add(step);

        // Timber bench top
        const benchGeo = new THREE.CylinderGeometry(
          rOuter - 0.08,
          rOuter - 0.08,
          0.08,
          24,
          1,
          false,
          -Math.PI * 0.41,
          Math.PI * 0.82
        );
        const bench = new THREE.Mesh(benchGeo, timberMat);
        bench.position.y = h + 0.04;
        group.add(bench);
      }

      // Central presenter stage
      const stage = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.0, 0.28, 24), paverMat);
      stage.position.y = 0.14;
      stage.receiveShadow = true;
      group.add(stage);
      break;
    }

    case 'campus-gate': {
      // Modern architectural campus entrance monument
      [-3.4, 3.4].forEach((px) => {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.4, 1.1), brickMat);
        pier.position.set(px, 2.2, 0);
        pier.castShadow = true;
        pier.receiveShadow = true;
        group.add(pier);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.18, 1.26), concreteMat);
        cap.position.set(px, 4.48, 0);
        group.add(cap);
      });

      const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.85, 0.7), steelMat);
      lintel.position.set(0, 4.1, 0);
      lintel.castShadow = true;
      group.add(lintel);

      const signTex = createSignTexture(opts?.labelText || 'STEAM-CCW CAMPUS');
      const plaqueMat = new THREE.MeshStandardMaterial({
        map: signTex ?? undefined,
        roughness: 0.3,
        metalness: 0.2
      });
      const plaqueFront = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 0.72), plaqueMat);
      plaqueFront.position.set(0, 4.1, 0.37);
      group.add(plaqueFront);

      const plaqueBack = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 0.72), plaqueMat);
      plaqueBack.position.set(0, 4.1, -0.37);
      plaqueBack.rotation.y = Math.PI;
      group.add(plaqueBack);
      break;
    }

    case 'campus-fountain': {
      // Limestone courtyard reflection fountain with glossy water
      const basinWall = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.65, 0.55, 32), concreteMat);
      basinWall.position.y = 0.275;
      basinWall.castShadow = true;
      basinWall.receiveShadow = true;
      group.add(basinWall);

      const water = new THREE.Mesh(
        new THREE.CylinderGeometry(2.28, 2.28, 0.48, 32),
        new THREE.MeshPhysicalMaterial({
          color: '#0ea5e9',
          roughness: 0.05,
          metalness: 0.15,
          transmission: 0.65,
          transparent: true,
          opacity: 0.82
        })
      );
      water.position.y = 0.29;
      group.add(water);

      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 1.4, 16), concreteMat);
      spire.position.y = 0.8;
      spire.castShadow = true;
      group.add(spire);

      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.35, 0.25, 24), concreteMat);
      bowl.position.y = 1.48;
      group.add(bowl);

      const jet = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.95, 16),
        new THREE.MeshPhysicalMaterial({
          color: '#e0f2fe',
          transparent: true,
          opacity: 0.55,
          roughness: 0.05
        })
      );
      jet.position.y = 2.02;
      jet.userData.subSpin = 1.5;
      group.add(jet);
      break;
    }

    case 'sports-court': {
      // Realistic outdoor campus basketball / multi-sport court
      const courtBase = new THREE.Mesh(
        new THREE.BoxGeometry(11.0, 0.1, 7.2),
        createArchMaterial('asphalt', { repeatX: 3, repeatY: 2, tint: '#3b6ea5' })
      );
      courtBase.position.y = 0.05;
      courtBase.receiveShadow = true;
      group.add(courtBase);

      const border = new THREE.Mesh(
        new THREE.BoxGeometry(11.6, 0.06, 7.8),
        createArchMaterial('asphalt', { repeatX: 3, repeatY: 2, tint: '#475569' })
      );
      border.position.y = 0.03;
      border.receiveShadow = true;
      group.add(border);

      const lineMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
      const centerLine = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 6.8), lineMat);
      centerLine.rotation.x = -Math.PI / 2;
      centerLine.position.y = 0.11;
      group.add(centerLine);

      const centerCircle = new THREE.Mesh(new THREE.RingGeometry(0.85, 0.93, 32), lineMat);
      centerCircle.rotation.x = -Math.PI / 2;
      centerCircle.position.y = 0.11;
      group.add(centerCircle);

      // Dual basketball hoops
      [-5.1, 5.1].forEach((hx) => {
        const dir = hx < 0 ? 1 : -1;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.2, 10), steelMat);
        pole.position.set(hx, 1.6, 0);
        pole.castShadow = true;
        group.add(pole);

        const board = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.95, 1.45),
          new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.72, roughness: 0.1 })
        );
        board.position.set(hx + dir * 0.4, 3.0, 0);
        group.add(board);

        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(0.24, 0.03, 8, 20),
          new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.35 })
        );
        rim.rotation.x = Math.PI / 2;
        rim.position.set(hx + dir * 0.68, 2.75, 0);
        group.add(rim);
      });
      break;
    }

    case 'campus-tree': {
      // Realistic organic Australian Eucalyptus / Gum shade tree
      const barkMat = new THREE.MeshStandardMaterial({
        color: '#8c7a6b',
        roughness: 0.92,
        metalness: 0.02
      });
      const leafMatA = new THREE.MeshStandardMaterial({
        color: '#3f6e45',
        roughness: 0.85
      });
      const leafMatB = new THREE.MeshStandardMaterial({
        color: '#528757',
        roughness: 0.82
      });

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 2.8, 10), barkMat);
      trunk.position.y = 1.4;
      trunk.castShadow = true;
      group.add(trunk);

      // Organic upper branches
      const branches: Array<[number, number, number, number, number]> = [
        [0.45, 2.9, 0.2, 0.45, -0.4],
        [-0.42, 2.8, -0.25, -0.42, 0.38],
        [0.15, 3.1, -0.35, 0.3, 0.32]
      ];
      branches.forEach(([bx, by, bz, rz, rx]) => {
        const br = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.14, 1.4, 8), barkMat);
        br.position.set(bx, by, bz);
        br.rotation.set(rx, 0, rz);
        br.castShadow = true;
        group.add(br);
      });

      // Layered organic foliage clusters
      const canopy: Array<[number, number, number, number, boolean]> = [
        [0, 3.85, 0, 1.25, true],
        [0.95, 3.45, 0.45, 0.92, false],
        [-0.92, 3.5, -0.4, 0.96, true],
        [0.35, 3.55, -0.85, 0.88, false],
        [-0.45, 3.4, 0.82, 0.85, false],
        [0, 4.55, 0.15, 0.82, false]
      ];
      canopy.forEach(([cx, cy, cz, r, isA]) => {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), isA ? leafMatA : leafMatB);
        puff.position.set(cx, cy, cz);
        puff.scale.set(1.08, 0.82, 1.05);
        puff.castShadow = true;
        puff.receiveShadow = true;
        group.add(puff);
      });
      break;
    }

    case 'campus-bench': {
      // Slatted eucalyptus wood & matte steel courtyard bench
      [-0.85, 0.85].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.56), steelMat);
        leg.position.set(lx, 0.23, 0);
        leg.castShadow = true;
        group.add(leg);
      });
      for (let z = -0.22; z <= 0.22; z += 0.14) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.1), timberMat);
        slat.position.set(0, 0.48, z);
        slat.castShadow = true;
        group.add(slat);
      }
      const backrest = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.36, 0.06), timberMat);
      backrest.position.set(0, 0.74, -0.26);
      backrest.rotation.x = -0.18;
      backrest.castShadow = true;
      group.add(backrest);
      break;
    }

    case 'campus-lamp': {
      // Modern brushed-steel courtyard LED pole
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.25, 12), steelMat);
      base.position.y = 0.125;
      group.add(base);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.8, 12), steelMat);
      pole.position.y = 2.0;
      pole.castShadow = true;
      group.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.14), steelMat);
      arm.position.set(0.32, 3.88, 0);
      group.add(arm);

      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.18), warmLightMat);
      bulb.position.set(0.5, 3.82, 0);
      group.add(bulb);
      break;
    }

    case 'solar-canopy': {
      // Modern sustainable campus solar carport / walkway roof
      [-2.2, 2.2].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.2, 12), steelMat);
        post.position.set(px, 1.6, 0);
        post.castShadow = true;
        group.add(post);
      });
      const frame = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.14, 3.6), steelMat);
      frame.position.set(0, 3.35, 0);
      frame.rotation.x = 0.18;
      frame.castShadow = true;
      group.add(frame);

      const panels = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.06, 3.4), solarMat);
      panels.position.set(0, 3.44, 0);
      panels.rotation.x = 0.18;
      group.add(panels);
      break;
    }

    case 'courtyard-plaza': {
      // Large sandstone-paved plaza slab
      const plaza = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.14, 12.0), paverMat);
      plaza.position.y = 0.07;
      plaza.receiveShadow = true;
      group.add(plaza);

      const curb = new THREE.Mesh(new THREE.BoxGeometry(12.3, 0.1, 12.3), concreteMat);
      curb.position.y = 0.05;
      curb.receiveShadow = true;
      group.add(curb);
      break;
    }

    case 'campus-classroom': {
      // Classic single-story Australian classroom block with covered verandah, steps & windows
      const deck = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.45, 5.8), concreteMat);
      deck.position.y = 0.225;
      deck.receiveShadow = true;
      deck.castShadow = true;
      group.add(deck);

      const walls = new THREE.Mesh(
        new THREE.BoxGeometry(9.0, 3.0, 4.2),
        createArchMaterial('concrete', { repeatX: 3, repeatY: 1, tint: customTint || '#e7e5e4' })
      );
      walls.position.set(0, 1.95, -0.5);
      walls.castShadow = true;
      walls.receiveShadow = true;
      group.add(walls);

      // Wide classroom windows
      const win = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.35, 0.15), glassMat);
      win.position.set(0, 2.25, 1.62);
      group.add(win);

      // Verandah roof & Colorbond-style pitched overhang
      const roof = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.22, 6.4), accentTrimMat);
      roof.position.set(0, 3.62, 0.1);
      roof.rotation.x = 0.07;
      roof.castShadow = true;
      group.add(roof);

      // Verandah posts
      [-4.4, -1.5, 1.5, 4.4].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.0, 10), steelMat);
        post.position.set(px, 1.95, 2.7);
        post.castShadow = true;
        group.add(post);
      });

      // Entrance steps
      const steps = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.24, 0.7), concreteMat);
      steps.position.set(0, 0.12, 3.2);
      group.add(steps);

      if (opts?.labelText) {
        const signTex = createSignTexture(opts.labelText);
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(3.4, 0.55),
          new THREE.MeshStandardMaterial({ map: signTex ?? undefined, roughness: 0.3 })
        );
        sign.position.set(0, 3.25, 2.86);
        group.add(sign);
      }
      break;
    }

    case 'campus-gym': {
      // Large school gymnasium / multi-purpose assembly hall with pitched roof & clerestory glass
      const floor = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.36, 9.6), concreteMat);
      floor.position.y = 0.18;
      floor.receiveShadow = true;
      group.add(floor);

      const lowerWalls = new THREE.Mesh(new THREE.BoxGeometry(13.8, 3.2, 8.8), brickMat);
      lowerWalls.position.y = 1.96;
      lowerWalls.castShadow = true;
      lowerWalls.receiveShadow = true;
      group.add(lowerWalls);

      // Clerestory glass band
      const clerestory = new THREE.Mesh(new THREE.BoxGeometry(13.9, 1.4, 8.9), glassMat);
      clerestory.position.y = 4.25;
      group.add(clerestory);

      // Pitched architectural Colorbond roof (two angled slabs)
      const leftRoof = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.24, 5.2), accentTrimMat);
      leftRoof.position.set(0, 5.55, -2.35);
      leftRoof.rotation.x = -0.22;
      leftRoof.castShadow = true;
      group.add(leftRoof);

      const rightRoof = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.24, 5.2), accentTrimMat);
      rightRoof.position.set(0, 5.55, 2.35);
      rightRoof.rotation.x = 0.22;
      rightRoof.castShadow = true;
      group.add(rightRoof);

      // Double foyer entry doors
      const foyer = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.6, 0.4), glassMat);
      foyer.position.set(0, 1.65, 4.45);
      group.add(foyer);

      if (opts?.labelText) {
        const signTex = createSignTexture(opts.labelText);
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(5.2, 0.72),
          new THREE.MeshStandardMaterial({ map: signTex ?? undefined, roughness: 0.3 })
        );
        sign.position.set(0, 3.25, 4.55);
        group.add(sign);
      }
      break;
    }

    case 'campus-oval': {
      // Iconic Australian school grass sports oval with white boundary markings & goalposts
      const turf = new THREE.Mesh(
        new THREE.CylinderGeometry(9.5, 9.5, 0.12, 48),
        createArchMaterial('grass', { repeatX: 8, repeatY: 8, tint: '#65a352' })
      );
      turf.scale.set(1.35, 1, 0.92);
      turf.position.y = 0.06;
      turf.receiveShadow = true;
      group.add(turf);

      const lineMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
      const boundary = new THREE.Mesh(new THREE.RingGeometry(8.6, 8.75, 48), lineMat);
      boundary.rotation.x = -Math.PI / 2;
      boundary.scale.set(1.35, 0.92, 1);
      boundary.position.y = 0.13;
      group.add(boundary);

      const centerSquare = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.62, 4), lineMat);
      centerSquare.rotation.x = -Math.PI / 2;
      centerSquare.rotation.z = Math.PI / 4;
      centerSquare.position.y = 0.13;
      group.add(centerSquare);

      // AFL / Rugby / Soccer goalposts at both ends
      const postMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 });
      [-11.2, 11.2].forEach((gx) => {
        [-1.4, -0.55, 0.55, 1.4].forEach((gz, idx) => {
          const isTall = idx === 1 || idx === 2;
          const h = isTall ? 3.8 : 2.5;
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, h, 8), postMat);
          post.position.set(gx, h / 2, gz);
          post.castShadow = true;
          group.add(post);
        });
      });
      break;
    }

    case 'campus-flagpole': {
      // Front-of-school ceremonial flagpole plaza
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.45, 0.36, 8), concreteMat);
      plinth.position.y = 0.18;
      plinth.receiveShadow = true;
      group.add(plinth);

      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.09, 7.2, 12),
        new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.9, roughness: 0.18 })
      );
      pole.position.y = 3.8;
      pole.castShadow = true;
      group.add(pole);

      const finial = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 14, 14),
        new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.9, roughness: 0.15 })
      );
      finial.position.y = 7.45;
      group.add(finial);

      const flag = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 1.15, 0.04),
        new THREE.MeshStandardMaterial({ color: customTint || '#1d4ed8', roughness: 0.7 })
      );
      flag.position.set(1.08, 6.65, 0);
      flag.castShadow = true;
      group.add(flag);
      break;
    }

    case 'campus-canteen': {
      // School Canteen / Tuckshop pavilion with serving window, awning & outdoor seating
      const pad = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.24, 5.4), paverMat);
      pad.position.y = 0.12;
      pad.receiveShadow = true;
      group.add(pad);

      const kiosk = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.0, 3.2), brickMat);
      kiosk.position.set(0, 1.74, -0.8);
      kiosk.castShadow = true;
      group.add(kiosk);

      // Serving counter window & bench
      const counterWindow = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 0.18), glassMat);
      counterWindow.position.set(0, 1.95, 0.82);
      group.add(counterWindow);

      const counterShelf = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.12, 0.55), timberMat);
      counterShelf.position.set(0, 1.32, 1.05);
      group.add(counterShelf);

      // Shaded awning
      const awning = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.16, 2.2), accentTrimMat);
      awning.position.set(0, 3.1, 1.4);
      awning.rotation.x = 0.22;
      awning.castShadow = true;
      group.add(awning);

      const signTex = createSignTexture(opts?.labelText || 'SCHOOL CANTEEN');
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(3.8, 0.58),
        new THREE.MeshStandardMaterial({ map: signTex ?? undefined, roughness: 0.3 })
      );
      sign.position.set(0, 3.55, 0.85);
      group.add(sign);
      break;
    }

    case 'campus-parking': {
      // School drop-off / carpark bay with white lane markings
      const lot = new THREE.Mesh(
        new THREE.BoxGeometry(12.0, 0.08, 6.4),
        createArchMaterial('asphalt', { repeatX: 4, repeatY: 2 })
      );
      lot.position.y = 0.04;
      lot.receiveShadow = true;
      group.add(lot);

      const lineMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
      for (let x = -4.5; x <= 4.5; x += 2.25) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 3.8), lineMat);
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(x, 0.09, -0.9);
        group.add(stripe);
      }

      const curbFront = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.2, 0.3), concreteMat);
      curbFront.position.set(0, 0.1, -3.25);
      group.add(curbFront);
      break;
    }

    case 'campus-fence': {
      // Modular architectural school perimeter fence (brick piers + steel slats)
      [-4.0, 0, 4.0].forEach((px) => {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.1, 0.45), brickMat);
        pier.position.set(px, 1.05, 0);
        pier.castShadow = true;
        group.add(pier);
      });

      const railTop = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.08, 0.08), steelMat);
      railTop.position.set(0, 1.85, 0);
      group.add(railTop);

      const railBot = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.08, 0.08), steelMat);
      railBot.position.set(0, 0.25, 0);
      group.add(railBot);

      for (let x = -3.7; x <= 3.7; x += 0.28) {
        if (Math.abs(x) < 0.26) continue;
        const picket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.65, 0.04), steelMat);
        picket.position.set(x, 1.05, 0);
        picket.castShadow = true;
        group.add(picket);
      }
      break;
    }
  }

  return group;
}
