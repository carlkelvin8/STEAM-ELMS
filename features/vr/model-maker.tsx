'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Box,
  Camera,
  CameraOff,
  Copy,
  Download,
  Eye,
  FlipHorizontal2,
  FolderOpen,
  Glasses,
  Move,
  Plus,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Save,
  Scaling,
  Sparkles,
  Trash2,
  Undo2
} from 'lucide-react';
import {
  buildCustomPartMesh,
  exportCustomModelToGlb
} from '@/features/vr/custom-model-builder';
import {
  deleteCustom3DModel,
  loadCustom3DModels,
  MODEL_BLUEPRINTS,
  MODEL_PART_CATALOG,
  saveCustom3DModel,
  type Custom3DModel,
  type CustomModelPart
} from '@/features/vr/custom-model-types';
import { disposeObject3D } from '@/features/vr/vr-scene-builder';
import type { VrGizmoMode, VrMaterialStyle } from '@/features/vr/vr-types';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import '@/features/vr/vr-studio.css';

function getModelDraftKey(userId?: string | null): string {
  const safeId = userId?.replace(/[^a-zA-Z0-9_-]/g, '');
  return safeId ? `steam-ccw-3d-maker-draft-v1:${safeId}` : 'steam-ccw-3d-maker-draft-v1:guest';
}

const SWATCHES = [
  '#00f0ff',
  '#38bdf8',
  '#2563eb',
  '#818cf8',
  '#a855f7',
  '#ec4899',
  '#f43f5e',
  '#f97316',
  '#facc15',
  '#10b981',
  '#e2e8f0',
  '#1e293b'
];

function cloneModel(m: Custom3DModel): Custom3DModel {
  return JSON.parse(JSON.stringify(m)) as Custom3DModel;
}

