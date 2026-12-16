import type { VrEnvironmentId, VrSceneObject, VrWorldProject } from '@/features/vr/vr-types';

export const VR_WORLD_TEMPLATES: VrWorldProject[] = [
  {
    id: 'tpl-aus-campus',
    name: 'Australian STEAM Campus (Final Project)',
    author: 'STEAM-CCW Studio',
    description:
      'Photorealistic modern Australian school campus with glass library atrium, sandstone academic wings, shaded timber walkways, courtyard fountain, sports court, and interactive campus tour stops.',
    environment: 'aus-campus',
    lighting: {
      ambientIntensity: 1.05,
      sunIntensity: 2.35,
      sunElevation: 42,
      sunAzimuth: 52,
      fogDensity: 0.0045,
      particleCount: 180,
      weather: 'clear',
      bloomGlow: false,
      bloomStrength: 0.35,
      bloomRadius: 0.4,
      showGrid: false
    },
    updatedAt: '2026-12-16T00:00:00.000Z',
    objects: [
      {
        id: 'camp-plaza',
        name: 'Central Sandstone Quad',
        kind: 'courtyard-plaza',
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: 1.45,
        color: '#d6cfc2',
        material: 'standard',
        emissiveIntensity: 0,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'none'
      },
      {
        id: 'camp-gate',
        name: 'Main Campus Entrance',
        kind: 'campus-gate',
        position: [0, 0, 12.5],
        rotation: [0, 0, 0],
        scale: 1.05,
        color: '#b45309',
        material: 'standard',
        emissiveIntensity: 0,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'info',
        bannerText: 'STEAM-CCW CAMPUS',
        infoTitle: 'Welcome to Our Virtual School Campus',
        infoBody: 'Walk through the central quad, visit the Glass Library Atrium, Science & Engineering Wing, Outdoor Amphitheater, and Multi-Sport Court!'
      },
      {
        id: 'camp-atrium',
        name: 'STEAM Library & Innovation Atrium',
        kind: 'glass-atrium',
        position: [0, 0, -12.5],
        rotation: [0, 0, 0],
        scale: 1.05,
        color: '#93c5fd',
        material: 'glass',
        emissiveIntensity: 0.1,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'info',
        infoTitle: 'Glass Library & STEAM Hub',
        infoBody: 'Double-height sustainable glass pavilion housing our robotics studio, 3D printing lab, and collaborative reading mezzanine.'
      },
      {
        id: 'camp-wing-west',
        name: 'West Science & Design Wing',
        kind: 'campus-building',
        position: [-14.5, 0, -1.5],
        rotation: [0, 90, 0],
        scale: 1.0,
        color: '#c28562',
        material: 'standard',
        emissiveIntensity: 0,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'quiz',
        infoTitle: 'Sustainable Campus Design Quiz',
        quiz: {
          question: 'Why do modern Australian school buildings use vertical timber sun-shading louvres on glass facades?',
          options: [
            'To reduce harsh summer solar heat while keeping natural daylight',
            'Only for decorative colour',
            'To block all airflow into classrooms'
          ],
          correctIndex: 0,
          explanation: 'Passive solar shading cuts cooling energy use while keeping classrooms bright and comfortable!'
        }
      },
      {
        id: 'camp-fountain',
        name: 'Quad Reflection Fountain',
        kind: 'campus-fountain',
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: 1.0,
        color: '#0ea5e9',
        material: 'glass',
        emissiveIntensity: 0,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'chime'
      },
      {
        id: 'camp-pergola',
        name: 'Eucalyptus Shaded Walkway',
        kind: 'campus-pergola',
        position: [-7.6, 0, -5.8],
        rotation: [0, 0, 0],
        scale: 1.0,
        color: '#a16207',
        material: 'standard',
        emissiveIntensity: 0,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'none'
      },
      {
        id: 'camp-court',
        name: 'Campus Multi-Sport Court',
        kind: 'sports-court',
        position: [15.5, 0, -1.0],
        rotation: [0, 90, 0],
        scale: 1.0,
        color: '#2563eb',
        material: 'standard',
        emissiveIntensity: 0,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'info',
        infoTitle: 'Outdoor Recreation & Athletics',
        infoBody: 'All-weather outdoor basketball and multi-sport court for student clubs and intramurals.'
      },
      {
        id: 'camp-amphi',
        name: 'Outdoor Lecture Amphitheater',
        kind: 'campus-amphitheater',
        position: [11.5, 0, 10.5],
        rotation: [0, -135, 0],
        scale: 0.9,
        color: '#cbd5e1',
        material: 'standard',
        emissiveIntensity: 0,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'info',
        infoTitle: 'Outdoor Learning Amphitheater',
        infoBody: 'Terraced concrete and eucalyptus timber seating designed for assemblies, drama, and outdoor science demos.'
      },
      {
        id: 'camp-solar',
        name: 'Solar Canopy Walkway',
        kind: 'solar-canopy',
        position: [8.0, 0, -9.8],
        rotation: [0, -25, 0],
        scale: 1.0,
        color: '#1d4ed8',
        material: 'metallic',
        emissiveIntensity: 0,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'info',
        infoTitle: 'Net-Zero Campus Solar Array',
        infoBody: 'Generates clean renewable electricity to power our classrooms and VR labs.'
      },
      {
        id: 'camp-tree-1',
        name: 'Eucalyptus Gum Tree NW',
        kind: 'campus-tree',
        position: [-9.5, 0, 8.2],
        rotation: [0, 20, 0],
        scale: 1.2,
        color: '#3f6e45',
        material: 'standard',
        emissiveIntensity: 0,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'none'
      },
      {
        id: 'camp-tree-2',
        name: 'Eucalyptus Gum Tree NE',
        kind: 'campus-tree',
        position: [9.2, 0, -14.5],
        rotation: [0, 110, 0],
        scale: 1.3,
        color: '#3f6e45',
        material: 'standard',
        emissiveIntensity: 0,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'none'
      },
      {
        id: 'camp-tree-3',
        name: 'Eucalyptus Gum Tree W',
        kind: 'campus-tree',
        position: [-10.8, 0, -12.8],
        rotation: [0, 55, 0],
        scale: 1.15,
        color: '#3f6e45',
        material: 'standard',
        emissiveIntensity: 0,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'none'
      },
      {
        id: 'camp-bench-1',
        name: 'Quad Bench West',
        kind: 'campus-bench',
        position: [-4.5, 0, 4.2],
        rotation: [0, 45, 0],
        scale: 1.0,
        color: '#92400e',
        material: 'standard',
        emissiveIntensity: 0,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'none'
      },
      {
        id: 'camp-bench-2',
        name: 'Quad Bench East',
        kind: 'campus-bench',
        position: [4.5, 0, 4.2],
        rotation: [0, -45, 0],
        scale: 1.0,
        color: '#92400e',
        material: 'standard',
        emissiveIntensity: 0,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'none'
      },
      {
        id: 'camp-lamp-1',
        name: 'Courtyard Lamp West',
        kind: 'campus-lamp',
        position: [-5.4, 0, 7.2],
        rotation: [0, 0, 0],
        scale: 1.0,
        color: '#fde68a',
        material: 'metallic',
        emissiveIntensity: 0.4,
        castLight: true,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'none'
      },
      {
        id: 'camp-lamp-2',
        name: 'Courtyard Lamp East',
        kind: 'campus-lamp',
        position: [5.4, 0, 7.2],
        rotation: [0, 180, 0],
        scale: 1.0,
        color: '#fde68a',
        material: 'metallic',
        emissiveIntensity: 0.4,
        castLight: true,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'none'
      }
    ]
  },
  {
    id: 'tpl-quantum-sanctuary',
    name: 'Quantum STEAM Sanctuary',
    author: 'STEAM-CCW Studio',
    description:
      'A glowing cyber-neon plaza with real HDR Bloom, interactive Quiz Hotspots, Quantum Atom, DNA Helix, Tesla Coil, and Warp Portal.',
    environment: 'cyber-neon',
    lighting: {
      ambientIntensity: 0.85,
      sunIntensity: 1.45,
      sunElevation: 48,
      sunAzimuth: 42,
      fogDensity: 0.016,
      particleCount: 1200,
      weather: 'neon-rain',
      bloomGlow: true,
      bloomStrength: 0.85,
      bloomRadius: 0.55,
      showGrid: true
    },
    updatedAt: '2026-12-16T00:00:00.000Z',
    objects: [
      {
        id: 'obj-banner',
        name: 'STEAM-CCW Welcome Sign',
        kind: 'text-banner',
        position: [0, 6.2, -9.2],
        rotation: [0, 0, 0],
        scale: 1.4,
        color: '#00f0ff',
        material: 'neon',
        emissiveIntensity: 1.6,
        animation: 'float',
        animationSpeed: 0.7,
        interaction: 'none',
        bannerText: 'STEAM-CCW VR STUDIO'
      },
      {
        id: 'obj-stage',
        name: 'Central Holodeck Stage',
        kind: 'platform',
        position: [0, 0.2, 0],
        rotation: [0, 0, 0],
        scale: 2.7,
        color: '#1e1b4b',
        material: 'metallic',
        emissiveIntensity: 0.8,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'none'
      },
      {
        id: 'obj-atom',
        name: 'Quantum Atom Core',
        kind: 'atom-model',
        position: [0, 3.3, 0],
        rotation: [12, 0, 0],
        scale: 1.6,
        color: '#00f0ff',
        material: 'neon',
        emissiveIntensity: 1.9,
        castLight: true,
        animation: 'spin',
        animationSpeed: 1.2,
        interaction: 'quiz',
        infoTitle: 'Quantum Orbital Challenge',
        quiz: {
          question: 'Which subatomic particle orbits the atomic nucleus in quantized energy levels?',
          options: ['Proton', 'Electron', 'Neutron'],
          correctIndex: 1,
          explanation: 'Electrons occupy quantized orbitals around the positively charged nucleus.'
        }
      },
      {
        id: 'obj-dna',
        name: 'Genetic Helix Tower',
        kind: 'dna-helix',
        position: [-6.0, 2.8, -3.5],
        rotation: [0, 20, 0],
        scale: 1.35,
        color: '#2dd4bf',
        material: 'neon',
        emissiveIntensity: 1.6,
        animation: 'spin',
        animationSpeed: 0.9,
        interaction: 'quiz',
        infoTitle: 'Biotechnology DNA Quest',
        quiz: {
          question: 'In a DNA double helix, Adenine (A) always pairs with which base?',
          options: ['Thymine (T)', 'Cytosine (C)', 'Guanine (G)'],
          correctIndex: 0,
          explanation: 'Complementary base pairing links A with T and C with G via hydrogen bonds.'
        }
      },
      {
        id: 'obj-portal',
        name: 'Hyper-Warp Portal',
        kind: 'torus-portal',
        position: [0, 2.9, -9.5],
        rotation: [0, 0, 0],
        scale: 1.5,
        color: '#ff2bd6',
        material: 'neon',
        emissiveIntensity: 2.2,
        castLight: true,
        animation: 'pulse',
        animationSpeed: 1.4,
        interaction: 'teleport',
        infoTitle: 'Portal Destination',
        infoBody: 'Warped to the Hyper-Warp Portal!'
      },
      {
        id: 'obj-orrery',
        name: 'Solar System Orrery',
        kind: 'solar-orrery',
        position: [6.2, 3.0, -3.5],
        rotation: [0, 0, 0],
        scale: 1.3,
        color: '#f59e0b',
        material: 'neon',
        emissiveIntensity: 1.7,
        animation: 'spin',
        animationSpeed: 0.8,
        interaction: 'info',
        infoTitle: 'Kepler Orbital Mechanics',
        infoBody: 'Inner planets orbit the Sun faster than outer planets due to stronger gravitational acceleration.'
      },
      {
        id: 'obj-tesla',
        name: 'Tesla Plasma Coil',
        kind: 'tesla-coil',
        position: [-7.2, 0, 4.0],
        rotation: [0, 0, 0],
        scale: 1.25,
        color: '#a855f7',
        material: 'neon',
        emissiveIntensity: 2.0,
        castLight: true,
        animation: 'pulse',
        animationSpeed: 1.4,
        interaction: 'burst',
        infoTitle: 'Resonant Transformer',
        infoBody: 'Generates high-voltage, high-frequency alternating current arcs.'
      },
      {
        id: 'obj-robot',
        name: 'STEAM Robotics Arm',
        kind: 'robot-arm',
        position: [6.4, 0, 3.8],
        rotation: [0, -35, 0],
        scale: 1.2,
        color: '#38bdf8',
        material: 'metallic',
        emissiveIntensity: 1.2,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'chime'
      },
      {
        id: 'obj-arch-1',
        name: 'Entry Neon Gate',
        kind: 'neon-arch',
        position: [0, 0, 8.0],
        rotation: [0, 0, 0],
        scale: 1.35,
        color: '#00f0ff',
        material: 'neon',
        emissiveIntensity: 1.7,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'synth-pad',
        synthNoteHz: 523.25
      },
      {
        id: 'obj-drone-1',
        name: 'Telemetry Drone Alpha',
        kind: 'cyber-drone',
        position: [4.0, 4.8, 2.8],
        rotation: [0, -35, 0],
        scale: 1.0,
        color: '#f43f5e',
        material: 'metallic',
        emissiveIntensity: 1.4,
        animation: 'orbit',
        animationSpeed: 0.7,
        interaction: 'burst'
      }
    ]
  },
  {
    id: 'tpl-mars-colony',
    name: 'Ares IV Mars Colony',
    author: 'STEAM-CCW Studio',
    description: 'Martian frontier outpost with geodesic habitat domes, Starship rocket, wind turbines, and beacon relays.',
    environment: 'mars-outpost',
    lighting: {
      ambientIntensity: 0.9,
      sunIntensity: 2.05,
      sunElevation: 35,
      sunAzimuth: 120,
      fogDensity: 0.018,
      particleCount: 1200,
      weather: 'embers',
      bloomGlow: true,
      bloomStrength: 0.65,
      bloomRadius: 0.45,
      showGrid: false
    },
    updatedAt: '2026-12-16T00:00:00.000Z',
    objects: [
      {
        id: 'mars-dome-1',
        name: 'Primary Bio-Dome',
        kind: 'glass-dome',
        position: [0, 0, -3],
        rotation: [0, 0, 0],
        scale: 2.1,
        color: '#38bdf8',
        material: 'glass',
        emissiveIntensity: 0.7,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'info',
        infoTitle: 'Ares IV Hydroponic Dome',
        infoBody: 'Pressurized geodesic shelter maintaining 21% O2 and solar-fed vertical farms on Mars.'
      },
      {
        id: 'mars-tree',
        name: 'Hydroponic Oak',
        kind: 'lowpoly-tree',
        position: [0, 0, -3],
        rotation: [0, 0, 0],
        scale: 1.15,
        color: '#10b981',
        material: 'standard',
        emissiveIntensity: 0.2,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'none'
      },
      {
        id: 'mars-rocket',
        name: 'Ares Starship',
        kind: 'rocket-ship',
        position: [7.5, 2.6, -5.0],
        rotation: [0, -25, 0],
        scale: 1.4,
        color: '#f8fafc',
        material: 'metallic',
        emissiveIntensity: 1.6,
        castLight: true,
        animation: 'float',
        animationSpeed: 0.8,
        interaction: 'quiz',
        infoTitle: 'Orbital Launch Check',
        quiz: {
          question: 'Why does Mars require less escape velocity than Earth?',
          options: ['Lower surface gravity', 'Thicker atmosphere', 'Closer to the Sun'],
          correctIndex: 0,
          explanation: 'Mars has about 38% of Earth gravity, making orbital launches require significantly less delta-v.'
        }
      },
      {
        id: 'mars-turbine',
        name: 'Martian Wind Generator',
        kind: 'wind-turbine',
        position: [-7.5, 0, -2.5],
        rotation: [0, 40, 0],
        scale: 1.3,
        color: '#e2e8f0',
        material: 'standard',
        emissiveIntensity: 0.4,
        animation: 'none',
        animationSpeed: 1.2,
        interaction: 'chime'
      },
      {
        id: 'mars-beacon',
        name: 'Orbital Uplink Beacon',
        kind: 'holo-beacon',
        position: [5.5, 2.4, 3.2],
        rotation: [0, 0, 0],
        scale: 1.25,
        color: '#f97316',
        material: 'hologram',
        emissiveIntensity: 1.9,
        castLight: true,
        animation: 'float',
        animationSpeed: 1.3,
        interaction: 'burst'
      }
    ]
  },
  {
    id: 'tpl-volcanic-forge',
    name: 'Volcanic Energy Forge',
    author: 'STEAM-CCW Studio',
    description: 'High-intensity geothermal caldera with Tesla coils, laser bridges, lava crystals, and recon drones.',
    environment: 'volcanic-forge',
    lighting: {
      ambientIntensity: 0.78,
      sunIntensity: 1.85,
      sunElevation: 28,
      sunAzimuth: 205,
      fogDensity: 0.019,
      particleCount: 1400,
      weather: 'embers',
      bloomGlow: true,
      bloomStrength: 1.0,
      bloomRadius: 0.65,
      showGrid: true
    },
    updatedAt: '2026-12-16T00:00:00.000Z',
    objects: [
      {
        id: 'volc-platform',
        name: 'Obsidian Core Deck',
        kind: 'platform',
        position: [0, 0.2, 0],
        rotation: [0, 0, 0],
        scale: 2.8,
        color: '#271111',
        material: 'metallic',
        emissiveIntensity: 1.1,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'none'
      },
      {
        id: 'volc-tesla',
        name: 'Geothermal Plasma Spire',
        kind: 'tesla-coil',
        position: [0, 0.35, 0],
        rotation: [0, 0, 0],
        scale: 1.5,
        color: '#f97316',
        material: 'neon',
        emissiveIntensity: 2.3,
        castLight: true,
        animation: 'pulse',
        animationSpeed: 1.5,
        interaction: 'burst'
      },
      {
        id: 'volc-bridge',
        name: 'Magma Laser Bridge',
        kind: 'laser-bridge',
        position: [0, 0.4, 5.5],
        rotation: [0, 0, 0],
        scale: 1.3,
        color: '#ef4444',
        material: 'neon',
        emissiveIntensity: 1.8,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'none'
      },
      {
        id: 'volc-crystal-1',
        name: 'Pyro Crystal Cluster',
        kind: 'crystal-cluster',
        position: [-6.5, 0.9, -2.5],
        rotation: [0, 30, 0],
        scale: 1.7,
        color: '#f97316',
        material: 'neon',
        emissiveIntensity: 1.9,
        animation: 'pulse',
        animationSpeed: 1.2,
        interaction: 'chime'
      },
      {
        id: 'volc-portal',
        name: 'Caldera Escape Portal',
        kind: 'torus-portal',
        position: [0, 3.0, -8.5],
        rotation: [0, 0, 0],
        scale: 1.5,
        color: '#facc15',
        material: 'neon',
        emissiveIntensity: 2.1,
        castLight: true,
        animation: 'spin',
        animationSpeed: 1.2,
        interaction: 'teleport'
      }
    ]
  },
  {
    id: 'tpl-cosmic-observatory',
    name: 'Deep Space Observatory',
    author: 'STEAM-CCW Studio',
    description: 'Zero-gravity starfield observatory with ringed gas giants, meteor showers, and warp gates.',
    environment: 'deep-space',
    lighting: {
      ambientIntensity: 0.75,
      sunIntensity: 1.65,
      sunElevation: 55,
      sunAzimuth: 30,
      fogDensity: 0.008,
      particleCount: 1700,
      weather: 'meteors',
      bloomGlow: true,
      bloomStrength: 0.9,
      bloomRadius: 0.6,
      showGrid: true
    },
    updatedAt: '2026-12-16T00:00:00.000Z',
    objects: [
      {
        id: 'space-deck',
        name: 'Starlight Deck',
        kind: 'platform',
        position: [0, 0.2, 0],
        rotation: [0, 0, 0],
        scale: 3.0,
        color: '#0f172a',
        material: 'metallic',
        emissiveIntensity: 0.6,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'none'
      },
      {
        id: 'space-planet-1',
        name: 'Kepler-442 Ringed Giant',
        kind: 'ringed-planet',
        position: [0, 5.2, -9],
        rotation: [22, 0, -18],
        scale: 2.5,
        color: '#38bdf8',
        material: 'standard',
        emissiveIntensity: 0.9,
        castLight: true,
        animation: 'spin',
        animationSpeed: 0.5,
        interaction: 'info',
        infoTitle: 'Kepler-442 Exoplanet',
        infoBody: 'Super-Earth exoplanet orbiting within the habitable zone of a K-type star.'
      },
      {
        id: 'space-portal-1',
        name: 'Wormhole Ring',
        kind: 'torus-portal',
        position: [-6.5, 3.2, -3],
        rotation: [0, 42, 0],
        scale: 1.4,
        color: '#6366f1',
        material: 'neon',
        emissiveIntensity: 2.2,
        castLight: true,
        animation: 'spin',
        animationSpeed: 1.5,
        interaction: 'teleport'
      },
      {
        id: 'space-beacon',
        name: 'Pulsar Core',
        kind: 'holo-beacon',
        position: [6.2, 3.0, -3],
        rotation: [0, 0, 0],
        scale: 1.35,
        color: '#22d3ee',
        material: 'hologram',
        emissiveIntensity: 2.0,
        animation: 'float',
        animationSpeed: 1.2,
        interaction: 'burst'
      }
    ]
  }
];

