import type { Vec3Tuple, VrMaterialStyle } from '@/features/vr/vr-types';

export type ModelPartShape =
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

export interface CustomModelPart {
  id: string;
  name: string;
  shape: ModelPartShape;
  position: Vec3Tuple;
  rotation: Vec3Tuple; // degrees
  scale: Vec3Tuple; // non-uniform [sx, sy, sz]
  color: string;
  material: VrMaterialStyle;
  emissiveIntensity: number;
}

export interface Custom3DModel {
  id: string;
  name: string;
  author: string;
  category: string;
  parts: CustomModelPart[];
  updatedAt: string;
}

export const CUSTOM_MODELS_STORAGE_KEY = 'steam-ccw-custom-3d-models-v1';

export const MODEL_PART_CATALOG: Array<{
  shape: ModelPartShape;
  label: string;
  defaultColor: string;
  defaultScale: Vec3Tuple;
  defaultY: number;
}> = [
  { shape: 'box', label: 'Cube / Block', defaultColor: '#38bdf8', defaultScale: [1, 1, 1], defaultY: 0.5 },
  { shape: 'sphere', label: 'Sphere / Joint', defaultColor: '#06b6d4', defaultScale: [0.9, 0.9, 0.9], defaultY: 0.6 },
  { shape: 'cylinder', label: 'Cylinder / Tube', defaultColor: '#64748b', defaultScale: [0.6, 1.4, 0.6], defaultY: 0.7 },
  { shape: 'cone', label: 'Cone / Thruster', defaultColor: '#f97316', defaultScale: [0.8, 1.3, 0.8], defaultY: 0.65 },
  { shape: 'torus', label: 'Torus / Ring', defaultColor: '#ec4899', defaultScale: [1, 1, 1], defaultY: 0.9 },
  { shape: 'pyramid', label: 'Pyramid', defaultColor: '#f59e0b', defaultScale: [1, 1.2, 1], defaultY: 0.6 },
  { shape: 'capsule', label: 'Capsule / Limb', defaultColor: '#818cf8', defaultScale: [0.7, 1.2, 0.7], defaultY: 0.8 },
  { shape: 'octahedron', label: 'Crystal Gem', defaultColor: '#a855f7', defaultScale: [0.9, 1.2, 0.9], defaultY: 0.8 },
  { shape: 'hex-prism', label: 'Hex Prism', defaultColor: '#2563eb', defaultScale: [0.9, 1.1, 0.9], defaultY: 0.55 },
  { shape: 'dome', label: 'Dome / Canopy', defaultColor: '#2dd4bf', defaultScale: [1.1, 1.1, 1.1], defaultY: 0.1 },
  { shape: 'ring', label: 'Flat Halo', defaultColor: '#00f0ff', defaultScale: [1.3, 1.3, 1.3], defaultY: 0.8 },
  { shape: 'panel', label: 'Wing / Fin', defaultColor: '#334155', defaultScale: [1.8, 0.12, 0.9], defaultY: 0.8 }
];

