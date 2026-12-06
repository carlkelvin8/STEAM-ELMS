export type ArLabId = 'solar' | 'molecule' | 'geometry';
export type MoleculeId = 'h2o' | 'co2' | 'ch4' | 'nh3' | 'ethanol';
export type ShapeId = 'cube' | 'tetrahedron' | 'octahedron' | 'pyramid' | 'icosahedron';
export type Vec3 = [number, number, number];

export interface PlanetData {
  name: string;
  radius: number;
  orbit: number;
  speed: number;
  color: string;
  highlight: string;
  shadow: string;
  hasRings?: boolean;
  hasMoon?: boolean;
  diameter: string;
  distance: string;
  orbitPeriod: string;
  temperature: string;
  fact: string;
}

export const PLANETS: PlanetData[] = [
  {
    name: 'Sun',
    radius: 24,
    orbit: 0,
    speed: 0,
    color: '#f59e0b',
    highlight: '#fef08a',
    shadow: '#b45309',
    diameter: '1,392,700 km',
    distance: '0 AU (Center)',
    orbitPeriod: '—',
    temperature: '5,500 °C',
    fact: 'Contains 99.86% of the Solar System mass and drives planetary orbits via gravity.'
  },
  {
    name: 'Mercury',
    radius: 4.5,
    orbit: 42,
    speed: 2.3,
    color: '#9ca3af',
    highlight: '#e5e7eb',
    shadow: '#374151',
    diameter: '4,879 km',
    distance: '0.39 AU',
    orbitPeriod: '88 days',
    temperature: '-180 to 430 °C',
    fact: 'Smallest planet and fastest orbiter, with a heavily cratered silicate crust.'
  },
  {
    name: 'Venus',
    radius: 6.5,
    orbit: 62,
    speed: 1.65,
    color: '#eab308',
    highlight: '#fef08a',
    shadow: '#854d0e',
    diameter: '12,104 km',
    distance: '0.72 AU',
    orbitPeriod: '225 days',
    temperature: '465 °C',
    fact: 'Rotates backward (retrograde) and has a runaway CO₂ greenhouse atmosphere.'
  },
  {
    name: 'Earth',
    radius: 7.2,
    orbit: 86,
    speed: 1.25,
    color: '#0ea5e9',
    highlight: '#7dd3fc',
    shadow: '#0c4a6e',
    hasMoon: true,
    diameter: '12,742 km',
    distance: '1.00 AU',
    orbitPeriod: '365.25 days',
    temperature: '15 °C avg',
    fact: 'Only known planet with liquid surface oceans, tectonic plates, and life.'
  },
  {
    name: 'Mars',
    radius: 5.5,
    orbit: 112,
    speed: 0.92,
    color: '#ef4444',
    highlight: '#fca5a5',
    shadow: '#7f1d1d',
    diameter: '6,779 km',
    distance: '1.52 AU',
    orbitPeriod: '687 days',
    temperature: '-65 °C avg',
    fact: 'Home to Olympus Mons, the tallest volcano in the Solar System (21.9 km).'
  },
  {
    name: 'Jupiter',
    radius: 13,
    orbit: 148,
    speed: 0.56,
    color: '#f97316',
    highlight: '#fed7aa',
    shadow: '#7c2d12',
    diameter: '139,820 km',
    distance: '5.20 AU',
    orbitPeriod: '11.9 years',
    temperature: '-110 °C',
    fact: 'Largest planet; its Great Red Spot is a centuries-old storm larger than Earth.'
  },
  {
    name: 'Saturn',
    radius: 11,
    orbit: 186,
    speed: 0.4,
    color: '#eab308',
    highlight: '#fef9c3',
    shadow: '#713f12',
    hasRings: true,
    diameter: '116,460 km',
    distance: '9.58 AU',
    orbitPeriod: '29.5 years',
    temperature: '-140 °C',
    fact: 'Iconic icy ring system spans 282,000 km wide yet averages only ~10 meters thick.'
  },
  {
    name: 'Uranus',
    radius: 8.5,
    orbit: 218,
    speed: 0.28,
    color: '#22d3ee',
    highlight: '#cffafe',
    shadow: '#155e75',
    diameter: '50,724 km',
    distance: '19.2 AU',
    orbitPeriod: '84 years',
    temperature: '-195 °C',
    fact: 'Ice giant tilted 98° on its side, causing extreme 42-year polar seasons.'
  },
  {
    name: 'Neptune',
    radius: 8.2,
    orbit: 246,
    speed: 0.21,
    color: '#3b82f6',
    highlight: '#93c5fd',
    shadow: '#1e3a8a',
    diameter: '49,244 km',
    distance: '30.1 AU',
    orbitPeriod: '165 years',
    temperature: '-200 °C',
    fact: 'Windiest planet with supersonic methane clouds reaching 2,100 km/h.'
  }
];

