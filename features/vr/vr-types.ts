export type VrEnvironmentId =
  | 'cyber-neon'
  | 'deep-space'
  | 'mars-outpost'
  | 'ocean-abyss'
  | 'alpine-aurora'
  | 'holo-lab';

export type VrObjectKind =
  | 'cube'
  | 'sphere'
  | 'pyramid'
  | 'torus-portal'
  | 'pillar'
  | 'platform'
  | 'glass-dome'
  | 'neon-arch'
  | 'atom-model'
  | 'dna-helix'
  | 'ringed-planet'
  | 'crystal-cluster'
  | 'lowpoly-tree'
  | 'holo-beacon'
  | 'cyber-drone'
  | 'info-monolith';

export type VrMaterialStyle =
  | 'standard'
  | 'metallic'
  | 'neon'
  | 'hologram'
  | 'glass';

export type VrAnimationMode =
  | 'none'
  | 'spin'
  | 'float'
  | 'pulse'
  | 'orbit';

export type VrInteractionAction =
  | 'none'
  | 'info'
  | 'teleport'
  | 'burst'
  | 'chime';

export type VrViewMode = 'editor' | 'walkthrough' | 'vr-stereo';

export type Vec3Tuple = [number, number, number];

export interface VrSceneObject {
  id: string;
  name: string;
  kind: VrObjectKind;
  position: Vec3Tuple;
  rotation: Vec3Tuple; // degrees
  scale: number;
  color: string;
  accentColor?: string;
  material: VrMaterialStyle;
  emissiveIntensity: number; // 0..3
  animation: VrAnimationMode;
  animationSpeed: number; // 0.2..3
  interaction: VrInteractionAction;
  infoTitle?: string;
  infoBody?: string;
  locked?: boolean;
}

export interface VrWorldLighting {
  ambientIntensity: number; // 0.1..2
  sunIntensity: number; // 0.2..3
  fogDensity: number; // 0..0.06
  particleCount: number; // 0..1800
  bloomGlow: boolean;
  showGrid: boolean;
}

export interface VrWorldProject {
  id: string;
  name: string;
  author: string;
  description: string;
  environment: VrEnvironmentId;
  lighting: VrWorldLighting;
  objects: VrSceneObject[];
  updatedAt: string;
}

export interface VrEnvironmentPreset {
  id: VrEnvironmentId;
  name: string;
  tagline: string;
  skyTop: string;
  skyHorizon: string;
  fogColor: string;
  groundColor: string;
  gridColor: string;
  accentColor: string;
  ambientColor: string;
  sunColor: string;
  particleColor: string;
  defaultFogDensity: number;
  defaultAmbient: number;
  defaultSun: number;
  audioBaseHz: number;
}

export interface VrAssetCatalogItem {
  kind: VrObjectKind;
  label: string;
  category: 'Architecture' | 'Primitives' | 'STEAM & Sci-Fi';
  defaultColor: string;
  defaultMaterial: VrMaterialStyle;
  defaultAnimation: VrAnimationMode;
  defaultY: number;
  description: string;
}

