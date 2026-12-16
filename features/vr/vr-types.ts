export type VrEnvironmentId =
  | 'aus-campus'
  | 'aus-sunset'
  | 'cyber-neon'
  | 'deep-space'
  | 'mars-outpost'
  | 'ocean-abyss'
  | 'alpine-aurora'
  | 'holo-lab'
  | 'volcanic-forge'
  | 'cyber-temple';

export type VrWeatherMode =
  | 'clear'
  | 'neon-rain'
  | 'snowstorm'
  | 'meteors'
  | 'embers';

export type VrObjectKind =
  | 'cube'
  | 'sphere'
  | 'pyramid'
  | 'torus-portal'
  | 'pillar'
  | 'platform'
  | 'glass-dome'
  | 'neon-arch'
  | 'staircase'
  | 'laser-bridge'
  | 'atom-model'
  | 'dna-helix'
  | 'ringed-planet'
  | 'solar-orrery'
  | 'robot-arm'
  | 'rocket-ship'
  | 'wind-turbine'
  | 'tesla-coil'
  | 'crystal-cluster'
  | 'lowpoly-tree'
  | 'holo-beacon'
  | 'cyber-drone'
  | 'info-monolith'
  | 'text-banner'
  | 'custom-model'
  | 'glb-model'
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
  | 'quiz'
  | 'teleport'
  | 'burst'
  | 'chime'
  | 'synth-pad';

export type VrViewMode = 'editor' | 'walkthrough' | 'vr-stereo' | 'cinematic';

export type VrGizmoMode = 'translate' | 'rotate' | 'scale';

export type Vec3Tuple = [number, number, number];

export interface VrQuizData {
  question: string;
  options: [string, string, string];
  correctIndex: number;
  explanation?: string;
}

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
  castLight?: boolean;
  animation: VrAnimationMode;
  animationSpeed: number; // 0.2..3
  interaction: VrInteractionAction;
  infoTitle?: string;
  infoBody?: string;
  bannerText?: string;
  synthNoteHz?: number;
  quiz?: VrQuizData;
  customParts?: Array<{
    id: string;
    name: string;
    shape:
      | 'box'
      | 'sphere'
      | 'cylinder'
      | 'cone'
      | 'torus'
      | 'pyramid'
      | 'capsule'
      | 'octahedron'
      | 'hex-prism'
      | 'ring'
      | 'dome'
      | 'panel';
    position: Vec3Tuple;
    rotation: Vec3Tuple;
    scale: Vec3Tuple;
    color: string;
    material: VrMaterialStyle;
    emissiveIntensity: number;
  }>;
  glbDataUrl?: string;
  locked?: boolean;
}

export interface VrWorldLighting {
  ambientIntensity: number; // 0.1..2
  sunIntensity: number; // 0.2..3
  sunElevation: number; // 5..85 degrees
  sunAzimuth: number; // 0..360 degrees
  fogDensity: number; // 0..0.06
  particleCount: number; // 0..2000
  weather: VrWeatherMode;
  bloomGlow: boolean;
  bloomStrength: number; // 0..2.2
  bloomRadius: number; // 0..1.2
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
  defaultWeather: VrWeatherMode;
  audioBaseHz: number;
}

export interface VrAssetCatalogItem {
  kind: VrObjectKind;
  label: string;
  category: 'Campus Architecture' | 'STEAM & Robotics' | 'Sci-Fi & Nature' | 'Architecture' | 'Primitives';
  defaultColor: string;
  defaultMaterial: VrMaterialStyle;
  defaultAnimation: VrAnimationMode;
  defaultY: number;
  description: string;
}