export interface MoleculeData {
  name: string;
  formula: string;
  geometry: string;
  angle: string;
  polarity: string;
  molarMass: string;
  hybridization: string;
  summary: string;
  atoms: Array<{ pos: Vec3; color: string; highlight: string; r: number; label: string; element: string }>;
  bonds: Array<{ from: number; to: number; order: 1 | 2 }>;
}

export const MOLECULES: Record<MoleculeId, MoleculeData> = {
  h2o: {
    name: 'Water',
    formula: 'H₂O',
    geometry: 'Bent (Angular)',
    angle: '104.5°',
    polarity: 'Polar',
    molarMass: '18.02 g/mol',
    hybridization: 'sp³',
    summary: 'Two lone pairs on Oxygen compress the H–O–H bond angle to 104.5°, enabling strong hydrogen bonding.',
    atoms: [
      { pos: [0, -14, 0], color: '#ef4444', highlight: '#fca5a5', r: 21, label: 'O', element: 'Oxygen' },
      { pos: [-50, 26, 0], color: '#e2e8f0', highlight: '#ffffff', r: 13, label: 'H', element: 'Hydrogen' },
      { pos: [50, 26, 0], color: '#e2e8f0', highlight: '#ffffff', r: 13, label: 'H', element: 'Hydrogen' }
    ],
    bonds: [
      { from: 0, to: 1, order: 1 },
      { from: 0, to: 2, order: 1 }
    ]
  },
  co2: {
    name: 'Carbon Dioxide',
    formula: 'CO₂',
    geometry: 'Linear',
    angle: '180°',
    polarity: 'Nonpolar',
    molarMass: '44.01 g/mol',
    hybridization: 'sp',
    summary: 'Symmetric double bonds cancel out individual bond dipoles, making CO₂ nonpolar overall.',
    atoms: [
      { pos: [0, 0, 0], color: '#3f3f46', highlight: '#a1a1aa', r: 19, label: 'C', element: 'Carbon' },
      { pos: [-64, 0, 0], color: '#ef4444', highlight: '#fca5a5', r: 18, label: 'O', element: 'Oxygen' },
      { pos: [64, 0, 0], color: '#ef4444', highlight: '#fca5a5', r: 18, label: 'O', element: 'Oxygen' }
    ],
    bonds: [
      { from: 0, to: 1, order: 2 },
      { from: 0, to: 2, order: 2 }
    ]
  },
  ch4: {
    name: 'Methane',
    formula: 'CH₄',
    geometry: 'Tetrahedral',
    angle: '109.5°',
    polarity: 'Nonpolar',
    molarMass: '16.04 g/mol',
    hybridization: 'sp³',
    summary: 'Four equivalent C–H bonds arranged at the corners of a regular tetrahedron minimize electron repulsion.',
    atoms: [
      { pos: [0, 0, 0], color: '#3f3f46', highlight: '#a1a1aa', r: 19, label: 'C', element: 'Carbon' },
      { pos: [0, -56, 0], color: '#e2e8f0', highlight: '#ffffff', r: 13, label: 'H', element: 'Hydrogen' },
      { pos: [53, 19, 0], color: '#e2e8f0', highlight: '#ffffff', r: 13, label: 'H', element: 'Hydrogen' },
      { pos: [-26, 19, 46], color: '#e2e8f0', highlight: '#ffffff', r: 13, label: 'H', element: 'Hydrogen' },
      { pos: [-26, 19, -46], color: '#e2e8f0', highlight: '#ffffff', r: 13, label: 'H', element: 'Hydrogen' }
    ],
    bonds: [
      { from: 0, to: 1, order: 1 },
      { from: 0, to: 2, order: 1 },
      { from: 0, to: 3, order: 1 },
      { from: 0, to: 4, order: 1 }
    ]
  },
  nh3: {
    name: 'Ammonia',
    formula: 'NH₃',
    geometry: 'Trigonal Pyramidal',
    angle: '107°',
    polarity: 'Polar',
    molarMass: '17.03 g/mol',
    hybridization: 'sp³',
    summary: 'One lone pair on Nitrogen pushes the three Hydrogen atoms downward into a pyramid.',
    atoms: [
      { pos: [0, -16, 0], color: '#3b82f6', highlight: '#93c5fd', r: 20, label: 'N', element: 'Nitrogen' },
      { pos: [52, 22, 0], color: '#e2e8f0', highlight: '#ffffff', r: 13, label: 'H', element: 'Hydrogen' },
      { pos: [-26, 22, 45], color: '#e2e8f0', highlight: '#ffffff', r: 13, label: 'H', element: 'Hydrogen' },
      { pos: [-26, 22, -45], color: '#e2e8f0', highlight: '#ffffff', r: 13, label: 'H', element: 'Hydrogen' }
    ],
    bonds: [
      { from: 0, to: 1, order: 1 },
      { from: 0, to: 2, order: 1 },
      { from: 0, to: 3, order: 1 }
    ]
  },
  ethanol: {
    name: 'Ethanol',
    formula: 'C₂H₅OH',
    geometry: 'Tetrahedral Chain + Bent –OH',
    angle: '109.5° / 104.5°',
    polarity: 'Polar',
    molarMass: '46.07 g/mol',
    hybridization: 'sp³',
    summary: 'Organic alcohol with a hydrophobic ethyl tail and a polar hydroxyl (–OH) group.',
    atoms: [
      { pos: [-46, 6, 0], color: '#3f3f46', highlight: '#a1a1aa', r: 17, label: 'C', element: 'Carbon' },
      { pos: [14, -10, 0], color: '#3f3f46', highlight: '#a1a1aa', r: 17, label: 'C', element: 'Carbon' },
      { pos: [64, 14, 0], color: '#ef4444', highlight: '#fca5a5', r: 17, label: 'O', element: 'Oxygen' },
      { pos: [92, -8, 12], color: '#e2e8f0', highlight: '#ffffff', r: 11, label: 'H', element: 'Hydrogen' },
      { pos: [-72, -26, 24], color: '#e2e8f0', highlight: '#ffffff', r: 11, label: 'H', element: 'Hydrogen' },
      { pos: [-72, -26, -24], color: '#e2e8f0', highlight: '#ffffff', r: 11, label: 'H', element: 'Hydrogen' },
      { pos: [-54, 48, 0], color: '#e2e8f0', highlight: '#ffffff', r: 11, label: 'H', element: 'Hydrogen' },
      { pos: [16, -48, 28], color: '#e2e8f0', highlight: '#ffffff', r: 11, label: 'H', element: 'Hydrogen' },
      { pos: [16, -48, -28], color: '#e2e8f0', highlight: '#ffffff', r: 11, label: 'H', element: 'Hydrogen' }
    ],
    bonds: [
      { from: 0, to: 1, order: 1 },
      { from: 1, to: 2, order: 1 },
      { from: 2, to: 3, order: 1 },
      { from: 0, to: 4, order: 1 },
      { from: 0, to: 5, order: 1 },
      { from: 0, to: 6, order: 1 },
      { from: 1, to: 7, order: 1 },
      { from: 1, to: 8, order: 1 }
    ]
  }
};