export const VR_ENVIRONMENTS: Record<VrEnvironmentId, VrEnvironmentPreset> = {
  'cyber-neon': {
    id: 'cyber-neon',
    name: 'Cyber Neon Grid',
    tagline: 'Synthwave horizon with glowing neon fog & pulse grid',
    skyTop: '#050314',
    skyHorizon: '#1c0b3b',
    fogColor: '#120826',
    groundColor: '#090617',
    gridColor: '#00f0ff',
    accentColor: '#ff2bd6',
    ambientColor: '#6d4aff',
    sunColor: '#38bdf8',
    particleColor: '#22d3ee',
    defaultFogDensity: 0.018,
    defaultAmbient: 0.85,
    defaultSun: 1.4,
    audioBaseHz: 65.41
  },
  'deep-space': {
    id: 'deep-space',
    name: 'Deep Space Nebula',
    tagline: '3D cosmic starfield, zero-G lighting & nebula dust',
    skyTop: '#02040a',
    skyHorizon: '#0b1633',
    fogColor: '#040814',
    groundColor: '#060a18',
    gridColor: '#3b82f6',
    accentColor: '#818cf8',
    ambientColor: '#3b82f6',
    sunColor: '#e0f2fe',
    particleColor: '#c7d2fe',
    defaultFogDensity: 0.01,
    defaultAmbient: 0.7,
    defaultSun: 1.6,
    audioBaseHz: 55.0
  },
  'mars-outpost': {
    id: 'mars-outpost',
    name: 'Mars Outpost',
    tagline: 'Crimson dust storms, Martian dunes & harsh solar glare',
    skyTop: '#240b08',
    skyHorizon: '#7c2d12',
    fogColor: '#5c1f0e',
    groundColor: '#451a0e',
    gridColor: '#fb923c',
    accentColor: '#f97316',
    ambientColor: '#fdba74',
    sunColor: '#ffedd5',
    particleColor: '#fdba74',
    defaultFogDensity: 0.02,
    defaultAmbient: 0.9,
    defaultSun: 2.0,
    audioBaseHz: 73.42
  },
  'ocean-abyss': {
    id: 'ocean-abyss',
    name: 'Bioluminescent Abyss',
    tagline: 'Deep ocean caustics, rising bubbles & glowing reefs',
    skyTop: '#02131f',
    skyHorizon: '#064e5c',
    fogColor: '#042f3b',
    groundColor: '#03202a',
    gridColor: '#14b8a6',
    accentColor: '#2dd4bf',
    ambientColor: '#2dd4bf',
    sunColor: '#67e8f9',
    particleColor: '#5eead4',
    defaultFogDensity: 0.024,
    defaultAmbient: 0.95,
    defaultSun: 1.3,
    audioBaseHz: 61.74
  },
  'alpine-aurora': {
    id: 'alpine-aurora',
    name: 'Alpine Aurora',
    tagline: 'Polar twilight, emerald aurora glow & drifting snow',
    skyTop: '#04121f',
    skyHorizon: '#0f3b3e',
    fogColor: '#0a2230',
    groundColor: '#102433',
    gridColor: '#34d399',
    accentColor: '#a78bfa',
    ambientColor: '#93c5fd',
    sunColor: '#d1fae5',
    particleColor: '#f0fdfa',
    defaultFogDensity: 0.016,
    defaultAmbient: 0.9,
    defaultSun: 1.5,
    audioBaseHz: 82.41
  },
  'holo-lab': {
    id: 'holo-lab',
    name: 'STEAM Holodeck Lab',
    tagline: 'Bright architectural studio for precision 3D prototyping',
    skyTop: '#cbd5e1',
    skyHorizon: '#f1f5f9',
    fogColor: '#e2e8f0',
    groundColor: '#dde6f0',
    gridColor: '#2563eb',
    accentColor: '#06b6d4',
    ambientColor: '#ffffff',
    sunColor: '#ffffff',
    particleColor: '#3b82f6',
    defaultFogDensity: 0.009,
    defaultAmbient: 1.15,
    defaultSun: 1.8,
    audioBaseHz: 98.0
  }
};