export const VR_ENVIRONMENTS: Record<VrEnvironmentId, VrEnvironmentPreset> = {
  'aus-campus': {
    id: 'aus-campus',
    name: 'Australian Campus (Daylight)',
    tagline: 'Physically-based sunlit sky, lush turf & photorealistic ArchViz lighting',
    skyTop: '#38bdf8',
    skyHorizon: '#e0f2fe',
    fogColor: '#dbeafe',
    groundColor: '#4f7a3e',
    gridColor: '#1e3a8a',
    accentColor: '#0284c7',
    ambientColor: '#e0f2fe',
    sunColor: '#fffbeb',
    particleColor: '#ffffff',
    defaultFogDensity: 0.0045,
    defaultAmbient: 1.05,
    defaultSun: 2.35,
    defaultWeather: 'clear',
    audioBaseHz: 87.31
  },
  'aus-sunset': {
    id: 'aus-sunset',
    name: 'Coastal Campus (Golden Hour)',
    tagline: 'Warm Australian amber sunset sky, long shadows & architectural glow',
    skyTop: '#1e3a5f',
    skyHorizon: '#fb923c',
    fogColor: '#fed7aa',
    groundColor: '#436634',
    gridColor: '#ea580c',
    accentColor: '#f59e0b',
    ambientColor: '#fde68a',
    sunColor: '#ffedd5',
    particleColor: '#fef3c7',
    defaultFogDensity: 0.006,
    defaultAmbient: 0.9,
    defaultSun: 2.15,
    defaultWeather: 'clear',
    audioBaseHz: 77.78
  },
  'cyber-neon': {
    id: 'cyber-neon',
    name: 'Cyber Neon Grid',
    tagline: 'Synthwave horizon with glowing neon fog & pulse grid',
    skyTop: '#040212',
    skyHorizon: '#230b4a',
    fogColor: '#120826',
    groundColor: '#090617',
    gridColor: '#00f0ff',
    accentColor: '#ff2bd6',
    ambientColor: '#6d4aff',
    sunColor: '#38bdf8',
    particleColor: '#22d3ee',
    defaultFogDensity: 0.017,
    defaultAmbient: 0.85,
    defaultSun: 1.4,
    defaultWeather: 'neon-rain',
    audioBaseHz: 65.41
  },
  'deep-space': {
    id: 'deep-space',
    name: 'Deep Space Nebula',
    tagline: '3D cosmic starfield, meteor trails & zero-G lighting',
    skyTop: '#010308',
    skyHorizon: '#0b1738',
    fogColor: '#040814',
    groundColor: '#060a18',
    gridColor: '#3b82f6',
    accentColor: '#818cf8',
    ambientColor: '#3b82f6',
    sunColor: '#e0f2fe',
    particleColor: '#c7d2fe',
    defaultFogDensity: 0.009,
    defaultAmbient: 0.72,
    defaultSun: 1.65,
    defaultWeather: 'meteors',
    audioBaseHz: 55.0
  },
  'mars-outpost': {
    id: 'mars-outpost',
    name: 'Mars Outpost',
    tagline: 'Crimson dust storms, Martian dunes & harsh solar glare',
    skyTop: '#240b08',
    skyHorizon: '#8a3214',
    fogColor: '#5c1f0e',
    groundColor: '#451a0e',
    gridColor: '#fb923c',
    accentColor: '#f97316',
    ambientColor: '#fdba74',
    sunColor: '#ffedd5',
    particleColor: '#fdba74',
    defaultFogDensity: 0.019,
    defaultAmbient: 0.9,
    defaultSun: 2.0,
    defaultWeather: 'embers',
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
    defaultFogDensity: 0.022,
    defaultAmbient: 0.95,
    defaultSun: 1.3,
    defaultWeather: 'clear',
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
    defaultFogDensity: 0.015,
    defaultAmbient: 0.9,
    defaultSun: 1.5,
    defaultWeather: 'snowstorm',
    audioBaseHz: 82.41
  },
  'volcanic-forge': {
    id: 'volcanic-forge',
    name: 'Volcanic Magma Forge',
    tagline: 'Obsidian caldera, rising fire embers & crimson rim glow',
    skyTop: '#140404',
    skyHorizon: '#59120b',
    fogColor: '#2b0907',
    groundColor: '#1a0a0a',
    gridColor: '#ef4444',
    accentColor: '#f97316',
    ambientColor: '#fb7185',
    sunColor: '#fca5a5',
    particleColor: '#fb923c',
    defaultFogDensity: 0.02,
    defaultAmbient: 0.78,
    defaultSun: 1.85,
    defaultWeather: 'embers',
    audioBaseHz: 49.0
  },
  'cyber-temple': {
    id: 'cyber-temple',
    name: 'Golden Twilight Temple',
    tagline: 'Amber sunset horizon, violet mist & futuristic monoliths',
    skyTop: '#171033',
    skyHorizon: '#b45309',
    fogColor: '#3b1d45',
    groundColor: '#1e162e',
    gridColor: '#f59e0b',
    accentColor: '#fbbf24',
    ambientColor: '#fcd34d',
    sunColor: '#fef08a',
    particleColor: '#fde68a',
    defaultFogDensity: 0.014,
    defaultAmbient: 0.95,
    defaultSun: 1.9,
    defaultWeather: 'clear',
    audioBaseHz: 69.3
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
    defaultFogDensity: 0.008,
    defaultAmbient: 1.15,
    defaultSun: 1.8,
    defaultWeather: 'clear',
    audioBaseHz: 98.0
  }
};