/**
 * Procedurally generates a balanced, vibrant themed VR world on demand.
 */
export function generateProceduralVrWorld(seed = Date.now()): VrWorldProject {
  const envs: VrEnvironmentId[] = [
    'cyber-neon',
    'deep-space',
    'mars-outpost',
    'ocean-abyss',
    'alpine-aurora',
    'volcanic-forge',
    'cyber-temple'
  ];
  const env = envs[seed % envs.length];
  const paletteMap: Record<VrEnvironmentId, [string, string, string]> = {
    'aus-campus': ['#0284c7', '#10b981', '#f59e0b'],
    'aus-sunset': ['#f97316', '#f59e0b', '#38bdf8'],
    'cyber-neon': ['#00f0ff', '#ff2bd6', '#818cf8'],
    'deep-space': ['#38bdf8', '#818cf8', '#22d3ee'],
    'mars-outpost': ['#f97316', '#facc15', '#38bdf8'],
    'ocean-abyss': ['#2dd4bf', '#38bdf8', '#ec4899'],
    'alpine-aurora': ['#34d399', '#a78bfa', '#38bdf8'],
    'volcanic-forge': ['#ef4444', '#f97316', '#facc15'],
    'cyber-temple': ['#fbbf24', '#ec4899', '#38bdf8'],
    'holo-lab': ['#2563eb', '#06b6d4', '#10b981']
  };
  const [c1, c2, c3] = paletteMap[env];

  const centerpieces: Array<VrSceneObject['kind']> = [
    'atom-model',
    'solar-orrery',
    'tesla-coil',
    'dna-helix',
    'holo-beacon'
  ];
  const centerKind = centerpieces[(seed >> 2) % centerpieces.length];

  const ringProps: Array<VrSceneObject['kind']> = [
    'crystal-cluster',
    'robot-arm',
    'wind-turbine',
    'rocket-ship',
    'pillar',
    'glass-dome',
    'lowpoly-tree'
  ];

  const objects: VrSceneObject[] = [
    {
      id: `gen-stage-${seed}`,
      name: 'Central Nexus Deck',
      kind: 'platform',
      position: [0, 0.2, 0],
      rotation: [0, 0, 0],
      scale: 2.6,
      color: '#0f172a',
      material: 'metallic',
      emissiveIntensity: 0.9,
      animation: 'none',
      animationSpeed: 1,
      interaction: 'none'
    },
    {
      id: `gen-center-${seed}`,
      name: 'Nexus Core',
      kind: centerKind,
      position: [0, centerKind === 'tesla-coil' ? 0.35 : 3.0, 0],
      rotation: [0, 0, 0],
      scale: 1.5,
      color: c1,
      material: 'neon',
      emissiveIntensity: 2.0,
      castLight: true,
      animation: 'spin',
      animationSpeed: 1.1,
      interaction: 'burst'
    },
    {
      id: `gen-portal-${seed}`,
      name: 'Dimensional Gate',
      kind: 'torus-portal',
      position: [0, 3.0, -10],
      rotation: [0, 0, 0],
      scale: 1.55,
      color: c2,
      material: 'neon',
      emissiveIntensity: 2.2,
      castLight: true,
      animation: 'pulse',
      animationSpeed: 1.3,
      interaction: 'teleport'
    },
    {
      id: `gen-banner-${seed}`,
      name: 'World Banner',
      kind: 'text-banner',
      position: [0, 6.2, -9.8],
      rotation: [0, 0, 0],
      scale: 1.35,
      color: c1,
      material: 'neon',
      emissiveIntensity: 1.6,
      animation: 'float',
      animationSpeed: 0.7,
      interaction: 'none',
      bannerText: 'CUSTOM VR REALM'
    },
    {
      id: `gen-drone-${seed}`,
      name: 'Orbital Sentinel',
      kind: 'cyber-drone',
      position: [4.5, 4.6, 2.5],
      rotation: [0, 0, 0],
      scale: 1.1,
      color: c3,
      material: 'metallic',
      emissiveIntensity: 1.5,
      animation: 'orbit',
      animationSpeed: 0.85,
      interaction: 'burst'
    }
  ];

  // Radial ring of 6 themed props
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + 0.35;
    const radius = 7.8;
    const kind = ringProps[(seed + i) % ringProps.length];
    const x = Math.round(Math.cos(angle) * radius * 10) / 10;
    const z = Math.round(Math.sin(angle) * radius * 10) / 10;
    const y = kind === 'crystal-cluster' ? 0.9 : kind === 'pillar' ? 2.2 : kind === 'rocket-ship' ? 2.4 : 0;
    objects.push({
      id: `gen-prop-${seed}-${i}`,
      name: `${kind.replace('-', ' ').toUpperCase()} ${i + 1}`,
      kind,
      position: [x, y, z],
      rotation: [0, Math.round((-angle * 180) / Math.PI), 0],
      scale: 1.15,
      color: i % 2 === 0 ? c1 : c2,
      material: i % 3 === 0 ? 'neon' : i % 3 === 1 ? 'metallic' : 'glass',
      emissiveIntensity: 1.3,
      animation: kind === 'rocket-ship' ? 'float' : kind === 'crystal-cluster' ? 'pulse' : 'none',
      animationSpeed: 1,
      interaction: i === 0 ? 'quiz' : 'synth-pad',
      synthNoteHz: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25][i],
      quiz:
        i === 0
          ? {
              question: 'Which STEAM principle keeps satellites and planets in continuous orbit?',
              options: ['Gravity & Inertia', 'Magnetism only', 'Air resistance'],
              correctIndex: 0,
              explanation: 'Forward tangential velocity (inertia) balanced by inward gravity creates a stable orbit.'
            }
          : undefined
    });
  }

  return {
    id: `world-gen-${seed}`,
    name: `Procedural Realm #${String(seed).slice(-3)}`,
    author: 'VR AI Generator',
    description: 'Auto-generated interactive 3D VR world with bloom lighting, teleport portal, and quiz challenge.',
    environment: env,
    lighting: {
      ambientIntensity: 0.88,
      sunIntensity: 1.65,
      sunElevation: 42,
      sunAzimuth: (seed * 37) % 360,
      fogDensity: 0.016,
      particleCount: 1300,
      weather: env === 'alpine-aurora' ? 'snowstorm' : env === 'deep-space' ? 'meteors' : env === 'volcanic-forge' ? 'embers' : 'neon-rain',
      bloomGlow: true,
      bloomStrength: 0.85,
      bloomRadius: 0.55,
      showGrid: true
    },
    objects,
    updatedAt: new Date().toISOString()
  };
}