export const MODEL_BLUEPRINTS: Custom3DModel[] = [
  {
    id: 'bp-steam-mech',
    name: 'STEAM Cyber Bot',
    author: 'Template',
    category: 'Robotics',
    updatedAt: '2026-12-16T00:00:00.000Z',
    parts: [
      { id: 'p-torso', name: 'Torso Core', shape: 'box', position: [0, 1.55, 0], rotation: [0, 0, 0], scale: [1.1, 1.15, 0.72], color: '#1e293b', material: 'metallic', emissiveIntensity: 0.2 },
      { id: 'p-chest', name: 'Arc Reactor', shape: 'torus', position: [0, 1.62, 0.38], rotation: [0, 0, 0], scale: [0.34, 0.34, 0.34], color: '#00f0ff', material: 'neon', emissiveIntensity: 2.0 },
      { id: 'p-head', name: 'Head', shape: 'box', position: [0, 2.48, 0], rotation: [0, 0, 0], scale: [0.72, 0.56, 0.64], color: '#334155', material: 'metallic', emissiveIntensity: 0.2 },
      { id: 'p-visor', name: 'Optic Visor', shape: 'box', position: [0, 2.5, 0.33], rotation: [0, 0, 0], scale: [0.56, 0.16, 0.08], color: '#38bdf8', material: 'neon', emissiveIntensity: 2.1 },
      { id: 'p-ant', name: 'Antenna', shape: 'cone', position: [0, 2.95, 0], rotation: [0, 0, 0], scale: [0.12, 0.42, 0.12], color: '#00f0ff', material: 'neon', emissiveIntensity: 1.7 },
      { id: 'p-arm-l', name: 'Left Arm', shape: 'capsule', position: [-0.82, 1.52, 0], rotation: [0, 0, 12], scale: [0.34, 0.85, 0.34], color: '#2563eb', material: 'metallic', emissiveIntensity: 0.4 },
      { id: 'p-arm-r', name: 'Right Arm', shape: 'capsule', position: [0.82, 1.52, 0], rotation: [0, 0, -12], scale: [0.34, 0.85, 0.34], color: '#2563eb', material: 'metallic', emissiveIntensity: 0.4 },
      { id: 'p-leg-l', name: 'Left Leg', shape: 'cylinder', position: [-0.34, 0.52, 0], rotation: [0, 0, 0], scale: [0.36, 1.05, 0.36], color: '#0f172a', material: 'metallic', emissiveIntensity: 0.2 },
      { id: 'p-leg-r', name: 'Right Leg', shape: 'cylinder', position: [0.34, 0.52, 0], rotation: [0, 0, 0], scale: [0.36, 1.05, 0.36], color: '#0f172a', material: 'metallic', emissiveIntensity: 0.2 }
    ]
  },
  {
    id: 'bp-star-fighter',
    name: 'Nova Starfighter',
    author: 'Template',
    category: 'Aerospace',
    updatedAt: '2026-12-16T00:00:00.000Z',
    parts: [
      { id: 'sf-body', name: 'Fuselage', shape: 'cone', position: [0, 0.85, 0], rotation: [90, 0, 0], scale: [0.85, 2.8, 0.55], color: '#e2e8f0', material: 'metallic', emissiveIntensity: 0.2 },
      { id: 'sf-canopy', name: 'Glass Canopy', shape: 'dome', position: [0, 1.02, 0.15], rotation: [0, 0, 0], scale: [0.46, 0.38, 0.92], color: '#38bdf8', material: 'glass', emissiveIntensity: 0.8 },
      { id: 'sf-wing-l', name: 'Left Wing', shape: 'panel', position: [-1.35, 0.78, -0.3], rotation: [0, 14, -8], scale: [2.0, 0.1, 1.15], color: '#1e293b', material: 'metallic', emissiveIntensity: 0.2 },
      { id: 'sf-wing-r', name: 'Right Wing', shape: 'panel', position: [1.35, 0.78, -0.3], rotation: [0, -14, 8], scale: [2.0, 0.1, 1.15], color: '#1e293b', material: 'metallic', emissiveIntensity: 0.2 },
      { id: 'sf-thr-l', name: 'Left Thruster', shape: 'cylinder', position: [-0.48, 0.8, -1.25], rotation: [90, 0, 0], scale: [0.24, 0.5, 0.24], color: '#00f0ff', material: 'neon', emissiveIntensity: 2.2 },
      { id: 'sf-thr-r', name: 'Right Thruster', shape: 'cylinder', position: [0.48, 0.8, -1.25], rotation: [90, 0, 0], scale: [0.24, 0.5, 0.24], color: '#00f0ff', material: 'neon', emissiveIntensity: 2.2 }
    ]
  },
  {
    id: 'bp-crystal-trophy',
    name: 'STEAM Quantum Trophy',
    author: 'Template',
    category: 'Design',
    updatedAt: '2026-12-16T00:00:00.000Z',
    parts: [
      { id: 'tr-base', name: 'Pedestal', shape: 'hex-prism', position: [0, 0.35, 0], rotation: [0, 0, 0], scale: [1.15, 0.7, 1.15], color: '#0f172a', material: 'metallic', emissiveIntensity: 0.2 },
      { id: 'tr-stem', name: 'Gold Column', shape: 'cylinder', position: [0, 1.15, 0], rotation: [0, 0, 0], scale: [0.28, 1.1, 0.28], color: '#f59e0b', material: 'metallic', emissiveIntensity: 0.5 },
      { id: 'tr-gem', name: 'Core Crystal', shape: 'octahedron', position: [0, 2.2, 0], rotation: [0, 25, 0], scale: [0.75, 1.05, 0.75], color: '#2dd4bf', material: 'neon', emissiveIntensity: 1.9 },
      { id: 'tr-ring', name: 'Orbital Halo', shape: 'torus', position: [0, 2.2, 0], rotation: [55, 25, 0], scale: [1.1, 1.1, 1.1], color: '#facc15', material: 'neon', emissiveIntensity: 1.7 }
    ]
  }
];

export function loadCustom3DModels(): Custom3DModel[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CUSTOM_MODELS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Custom3DModel[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustom3DModel(model: Custom3DModel): Custom3DModel[] {
  const existing = loadCustom3DModels();
  const next = [model, ...existing.filter((m) => m.id !== model.id)].slice(0, 24);
  try {
    localStorage.setItem(CUSTOM_MODELS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function deleteCustom3DModel(id: string): Custom3DModel[] {
  const existing = loadCustom3DModels();
  const next = existing.filter((m) => m.id !== id);
  try {
    localStorage.setItem(CUSTOM_MODELS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