export interface ShapeData {
  name: string;
  category: string;
  surfaceFormula: string;
  volumeFormula: string;
  vertices: Vec3[];
  faces: number[][];
  edges: Array<[number, number]>;
}

const PHI = (1 + Math.sqrt(5)) / 2;
const ICO_SCALE = 36;
const ICO_VERTS: Vec3[] = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
  [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
  [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]
].map(([x, y, z]) => [x * ICO_SCALE, y * ICO_SCALE, z * ICO_SCALE] as Vec3);

const ICO_FACES: number[][] = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
  [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
  [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
];

function extractEdges(faces: number[][]): Array<[number, number]> {
  const seen = new Set<string>();
  const edges: Array<[number, number]> = [];
  for (const face of faces) {
    for (let i = 0; i < face.length; i += 1) {
      const a = face[i];
      const b = face[(i + 1) % face.length];
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push([a, b]);
      }
    }
  }
  return edges;
}

export const SHAPES: Record<ShapeId, ShapeData> = {
  cube: {
    name: 'Hexahedron (Cube)',
    category: 'Platonic Solid',
    surfaceFormula: '6a²',
    volumeFormula: 'a³',
    vertices: [
      [-52, -52, -52], [52, -52, -52], [52, 52, -52], [-52, 52, -52],
      [-52, -52, 52], [52, -52, 52], [52, 52, 52], [-52, 52, 52]
    ],
    faces: [
      [0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1],
      [2, 6, 7, 3], [0, 3, 7, 4], [1, 5, 6, 2]
    ],
    edges: []
  },
  tetrahedron: {
    name: 'Regular Tetrahedron',
    category: 'Platonic Solid',
    surfaceFormula: '√3 · a²',
    volumeFormula: 'a³ / (6√2)',
    vertices: [
      [0, -64, 0],
      [60, 40, 0],
      [-30, 40, 52],
      [-30, 40, -52]
    ],
    faces: [
      [0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 3, 2]
    ],
    edges: []
  },
  octahedron: {
    name: 'Regular Octahedron',
    category: 'Platonic Solid',
    surfaceFormula: '2√3 · a²',
    volumeFormula: '(√2 / 3) · a³',
    vertices: [
      [0, -72, 0], [66, 0, 0], [0, 0, 66],
      [-66, 0, 0], [0, 0, -66], [0, 72, 0]
    ],
    faces: [
      [0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1],
      [5, 2, 1], [5, 3, 2], [5, 4, 3], [5, 1, 4]
    ],
    edges: []
  },
  pyramid: {
    name: 'Square Pyramid',
    category: 'Johnson Solid (J1)',
    surfaceFormula: 'a² + 2a√((a/2)² + h²)',
    volumeFormula: '(1/3) · a²h',
    vertices: [
      [0, -66, 0],
      [-54, 46, -54], [54, 46, -54], [54, 46, 54], [-54, 46, 54]
    ],
    faces: [
      [0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1], [1, 4, 3, 2]
    ],
    edges: []
  },
  icosahedron: {
    name: 'Regular Icosahedron',
    category: 'Platonic Solid (Geodesic)',
    surfaceFormula: '5√3 · a²',
    volumeFormula: '(5(3+√5)/12) · a³',
    vertices: ICO_VERTS,
    faces: ICO_FACES,
    edges: []
  }
};