export const VR_ASSET_CATALOG: VrAssetCatalogItem[] = [
  // STEAM & Sci-Fi
  {
    kind: 'atom-model',
    label: 'Quantum Atom',
    category: 'STEAM & Sci-Fi',
    defaultColor: '#38bdf8',
    defaultMaterial: 'neon',
    defaultAnimation: 'spin',
    defaultY: 2.2,
    description: 'Nucleus with 3 glowing orbital electron rings'
  },
  {
    kind: 'dna-helix',
    label: 'DNA Helix',
    category: 'STEAM & Sci-Fi',
    defaultColor: '#2dd4bf',
    defaultMaterial: 'neon',
    defaultAnimation: 'spin',
    defaultY: 2.5,
    description: 'Double-strand genetic helix with base-pair rungs'
  },
  {
    kind: 'ringed-planet',
    label: 'Ringed Planet',
    category: 'STEAM & Sci-Fi',
    defaultColor: '#818cf8',
    defaultMaterial: 'standard',
    defaultAnimation: 'spin',
    defaultY: 3.4,
    description: 'Planetary sphere with tilted orbital ring system'
  },
  {
    kind: 'crystal-cluster',
    label: 'Crystal Cluster',
    category: 'STEAM & Sci-Fi',
    defaultColor: '#a855f7',
    defaultMaterial: 'glass',
    defaultAnimation: 'pulse',
    defaultY: 0.9,
    description: 'Bioluminescent faceted mineral formation'
  },
  {
    kind: 'holo-beacon',
    label: 'Holo Beacon',
    category: 'STEAM & Sci-Fi',
    defaultColor: '#06b6d4',
    defaultMaterial: 'hologram',
    defaultAnimation: 'float',
    defaultY: 2.0,
    description: 'Spinning energy core inside a containment cage'
  },
  {
    kind: 'cyber-drone',
    label: 'Recon Drone',
    category: 'STEAM & Sci-Fi',
    defaultColor: '#f43f5e',
    defaultMaterial: 'metallic',
    defaultAnimation: 'float',
    defaultY: 3.0,
    description: 'Autonomous hovering STEAM telemetry quad-drone'
  },
  {
    kind: 'info-monolith',
    label: 'Info Monolith',
    category: 'STEAM & Sci-Fi',
    defaultColor: '#2563eb',
    defaultMaterial: 'neon',
    defaultAnimation: 'pulse',
    defaultY: 1.5,
    description: 'Interactive VR lore/quiz kiosk pillar'
  },
  {
    kind: 'lowpoly-tree',
    label: 'Bio Tree',
    category: 'STEAM & Sci-Fi',
    defaultColor: '#10b981',
    defaultMaterial: 'standard',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Stylized faceted tree for eco & terrain worlds'
  },
  // Architecture
  {
    kind: 'platform',
    label: 'Hover Platform',
    category: 'Architecture',
    defaultColor: '#1e293b',
    defaultMaterial: 'metallic',
    defaultAnimation: 'none',
    defaultY: 0.25,
    description: 'Walkable elevated stage with glowing rim'
  },
  {
    kind: 'torus-portal',
    label: 'Warp Portal',
    category: 'Architecture',
    defaultColor: '#ec4899',
    defaultMaterial: 'neon',
    defaultAnimation: 'spin',
    defaultY: 2.6,
    description: 'High-energy sci-fi portal ring for teleportation'
  },
  {
    kind: 'glass-dome',
    label: 'Habitat Dome',
    category: 'Architecture',
    defaultColor: '#38bdf8',
    defaultMaterial: 'glass',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Geodesic translucent biosphere shelter'
  },
  {
    kind: 'neon-arch',
    label: 'Neon Archway',
    category: 'Architecture',
    defaultColor: '#00f0ff',
    defaultMaterial: 'neon',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Futuristic glowing gate for pathways & entrances'
  },
  {
    kind: 'pillar',
    label: 'Cyber Pillar',
    category: 'Architecture',
    defaultColor: '#334155',
    defaultMaterial: 'metallic',
    defaultAnimation: 'none',
    defaultY: 2.2,
    description: 'Structural obelisk column with lit capital'
  },
  // Primitives
  {
    kind: 'cube',
    label: 'Energy Cube',
    category: 'Primitives',
    defaultColor: '#3b82f6',
    defaultMaterial: 'standard',
    defaultAnimation: 'float',
    defaultY: 1.2,
    description: 'Versatile 3D block for custom buildings & sculptures'
  },
  {
    kind: 'sphere',
    label: 'Plasma Orb',
    category: 'Primitives',
    defaultColor: '#06b6d4',
    defaultMaterial: 'neon',
    defaultAnimation: 'pulse',
    defaultY: 1.6,
    description: 'Luminous sphere for planets, lights, or cores'
  },
  {
    kind: 'pyramid',
    label: 'Holo Pyramid',
    category: 'Primitives',
    defaultColor: '#f59e0b',
    defaultMaterial: 'hologram',
    defaultAnimation: 'spin',
    defaultY: 1.3,
    description: 'Four-sided pyramid for monuments & geometry'
  }
];