export const VR_ASSET_CATALOG: VrAssetCatalogItem[] = [
  // Campus Architecture (Photorealistic ArchViz)
  {
    kind: 'campus-building',
    label: 'Academic Wing',
    category: 'Campus Architecture',
    defaultColor: '#c28562',
    defaultMaterial: 'standard',
    defaultAnimation: 'none',
    defaultY: 0,
    description: '2-story brick, glass curtain wall & timber louvre hall'
  },
  {
    kind: 'glass-atrium',
    label: 'Glass Library Atrium',
    category: 'Campus Architecture',
    defaultColor: '#93c5fd',
    defaultMaterial: 'glass',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Double-height modern glass & timber STEM pavilion'
  },
  {
    kind: 'campus-pergola',
    label: 'Shaded Walkway',
    category: 'Campus Architecture',
    defaultColor: '#a16207',
    defaultMaterial: 'standard',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Australian eucalyptus timber & steel pergola'
  },
  {
    kind: 'campus-amphitheater',
    label: 'Outdoor Amphitheater',
    category: 'Campus Architecture',
    defaultColor: '#cbd5e1',
    defaultMaterial: 'standard',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Curved concrete & timber outdoor lecture tiers'
  },
  {
    kind: 'campus-gate',
    label: 'Campus Main Gate',
    category: 'Campus Architecture',
    defaultColor: '#b45309',
    defaultMaterial: 'standard',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Sandstone & steel entrance arch with custom school sign'
  },
  {
    kind: 'campus-fountain',
    label: 'Courtyard Fountain',
    category: 'Campus Architecture',
    defaultColor: '#0ea5e9',
    defaultMaterial: 'glass',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Limestone basin with glossy reflective water'
  },
  {
    kind: 'sports-court',
    label: 'Basketball Court',
    category: 'Campus Architecture',
    defaultColor: '#2563eb',
    defaultMaterial: 'standard',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Marked campus multi-sport court with dual hoops'
  },
  {
    kind: 'campus-tree',
    label: 'Eucalyptus Shade Tree',
    category: 'Campus Architecture',
    defaultColor: '#3f6e45',
    defaultMaterial: 'standard',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Organic multi-branch Australian gum shade tree'
  },
  {
    kind: 'campus-bench',
    label: 'Timber Courtyard Bench',
    category: 'Campus Architecture',
    defaultColor: '#92400e',
    defaultMaterial: 'standard',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Slatted eucalyptus wood & matte steel bench'
  },
  {
    kind: 'campus-lamp',
    label: 'Campus LED Lamp',
    category: 'Campus Architecture',
    defaultColor: '#fde68a',
    defaultMaterial: 'metallic',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Modern architectural steel light pole with warm LED'
  },
  {
    kind: 'solar-canopy',
    label: 'Solar Roof Canopy',
    category: 'Campus Architecture',
    defaultColor: '#1d4ed8',
    defaultMaterial: 'metallic',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Sustainable campus photovoltaic walkway roof'
  },
  {
    kind: 'courtyard-plaza',
    label: 'Sandstone Plaza',
    category: 'Campus Architecture',
    defaultColor: '#d6cfc2',
    defaultMaterial: 'standard',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Interlocking sandstone courtyard paving slab'
  },
  {
    kind: 'campus-classroom',
    label: 'Classroom Block',
    category: 'Campus Architecture',
    defaultColor: '#e7e5e4',
    defaultMaterial: 'standard',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Single-story verandah classroom block with custom sign'
  },
  {
    kind: 'campus-gym',
    label: 'Assembly Hall / Gym',
    category: 'Campus Architecture',
    defaultColor: '#1e3a8a',
    defaultMaterial: 'standard',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Pitched-roof school gymnasium & multi-purpose hall'
  },
  {
    kind: 'campus-oval',
    label: 'School Sports Oval',
    category: 'Campus Architecture',
    defaultColor: '#65a352',
    defaultMaterial: 'standard',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Australian grass sports oval with markings & goalposts'
  },
  {
    kind: 'campus-flagpole',
    label: 'Flagpole Plaza',
    category: 'Campus Architecture',
    defaultColor: '#1d4ed8',
    defaultMaterial: 'metallic',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Front-of-school ceremonial flagpole with school color'
  },
  {
    kind: 'campus-canteen',
    label: 'School Canteen',
    category: 'Campus Architecture',
    defaultColor: '#b45309',
    defaultMaterial: 'standard',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Tuckshop kiosk with serving window, awning & sign'
  },
  {
    kind: 'campus-parking',
    label: 'Carpark / Bus Bay',
    category: 'Campus Architecture',
    defaultColor: '#334155',
    defaultMaterial: 'standard',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Asphalt drop-off zone with painted parking bays'
  },
  {
    kind: 'campus-fence',
    label: 'Campus Fence',
    category: 'Campus Architecture',
    defaultColor: '#9a5b3e',
    defaultMaterial: 'standard',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Modular brick-pier & steel-slat school perimeter fence'
  },
  // STEAM & Robotics
  {
    kind: 'atom-model',
    label: 'Quantum Atom',
    category: 'STEAM & Robotics',
    defaultColor: '#38bdf8',
    defaultMaterial: 'neon',
    defaultAnimation: 'spin',
    defaultY: 2.4,
    description: 'Nucleus with 3 glowing orbital electron rings'
  },
  {
    kind: 'dna-helix',
    label: 'DNA Helix',
    category: 'STEAM & Robotics',
    defaultColor: '#2dd4bf',
    defaultMaterial: 'neon',
    defaultAnimation: 'spin',
    defaultY: 2.6,
    description: 'Double-strand genetic helix with base-pair rungs'
  },
  {
    kind: 'solar-orrery',
    label: 'Solar Orrery',
    category: 'STEAM & Robotics',
    defaultColor: '#f59e0b',
    defaultMaterial: 'neon',
    defaultAnimation: 'spin',
    defaultY: 2.4,
    description: 'Mini animated multi-planet solar system'
  },
  {
    kind: 'robot-arm',
    label: 'Robotics Arm',
    category: 'STEAM & Robotics',
    defaultColor: '#38bdf8',
    defaultMaterial: 'metallic',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Articulated STEAM industrial servo arm'
  },
  {
    kind: 'rocket-ship',
    label: 'Starship Rocket',
    category: 'STEAM & Robotics',
    defaultColor: '#f8fafc',
    defaultMaterial: 'metallic',
    defaultAnimation: 'float',
    defaultY: 2.4,
    description: 'Orbital launch vehicle with plasma thruster'
  },
  {
    kind: 'wind-turbine',
    label: 'Wind Turbine',
    category: 'STEAM & Robotics',
    defaultColor: '#e2e8f0',
    defaultMaterial: 'standard',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Spinning clean-energy 3-blade generator'
  },
  {
    kind: 'tesla-coil',
    label: 'Tesla Coil',
    category: 'STEAM & Robotics',
    defaultColor: '#a855f7',
    defaultMaterial: 'neon',
    defaultAnimation: 'pulse',
    defaultY: 0,
    description: 'High-voltage resonant plasma energy tower'
  },
  {
    kind: 'text-banner',
    label: '3D Holo Sign',
    category: 'STEAM & Robotics',
    defaultColor: '#00f0ff',
    defaultMaterial: 'neon',
    defaultAnimation: 'float',
    defaultY: 3.2,
    description: 'Custom floating 3D holographic text billboard'
  },
  // Sci-Fi & Nature
  {
    kind: 'ringed-planet',
    label: 'Ringed Planet',
    category: 'Sci-Fi & Nature',
    defaultColor: '#818cf8',
    defaultMaterial: 'standard',
    defaultAnimation: 'spin',
    defaultY: 3.8,
    description: 'Planetary sphere with tilted orbital ring & moon'
  },
  {
    kind: 'crystal-cluster',
    label: 'Crystal Cluster',
    category: 'Sci-Fi & Nature',
    defaultColor: '#a855f7',
    defaultMaterial: 'glass',
    defaultAnimation: 'pulse',
    defaultY: 0.9,
    description: 'Bioluminescent faceted mineral formation'
  },
  {
    kind: 'holo-beacon',
    label: 'Holo Beacon',
    category: 'Sci-Fi & Nature',
    defaultColor: '#06b6d4',
    defaultMaterial: 'hologram',
    defaultAnimation: 'float',
    defaultY: 2.0,
    description: 'Spinning energy core inside containment cage'
  },
  {
    kind: 'cyber-drone',
    label: 'Recon Drone',
    category: 'Sci-Fi & Nature',
    defaultColor: '#f43f5e',
    defaultMaterial: 'metallic',
    defaultAnimation: 'orbit',
    defaultY: 3.4,
    description: 'Autonomous hovering STEAM telemetry quad-drone'
  },
  {
    kind: 'info-monolith',
    label: 'Info Monolith',
    category: 'Sci-Fi & Nature',
    defaultColor: '#2563eb',
    defaultMaterial: 'neon',
    defaultAnimation: 'pulse',
    defaultY: 1.4,
    description: 'Interactive VR lore/quiz kiosk pillar'
  },
  {
    kind: 'lowpoly-tree',
    label: 'Bio Tree',
    category: 'Sci-Fi & Nature',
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
    description: 'Futuristic glowing gate for pathways'
  },
  {
    kind: 'staircase',
    label: 'Cyber Stairs',
    category: 'Architecture',
    defaultColor: '#38bdf8',
    defaultMaterial: 'metallic',
    defaultAnimation: 'none',
    defaultY: 0,
    description: 'Multi-step glowing sci-fi stairway'
  },
  {
    kind: 'laser-bridge',
    label: 'Laser Bridge',
    category: 'Architecture',
    defaultColor: '#22d3ee',
    defaultMaterial: 'neon',
    defaultAnimation: 'none',
    defaultY: 1.5,
    description: 'Suspended translucent energy walkway'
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
    description: 'Versatile 3D block for custom buildings'
  },
  {
    kind: 'sphere',
    label: 'Plasma Orb',
    category: 'Primitives',
    defaultColor: '#06b6d4',
    defaultMaterial: 'neon',
    defaultAnimation: 'pulse',
    defaultY: 1.6,
    description: 'Luminous sphere for cores & light emitters'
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