// Populate unique edges for each polyhedron
(Object.keys(SHAPES) as ShapeId[]).forEach((id) => {
  SHAPES[id].edges = extractEdges(SHAPES[id].faces);
});

export const LAB_QUIZZES: Record<
  ArLabId,
  { question: string; options: string[]; correctIndex: number; explanation: string }
> = {
  solar: {
    question: 'Which planet in our AR Solar System has the famous icy ring system spanning 282,000 km?',
    options: ['Mars', 'Saturn', 'Mercury', 'Venus'],
    correctIndex: 1,
    explanation: 'Saturn is famous for its wide, bright ring system made mostly of water ice and rocky particles.'
  },
  molecule: {
    question: 'Why is Carbon Dioxide (CO₂) nonpolar even though its C=O bonds are polar?',
    options: [
      'It has a 104.5° bent shape',
      'It contains Hydrogen bonds',
      'Its 180° linear symmetry cancels out the bond dipoles',
      'Carbon has no electrons'
    ],
    correctIndex: 2,
    explanation: 'Because CO₂ is 180° linear, the two equal and opposite C=O dipoles cancel each other out.'
  },
  geometry: {
    question: 'According to Euler’s polyhedron formula (V - E + F), what value do all convex polyhedra equal?',
    options: ['0', '1', '2', '4'],
    correctIndex: 2,
    explanation: 'Every convex polyhedron satisfies V - E + F = 2 (e.g., Cube: 8 - 12 + 6 = 2).'
  }
};