function makePartId() {
  return `part-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function ModelMakerStudio({
  onSendToVr
}: {
  onSendToVr?: (model: Custom3DModel) => void;
}) {
  const { session, loading: authLoading } = useSupabaseAuth();
  const activeUserIdRef = useRef<string | null>(session?.user?.id ?? null);
  if (!authLoading) {
    activeUserIdRef.current = session?.user?.id ?? null;
  }

  const [model, setModel] = useState<Custom3DModel>(() => cloneModel(MODEL_BLUEPRINTS[0]));
  const [history, setHistory] = useState<Custom3DModel[]>([]);
  const [savedModels, setSavedModels] = useState<Custom3DModel[]>([]);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(MODEL_BLUEPRINTS[0].parts[0]?.id ?? null);
  const [gizmoMode, setGizmoMode] = useState<VrGizmoMode>('translate');
  const [mirrorX, setMirrorX] = useState(false);
  const [turntable, setTurntable] = useState(false);
  const [leftTab, setLeftTab] = useState<'parts' | 'blueprints' | 'library'>('parts');
  const [easyMode, setEasyMode] = useState(true);
  const [showGuide, setShowGuide] = useState(true);
  const [questDone, setQuestDone] = useState({ added: false, edited: false, shared: false });
  const [arCameraOn, setArCameraOn] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [arError, setArError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [webglLost, setWebglLost] = useState(false);
  const webglLostRef = useRef(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const hydratedRef = useRef(false);
  const lastDraftSigRef = useRef('');
  const pendingDraftFlushRef = useRef(false);
  const latestModelRef = useRef<Custom3DModel>(model);
  latestModelRef.current = model;
  const historyRef = useRef<Custom3DModel[]>(history);
  historyRef.current = history;

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const modelRootRef = useRef<THREE.Group | null>(null);
  const gridRef = useRef<THREE.GridHelper | null>(null);
  const transformControlsRef = useRef<TransformControls | null>(null);
  const gizmoDraggingRef = useRef(false);

  const turntableRef = useRef(turntable);
  const arCameraOnRef = useRef(arCameraOn);
  const selectedPartIdRef = useRef(selectedPartId);
  turntableRef.current = turntable;
  arCameraOnRef.current = arCameraOn;
  selectedPartIdRef.current = selectedPartId;

  const orbitRef = useRef({
    yaw: 0.55,
    pitch: 0.34,
    distance: 6.8,
    target: new THREE.Vector3(0, 1.35, 0)
  });
  const orbitGoalRef = useRef<{
    yaw?: number;
    pitch?: number;
    distance?: number;
    target?: THREE.Vector3;
  } | null>(null);

  const dragRef = useRef({ active: false, moved: false, lastX: 0, lastY: 0 });

  const showToast = useCallback((msg: string) => setToast(msg), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    const userId = session?.user?.id ?? null;
    activeUserIdRef.current = userId;

    // Restore per-user active 3D model draft
    try {
      const rawDraft = localStorage.getItem(getModelDraftKey(userId));
      if (rawDraft) {
        const parsed = JSON.parse(rawDraft) as Custom3DModel;
        if (parsed && typeof parsed.name === 'string' && Array.isArray(parsed.parts) && parsed.parts.length > 0) {
          const restored = cloneModel(parsed);
          lastDraftSigRef.current = JSON.stringify(restored);
          setModel(restored);
          setSelectedPartId(restored.parts[0]?.id ?? null);
          setSaveStatus('saved');
        }
      }
    } catch {
      // ignore corrupted draft
    }
    hydratedRef.current = true;

    const local = loadCustom3DModels();
    setSavedModels(local);
    fetch('/api/lms/3d-models', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { models?: Custom3DModel[] } | null) => {
        if (!active || !data?.models) return;
        const merged = [
          ...data.models,
          ...local.filter((lm) => !data.models!.some((cm) => cm.id === lm.id))
        ];
        setSavedModels(merged);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [authLoading, session?.user?.id]);

  // Auto-save active 3D model draft per user (350ms debounce) + flush on tab exit
  useEffect(() => {
    if (!hydratedRef.current) return;
    const sig = JSON.stringify(model);
    if (!lastDraftSigRef.current) {
      lastDraftSigRef.current = sig;
      return;
    }
    if (sig === lastDraftSigRef.current) return;

    pendingDraftFlushRef.current = true;
    setSaveStatus('saving');
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(getModelDraftKey(activeUserIdRef.current), sig);
      } catch {
        // ignore quota errors
      }
      lastDraftSigRef.current = sig;
      pendingDraftFlushRef.current = false;
      setSaveStatus('saved');
    }, 350);

    return () => window.clearTimeout(timer);
  }, [model]);

  useEffect(() => {
    const flushDraft = () => {
      if (!hydratedRef.current || !pendingDraftFlushRef.current) return;
      pendingDraftFlushRef.current = false;
      try {
        localStorage.setItem(
          getModelDraftKey(activeUserIdRef.current),
          JSON.stringify(latestModelRef.current)
        );
      } catch {
        // ignore
      }
    };
    window.addEventListener('pagehide', flushDraft);
    window.addEventListener('beforeunload', flushDraft);
    return () => {
      flushDraft();
      window.removeEventListener('pagehide', flushDraft);
      window.removeEventListener('beforeunload', flushDraft);
    };
  }, []);

  // Optional live AR camera stream
  useEffect(() => {
    let cancelled = false;

    async function startCam() {
      setArError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setArError('Camera API unavailable — showing transparent AR HUD preview.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: false
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
      } catch {
        setArError('Camera permission denied or no camera detected — showing AR preview mode.');
      }
    }

    if (arCameraOn) {
      void startCam();
    } else if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [arCameraOn, facingMode]);

  const commitModel = useCallback((updater: (prev: Custom3DModel) => Custom3DModel) => {
    const prev = latestModelRef.current;
    const next = { ...updater(prev), updatedAt: new Date().toISOString() };
    setHistory((h) => [...h.slice(-24), cloneModel(prev)]);
    setModel(next);
  }, []);

  const handleUndo = useCallback(() => {
    const currentHistory = historyRef.current;
    if (currentHistory.length === 0) return;
    const previous = currentHistory[currentHistory.length - 1];
    setHistory((h) => h.slice(0, -1));
    setModel(previous);
    showToast('Undid last change');
  }, [showToast]);

  const selectedPart = useMemo(
    () => model.parts.find((p) => p.id === selectedPartId) ?? null,
    [model.parts, selectedPartId]
  );

  const updatePart = useCallback(
    (patch: Partial<CustomModelPart>) => {
      if (!selectedPartId) return;
      setQuestDone((q) => ({ ...q, edited: true }));
      setModel((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        parts: prev.parts.map((p) => (p.id === selectedPartId ? { ...p, ...patch } : p))
      }));
    },
    [selectedPartId]
  );

  const nudgePart = useCallback(
    (dx: number, dy: number, dz: number) => {
      if (!selectedPart) return;
      updatePart({
        position: [
          Number((selectedPart.position[0] + dx).toFixed(2)),
          Number((selectedPart.position[1] + dy).toFixed(2)),
          Number((selectedPart.position[2] + dz).toFixed(2))
        ]
      });
    },
    [selectedPart, updatePart]
  );

  const scalePart = useCallback(
    (mx: number, my: number, mz: number) => {
      if (!selectedPart) return;
      updatePart({
        scale: [
          Number(Math.max(0.1, selectedPart.scale[0] * mx).toFixed(2)),
          Number(Math.max(0.1, selectedPart.scale[1] * my).toFixed(2)),
          Number(Math.max(0.1, selectedPart.scale[2] * mz).toFixed(2))
        ]
      });
    },
    [selectedPart, updatePart]
  );

  const addPart = useCallback(
    (shapeItem: (typeof MODEL_PART_CATALOG)[number]) => {
      const id = makePartId();
      const basePart: CustomModelPart = {
        id,
        name: shapeItem.label.split(' ')[0],
        shape: shapeItem.shape,
        position: [mirrorX ? 0.9 : 0, shapeItem.defaultY, 0],
        rotation: [0, 0, 0],
        scale: [...shapeItem.defaultScale],
        color: shapeItem.defaultColor,
        material: 'standard',
        emissiveIntensity: 0.25
      };

      const partsToAdd: CustomModelPart[] = [basePart];
      if (mirrorX) {
        partsToAdd.push({
          ...basePart,
          id: makePartId(),
          name: `${basePart.name} Mirror`,
          position: [-basePart.position[0], basePart.position[1], basePart.position[2]]
        });
      }

      commitModel((prev) => ({ ...prev, parts: [...prev.parts, ...partsToAdd] }));
      setSelectedPartId(id);
      setQuestDone((q) => ({ ...q, added: true }));
      showToast(mirrorX ? `Added mirrored ${shapeItem.label}` : `Added ${shapeItem.label}`);
    },
    [commitModel, mirrorX, showToast]
  );

  const duplicateSelected = useCallback(() => {
    if (!selectedPart) return;
    const copy: CustomModelPart = {
      ...JSON.parse(JSON.stringify(selectedPart)),
      id: makePartId(),
      name: `${selectedPart.name} Copy`,
      position: [
        Number((selectedPart.position[0] + 0.6).toFixed(2)),
        selectedPart.position[1],
        selectedPart.position[2]
      ]
    };
    commitModel((prev) => ({ ...prev, parts: [...prev.parts, copy] }));
    setSelectedPartId(copy.id);
    showToast(`Duplicated ${selectedPart.name}`);
  }, [commitModel, selectedPart, showToast]);

  const deleteSelected = useCallback(() => {
    if (!selectedPartId) return;
    commitModel((prev) => ({
      ...prev,
      parts: prev.parts.filter((p) => p.id !== selectedPartId)
    }));
    setSelectedPartId(null);
    showToast('Deleted part');
  }, [commitModel, selectedPartId, showToast]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z') {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && k === 'd' && selectedPartIdRef.current) {
        e.preventDefault();
        duplicateSelected();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedPartIdRef.current) {
        e.preventDefault();
        deleteSelected();
      } else if (k === 'w') setGizmoMode('translate');
      else if (k === 'e') setGizmoMode('rotate');
      else if (k === 'r') setGizmoMode('scale');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteSelected, duplicateSelected, handleUndo]);

  // Three.js Model Maker Viewport (with transparent alpha for Live AR Camera!)
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    const camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 120);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    rendererRef.current = renderer;

    // Real PBR Image-Based Lighting (IBL) reflections for glass, metal & studio materials
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    roomEnv.dispose();
    scene.environment = envTarget.texture;
    pmrem.dispose();

    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      webglLostRef.current = true;
      setWebglLost(true);
    };
    const onContextRestored = () => {
      webglLostRef.current = false;
      setWebglLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored, false);

    // Studio 3-point lighting
    const hemi = new THREE.HemisphereLight('#e0f2fe', '#0f172a', 1.1);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#ffffff', 2.0);
    keyLight.position.set(6, 10, 7);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const rimLight = new THREE.PointLight('#06b6d4', 3.0, 24);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    const grid = new THREE.GridHelper(14, 28, '#06b6d4', '#1e293b');
    scene.add(grid);
    gridRef.current = grid;

    const modelRoot = new THREE.Group();
    modelRoot.name = '__custom_model_root__';
    scene.add(modelRoot);
    modelRootRef.current = modelRoot;

    const tc = new TransformControls(camera, renderer.domElement);
    tc.setSize(0.85);
    tc.addEventListener('dragging-changed', (ev) => {
      const dragging = Boolean((ev as { value?: unknown }).value);
      gizmoDraggingRef.current = dragging;
      if (!dragging && tc.object) {
        const mesh = tc.object;
        const pid = mesh.name;
        const pos: [number, number, number] = [
          Number(mesh.position.x.toFixed(2)),
          Number(mesh.position.y.toFixed(2)),
          Number(mesh.position.z.toFixed(2))
        ];
        const rot: [number, number, number] = [
          Math.round(THREE.MathUtils.radToDeg(mesh.rotation.x)),
          Math.round(THREE.MathUtils.radToDeg(mesh.rotation.y)),
          Math.round(THREE.MathUtils.radToDeg(mesh.rotation.z))
        ];
        const scl: [number, number, number] = [
          Number(Math.max(0.05, mesh.scale.x).toFixed(2)),
          Number(Math.max(0.05, mesh.scale.y).toFixed(2)),
          Number(Math.max(0.05, mesh.scale.z).toFixed(2))
        ];
        commitModel((prev) => ({
          ...prev,
          parts: prev.parts.map((p) =>
            p.id === pid ? { ...p, position: pos, rotation: rot, scale: scl } : p
          )
        }));
      }
    });
    scene.add(tc.getHelper());
    transformControlsRef.current = tc;

    const ro = new ResizeObserver(() => {
      if (!host || !rendererRef.current || !cameraRef.current) return;
      const nw = Math.max(1, host.clientWidth);
      const nh = Math.max(1, host.clientHeight);
      cameraRef.current.aspect = nw / nh;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(nw, nh);
    });
    ro.observe(host);

    let last = performance.now();
    const loop = (now: number) => {
      if (webglLostRef.current) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (turntableRef.current && modelRootRef.current && !gizmoDraggingRef.current) {
        modelRootRef.current.rotation.y += dt * 0.75;
      }

      if (gridRef.current) {
        gridRef.current.visible = !arCameraOnRef.current;
      }

      const orb = orbitRef.current;
      const goal = orbitGoalRef.current;
      if (goal) {
        const alpha = 1 - Math.exp(-8.5 * dt);
        let done = true;
        if (goal.yaw !== undefined) {
          const deltaYaw = Math.atan2(Math.sin(goal.yaw - orb.yaw), Math.cos(goal.yaw - orb.yaw));
          orb.yaw += deltaYaw * alpha;
          if (Math.abs(deltaYaw) > 0.005) done = false;
          else orb.yaw = goal.yaw;
        }
        if (goal.pitch !== undefined) {
          orb.pitch += (goal.pitch - orb.pitch) * alpha;
          if (Math.abs(goal.pitch - orb.pitch) > 0.005) done = false;
          else orb.pitch = goal.pitch;
        }
        if (goal.distance !== undefined) {
          orb.distance += (goal.distance - orb.distance) * alpha;
          if (Math.abs(goal.distance - orb.distance) > 0.05) done = false;
          else orb.distance = goal.distance;
        }
        if (goal.target) {
          orb.target.lerp(goal.target, alpha);
          if (orb.target.distanceTo(goal.target) > 0.03) done = false;
          else orb.target.copy(goal.target);
        }
        if (done) orbitGoalRef.current = null;
      }

      const x = orb.target.x + orb.distance * Math.sin(orb.yaw) * Math.cos(orb.pitch);
      const y = orb.target.y + orb.distance * Math.sin(orb.pitch);
      const z = orb.target.z + orb.distance * Math.cos(orb.yaw) * Math.cos(orb.pitch);
      camera.position.set(x, Math.max(0.25, y), z);
      camera.lookAt(orb.target);

      renderer.render(scene, camera);
    };

    renderer.setAnimationLoop(loop);

    return () => {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      tc.dispose();
      envTarget.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }, [commitModel]);

  // Rebuild parts in Three.js whenever model.parts changes
  useEffect(() => {
    const root = modelRootRef.current;
    const tc = transformControlsRef.current;
    if (!root) return;

    tc?.detach();
    while (root.children.length > 0) {
      const c = root.children[0];
      root.remove(c);
      disposeObject3D(c);
    }

    for (const part of model.parts) {
      root.add(buildCustomPartMesh(part));
    }

    if (tc && !arCameraOn && selectedPartIdRef.current) {
      const target = root.getObjectByName(selectedPartIdRef.current);
      if (target) tc.attach(target);
    }
  }, [arCameraOn, model.parts]);

  // Sync TransformControls gizmo mode & selection
  useEffect(() => {
    const tc = transformControlsRef.current;
    const root = modelRootRef.current;
    if (!tc || !root) return;
    tc.setMode(gizmoMode);
    if (!arCameraOn && selectedPartId) {
      const target = root.getObjectByName(selectedPartId);
      if (target) tc.attach(target);
      else tc.detach();
    } else {
      tc.detach();
    }
  }, [arCameraOn, gizmoMode, selectedPartId]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (gizmoDraggingRef.current) return;
    dragRef.current = { active: true, moved: false, lastX: e.clientX, lastY: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || gizmoDraggingRef.current) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    if (Math.abs(dx) + Math.abs(dy) > 3) dragRef.current.moved = true;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    orbitGoalRef.current = null;
    orbitRef.current.yaw -= dx * 0.007;
    orbitRef.current.pitch = THREE.MathUtils.clamp(orbitRef.current.pitch + dy * 0.006, 0.05, 1.48);
  };

  const findPartIdFromObject = (obj: THREE.Object3D | null): string | undefined => {
    let curr: THREE.Object3D | null = obj;
    while (curr) {
      if (typeof curr.userData?.partId === 'string') return curr.userData.partId;
      curr = curr.parent;
    }
    return undefined;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const wasClick = dragRef.current.active && !dragRef.current.moved && !gizmoDraggingRef.current;
    dragRef.current.active = false;
    if (!wasClick || arCameraOn) return;

    const host = canvasHostRef.current;
    const camera = cameraRef.current;
    const root = modelRootRef.current;
    if (!host || !camera || !root) return;

    const rect = host.getBoundingClientRect();
    const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
    const hits = ray.intersectObjects(root.children, true);
    if (hits.length > 0) {
      const pid = findPartIdFromObject(hits[0].object);
      if (pid) setSelectedPartId(pid);
    } else {
      setSelectedPartId(null);
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (arCameraOn) return;
    const host = canvasHostRef.current;
    const camera = cameraRef.current;
    const root = modelRootRef.current;
    if (!host || !camera || !root) return;

    const rect = host.getBoundingClientRect();
    const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
    const hits = ray.intersectObjects(root.children, true);
    if (hits.length === 0) return;

    const pid = findPartIdFromObject(hits[0].object);
    const part = model.parts.find((p) => p.id === pid);
    if (!part) return;
    setSelectedPartId(part.id);
    orbitGoalRef.current = {
      target: new THREE.Vector3(part.position[0], part.position[1], part.position[2]),
      distance: 4.5
    };
    showToast(`Focused on ${part.name}`);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    orbitGoalRef.current = null;
    orbitRef.current.distance = THREE.MathUtils.clamp(
      orbitRef.current.distance + e.deltaY * 0.008,
      2.2,
      20
    );
  };

  const handleSaveModel = (): Custom3DModel => {
    const saved: Custom3DModel = {
      ...cloneModel(latestModelRef.current),
      id: latestModelRef.current.id.startsWith('bp-')
        ? `model-${Date.now().toString(36)}`
        : latestModelRef.current.id,
      updatedAt: new Date().toISOString()
    };
    setModel(saved);
    saveCustom3DModel(saved);
    setSavedModels((prev) => [saved, ...prev.filter((m) => m.id !== saved.id)]);
    showToast(`Saved "${saved.name}" (synced to VR & AR!)`);

    // Cloud-sync to SQLite in the background when signed in
    void fetch('/api/lms/3d-models', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: saved, is_published: true })
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((cloudModel: Custom3DModel | null) => {
        if (!cloudModel?.id) return;
        if (cloudModel.id !== saved.id) {
          deleteCustom3DModel(saved.id);
        }
        saveCustom3DModel(cloudModel);
        // Preserve any newer edits made while the cloud save was in flight
        setModel((prev) =>
          prev.id === saved.id || prev.id === cloudModel.id
            ? { ...prev, id: cloudModel.id, author: cloudModel.author }
            : prev
        );
        setSavedModels((prev) => [
          cloudModel,
          ...prev.filter((m) => m.id !== cloudModel.id && m.id !== saved.id)
        ]);
      })
      .catch(() => undefined);

    return saved;
  };

  const handleDeleteSavedModel = (id: string) => {
    deleteCustom3DModel(id);
    setSavedModels((prev) => prev.filter((m) => m.id !== id));
    void fetch(`/api/lms/3d-models?id=${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(
      () => undefined
    );
    showToast('Deleted saved 3D model');
  };

  const handleSendToVr = () => {
    setQuestDone((q) => ({ ...q, shared: true }));
    const saved = handleSaveModel();
    onSendToVr?.(saved);
  };

  const handleExportGlb = async () => {
    try {
      const blob = await exportCustomModelToGlb(model);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${model.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'custom-model'}.glb`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('Exported industry-standard .GLB 3D model!');
    } catch {
      showToast('Failed to export .GLB file');
    }
  };

  const handleSnapshot = () => {
    const canvas = rendererRef.current?.domElement;
    if (!canvas) return;
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    if (arCameraOn && videoRef.current && videoRef.current.readyState >= 2) {
      ctx.drawImage(videoRef.current, 0, 0, out.width, out.height);
    } else {
      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, out.width, out.height);
    }
    ctx.drawImage(canvas, 0, 0);

    const a = document.createElement('a');
    a.href = out.toDataURL('image/png');
    a.download = `${model.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || '3d-model'}-${arCameraOn ? 'ar' : 'studio'}.png`;
    a.click();
    showToast(arCameraOn ? 'Captured Live AR Snapshot!' : 'Captured 3D Model Snapshot!');
  };

  return (
    <div className="vr-studio">
      {/* Top Bar */}
      <div className="vr-studio__topbar">
        <div className="vr-studio__title-group">
          <span className="vr-studio__badge">
            <Box size={13} /> 3D Model Maker
          </span>
          <input
            type="text"
            className="vr-studio__name-input"
            value={model.name}
            aria-label="Custom 3D Model Name"
            onChange={(e) => setModel((m) => ({ ...m, name: e.target.value }))}
          />
        </div>

        <div className="vr-studio__actions">
          <button
            type="button"
            className={`vr-studio__icon-btn ${easyMode ? 'is-on' : ''}`}
            onClick={() => {
              setEasyMode((v) => !v);
              showToast(easyMode ? 'Switched to Pro Controls' : 'Switched to Easy Mode');
            }}
          >
            {easyMode ? '✨ Easy Mode' : '⚙️ Pro Mode'}
          </button>
          <button
            type="button"
            className={`vr-studio__icon-btn ${mirrorX ? 'is-on' : ''}`}
            onClick={() => setMirrorX((v) => !v)}
            title="Mirror newly added parts across X-axis"
          >
            <FlipHorizontal2 size={14} /> Mirror X
          </button>
          <button
            type="button"
            className={`vr-studio__icon-btn ${turntable ? 'is-on' : ''}`}
            onClick={() => setTurntable((v) => !v)}
          >
            <RefreshCw size={14} /> Spin
          </button>
          <button
            type="button"
            className={`vr-studio__icon-btn ${arCameraOn ? 'is-on' : ''}`}
            onClick={() => {
              setArCameraOn((v) => !v);
              setQuestDone((q) => ({ ...q, shared: true }));
            }}
          >
            {arCameraOn ? <CameraOff size={14} /> : <Camera size={14} />}
            {arCameraOn ? 'Exit Live AR' : 'View in Live AR'}
          </button>
          {arCameraOn && (
            <button
              type="button"
              className="vr-studio__icon-btn"
              onClick={() => setFacingMode((f) => (f === 'environment' ? 'user' : 'environment'))}
            >
              Flip Cam
            </button>
          )}
          <button
            type="button"
            className="vr-studio__icon-btn"
            onClick={handleUndo}
            disabled={history.length === 0}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 size={14} />
          </button>
          <button
            type="button"
            className={`vr-studio__icon-btn ${saveStatus === 'saved' ? 'is-on' : ''}`}
            onClick={handleSaveModel}
          >
            <Save size={14} /> {saveStatus === 'saving' ? 'Saving…' : saveStatus === 'saved' ? 'Saved' : 'Save'}
          </button>
          <button type="button" className="vr-studio__icon-btn" onClick={handleExportGlb}>
            <Download size={14} /> .GLB
          </button>
          <button
            type="button"
            className="vr-studio__icon-btn vr-studio__icon-btn--accent"
            onClick={handleSendToVr}
          >
            <Glasses size={14} /> Send to VR Studio
          </button>
        </div>
      </div>

      {/* Friendly 3-Step Quick Start for 3D Model Maker */}
      {showGuide && !arCameraOn && (
        <div className="vr-studio__mission-bar">
          <div className="vr-studio__mission-steps">
            <strong style={{ color: '#7dd3fc' }}>🎨 Build Your 3D Model:</strong>
            <span className={`vr-studio__mission-pill ${questDone.added ? 'is-done' : ''}`}>
              {questDone.added ? '✅' : '1.'} Pick a shape on the left
            </span>
            <span className={`vr-studio__mission-pill ${questDone.edited ? 'is-done' : ''}`}>
              {questDone.edited ? '✅' : '2.'} Move, resize, or color it
            </span>
            <span className={`vr-studio__mission-pill ${questDone.shared ? 'is-done' : ''}`}>
              {questDone.shared ? '✅' : '3.'} View in Live AR or Send to VR!
            </span>
            {questDone.added && questDone.edited && questDone.shared && (
              <span className="vr-studio__mission-pill is-done">🏆 3D Sculptor Unlocked!</span>
            )}
          </div>
          <button
            type="button"
            className="vr-studio__icon-btn"
            style={{ padding: '0.2rem 0.5rem' }}
            onClick={() => setShowGuide(false)}
          >
            Hide Guide
          </button>
        </div>
      )}

      {/* Main Workspace */}
      <div className={`vr-studio__workspace ${arCameraOn ? 'vr-studio__workspace--immersive' : ''}`}>
        {/* Left Dock */}
        {!arCameraOn && (
          <aside className="vr-studio__dock">
            <div className="vr-studio__dock-tabs">
              <button
                type="button"
                className={`vr-studio__dock-tab ${leftTab === 'parts' ? 'is-active' : ''}`}
                onClick={() => setLeftTab('parts')}
              >
                12 Shapes
              </button>
              <button
                type="button"
                className={`vr-studio__dock-tab ${leftTab === 'blueprints' ? 'is-active' : ''}`}
                onClick={() => setLeftTab('blueprints')}
              >
                Blueprints
              </button>
              <button
                type="button"
                className={`vr-studio__dock-tab ${leftTab === 'library' ? 'is-active' : ''}`}
                onClick={() => setLeftTab('library')}
              >
                My Models
              </button>
            </div>

            <div className="vr-studio__dock-scroll">
              {leftTab === 'parts' && (
                <>
                  <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                    Combine primitives with non-uniform scaling & shaders to sculpt custom VR/AR models.
                  </div>
                  <div className="vr-studio__asset-grid">
                    {MODEL_PART_CATALOG.map((item) => (
                      <button
                        key={item.shape}
                        type="button"
                        className="vr-studio__asset-card"
                        onClick={() => addPart(item)}
                      >
                        <div className="d-flex align-items-center justify-content-between w-100">
                          <span
                            className="vr-studio__asset-dot"
                            style={{ backgroundColor: item.defaultColor, color: item.defaultColor }}
                          />
                          <Plus size={12} style={{ color: '#64748b' }} />
                        </div>
                        <span className="vr-studio__asset-name">{item.label}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {leftTab === 'blueprints' && (
                <div className="d-flex flex-column gap-2">
                  <div className="vr-studio__section-label">Starter 3D Blueprints</div>
                  {MODEL_BLUEPRINTS.map((bp) => (
                    <button
                      key={bp.id}
                      type="button"
                      className="vr-studio__env-card"
                      onClick={() => {
                        setModel(cloneModel(bp));
                        setSelectedPartId(bp.parts[0]?.id ?? null);
                        showToast(`Loaded blueprint: ${bp.name}`);
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700 }}>{bp.name}</div>
                        <div style={{ fontSize: '0.66rem', color: '#94a3b8' }}>
                          {bp.parts.length} parts · {bp.category}
                        </div>
                      </div>
                    </button>
                  ))}
                  <button
                    type="button"
                    className="vr-studio__env-card"
                    onClick={() => {
                      setModel({
                        id: `model-${Date.now().toString(36)}`,
                        name: 'My Custom 3D Model',
                        author: 'Student Creator',
                        category: 'Custom',
                        parts: [],
                        updatedAt: new Date().toISOString()
                      });
                      setSelectedPartId(null);
                      showToast('Started blank 3D canvas');
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700 }}>+ Blank 3D Sculpt Canvas</div>
                      <div style={{ fontSize: '0.66rem', color: '#94a3b8' }}>
                        Build your own 3D model from zero
                      </div>
                    </div>
                  </button>
                </div>
              )}

              {leftTab === 'library' && (
                <div className="d-flex flex-column gap-2">
                  <div className="vr-studio__section-label">Saved Custom Models ({savedModels.length})</div>
                  {savedModels.length === 0 ? (
                    <div style={{ fontSize: '0.73rem', color: '#64748b' }}>
                      Click Save to add your custom 3D model here. All saved models automatically appear in the VR Creator Studio!
                    </div>
                  ) : (
                    savedModels.map((m) => (
                      <div key={m.id} className="vr-studio__hierarchy-item">
                        <button
                          type="button"
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'inherit',
                            textAlign: 'left',
                            flex: 1,
                            cursor: 'pointer'
                          }}
                          onClick={() => {
                            setModel(cloneModel(m));
                            setSelectedPartId(m.parts[0]?.id ?? null);
                            showToast(`Loaded "${m.name}"`);
                          }}
                        >
                          <div className="d-flex align-items-center gap-1 fw-semibold">
                            <FolderOpen size={12} /> {m.name}
                          </div>
                          <div style={{ fontSize: '0.65rem', color: '#94a3b8' }}>
                            {m.parts.length} parts
                          </div>
                        </button>
                        <button
                          type="button"
                          className="vr-studio__icon-btn"
                          style={{ padding: '0.2rem 0.35rem' }}
                          onClick={() => handleDeleteSavedModel(m.id)}
                          title="Delete saved model"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </aside>
        )}

        {/* Center 3D + Live AR Viewport */}
        <div
          className="vr-studio__viewport"
          style={{
            background: arCameraOn
              ? '#020617'
              : 'radial-gradient(circle at 50% 35%, #111c36 0%, #050914 78%)'
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            dragRef.current.active = false;
          }}
          onPointerLeave={() => {
            dragRef.current.active = false;
          }}
          onWheel={handleWheel}
        >
          {arCameraOn && (
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                zIndex: 1
              }}
            />
          )}
          <div
            ref={canvasHostRef}
            className="vr-studio__canvas-host"
            style={{ zIndex: 2 }}
            onDoubleClick={handleDoubleClick}
          />

          {webglLost ? (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 25,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.75rem',
                background: 'rgba(2, 6, 23, 0.88)',
                color: '#f8fafc',
                textAlign: 'center',
                padding: '1.5rem'
              }}
            >
              <strong>3D Sculptor Graphics Paused</strong>
              <span style={{ fontSize: '0.82rem', color: '#94a3b8', maxWidth: 340 }}>
                Your browser paused WebGL graphics. Your 3D model draft is safely auto-saved.
              </span>
              <button
                type="button"
                className="vr-studio__icon-btn vr-studio__icon-btn--accent"
                onClick={() => window.location.reload()}
              >
                <RotateCcw size={14} /> Reload 3D Viewport
              </button>
            </div>
          ) : null}

          {/* Top HUD */}
          <div
            className="vr-studio__hud-top"
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
          >
            <span className="vr-studio__hud-pill">
              <Sparkles size={13} /> {model.parts.length} Parts · {arCameraOn ? 'LIVE AR CAMERA MODE' : '3D CAD SCULPTOR'}
            </span>
            <div className="d-flex gap-2">
              <button
                type="button"
                className="vr-studio__hud-pill"
                style={{ cursor: 'pointer' }}
                onClick={handleSnapshot}
              >
                <Camera size={13} /> Snapshot
              </button>
              <button
                type="button"
                className="vr-studio__hud-pill"
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  orbitGoalRef.current = {
                    yaw: 0,
                    pitch: 1.48,
                    distance: 8.5,
                    target: new THREE.Vector3(0, 0.6, 0)
                  };
                  showToast('Top-Down View');
                }}
                title="Switch to Top-Down View"
              >
                <Eye size={13} /> Top-Down
              </button>
              <button
                type="button"
                className="vr-studio__hud-pill"
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  orbitGoalRef.current = {
                    yaw: 0.55,
                    pitch: 0.34,
                    distance: 6.8,
                    target: new THREE.Vector3(0, 1.35, 0)
                  };
                  if (modelRootRef.current) modelRootRef.current.rotation.set(0, 0, 0);
                }}
              >
                <RotateCcw size={13} /> Reset View
              </button>
            </div>
          </div>

          {!arCameraOn && (
            <div
              className="vr-studio__gizmo-bar"
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className={`vr-studio__gizmo-btn ${gizmoMode === 'translate' ? 'is-active' : ''}`}
                onClick={() => setGizmoMode('translate')}
              >
                <Move size={13} /> Move (W)
              </button>
              <button
                type="button"
                className={`vr-studio__gizmo-btn ${gizmoMode === 'rotate' ? 'is-active' : ''}`}
                onClick={() => setGizmoMode('rotate')}
              >
                <RotateCw size={13} /> Rotate (E)
              </button>
              <button
                type="button"
                className={`vr-studio__gizmo-btn ${gizmoMode === 'scale' ? 'is-active' : ''}`}
                onClick={() => setGizmoMode('scale')}
              >
                <Scaling size={13} /> Stretch (R)
              </button>
            </div>
          )}

          {arError && (
            <div
              className="vr-studio__info-popup"
              style={{ top: '3.6rem', padding: '0.6rem 0.9rem', fontSize: '0.78rem' }}
            >
              {arError}
            </div>
          )}

          {toast && <div className="vr-studio__toast">{toast}</div>}

          <div className="vr-studio__hud-bottom">
            <div className="vr-studio__controls-hint">
              {arCameraOn ? (
                <>
                  <strong>Live AR Mode:</strong> Drag to rotate your custom 3D model · Scroll to zoom · Capture AR Snapshot!
                </>
              ) : (
                <>
                  <strong>W/E/R</strong> 3D Gizmo · <strong>Click Part</strong> Select · <strong>Drag</strong> Orbit ·{' '}
                  <strong>Ctrl+D</strong> Duplicate · <strong>Del</strong> Delete
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right Dock: Part Inspector */}
        {!arCameraOn && (
          <aside className="vr-studio__dock vr-studio__dock--right">
            <div className="vr-studio__dock-scroll">
              {selectedPart ? (
                <>
                  <div className="d-flex align-items-center justify-content-between">
                    <div className="vr-studio__section-label mb-0">Part Inspector</div>
                    <div className="d-flex gap-1">
                      <button
                        type="button"
                        className="vr-studio__icon-btn"
                        style={{ padding: '0.25rem 0.45rem' }}
                        onClick={duplicateSelected}
                        title="Duplicate Part (Ctrl+D)"
                      >
                        <Copy size={12} />
                      </button>
                      <button
                        type="button"
                        className="vr-studio__icon-btn"
                        style={{ padding: '0.25rem 0.45rem', color: '#fda4af' }}
                        onClick={deleteSelected}
                        title="Delete Part (Del)"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  <div className="vr-studio__field">
                    <span className="vr-studio__field-row">Part Name</span>
                    <input
                      type="text"
                      className="vr-studio__input"
                      value={selectedPart.name}
                      onChange={(e) => updatePart({ name: e.target.value })}
                    />
                  </div>

                  {easyMode ? (
                    <>
                      <div className="vr-studio__field">
                        <span className="vr-studio__field-row">Move Part (1-Click)</span>
                        <div className="vr-studio__nudge-grid">
                          <button type="button" className="vr-studio__nudge-btn" onClick={() => nudgePart(0, 0.25, 0)}>
                            ⬆ Up
                          </button>
                          <button type="button" className="vr-studio__nudge-btn" onClick={() => nudgePart(0, 0, -0.25)}>
                            ↑ Back
                          </button>
                          <button type="button" className="vr-studio__nudge-btn" onClick={() => nudgePart(0, -0.25, 0)}>
                            ⬇ Down
                          </button>
                          <button type="button" className="vr-studio__nudge-btn" onClick={() => nudgePart(-0.25, 0, 0)}>
                            ← Left
                          </button>
                          <button type="button" className="vr-studio__nudge-btn" onClick={() => nudgePart(0, 0, 0.25)}>
                            ↓ Front
                          </button>
                          <button type="button" className="vr-studio__nudge-btn" onClick={() => nudgePart(0.25, 0, 0)}>
                            → Right
                          </button>
                        </div>
                      </div>

                      <div className="vr-studio__field">
                        <span className="vr-studio__field-row">Resize Shape</span>
                        <div className="vr-studio__mood-grid">
                          <button type="button" className="vr-studio__nudge-btn" onClick={() => scalePart(1.18, 1.18, 1.18)}>
                            ➕ Bigger
                          </button>
                          <button type="button" className="vr-studio__nudge-btn" onClick={() => scalePart(0.84, 0.84, 0.84)}>
                            ➖ Smaller
                          </button>
                          <button type="button" className="vr-studio__nudge-btn" onClick={() => scalePart(1, 1.25, 1)}>
                            ↕️ Taller
                          </button>
                          <button type="button" className="vr-studio__nudge-btn" onClick={() => scalePart(1.25, 1, 1)}>
                            ↔️ Wider
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="vr-studio__field">
                        <span className="vr-studio__field-row">Position (X / Y / Z)</span>
                        <div className="vr-studio__axis-grid">
                          {(['X', 'Y', 'Z'] as const).map((axis, idx) => (
                            <div key={axis} className="vr-studio__field">
                              <span style={{ fontSize: '0.64rem', color: '#94a3b8' }}>{axis}</span>
                              <input
                                type="number"
                                step={0.1}
                                className="vr-studio__input"
                                value={selectedPart.position[idx]}
                                onChange={(e) => {
                                  const next: [number, number, number] = [...selectedPart.position];
                                  next[idx] = Number(e.target.value) || 0;
                                  updatePart({ position: next });
                                }}
                              />
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="vr-studio__field">
                        <span className="vr-studio__field-row">Non-Uniform Scale (W / H / D)</span>
                        <div className="vr-studio__axis-grid">
                          {(['SX', 'SY', 'SZ'] as const).map((axis, idx) => (
                            <div key={axis} className="vr-studio__field">
                              <span style={{ fontSize: '0.64rem', color: '#94a3b8' }}>{axis}</span>
                              <input
                                type="number"
                                step={0.1}
                                min={0.05}
                                className="vr-studio__input"
                                value={selectedPart.scale[idx]}
                                onChange={(e) => {
                                  const next: [number, number, number] = [...selectedPart.scale];
                                  next[idx] = Math.max(0.05, Number(e.target.value) || 0.1);
                                  updatePart({ scale: next });
                                }}
                              />
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="vr-studio__field">
                        <span className="vr-studio__field-row">Rotation (X / Y / Z °)</span>
                        <div className="vr-studio__axis-grid">
                          {(['RX', 'RY', 'RZ'] as const).map((axis, idx) => (
                            <div key={axis} className="vr-studio__field">
                              <span style={{ fontSize: '0.64rem', color: '#94a3b8' }}>{axis}</span>
                              <input
                                type="number"
                                step={15}
                                className="vr-studio__input"
                                value={selectedPart.rotation[idx]}
                                onChange={(e) => {
                                  const next: [number, number, number] = [...selectedPart.rotation];
                                  next[idx] = Number(e.target.value) || 0;
                                  updatePart({ rotation: next });
                                }}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  <div className="vr-studio__field">
                    <span className="vr-studio__field-row">Color</span>
                    <div className="vr-studio__swatch-row">
                      {SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          className={`vr-studio__swatch ${selectedPart.color.toLowerCase() === hex ? 'is-active' : ''}`}
                          style={{ backgroundColor: hex }}
                          onClick={() => updatePart({ color: hex })}
                        />
                      ))}
                      <input
                        type="color"
                        value={selectedPart.color}
                        onChange={(e) => updatePart({ color: e.target.value })}
                        style={{ width: 24, height: 24, border: 'none', background: 'transparent' }}
                      />
                    </div>
                  </div>

                  <div className="vr-studio__field">
                    <span className="vr-studio__field-row">{easyMode ? 'Look / Style' : 'Material Shader'}</span>
                    <select
                      className="vr-studio__select"
                      value={selectedPart.material}
                      onChange={(e) => updatePart({ material: e.target.value as VrMaterialStyle })}
                    >
                      <option value="standard">{easyMode ? 'Smooth Solid' : 'Standard PBR'}</option>
                      <option value="metallic">{easyMode ? 'Shiny Metal' : 'Metallic Chrome'}</option>
                      <option value="neon">{easyMode ? 'Neon Glow' : 'Neon Emissive'}</option>
                      <option value="hologram">{easyMode ? 'Sci-Fi Hologram' : 'Hologram Wireframe'}</option>
                      <option value="glass">{easyMode ? 'Clear Glass' : 'Frosted Glass'}</option>
                    </select>
                  </div>

                  <div className="vr-studio__field">
                    <div className="vr-studio__field-row">
                      <span>{easyMode ? 'Glow Brightness' : 'Emissive Glow'}</span>
                      <span>{selectedPart.emissiveIntensity.toFixed(1)}</span>
                    </div>
                    <input
                      type="range"
                      className="vr-studio__range"
                      min={0}
                      max={3}
                      step={0.1}
                      value={selectedPart.emissiveIntensity}
                      onChange={(e) => updatePart({ emissiveIntensity: Number(e.target.value) })}
                    />
                  </div>
                </>
              ) : (
                <div
                  style={{
                    padding: '0.85rem',
                    borderRadius: '12px',
                    background: 'rgba(30,41,59,0.4)',
                    border: '1px dashed rgba(148,163,184,0.22)',
                    fontSize: '0.75rem',
                    color: '#94a3b8'
                  }}
                >
                  Click any part in the 3D viewport or add a shape from the left dock to sculpt your custom 3D model.
                </div>
              )}

              <div style={{ borderTop: '1px solid rgba(148,163,184,0.14)', paddingTop: '0.7rem' }}>
                <div className="vr-studio__section-label">Model Parts ({model.parts.length})</div>
                <div className="d-flex flex-column gap-1">
                  {model.parts.map((part) => (
                    <button
                      key={part.id}
                      type="button"
                      className={`vr-studio__hierarchy-item ${selectedPartId === part.id ? 'is-selected' : ''}`}
                      onClick={() => setSelectedPartId(part.id)}
                    >
                      <span className="d-flex align-items-center gap-2 text-truncate">
                        <span
                          className="vr-studio__asset-dot"
                          style={{ backgroundColor: part.color, color: part.color, flexShrink: 0 }}
                        />
                        <span className="text-truncate">{part.name}</span>
                      </span>
                      <span style={{ fontSize: '0.62rem', color: '#64748b', textTransform: 'uppercase' }}>
                        {part.shape}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
