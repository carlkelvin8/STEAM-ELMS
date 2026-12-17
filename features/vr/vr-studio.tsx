'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {
  Camera,
  CheckCircle2,
  Compass,
  Copy,
  Download,
  Eye,
  Film,
  Flame,
  FolderOpen,
  Gamepad2,
  Glasses,
  Globe,
  Grid,
  Layers,
  Lock,
  Maximize2,
  Minimize2,
  Move,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Save,
  Scaling,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  Undo2,
  Unlock,
  Upload,
  Video,
  Volume2,
  VolumeX,
  Wand2,
  Wind,
  X
} from 'lucide-react';
import { vrAudio } from '@/features/vr/vr-audio';
import { renderVrAssetThumbnailsBatch } from '@/features/vr/vr-asset-thumbnails';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import {
  loadCustom3DModels,
  type Custom3DModel
} from '@/features/vr/custom-model-types';
import {
  buildAtmosphereParticles,
  buildEnvironmentGround,
  buildSelectionRing,
  buildShockwaveRing,
  buildSkyDome,
  buildVrObjectGroup,
  disposeObject3D
} from '@/features/vr/vr-scene-builder';
import { generateProceduralVrWorld, VR_WORLD_TEMPLATES } from '@/features/vr/vr-templates';
import {
  VR_ASSET_CATALOG,
  VR_ENVIRONMENTS,
  type VrAnimationMode,
  type VrAssetCatalogItem,
  type VrEnvironmentId,
  type VrGizmoMode,
  type VrInteractionAction,
  type VrMaterialStyle,
  type VrQuizData,
  type VrSceneObject,
  type VrViewMode,
  type VrWeatherMode,
  type VrWorldProject
} from '@/features/vr/vr-types';
import '@/features/vr/vr-studio.css';

function getWorldsStorageKey(userId?: string | null): string {
  const safeId = userId?.replace(/[^a-zA-Z0-9_-]/g, '');
  return safeId ? `steam-ccw-vr-worlds-v1:${safeId}` : 'steam-ccw-vr-worlds-v1:guest';
}

function getActiveDraftKey(userId?: string | null): string {
  const safeId = userId?.replace(/[^a-zA-Z0-9_-]/g, '');
  return safeId ? `steam-ccw-vr-active-draft-v1:${safeId}` : 'steam-ccw-vr-active-draft-v1:guest';
}

const COLOR_SWATCHES = [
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
  '#2dd4bf',
  '#f8fafc'
];

const SYNTH_NOTES: Array<{ label: string; hz: number }> = [
  { label: 'C4 (262 Hz)', hz: 261.63 },
  { label: 'D4 (294 Hz)', hz: 293.66 },
  { label: 'E4 (330 Hz)', hz: 329.63 },
  { label: 'G4 (392 Hz)', hz: 392.0 },
  { label: 'A4 (440 Hz)', hz: 440.0 },
  { label: 'C5 (523 Hz)', hz: 523.25 },
  { label: 'E5 (659 Hz)', hz: 659.25 }
];

function cloneProject(project: VrWorldProject): VrWorldProject {
  return JSON.parse(JSON.stringify(project)) as VrWorldProject;
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

interface ActiveShockwave {
  mesh: THREE.Mesh;
  bornAt: number;
  duration: number;
}

export function VrCreatorStudio({
  incomingCustomModel,
  onConsumedCustomModel,
  initialProject,
  initialViewMode
}: {
  incomingCustomModel?: Custom3DModel | null;
  onConsumedCustomModel?: () => void;
  initialProject?: VrWorldProject | null;
  initialViewMode?: VrViewMode;
} = {}) {
  const { session } = useSupabaseAuth();
  const [project, setProject] = useState<VrWorldProject>(() =>
    cloneProject(initialProject ?? VR_WORLD_TEMPLATES[0])
  );
  const activeUserIdRef = useRef<string | null>(session?.user?.id ?? null);
  if (session?.user?.id) {
    activeUserIdRef.current = session.user.id;
  }
  const [customModels, setCustomModels] = useState<Custom3DModel[]>([]);
  const [history, setHistory] = useState<VrWorldProject[]>([]);
  const [future, setFuture] = useState<VrWorldProject[]>([]);
  const [savedWorlds, setSavedWorlds] = useState<VrWorldProject[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(
    (initialProject ?? VR_WORLD_TEMPLATES[0]).objects[2]?.id ??
      (initialProject ?? VR_WORLD_TEMPLATES[0]).objects[0]?.id ??
      null
  );
  const [viewMode, setViewMode] = useState<VrViewMode>(initialViewMode ?? 'editor');
  const [gizmoMode, setGizmoMode] = useState<VrGizmoMode>('translate');
  const [leftTab, setLeftTab] = useState<'objects' | 'world' | 'saved'>('objects');
  const [easyMode, setEasyMode] = useState(true);
  const [showGuide, setShowGuide] = useState(true);
  const [questDone, setQuestDone] = useState({ added: false, styled: false, played: false });
  const [assetSearch, setAssetSearch] = useState('');
  const [assetThumbnails, setAssetThumbnails] = useState<Record<string, string>>({});
  const [placingAsset, setPlacingAsset] = useState<VrAssetCatalogItem | null>(null);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [flyMode, setFlyMode] = useState(false);
  const [audioOn, setAudioOn] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [webglLost, setWebglLost] = useState(false);
  const webglLostRef = useRef(false);
  const [isDragOverCanvas, setIsDragOverCanvas] = useState(false);
  const [viewportCursor, setViewportCursor] = useState<'grab' | 'grabbing' | 'pointer' | 'crosshair'>('grab');
  const lastHoverCheckRef = useRef(0);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'local'>('idle');
  const hydratedRef = useRef(false);
  const userEditedRef = useRef(false);
  const pendingCloudFlushRef = useRef(false);
  const latestProjectRef = useRef<VrWorldProject>(project);
  latestProjectRef.current = project;
  const historyRef = useRef<VrWorldProject[]>(history);
  historyRef.current = history;
  const futureRef = useRef<VrWorldProject[]>(future);
  futureRef.current = future;
  const lastSyncedSignatureRef = useRef<string>('');
  const handleSaveWorldRef = useRef<(publishAndSubmit?: boolean) => Promise<void>>(async () => {});

  useEffect(() => {
    if (viewMode !== 'editor') return;
    return renderVrAssetThumbnailsBatch(VR_ASSET_CATALOG, customModels, setAssetThumbnails);
  }, [customModels, viewMode]);
  const [stereoIpd, setStereoIpd] = useState(0.064);
  const [xrSupported, setXrSupported] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [activeInfo, setActiveInfo] = useState<{ title: string; body: string } | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<{
    objectId: string;
    title: string;
    quiz: VrQuizData;
    picked: number | null;
  } | null>(null);
  const [solvedQuizzes, setSolvedQuizzes] = useState<string[]>([]);
  const [hoveredPrompt, setHoveredPrompt] = useState<string | null>(null);
  const [hudStats, setHudStats] = useState({ fps: 60, heading: 0, posX: 0, posY: 1.8, posZ: 11.5 });

  const studioRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const glbInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  // Three.js mutable refs
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const composerRef = useRef<EffectComposer | null>(null);
  const bloomPassRef = useRef<UnrealBloomPass | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const stereoCameraRef = useRef<THREE.StereoCamera | null>(null);
  const transformControlsRef = useRef<TransformControls | null>(null);
  const objectsRootRef = useRef<THREE.Group | null>(null);
  const envRootRef = useRef<THREE.Group | null>(null);
  const fxRootRef = useRef<THREE.Group | null>(null);
  const selectionRingRef = useRef<THREE.Mesh | null>(null);
  const particlesRef = useRef<THREE.Points | null>(null);
  const shockwavesRef = useRef<ActiveShockwave[]>([]);
  const gizmoDraggingRef = useRef(false);

  // Live state mirrors for the 60fps loop
  const projectRef = useRef(project);
  const viewModeRef = useRef(viewMode);
  const selectedIdRef = useRef(selectedId);
  const placingAssetRef = useRef(placingAsset);
  const snapRef = useRef(snapToGrid);
  const flyModeRef = useRef(flyMode);
  const stereoIpdRef = useRef(stereoIpd);
  const audioOnRef = useRef(audioOn);

  projectRef.current = project;
  viewModeRef.current = viewMode;
  selectedIdRef.current = selectedId;
  placingAssetRef.current = placingAsset;
  snapRef.current = snapToGrid;
  flyModeRef.current = flyMode;
  stereoIpdRef.current = stereoIpd;
  audioOnRef.current = audioOn;

  const orbitRef = useRef({
    yaw: 0.42,
    pitch: 0.36,
    distance: 16.5,
    target: new THREE.Vector3(0, 1.8, 0)
  });
  const orbitGoalRef = useRef<{
    yaw?: number;
    pitch?: number;
    distance?: number;
    target?: THREE.Vector3;
  } | null>(null);

  const fpRef = useRef({
    pos: new THREE.Vector3(0, 1.75, 11.8),
    yaw: 0,
    pitch: 0,
    velY: 0,
    onGround: true
  });

  const keysRef = useRef<Record<string, boolean>>({});
  const dragRef = useRef({
    active: false,
    button: 0,
    moved: false,
    lastX: 0,
    lastY: 0
  });
  const burstTimersRef = useRef<Record<string, number>>({});

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const spawnShockwave = useCallback((pos: [number, number, number], color: string) => {
    const fxRoot = fxRootRef.current;
    if (!fxRoot) return;
    const mesh = buildShockwaveRing(color);
    mesh.position.set(pos[0], Math.max(0.15, pos[1] * 0.4), pos[2]);
    fxRoot.add(mesh);
    shockwavesRef.current.push({
      mesh,
      bornAt: performance.now(),
      duration: 720
    });
  }, []);

  // Load saved worlds (cloud + per-user local), restore active draft/latest world, custom 3D models & detect WebXR
  useEffect(() => {
    let active = true;
    const localModels = loadCustom3DModels();
    setCustomModels(localModels);

    const hydrateLocalForUser = (userId: string | null): { localWorlds: VrWorldProject[]; restoredDraft: VrWorldProject | null } => {
      activeUserIdRef.current = userId;
      let localWorlds: VrWorldProject[] = [];
      try {
        const raw = localStorage.getItem(getWorldsStorageKey(userId));
        if (raw) {
          const parsed = JSON.parse(raw) as VrWorldProject[];
          if (Array.isArray(parsed)) {
            localWorlds = parsed;
            if (active) setSavedWorlds(parsed);
          }
        }
      } catch {
        // ignore
      }

      let restoredDraft: VrWorldProject | null = null;
      if (!initialProject && !userEditedRef.current) {
        try {
          const draftRaw = localStorage.getItem(getActiveDraftKey(userId));
          if (draftRaw) {
            const parsedDraft = JSON.parse(draftRaw) as VrWorldProject;
            if (parsedDraft && typeof parsedDraft.name === 'string' && Array.isArray(parsedDraft.objects)) {
              restoredDraft = cloneProject(parsedDraft);
              lastSyncedSignatureRef.current = JSON.stringify(restoredDraft);
              if (active) {
                setProject(restoredDraft);
                setSelectedId(restoredDraft.objects[0]?.id ?? null);
                setSaveStatus('saved');
              }
            }
          }
        } catch {
          // ignore corrupted draft
        }
      }
      return { localWorlds, restoredDraft };
    };

    let initialLocalWorlds: VrWorldProject[] = [];
    let initialRestoredDraft: VrWorldProject | null = null;
    if (session?.user?.id) {
      const hydrated = hydrateLocalForUser(session.user.id);
      initialLocalWorlds = hydrated.localWorlds;
      initialRestoredDraft = hydrated.restoredDraft;
      hydratedRef.current = true;
    }

    // Hydrate from SQLite cloud APIs when logged in (also resolves exact userId on cold reload)
    fetch('/api/lms/vr-worlds?scope=mine', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { userId?: string; worlds?: Array<{ project: VrWorldProject | null }> } | null) => {
        if (!active) return;
        const resolvedUserId = data?.userId ?? session?.user?.id ?? null;
        let localWorlds = initialLocalWorlds;
        let restoredDraft = initialRestoredDraft;
        if (!hydratedRef.current || activeUserIdRef.current !== resolvedUserId) {
          const hydrated = hydrateLocalForUser(resolvedUserId);
          localWorlds = hydrated.localWorlds;
          restoredDraft = hydrated.restoredDraft;
          hydratedRef.current = true;
        }

        if (!data?.worlds) return;
        const cloudWorlds = data.worlds
          .map((w) => w.project)
          .filter((p): p is VrWorldProject => Boolean(p));
        const merged = [
          ...cloudWorlds,
          ...localWorlds.filter((lw) => !cloudWorlds.some((cw) => cw.id === lw.id))
        ];
        setSavedWorlds(merged);

        // If no local draft was restored and user hasn't started editing, open their latest cloud-saved world
        if (!initialProject && !userEditedRef.current && cloudWorlds.length > 0) {
          const latestCloud = cloudWorlds[0];
          const shouldLoadCloud =
            !restoredDraft ||
            (restoredDraft.id === latestCloud.id &&
              new Date(latestCloud.updatedAt).getTime() > new Date(restoredDraft.updatedAt).getTime());
          if (shouldLoadCloud) {
            const copy = cloneProject(latestCloud);
            lastSyncedSignatureRef.current = JSON.stringify(copy);
            setProject(copy);
            setSelectedId(copy.objects[0]?.id ?? null);
            setSaveStatus('saved');
            try {
              localStorage.setItem(getActiveDraftKey(resolvedUserId), JSON.stringify(copy));
            } catch {
              // ignore
            }
          }
        }
      })
      .catch(() => {
        if (active && !hydratedRef.current) {
          hydrateLocalForUser(session?.user?.id ?? null);
          hydratedRef.current = true;
        }
      });

    fetch('/api/lms/3d-models', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { models?: Custom3DModel[] } | null) => {
        if (!active || !data?.models) return;
        const merged = [
          ...data.models,
          ...localModels.filter((lm) => !data.models!.some((cm) => cm.id === lm.id))
        ];
        setCustomModels(merged);
      })
      .catch(() => undefined);

    const nav = navigator as Navigator & {
      xr?: { isSessionSupported?: (mode: string) => Promise<boolean> };
    };
    if (nav.xr?.isSessionSupported) {
      nav.xr
        .isSessionSupported('immersive-vr')
        .then((ok) => {
          if (active) setXrSupported(Boolean(ok));
        })
        .catch(() => {
          if (active) setXrSupported(false);
        });
    }
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.id]);

  // Auto-save active project edits to localStorage immediately (350ms) and cloud SQLite (1.5s)
  useEffect(() => {
    if (!hydratedRef.current) return;
    const signature = JSON.stringify(project);
    if (!lastSyncedSignatureRef.current) {
      lastSyncedSignatureRef.current = signature;
      return;
    }
    if (signature === lastSyncedSignatureRef.current) return;

    userEditedRef.current = true;
    pendingCloudFlushRef.current = true;
    setSaveStatus('saving');

    const localTimer = window.setTimeout(() => {
      const stamped: VrWorldProject = { ...project, updatedAt: new Date().toISOString() };
      try {
        localStorage.setItem(getActiveDraftKey(activeUserIdRef.current), JSON.stringify(stamped));
      } catch {
        // ignore quota errors
      }
    }, 350);

    const cloudTimer = window.setTimeout(async () => {
      const snapshot: VrWorldProject = { ...project, updatedAt: new Date().toISOString() };
      try {
        const res = await fetch('/api/lms/vr-worlds', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: snapshot.id.startsWith('tpl-') ? undefined : snapshot.id,
            project: snapshot
          })
        });
        if (res.ok) {
          const saved = (await res.json()) as { id: string; project?: VrWorldProject };
          const currentSig = JSON.stringify(latestProjectRef.current);
          const editedInFlight = currentSig !== signature;
          if (saved.project) {
            const persisted = saved.project;
            // Preserve any newer edits while adopting the assigned cloud ID
            setProject((prev) => {
              const next =
                prev.id === snapshot.id
                  ? { ...prev, id: persisted.id, updatedAt: editedInFlight ? prev.updatedAt : persisted.updatedAt }
                  : prev;
              if (!editedInFlight) {
                lastSyncedSignatureRef.current = JSON.stringify(next);
              }
              try {
                localStorage.setItem(getActiveDraftKey(activeUserIdRef.current), JSON.stringify(next));
              } catch {
                // ignore
              }
              return next;
            });
            setSavedWorlds((prev) => {
              const nextList = [
                persisted,
                ...prev.filter((w) => w.id !== persisted.id && w.id !== snapshot.id)
              ].slice(0, 14);
              try {
                localStorage.setItem(getWorldsStorageKey(activeUserIdRef.current), JSON.stringify(nextList));
              } catch {
                // ignore
              }
              return nextList;
            });
          } else if (!editedInFlight) {
            lastSyncedSignatureRef.current = signature;
          }
          if (!editedInFlight) {
            pendingCloudFlushRef.current = false;
            setSaveStatus('saved');
          }
          return;
        }
      } catch {
        // fallback to local status
      }
      pendingCloudFlushRef.current = false;
      lastSyncedSignatureRef.current = signature;
      setSaveStatus('local');
    }, 1500);

    return () => {
      window.clearTimeout(localTimer);
      window.clearTimeout(cloudTimer);
    };
  }, [project]);

  // Flush any pending unsaved edits immediately if the student closes the tab or navigates away
  useEffect(() => {
    const flushPending = () => {
      if (!hydratedRef.current || !pendingCloudFlushRef.current) return;
      pendingCloudFlushRef.current = false;
      const snapshot: VrWorldProject = {
        ...latestProjectRef.current,
        updatedAt: new Date().toISOString()
      };
      try {
        localStorage.setItem(getActiveDraftKey(activeUserIdRef.current), JSON.stringify(snapshot));
      } catch {
        // ignore quota errors
      }
      try {
        void fetch('/api/lms/vr-worlds', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify({
            id: snapshot.id.startsWith('tpl-') ? undefined : snapshot.id,
            project: snapshot
          })
        });
      } catch {
        // ignore
      }
    };

    window.addEventListener('pagehide', flushPending);
    window.addEventListener('beforeunload', flushPending);
    return () => {
      flushPending();
      window.removeEventListener('pagehide', flushPending);
      window.removeEventListener('beforeunload', flushPending);
    };
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Ambient spatial audio
  useEffect(() => {
    const preset = VR_ENVIRONMENTS[project.environment] ?? VR_ENVIRONMENTS['cyber-neon'];
    if (audioOn) {
      vrAudio.startAmbient(preset.audioBaseHz);
    } else {
      vrAudio.stopAmbient();
    }
    return () => {
      vrAudio.stopAmbient();
    };
  }, [audioOn, project.environment]);

  const commitProject = useCallback((updater: (prev: VrWorldProject) => VrWorldProject) => {
    const prev = latestProjectRef.current;
    const next = { ...updater(prev), updatedAt: new Date().toISOString() };
    setHistory((h) => [...h.slice(-24), cloneProject(prev)]);
    setFuture([]);
    setProject(next);
  }, []);

  const handleUndo = useCallback(() => {
    const currentHistory = historyRef.current;
    if (currentHistory.length === 0) return;
    const previous = currentHistory[currentHistory.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [cloneProject(projectRef.current), ...f.slice(0, 24)]);
    setProject(previous);
    showToast('Undid last change');
  }, [showToast]);

  const handleRedo = useCallback(() => {
    const currentFuture = futureRef.current;
    if (currentFuture.length === 0) return;
    const next = currentFuture[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h.slice(-24), cloneProject(projectRef.current)]);
    setProject(next);
    showToast('Redid change');
  }, [showToast]);

  const spawnCustomModel = useCallback(
    (model: Custom3DModel, dropPos?: [number, number, number]) => {
      const id = makeId('custom');
      const angle = Math.random() * Math.PI * 2;
      const pos: [number, number, number] = dropPos
        ? [dropPos[0], 0.2, dropPos[2]]
        : [
            Math.round(Math.cos(angle) * 3.6 * 2) / 2,
            0.2,
            Math.round(Math.sin(angle) * 3.6 * 2) / 2
          ];
      const newObj: VrSceneObject = {
        id,
        name: model.name,
        kind: 'custom-model',
        position: pos,
        rotation: [0, 0, 0],
        scale: 1,
        color: model.parts[0]?.color || '#00f0ff',
        material: 'standard',
        emissiveIntensity: 0.6,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'info',
        infoTitle: model.name,
        infoBody: `Custom 3D model created with ${model.parts.length} sculpted parts in 3D Model Maker.`,
        customParts: JSON.parse(JSON.stringify(model.parts))
      };
      commitProject((prev) => ({
        ...prev,
        objects: [...prev.objects, newObj]
      }));
      setSelectedId(id);
      setQuestDone((q) => ({ ...q, added: true }));
      spawnShockwave(pos, newObj.color);
      if (audioOnRef.current) vrAudio.playChime('place');
      showToast(`Spawned custom 3D model: ${model.name}`);
    },
    [commitProject, showToast, spawnShockwave]
  );

  // Auto-spawn a model sent directly from the 3D Model Maker tab
  useEffect(() => {
    if (!incomingCustomModel) return;
    userEditedRef.current = true;
    const local = loadCustom3DModels();
    setCustomModels((prev) => [
      incomingCustomModel,
      ...prev.filter((m) => m.id !== incomingCustomModel.id),
      ...local.filter((lm) => lm.id !== incomingCustomModel.id && !prev.some((pm) => pm.id === lm.id))
    ]);
    spawnCustomModel(incomingCustomModel);
    onConsumedCustomModel?.();
  }, [incomingCustomModel, onConsumedCustomModel, spawnCustomModel]);

  const spawnAsset = useCallback(
    (asset: VrAssetCatalogItem, pos?: [number, number, number]) => {
      const id = makeId('obj');
      const offsetAngle = Math.random() * Math.PI * 2;
      const fallbackPos: [number, number, number] = [
        Math.round(Math.cos(offsetAngle) * 3.8 * 2) / 2,
        asset.defaultY,
        Math.round(Math.sin(offsetAngle) * 3.8 * 2) / 2
      ];
      const spawnPos = pos ?? fallbackPos;

      const newObj: VrSceneObject = {
        id,
        name: asset.label,
        kind: asset.kind,
        position: spawnPos,
        rotation: [0, 0, 0],
        scale: 1,
        color: asset.defaultColor,
        material: asset.defaultMaterial,
        emissiveIntensity: asset.defaultMaterial === 'neon' || asset.defaultMaterial === 'hologram' ? 1.6 : 0.45,
        castLight: asset.defaultMaterial === 'neon',
        animation: asset.defaultAnimation,
        animationSpeed: 1,
        interaction:
          asset.kind === 'torus-portal'
            ? 'teleport'
            : asset.kind === 'info-monolith'
              ? 'info'
              : 'burst',
        infoTitle: asset.label,
        infoBody: asset.description,
        bannerText: asset.kind === 'text-banner' ? 'MY VR WORLD' : undefined,
        synthNoteHz: 440
      };

      commitProject((prev) => ({
        ...prev,
        objects: [...prev.objects, newObj]
      }));
      setSelectedId(id);
      setQuestDone((q) => ({ ...q, added: true }));
      spawnShockwave(spawnPos, asset.defaultColor);
      if (audioOnRef.current) vrAudio.playChime('place');
      showToast(`Spawned ${asset.label}`);
    },
    [commitProject, showToast, spawnShockwave]
  );

  const selectedObject = useMemo(
    () => project.objects.find((o) => o.id === selectedId) ?? null,
    [project.objects, selectedId]
  );

  const totalQuizzes = useMemo(
    () => project.objects.filter((o) => o.interaction === 'quiz' && o.quiz).length,
    [project.objects]
  );

  const updateSelected = useCallback(
    (patch: Partial<VrSceneObject>) => {
      if (!selectedId) return;
      const current = latestProjectRef.current.objects.find((o) => o.id === selectedId);
      const isUnlocking = patch.locked === false;
      const isTransformEdit =
        patch.position !== undefined || patch.rotation !== undefined || patch.scale !== undefined;
      if (current?.locked && isTransformEdit && !isUnlocking) {
        return;
      }
      if (patch.color || patch.material) {
        setQuestDone((q) => ({ ...q, styled: true }));
      }
      setProject((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        objects: prev.objects.map((o) => (o.id === selectedId ? { ...o, ...patch } : o))
      }));
    },
    [selectedId]
  );

  const nudgeSelected = useCallback(
    (dx: number, dy: number, dz: number) => {
      if (!selectedObject) return;
      if (selectedObject.locked) {
        showToast(`"${selectedObject.name}" is locked.`);
        return;
      }
      updateSelected({
        position: [
          Number((selectedObject.position[0] + dx).toFixed(2)),
          Number(Math.max(0, selectedObject.position[1] + dy).toFixed(2)),
          Number((selectedObject.position[2] + dz).toFixed(2))
        ]
      });
    },
    [selectedObject, showToast, updateSelected]
  );

  const applyQuickMood = (mood: 'day' | 'sunset' | 'night' | 'volcano') => {
    if (mood === 'day') {
      switchEnvironment('holo-lab');
      setProject((p) => ({
        ...p,
        lighting: { ...p.lighting, sunElevation: 65, bloomGlow: true, bloomStrength: 0.45, weather: 'clear' }
      }));
    } else if (mood === 'sunset') {
      switchEnvironment('cyber-temple');
      setProject((p) => ({
        ...p,
        lighting: { ...p.lighting, sunElevation: 18, bloomGlow: true, bloomStrength: 0.75, weather: 'clear' }
      }));
    } else if (mood === 'night') {
      switchEnvironment('cyber-neon');
      setProject((p) => ({
        ...p,
        lighting: { ...p.lighting, sunElevation: 45, bloomGlow: true, bloomStrength: 0.9, weather: 'neon-rain' }
      }));
    } else {
      switchEnvironment('volcanic-forge');
      setProject((p) => ({
        ...p,
        lighting: { ...p.lighting, sunElevation: 24, bloomGlow: true, bloomStrength: 1.0, weather: 'embers' }
      }));
    }
  };

  const duplicateSelected = useCallback(() => {
    if (!selectedObject) return;
    const copy: VrSceneObject = {
      ...cloneProject({ ...project, objects: [selectedObject] }).objects[0],
      id: makeId('obj'),
      name: `${selectedObject.name} Copy`,
      position: [
        Number((selectedObject.position[0] + 1.5).toFixed(2)),
        selectedObject.position[1],
        Number((selectedObject.position[2] + 1.5).toFixed(2))
      ]
    };
    commitProject((prev) => ({ ...prev, objects: [...prev.objects, copy] }));
    setSelectedId(copy.id);
    showToast(`Duplicated ${selectedObject.name}`);
  }, [commitProject, project, selectedObject, showToast]);

  const deleteSelected = useCallback(() => {
    if (!selectedId) return;
    if (selectedObject?.locked) {
      showToast(`"${selectedObject.name}" is locked — unlock it first to delete.`);
      return;
    }
    const targetName = selectedObject?.name ?? 'object';
    commitProject((prev) => ({
      ...prev,
      objects: prev.objects.filter((o) => o.id !== selectedId)
    }));
    setSelectedId(null);
    showToast(`Removed ${targetName}`);
  }, [commitProject, selectedId, selectedObject?.locked, selectedObject?.name, showToast]);

  const dropSelectedToGround = useCallback(() => {
    if (!selectedObject || selectedObject.locked) {
      if (selectedObject?.locked) showToast(`"${selectedObject.name}" is locked.`);
      return;
    }
    const mesh = objectsRootRef.current?.getObjectByName(selectedObject.id);
    let nextY = 0;
    if (mesh) {
      mesh.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(mesh);
      if (!box.isEmpty()) {
        nextY = Number((selectedObject.position[1] - box.min.y).toFixed(2));
      }
    }
    const nextPos: [number, number, number] = [
      selectedObject.position[0],
      Math.max(0, nextY),
      selectedObject.position[2]
    ];
    commitProject((prev) => ({
      ...prev,
      objects: prev.objects.map((o) => (o.id === selectedObject.id ? { ...o, position: nextPos } : o))
    }));
    showToast(`Grounded ${selectedObject.name}`);
  }, [commitProject, selectedObject, showToast]);

  const focusSelected = useCallback(() => {
    if (!selectedObject) return;
    orbitGoalRef.current = {
      target: new THREE.Vector3(
        selectedObject.position[0],
        selectedObject.position[1],
        selectedObject.position[2]
      ),
      distance: Math.max(6, selectedObject.scale * 5.2)
    };
  }, [selectedObject]);

  // Keyboard shortcuts + WASD/Fly movement
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === 's') {
        e.preventDefault();
        void handleSaveWorldRef.current(false);
        return;
      }

      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (
        (viewModeRef.current === 'walkthrough' || viewModeRef.current === 'vr-stereo') &&
        (key === ' ' || key === 'arrowup' || key === 'arrowdown' || key === 'arrowleft' || key === 'arrowright')
      ) {
        e.preventDefault();
      }

      keysRef.current[key] = true;

      if (e.key === 'Escape') {
        if (placingAssetRef.current) setPlacingAsset(null);
        else if (activeQuiz || activeInfo) {
          setActiveQuiz(null);
          setActiveInfo(null);
        } else if (viewModeRef.current !== 'editor') {
          setViewMode('editor');
        }
      }

      if (viewModeRef.current === 'editor') {
        if ((e.ctrlKey || e.metaKey) && key === 'z') {
          e.preventDefault();
          handleUndo();
        } else if ((e.ctrlKey || e.metaKey) && key === 'y') {
          e.preventDefault();
          handleRedo();
        } else if ((e.ctrlKey || e.metaKey) && key === 'd' && selectedIdRef.current) {
          e.preventDefault();
          duplicateSelected();
        } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIdRef.current) {
          e.preventDefault();
          deleteSelected();
        } else if (key === 'w') {
          setGizmoMode('translate');
        } else if (key === 'e') {
          setGizmoMode('rotate');
        } else if (key === 'r') {
          setGizmoMode('scale');
        } else if (key === 'f') {
          focusSelected();
        }
      } else if (key === 'g') {
        setFlyMode((prev) => {
          const next = !prev;
          showToast(next ? 'Jetpack Fly Mode ON (Space=Up, Q=Down)' : 'Gravity Walk Mode ON');
          return next;
        });
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };

    const onBlur = () => {
      keysRef.current = {};
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [activeInfo, activeQuiz, deleteSelected, duplicateSelected, focusSelected, handleRedo, handleUndo, showToast]);

  // Mobile gyroscope head-tracking in VR modes
  useEffect(() => {
    if (viewMode === 'editor' || viewMode === 'cinematic') return;
    let lastAlpha: number | null = null;
    let lastBeta: number | null = null;

    const onOrientation = (ev: DeviceOrientationEvent) => {
      if (ev.alpha === null || ev.beta === null) return;
      if (lastAlpha !== null && lastBeta !== null) {
        let dAlpha = ev.alpha - lastAlpha;
        if (dAlpha > 180) dAlpha -= 360;
        if (dAlpha < -180) dAlpha += 360;
        const dBeta = ev.beta - lastBeta;
        fpRef.current.yaw += THREE.MathUtils.degToRad(dAlpha) * 0.7;
        fpRef.current.pitch = THREE.MathUtils.clamp(
          fpRef.current.pitch + THREE.MathUtils.degToRad(dBeta) * 0.5,
          -1.15,
          1.15
        );
      }
      lastAlpha = ev.alpha;
      lastBeta = ev.beta;
    };

    window.addEventListener('deviceorientation', onOrientation);
    return () => window.removeEventListener('deviceorientation', onOrientation);
  }, [viewMode]);

  // Initialize Three.js WebGL + EffectComposer (UnrealBloom) + TransformControls Gizmo + Main Loop
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);

    const camera = new THREE.PerspectiveCamera(70, width / height, 0.1, 280);
    cameraRef.current = camera;

    const stereoCam = new THREE.StereoCamera();
    stereoCam.aspect = 0.5;
    stereoCam.eyeSep = stereoIpdRef.current;
    stereoCameraRef.current = stereoCam;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.xr.enabled = true;
    rendererRef.current = renderer;

    // Real PBR Image-Based Lighting (IBL) so glass, steel, concrete, brick & timber look photorealistic
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const iblTarget = pmrem.fromScene(roomEnv, 0.04);
    roomEnv.dispose();
    scene.environment = iblTarget.texture;
    pmrem.dispose();

    // Post-processing UnrealBloom pipeline
    const composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      projectRef.current.lighting.bloomStrength,
      projectRef.current.lighting.bloomRadius,
      0.55
    );
    const outputPass = new OutputPass();
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);
    composerRef.current = composer;
    bloomPassRef.current = bloomPass;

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

    const envRoot = new THREE.Group();
    envRoot.name = '__env__';
    scene.add(envRoot);
    envRootRef.current = envRoot;

    const objectsRoot = new THREE.Group();
    objectsRoot.name = '__objects__';
    scene.add(objectsRoot);
    objectsRootRef.current = objectsRoot;

    const fxRoot = new THREE.Group();
    fxRoot.name = '__fx__';
    scene.add(fxRoot);
    fxRootRef.current = fxRoot;

    const selRing = buildSelectionRing();
    scene.add(selRing);
    selectionRingRef.current = selRing;

    // Interactive 3D TransformControls Gizmo
    const transformControls = new TransformControls(camera, renderer.domElement);
    transformControls.setSize(0.85);
    transformControls.addEventListener('dragging-changed', (ev) => {
      const isDragging = Boolean((ev as { value?: unknown }).value);
      gizmoDraggingRef.current = isDragging;
      if (!isDragging && transformControls.object) {
        const obj3d = transformControls.object;
        const id = obj3d.name;
        const mode = transformControls.getMode();
        const existingObj = latestProjectRef.current.objects.find((o) => o.id === id);
        if (!existingObj || existingObj.locked) return;

        const patch: Partial<VrSceneObject> = {};
        if (mode === 'translate') {
          patch.position = [
            Number(obj3d.position.x.toFixed(2)),
            Number(obj3d.position.y.toFixed(2)),
            Number(obj3d.position.z.toFixed(2))
          ];
        } else if (mode === 'rotate') {
          patch.rotation = [
            Math.round(THREE.MathUtils.radToDeg(obj3d.rotation.x)),
            Math.round(THREE.MathUtils.radToDeg(obj3d.rotation.y)),
            Math.round(THREE.MathUtils.radToDeg(obj3d.rotation.z))
          ];
        } else if (mode === 'scale') {
          // Pick whichever axis moved furthest from the object's original scale so Y/Z handles work too
          const orig = existingObj.scale || 1;
          const candidates = [obj3d.scale.x, obj3d.scale.y, obj3d.scale.z];
          const chosen = candidates.reduce(
            (best, cur) => (Math.abs(cur - orig) > Math.abs(best - orig) ? cur : best),
            obj3d.scale.x
          );
          patch.scale = Number(Math.max(0.2, Math.min(5, chosen)).toFixed(2));
        }

        commitProject((prev) => ({
          ...prev,
          objects: prev.objects.map((o) => (o.id === id ? { ...o, ...patch } : o))
        }));
      }
    });
    const gizmoHelper = transformControls.getHelper();
    scene.add(gizmoHelper);
    transformControlsRef.current = transformControls;

    const resizeObserver = new ResizeObserver(() => {
      if (!host || !rendererRef.current || !cameraRef.current) return;
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
      composerRef.current?.setSize(w, h);
    });
    resizeObserver.observe(host);

    let lastTime = performance.now();
    let fpsFrames = 0;
    let lastFpsCheck = performance.now();
    const gazeRaycaster = new THREE.Raycaster();

    const animate = (now: number) => {
      if (webglLostRef.current) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const elapsed = now * 0.001;

      fpsFrames += 1;
      if (now - lastFpsCheck >= 450) {
        const fps = Math.round((fpsFrames * 1000) / (now - lastFpsCheck));
        const mode = viewModeRef.current;
        const yawDeg =
          mode === 'editor' || mode === 'cinematic'
            ? Math.round(((orbitRef.current.yaw * 180) / Math.PI + 360) % 360)
            : Math.round((((-fpRef.current.yaw * 180) / Math.PI) % 360 + 360) % 360);
        setHudStats({
          fps,
          heading: yawDeg,
          posX: Math.round(fpRef.current.pos.x * 10) / 10,
          posY: Math.round(fpRef.current.pos.y * 10) / 10,
          posZ: Math.round(fpRef.current.pos.z * 10) / 10
        });

        // Gaze hover detection in First-Person / Stereo VR
        if ((mode === 'walkthrough' || mode === 'vr-stereo') && objectsRootRef.current) {
          gazeRaycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
          const gHits = gazeRaycaster.intersectObjects(objectsRootRef.current.children, true);
          if (gHits.length > 0 && gHits[0].distance < 22) {
            let n: THREE.Object3D | null = gHits[0].object;
            while (n && !n.userData?.vrObjectId) n = n.parent;
            const hid = n?.userData?.vrObjectId as string | undefined;
            const found = projectRef.current.objects.find((o) => o.id === hid);
            if (found && found.interaction !== 'none') {
              const verb =
                found.interaction === 'quiz'
                  ? 'Start Quiz'
                  : found.interaction === 'teleport'
                    ? 'Warp'
                    : found.interaction === 'synth-pad'
                      ? 'Play Note'
                      : 'Interact';
              setHoveredPrompt(`Click to ${verb}: ${found.name}`);
            } else {
              setHoveredPrompt(null);
            }
          } else {
            setHoveredPrompt(null);
          }
        } else {
          setHoveredPrompt(null);
        }

        fpsFrames = 0;
        lastFpsCheck = now;
      }

      // Dynamic Weather & Atmosphere particles
      if (particlesRef.current) {
        const weather = (particlesRef.current.userData?.weather as VrWeatherMode) || 'clear';
        if (weather === 'neon-rain') {
          particlesRef.current.position.y = -((elapsed * 14) % 18) + 9;
        } else if (weather === 'snowstorm') {
          particlesRef.current.position.y = -((elapsed * 2.4) % 14) + 7;
          particlesRef.current.rotation.y += dt * 0.08;
        } else if (weather === 'embers') {
          particlesRef.current.position.y = ((elapsed * 2.6) % 14) - 4;
          particlesRef.current.rotation.y += dt * 0.06;
        } else if (weather === 'meteors') {
          particlesRef.current.rotation.y += dt * 0.09;
          particlesRef.current.rotation.z = Math.sin(elapsed * 0.2) * 0.12;
        } else {
          particlesRef.current.rotation.y += dt * 0.03;
        }
      }

      // Expanding 3D Shockwave rings
      if (shockwavesRef.current.length > 0 && fxRootRef.current) {
        const alive: ActiveShockwave[] = [];
        for (const sw of shockwavesRef.current) {
          const p = (now - sw.bornAt) / sw.duration;
          if (p >= 1) {
            fxRootRef.current.remove(sw.mesh);
            disposeObject3D(sw.mesh);
          } else {
            sw.mesh.scale.setScalar(1 + p * 8.5);
            const mat = sw.mesh.material as THREE.MeshBasicMaterial;
            mat.opacity = (1 - p) * 0.9;
            alive.push(sw);
          }
        }
        shockwavesRef.current = alive;
      }

      // Animate user-placed 3D objects (skip animating object currently being dragged by Gizmo)
      const objMap = new Map(projectRef.current.objects.map((o) => [o.id, o]));
      if (objectsRootRef.current) {
        for (const child of objectsRootRef.current.children) {
          const data = objMap.get(child.name);
          if (!data) continue;

          child.traverse((sub) => {
            if (sub.userData?.subSpin) {
              sub.rotation.y += dt * Number(sub.userData.subSpin) * data.animationSpeed;
            }
            if (sub.userData?.subSpinZ) {
              sub.rotation.z += dt * Number(sub.userData.subSpinZ) * data.animationSpeed;
            }
          });

          if (gizmoDraggingRef.current && child.name === selectedIdRef.current) {
            continue;
          }

          const baseY = data.position[1];
          const spd = data.animationSpeed;

          if (data.animation === 'spin') {
            child.rotation.y += dt * 0.85 * spd;
          } else if (data.animation === 'float') {
            child.position.y = baseY + Math.sin(elapsed * 2.1 * spd) * 0.35;
          } else if (data.animation === 'pulse') {
            const p = 1 + Math.sin(elapsed * 2.8 * spd) * 0.08;
            child.scale.setScalar(data.scale * p);
          } else if (data.animation === 'orbit') {
            const r = Number(child.userData.orbitRadius) || 4.2;
            const a0 = Number(child.userData.orbitAngle) || 0;
            const a = a0 + elapsed * 0.55 * spd;
            child.position.x = Math.cos(a) * r;
            child.position.z = Math.sin(a) * r;
            child.position.y = baseY + Math.sin(elapsed * 2.2) * 0.25;
            child.rotation.y = -a;
          }

          const burstUntil = burstTimersRef.current[data.id];
          if (burstUntil && now < burstUntil) {
            const rem = (burstUntil - now) / 550;
            child.scale.setScalar(data.scale * (1 + Math.sin(rem * Math.PI) * 0.42));
          }
        }
      }

      // Selection halo ring
      if (selectionRingRef.current && objectsRootRef.current) {
        const selObj =
          viewModeRef.current === 'editor' && selectedIdRef.current
            ? objectsRootRef.current.getObjectByName(selectedIdRef.current)
            : null;
        if (selObj) {
          selectionRingRef.current.visible = true;
          selectionRingRef.current.position.set(selObj.position.x, 0.06, selObj.position.z);
          const s = (selObj.scale.x || 1) * (1 + Math.sin(elapsed * 4) * 0.05);
          selectionRingRef.current.scale.setScalar(s);
          selectionRingRef.current.rotation.z = elapsed * 0.8;
        } else {
          selectionRingRef.current.visible = false;
        }
      }

      // Camera controllers
      const mode = viewModeRef.current;
      if (mode === 'editor') {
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
            if (orb.target.distanceTo(goal.target) > 0.04) done = false;
            else orb.target.copy(goal.target);
          }
          if (done) orbitGoalRef.current = null;
        }
        const x = orb.target.x + orb.distance * Math.sin(orb.yaw) * Math.cos(orb.pitch);
        const y = orb.target.y + orb.distance * Math.sin(orb.pitch);
        const z = orb.target.z + orb.distance * Math.cos(orb.yaw) * Math.cos(orb.pitch);
        camera.position.set(x, Math.max(0.5, y), z);
        camera.lookAt(orb.target);
      } else if (mode === 'cinematic') {
        // Smooth aerial showcase tour
        const tourAngle = elapsed * 0.28;
        const radius = 15.5 + Math.sin(elapsed * 0.4) * 2.5;
        const heightY = 6.2 + Math.sin(elapsed * 0.55) * 2.4;
        camera.position.set(Math.sin(tourAngle) * radius, heightY, Math.cos(tourAngle) * radius);
        camera.lookAt(0, 2.2, 0);
      } else {
        // First-Person / Dual-Eye Stereoscopic VR locomotion + Jetpack Fly
        const fp = fpRef.current;
        const keys = keysRef.current;
        const speed = (keys['shift'] ? 10.5 : 5.4) * dt;
        const forward = new THREE.Vector3(-Math.sin(fp.yaw), 0, -Math.cos(fp.yaw));
        const right = new THREE.Vector3(Math.cos(fp.yaw), 0, -Math.sin(fp.yaw));

        if (keys['w'] || keys['arrowup']) fp.pos.addScaledVector(forward, speed);
        if (keys['s'] || keys['arrowdown']) fp.pos.addScaledVector(forward, -speed);
        if (keys['d'] || keys['arrowright']) fp.pos.addScaledVector(right, speed);
        if (keys['a'] || keys['arrowleft']) fp.pos.addScaledVector(right, -speed);

        if (flyModeRef.current) {
          if (keys[' ']) fp.pos.y += speed * 1.15;
          if (keys['q'] || keys['c']) fp.pos.y -= speed * 1.15;
          fp.pos.y = THREE.MathUtils.clamp(fp.pos.y, 1.4, 32);
          fp.velY = 0;
        } else {
          if (keys[' '] && fp.onGround) {
            fp.velY = 6.5;
            fp.onGround = false;
          }
          fp.velY -= 16.5 * dt;
          fp.pos.y += fp.velY * dt;
          if (fp.pos.y <= 1.75) {
            fp.pos.y = 1.75;
            fp.velY = 0;
            fp.onGround = true;
          }
        }

        fp.pos.x = THREE.MathUtils.clamp(fp.pos.x, -62, 62);
        fp.pos.z = THREE.MathUtils.clamp(fp.pos.z, -62, 62);

        camera.position.copy(fp.pos);
        camera.quaternion.setFromEuler(new THREE.Euler(fp.pitch, fp.yaw, 0, 'YXZ'));
      }

      // Render pipeline: Stereo VR vs HDR Bloom EffectComposer vs Standard
      if (mode === 'vr-stereo' && !renderer.xr.isPresenting) {
        const size = renderer.getSize(new THREE.Vector2());
        const halfW = Math.floor(size.x / 2);
        const fullH = size.y;
        stereoCam.eyeSep = stereoIpdRef.current;
        camera.updateMatrixWorld();
        stereoCam.update(camera);

        renderer.setScissorTest(true);
        renderer.setScissor(0, 0, halfW, fullH);
        renderer.setViewport(0, 0, halfW, fullH);
        renderer.render(scene, stereoCam.cameraL);
        renderer.setScissor(halfW, 0, size.x - halfW, fullH);
        renderer.setViewport(halfW, 0, size.x - halfW, fullH);
        renderer.render(scene, stereoCam.cameraR);
        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, size.x, fullH);
      } else if (projectRef.current.lighting.bloomGlow && !renderer.xr.isPresenting && composerRef.current) {
        composerRef.current.render();
      } else {
        renderer.setScissorTest(false);
        renderer.render(scene, camera);
      }
    };

    renderer.setAnimationLoop(animate);

    return () => {
      renderer.setAnimationLoop(null);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      transformControls.dispose();
      bloomPass.dispose();
      outputPass.dispose();
      composer.dispose();
      iblTarget.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }, [commitProject]);

  // Sync Bloom strength/radius live
  useEffect(() => {
    if (bloomPassRef.current) {
      bloomPassRef.current.strength = project.lighting.bloomStrength;
      bloomPassRef.current.radius = project.lighting.bloomRadius;
    }
  }, [project.lighting.bloomStrength, project.lighting.bloomRadius]);

  // Sync TransformControls attachment, mode & snap
  useEffect(() => {
    const tc = transformControlsRef.current;
    const objectsRoot = objectsRootRef.current;
    if (!tc || !objectsRoot) return;

    tc.setMode(gizmoMode);
    tc.setTranslationSnap(snapToGrid ? 0.5 : null);
    tc.setRotationSnap(snapToGrid ? THREE.MathUtils.degToRad(15) : null);
    tc.setScaleSnap(snapToGrid ? 0.1 : null);

    if (viewMode === 'editor' && selectedId) {
      const selectedData = project.objects.find((o) => o.id === selectedId);
      const targetObj = objectsRoot.getObjectByName(selectedId);
      if (targetObj && !selectedData?.locked) {
        tc.attach(targetObj);
      } else {
        tc.detach();
      }
    } else {
      tc.detach();
    }
  }, [gizmoMode, project.objects, selectedId, snapToGrid, viewMode]);

  // Rebuild Environment, Skybox, Sun Angle, Fog, Lights & Weather Particles
  useEffect(() => {
    const scene = sceneRef.current;
    const envRoot = envRootRef.current;
    if (!scene || !envRoot) return;

    while (envRoot.children.length > 0) {
      const child = envRoot.children[0];
      envRoot.remove(child);
      disposeObject3D(child);
    }

    const preset = VR_ENVIRONMENTS[project.environment] ?? VR_ENVIRONMENTS['cyber-neon'];
    scene.fog = new THREE.FogExp2(preset.fogColor, project.lighting.fogDensity);
    scene.background = new THREE.Color(preset.skyTop);

    envRoot.add(buildSkyDome(project.environment, project.lighting));
    envRoot.add(buildEnvironmentGround(project.environment, project.lighting));

    const showAtmosphere =
      (project.environment !== 'aus-campus' && project.environment !== 'aus-sunset') ||
      project.lighting.weather !== 'clear';
    if (showAtmosphere) {
      const particles = buildAtmosphereParticles(
        project.environment,
        project.lighting.particleCount,
        project.lighting.weather
      );
      particlesRef.current = particles;
      envRoot.add(particles);
    } else {
      particlesRef.current = null;
    }

    const hemi = new THREE.HemisphereLight(
      preset.ambientColor,
      preset.groundColor,
      project.lighting.ambientIntensity
    );
    envRoot.add(hemi);

    // Dynamic Time-of-Day directional Sun position with crisp 2048x2048 ArchViz shadows
    const elevRad = THREE.MathUtils.degToRad(project.lighting.sunElevation);
    const azimRad = THREE.MathUtils.degToRad(project.lighting.sunAzimuth);
    const sunDist = 42;
    const sun = new THREE.DirectionalLight(preset.sunColor, project.lighting.sunIntensity);
    sun.position.set(
      Math.cos(elevRad) * Math.sin(azimRad) * sunDist,
      Math.max(5, Math.sin(elevRad) * sunDist),
      Math.cos(elevRad) * Math.cos(azimRad) * sunDist
    );
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 115;
    sun.shadow.camera.left = -38;
    sun.shadow.camera.right = 38;
    sun.shadow.camera.top = 38;
    sun.shadow.camera.bottom = -38;
    envRoot.add(sun);

    if (project.lighting.bloomGlow) {
      const accentLight1 = new THREE.PointLight(preset.accentColor, 3.8, 38);
      accentLight1.position.set(-10, 7, -8);
      envRoot.add(accentLight1);

      const accentLight2 = new THREE.PointLight(preset.gridColor, 3.2, 38);
      accentLight2.position.set(10, 6, 8);
      envRoot.add(accentLight2);
    }
  }, [project.environment, project.lighting]);

  // Sync user 3D objects into the Three.js scene
  useEffect(() => {
    const root = objectsRootRef.current;
    const tc = transformControlsRef.current;
    if (!root) return;

    tc?.detach();
    while (root.children.length > 0) {
      const child = root.children[0];
      root.remove(child);
      disposeObject3D(child);
    }

    for (const obj of project.objects) {
      root.add(buildVrObjectGroup(obj));
    }

    if (tc && viewModeRef.current === 'editor' && selectedIdRef.current) {
      const selectedData = project.objects.find((o) => o.id === selectedIdRef.current);
      const target = root.getObjectByName(selectedIdRef.current);
      if (target && !selectedData?.locked) {
        tc.attach(target);
      } else {
        tc.detach();
      }
    }
  }, [project.objects]);

  // Pointer interaction on 3D Viewport
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (gizmoDraggingRef.current) return;
    dragRef.current = {
      active: true,
      button: e.button,
      moved: false,
      lastX: e.clientX,
      lastY: e.clientY
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || gizmoDraggingRef.current) {
      // Lightweight hover cursor feedback in editor mode
      if (viewMode === 'editor' && !gizmoDraggingRef.current) {
        if (placingAsset) {
          setViewportCursor('crosshair');
          return;
        }
        const now = performance.now();
        if (now - lastHoverCheckRef.current > 70) {
          lastHoverCheckRef.current = now;
          const host = canvasHostRef.current;
          const camera = cameraRef.current;
          const objectsRoot = objectsRootRef.current;
          if (host && camera && objectsRoot) {
            const rect = host.getBoundingClientRect();
            const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            const rc = new THREE.Raycaster();
            rc.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
            const hits = rc.intersectObjects(objectsRoot.children, true);
            setViewportCursor(hits.length > 0 ? 'pointer' : 'grab');
          }
        }
      }
      return;
    }
    setViewportCursor('grabbing');
    orbitGoalRef.current = null;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    if (Math.abs(dx) + Math.abs(dy) > 3) dragRef.current.moved = true;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;

    if (viewMode === 'editor') {
      const orb = orbitRef.current;
      if (dragRef.current.button === 2 || e.shiftKey) {
        const panSpeed = orb.distance * 0.0014;
        const right = new THREE.Vector3(Math.cos(orb.yaw), 0, -Math.sin(orb.yaw));
        const forward = new THREE.Vector3(-Math.sin(orb.yaw), 0, -Math.cos(orb.yaw));
        orb.target.addScaledVector(right, -dx * panSpeed);
        orb.target.addScaledVector(forward, dy * panSpeed);
      } else {
        orb.yaw -= dx * 0.0065;
        orb.pitch = THREE.MathUtils.clamp(orb.pitch + dy * 0.0055, 0.06, 1.48);
      }
    } else if (viewMode !== 'cinematic') {
      fpRef.current.yaw -= dx * 0.0042;
      fpRef.current.pitch = THREE.MathUtils.clamp(fpRef.current.pitch - dy * 0.0038, -1.25, 1.25);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const wasClick = dragRef.current.active && !dragRef.current.moved && !gizmoDraggingRef.current;
    dragRef.current.active = false;
    setViewportCursor(placingAsset ? 'crosshair' : 'grab');
    if (!wasClick || viewMode === 'cinematic') return;

    const host = canvasHostRef.current;
    const camera = cameraRef.current;
    const objectsRoot = objectsRootRef.current;
    const envRoot = envRootRef.current;
    if (!host || !camera || !objectsRoot || !envRoot) return;

    const rect = host.getBoundingClientRect();
    let ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    if (viewMode === 'vr-stereo') {
      const relX = (e.clientX - rect.left) / rect.width;
      const halfRel = relX < 0.5 ? relX * 2 : (relX - 0.5) * 2;
      ndcX = halfRel * 2 - 1;
    }

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);

    if (viewMode === 'editor' && placingAsset) {
      const ground = envRoot.getObjectByName('__ground__');
      if (ground) {
        const hits = raycaster.intersectObject(ground, false);
        if (hits.length > 0) {
          const p = hits[0].point;
          const x = snapToGrid ? Math.round(p.x * 2) / 2 : Number(p.x.toFixed(2));
          const z = snapToGrid ? Math.round(p.z * 2) / 2 : Number(p.z.toFixed(2));
          spawnAsset(placingAsset, [x, placingAsset.defaultY, z]);
          setPlacingAsset(null);
          return;
        }
      }
    }

    const hits = raycaster.intersectObjects(objectsRoot.children, true);
    if (hits.length > 0) {
      let node: THREE.Object3D | null = hits[0].object;
      while (node && !node.userData?.vrObjectId) {
        node = node.parent;
      }
      const hitId = node?.userData?.vrObjectId as string | undefined;
      if (!hitId) return;

      const hitObj = project.objects.find((o) => o.id === hitId);
      if (!hitObj) return;

      if (viewMode === 'editor') {
        setSelectedId(hitId);
        if (audioOn) vrAudio.playChime('select');
      } else {
        if (hitObj.interaction === 'info') {
          setActiveQuiz(null);
          setActiveInfo({
            title: hitObj.infoTitle || hitObj.name,
            body: hitObj.infoBody || 'Interactive VR STEAM object.'
          });
          if (audioOn) vrAudio.playChime('chime');
        } else if (hitObj.interaction === 'quiz' && hitObj.quiz) {
          setActiveInfo(null);
          setActiveQuiz({
            objectId: hitObj.id,
            title: hitObj.infoTitle || hitObj.name,
            quiz: hitObj.quiz,
            picked: null
          });
          if (audioOn) vrAudio.playChime('chime');
        } else if (hitObj.interaction === 'teleport') {
          fpRef.current.pos.set(hitObj.position[0], 1.75, hitObj.position[2] + 3.0);
          spawnShockwave(hitObj.position, hitObj.color);
          if (audioOn) vrAudio.playChime('teleport');
          showToast(`Warped to ${hitObj.name}`);
        } else if (hitObj.interaction === 'burst') {
          burstTimersRef.current[hitObj.id] = performance.now() + 550;
          spawnShockwave(hitObj.position, hitObj.color);
          if (audioOn) vrAudio.playChime('burst');
          showToast(`${hitObj.name} plasma shockwave!`);
        } else if (hitObj.interaction === 'synth-pad') {
          burstTimersRef.current[hitObj.id] = performance.now() + 380;
          spawnShockwave(hitObj.position, hitObj.color);
          if (audioOn) vrAudio.playSynthNote(hitObj.synthNoteHz || 440);
          showToast(`♪ Played ${hitObj.name}`);
        } else if (hitObj.interaction === 'chime') {
          burstTimersRef.current[hitObj.id] = performance.now() + 400;
          if (audioOn) vrAudio.playChime('chime');
          showToast(`Resonance triggered on ${hitObj.name}`);
        }
      }
    } else if (viewMode === 'editor') {
      setSelectedId(null);
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (viewMode !== 'editor') return;
    const host = canvasHostRef.current;
    const camera = cameraRef.current;
    const objectsRoot = objectsRootRef.current;
    if (!host || !camera || !objectsRoot) return;

    const rect = host.getBoundingClientRect();
    const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
    const hits = raycaster.intersectObjects(objectsRoot.children, true);
    if (hits.length === 0) return;

    let node: THREE.Object3D | null = hits[0].object;
    while (node && !node.userData?.vrObjectId) {
      node = node.parent;
    }
    const hitId = node?.userData?.vrObjectId as string | undefined;
    const hitObj = project.objects.find((o) => o.id === hitId);
    if (!hitObj) return;

    setSelectedId(hitObj.id);
    orbitGoalRef.current = {
      target: new THREE.Vector3(hitObj.position[0], hitObj.position[1], hitObj.position[2]),
      distance: Math.max(6, hitObj.scale * 5.2)
    };
    showToast(`Focused on ${hitObj.name}`);
  };

  const handleViewportDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (viewMode !== 'editor') return;
    if (
      e.dataTransfer.types.includes('application/x-vr-asset-kind') ||
      e.dataTransfer.types.includes('application/x-vr-custom-id')
    ) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      if (!isDragOverCanvas) setIsDragOverCanvas(true);
    }
  };

  const handleViewportDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOverCanvas(false);
    if (viewMode !== 'editor') return;

    const assetKind = e.dataTransfer.getData('application/x-vr-asset-kind');
    const customId = e.dataTransfer.getData('application/x-vr-custom-id');
    if (!assetKind && !customId) return;

    let dropPos: [number, number, number] | undefined;
    const host = canvasHostRef.current;
    const camera = cameraRef.current;
    const envRoot = envRootRef.current;
    if (host && camera && envRoot) {
      const rect = host.getBoundingClientRect();
      const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
      const ground = envRoot.getObjectByName('__ground__');
      if (ground) {
        const hits = raycaster.intersectObject(ground, false);
        if (hits.length > 0) {
          const p = hits[0].point;
          const x = snapToGrid ? Math.round(p.x * 2) / 2 : Number(p.x.toFixed(2));
          const z = snapToGrid ? Math.round(p.z * 2) / 2 : Number(p.z.toFixed(2));
          dropPos = [x, 0, z];
        }
      }
    }

    if (assetKind) {
      const asset = VR_ASSET_CATALOG.find((a) => a.kind === assetKind);
      if (asset) {
        spawnAsset(asset, dropPos ? [dropPos[0], asset.defaultY, dropPos[2]] : undefined);
      }
    } else if (customId) {
      const custom = customModels.find((m) => m.id === customId);
      if (custom) {
        spawnCustomModel(custom, dropPos);
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (viewMode !== 'editor') return;
    orbitGoalRef.current = null;
    orbitRef.current.distance = THREE.MathUtils.clamp(
      orbitRef.current.distance + e.deltaY * 0.012,
      4.5,
      54
    );
  };

  // Video Recorder (live WebM capture of 3D WebGL canvas)
  const handleToggleRecording = () => {
    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      return;
    }

    const canvas = rendererRef.current?.domElement;
    if (!canvas || typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      showToast('Video recording is not supported in this browser');
      return;
    }

    try {
      const stream = canvas.captureStream(30);
      const preferredMime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find(
        (m) => MediaRecorder.isTypeSupported(m)
      );
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);
      recordedChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const mime = preferredMime?.split(';')[0] || 'video/webm';
        const ext = mime.includes('mp4') ? 'mp4' : 'webm';
        const blob = new Blob(recordedChunksRef.current, { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'vr-world'}-tour.${ext}`;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast(`Downloaded 3D VR walkthrough video (.${ext})!`);
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      showToast('Recording 3D VR Video — click Record again to stop & download');
    } catch {
      showToast('Could not start video recording');
    }
  };

  const handleSaveWorld = async (publishAndSubmit = false) => {
    setSaveStatus('saving');
    pendingCloudFlushRef.current = false;
    const baseSnapshot = latestProjectRef.current;
    const snapshotSig = JSON.stringify(baseSnapshot);
    const updated: VrWorldProject = { ...baseSnapshot, updatedAt: new Date().toISOString() };
    const nextList = [updated, ...savedWorlds.filter((w) => w.id !== updated.id)].slice(0, 14);
    setSavedWorlds(nextList);
    try {
      localStorage.setItem(getWorldsStorageKey(activeUserIdRef.current), JSON.stringify(nextList));
      localStorage.setItem(getActiveDraftKey(activeUserIdRef.current), JSON.stringify(updated));
    } catch {
      // ignore local storage quota errors
    }

    let failureStatus: number | null = null;
    try {
      const res = await fetch('/api/lms/vr-worlds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: updated.id.startsWith('tpl-') ? undefined : updated.id,
          project: updated,
          is_published: publishAndSubmit ? true : undefined,
          submitted_for_grade: publishAndSubmit ? true : undefined
        })
      });
      if (res.ok) {
        const saved = (await res.json()) as { id: string; project?: VrWorldProject };
        const editedInFlight = JSON.stringify(latestProjectRef.current) !== snapshotSig;
        if (saved.project) {
          const persisted = saved.project;
          setProject((prev) => {
            const next =
              prev.id === updated.id
                ? { ...prev, id: persisted.id, updatedAt: editedInFlight ? prev.updatedAt : persisted.updatedAt }
                : prev;
            if (!editedInFlight) {
              lastSyncedSignatureRef.current = JSON.stringify(next);
            }
            return next;
          });
          setSavedWorlds((prev) => {
            const syncedList = [
              persisted,
              ...prev.filter((w) => w.id !== persisted.id && w.id !== updated.id)
            ].slice(0, 14);
            try {
              localStorage.setItem(getWorldsStorageKey(activeUserIdRef.current), JSON.stringify(syncedList));
              localStorage.setItem(getActiveDraftKey(activeUserIdRef.current), JSON.stringify(persisted));
            } catch {
              // ignore
            }
            return syncedList;
          });
        } else if (!editedInFlight) {
          lastSyncedSignatureRef.current = snapshotSig;
        }
        if (!editedInFlight) {
          setSaveStatus('saved');
        }
        showToast(
          publishAndSubmit
            ? `Published "${updated.name}" to Class VR Gallery & Submitted for Grading!`
            : `Cloud-saved "${updated.name}" to your account!`
        );
        return;
      }
      failureStatus = res.status;
    } catch {
      // fallback to local save toast below
    }

    lastSyncedSignatureRef.current = snapshotSig;
    setSaveStatus('local');
    if (failureStatus === 413) {
      showToast('World exceeds 500 KB cloud limit (remove large imported .GLB models to cloud-save).');
    } else {
      showToast(
        publishAndSubmit
          ? 'Sign in to publish to the Class VR Gallery (saved locally for now).'
          : `Saved "${updated.name}" locally`
      );
    }
  };
  handleSaveWorldRef.current = handleSaveWorld;

  const handleDeleteSavedWorld = async (id: string) => {
    const nextList = savedWorlds.filter((w) => w.id !== id);
    setSavedWorlds(nextList);
    try {
      localStorage.setItem(getWorldsStorageKey(activeUserIdRef.current), JSON.stringify(nextList));
      if (latestProjectRef.current.id === id) {
        localStorage.removeItem(getActiveDraftKey(activeUserIdRef.current));
      }
    } catch {
      // ignore
    }
    if (!id.startsWith('tpl-')) {
      try {
        await fetch(`/api/lms/vr-worlds?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      } catch {
        // ignore network errors
      }
    }
    showToast('Deleted saved VR world');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'vr-world'}.vrworld.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Exported .vrworld.json');
  };

  const handleImportGlb = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      showToast('Please choose a .GLB/.GLTF file smaller than 15 MB');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const id = makeId('glb');
      const cleanName = file.name.replace(/\.(glb|gltf)$/i, '').slice(0, 40) || 'Imported 3D Model';
      const newObj: VrSceneObject = {
        id,
        name: cleanName,
        kind: 'glb-model',
        position: [0, 0, 4],
        rotation: [0, 0, 0],
        scale: 1,
        color: '#38bdf8',
        material: 'standard',
        emissiveIntensity: 0,
        animation: 'none',
        animationSpeed: 1,
        interaction: 'info',
        infoTitle: cleanName,
        infoBody: 'Imported high-detail 3D model (.GLB/.GLTF).',
        glbDataUrl: dataUrl
      };
      commitProject((prev) => ({ ...prev, objects: [...prev.objects, newObj] }));
      setSelectedId(id);
      setQuestDone((q) => ({ ...q, added: true }));
      showToast(`Imported 3D model: ${cleanName}`);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as VrWorldProject;
        if (!parsed || !Array.isArray(parsed.objects) || !VR_ENVIRONMENTS[parsed.environment]) {
          showToast('Invalid VR world file');
          return;
        }
        const defaultLighting = VR_WORLD_TEMPLATES[0].lighting;
        setProject(
          cloneProject({
            ...parsed,
            id: makeId('world'),
            name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : 'Imported VR World',
            lighting: { ...defaultLighting, ...(parsed.lighting ?? {}) }
          })
        );
        setSelectedId(parsed.objects[0]?.id ?? null);
        setSolvedQuizzes([]);
        showToast(`Loaded "${parsed.name}"`);
      } catch {
        showToast('Could not parse JSON file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSnapshot = () => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    const url = renderer.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'vr-studio'}-capture.png`;
    a.click();
    showToast('Captured 3D VR PNG snapshot!');
  };

  const handleToggleFullscreen = async () => {
    if (!studioRef.current) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => undefined);
    } else {
      await studioRef.current.requestFullscreen().catch(() => undefined);
    }
  };

  const handleEnterWebXR = async () => {
    const renderer = rendererRef.current;
    const nav = navigator as Navigator & {
      xr?: { requestSession?: (mode: string, opts?: Record<string, unknown>) => Promise<XRSession> };
    };
    if (!renderer || !nav.xr?.requestSession) {
      showToast('No WebXR headset detected — use Dual-Eye VR Mode!');
      return;
    }
    try {
      const session = await nav.xr.requestSession('immersive-vr', {
        optionalFeatures: ['local-floor', 'bounded-floor']
      });
      await renderer.xr.setSession(session);
      showToast('Connected to WebXR VR Headset!');
    } catch {
      showToast('Could not start WebXR session');
    }
  };

  const handleMagicGenerate = () => {
    const generated = generateProceduralVrWorld(Date.now());
    commitProject(() => generated);
    setSelectedId(generated.objects[1]?.id ?? null);
    setSolvedQuizzes([]);
    setActiveInfo(null);
    setActiveQuiz(null);
    if (audioOn) vrAudio.playChime('teleport');
    showToast(`Generated ${generated.name}!`);
  };

  const switchEnvironment = (envId: VrEnvironmentId) => {
    const preset = VR_ENVIRONMENTS[envId];
    commitProject((prev) => ({
      ...prev,
      environment: envId,
      lighting: {
        ...prev.lighting,
        ambientIntensity: preset.defaultAmbient,
        sunIntensity: preset.defaultSun,
        fogDensity: preset.defaultFogDensity,
        weather: preset.defaultWeather
      }
    }));
    showToast(`Environment: ${preset.name}`);
  };

  const loadTemplate = (tpl: VrWorldProject) => {
    const copy = cloneProject(tpl);
    copy.id = makeId('world');
    setProject(copy);
    setSelectedId(copy.objects[0]?.id ?? null);
    setSolvedQuizzes([]);
    setActiveInfo(null);
    setActiveQuiz(null);
    showToast(`Loaded template: ${tpl.name}`);
  };

  const resetCamera = () => {
    orbitGoalRef.current = {
      yaw: 0.42,
      pitch: 0.36,
      distance: 16.5,
      target: new THREE.Vector3(0, 1.8, 0)
    };
    fpRef.current = {
      pos: new THREE.Vector3(0, 1.75, 11.8),
      yaw: 0,
      pitch: 0,
      velY: 0,
      onGround: true
    };
  };

  const setTopDownBlueprintView = () => {
    orbitGoalRef.current = {
      yaw: 0,
      pitch: 1.48,
      distance: 28,
      target: new THREE.Vector3(0, 0, 0)
    };
    showToast('Top-Down Blueprint View');
  };

  const setVirtualKey = (key: string, down: boolean) => {
    keysRef.current[key] = down;
  };

  const handlePickQuizOption = (idx: number) => {
    if (!activeQuiz || activeQuiz.picked !== null) return;
    const isCorrect = idx === activeQuiz.quiz.correctIndex;
    setActiveQuiz({ ...activeQuiz, picked: idx });
    const obj = project.objects.find((o) => o.id === activeQuiz.objectId);
    if (isCorrect) {
      if (audioOn) vrAudio.playChime('victory');
      if (obj) spawnShockwave(obj.position, '#34d399');
      setSolvedQuizzes((prev) => (prev.includes(activeQuiz.objectId) ? prev : [...prev, activeQuiz.objectId]));
      showToast('Correct! VR Quest checkpoint unlocked!');
    } else {
      if (audioOn) vrAudio.playChime('error');
    }
  };

  const filteredAssets = useMemo(() => {
    const q = assetSearch.trim().toLowerCase();
    if (!q) return VR_ASSET_CATALOG;
    return VR_ASSET_CATALOG.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
    );
  }, [assetSearch]);

  const categories: Array<VrAssetCatalogItem['category']> = [
    'Campus Architecture',
    'STEAM & Robotics',
    'Sci-Fi & Nature',
    'Architecture',
    'Primitives'
  ];

  const isImmersive = viewMode !== 'editor';

  return (
    <div
      ref={studioRef}
      className={`vr-studio ${isFullscreen ? 'vr-studio--fullscreen' : ''}`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.vrworld.json"
        style={{ display: 'none' }}
        onChange={handleImportJson}
      />
      <input
        ref={glbInputRef}
        type="file"
        accept=".glb,.gltf"
        style={{ display: 'none' }}
        onChange={handleImportGlb}
      />

      {/* TOP STUDIO COMMAND BAR */}
      <div className="vr-studio__topbar">
        <div className="vr-studio__title-group">
          <span className="vr-studio__badge">
            <Sparkles size={13} /> VR Studio MAX
          </span>
          <input
            type="text"
            className="vr-studio__name-input"
            value={project.name}
            aria-label="VR World Name"
            onChange={(e) => setProject((p) => ({ ...p, name: e.target.value }))}
          />
        </div>

        {/* Big Play / Build CTA + Mode Switcher */}
        <div className="d-flex flex-wrap align-items-center gap-2">
          <button
            type="button"
            className="vr-studio__play-btn"
            onClick={() => {
              if (viewMode === 'editor') {
                setViewMode('walkthrough');
                setPlacingAsset(null);
                setQuestDone((q) => ({ ...q, played: true }));
                showToast('You are inside your VR world! Use WASD or arrows to walk around!');
              } else {
                setViewMode('editor');
                setActiveInfo(null);
                setActiveQuiz(null);
              }
            }}
          >
            {viewMode === 'editor' ? (
              <>
                <Gamepad2 size={16} /> Play &amp; Walk Inside
              </>
            ) : (
              <>
                <Layers size={16} /> Back to Build
              </>
            )}
          </button>

          <div className="vr-studio__modes" role="tablist" aria-label="VR Studio Modes">
            <button
              type="button"
              className={`vr-studio__mode-btn ${viewMode === 'editor' ? 'is-active' : ''}`}
              onClick={() => {
                setViewMode('editor');
                setActiveInfo(null);
                setActiveQuiz(null);
              }}
            >
              <Layers size={14} /> Build
            </button>
            <button
              type="button"
              className={`vr-studio__mode-btn ${viewMode === 'vr-stereo' ? 'is-active' : ''}`}
              onClick={() => {
                setViewMode('vr-stereo');
                setPlacingAsset(null);
                setQuestDone((q) => ({ ...q, played: true }));
                showToast('VR Headset Mode! Go Fullscreen and place phone in VR goggles.');
              }}
            >
              <Glasses size={14} /> VR Headset
            </button>
            <button
              type="button"
              className={`vr-studio__mode-btn ${viewMode === 'cinematic' ? 'is-active' : ''}`}
              onClick={() => {
                setViewMode('cinematic');
                setPlacingAsset(null);
                showToast('Auto-Tour Movie Mode! Click Video to record your world.');
              }}
            >
              <Film size={14} /> Tour
            </button>
          </div>
        </div>

        {/* Pro Actions */}
        <div className="vr-studio__actions">
          <button
            type="button"
            className={`vr-studio__icon-btn ${easyMode ? 'is-on' : ''}`}
            onClick={() => {
              setEasyMode((m) => !m);
              showToast(easyMode ? 'Switched to Pro Controls' : 'Switched to Easy Mode');
            }}
            title="Switch between Easy Mode and Pro Controls"
          >
            {easyMode ? '✨ Easy Mode' : '⚙️ Pro Mode'}
          </button>
          {xrSupported && (
            <button
              type="button"
              className="vr-studio__icon-btn vr-studio__icon-btn--accent"
              onClick={handleEnterWebXR}
            >
              <Eye size={14} /> WebXR
            </button>
          )}
          <button
            type="button"
            className="vr-studio__icon-btn vr-studio__icon-btn--accent"
            onClick={handleMagicGenerate}
            title="Procedurally generate a brand-new themed 3D VR world"
          >
            <Wand2 size={14} />
            <span className="d-none d-xxl-inline">AI Generate</span>
          </button>
          <button
            type="button"
            className={`vr-studio__icon-btn ${audioOn ? 'is-on' : ''}`}
            onClick={() => setAudioOn((v) => !v)}
            title="Toggle Spatial Ambient Audio"
          >
            {audioOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
          </button>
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
            className="vr-studio__icon-btn"
            onClick={handleRedo}
            disabled={future.length === 0}
            title="Redo (Ctrl+Y)"
          >
            <Redo2 size={14} />
          </button>
          <button
            type="button"
            className={`vr-studio__icon-btn ${isRecording ? 'is-recording' : ''}`}
            onClick={handleToggleRecording}
            title="Record live 3D VR Video (.webm)"
          >
            <Video size={14} />
            {isRecording && <span>REC</span>}
          </button>
          <button
            type="button"
            className="vr-studio__icon-btn"
            onClick={handleSnapshot}
            title="Capture 3D PNG Snapshot"
          >
            <Camera size={14} />
          </button>
          <button
            type="button"
            className={`vr-studio__icon-btn ${saveStatus === 'saved' ? 'is-on' : ''}`}
            onClick={() => void handleSaveWorld(false)}
            title="Save VR World to Cloud (Ctrl+S)"
          >
            <Save size={14} />
            <span className="d-none d-xl-inline">
              {saveStatus === 'saving'
                ? 'Saving…'
                : saveStatus === 'saved'
                  ? 'Saved'
                  : saveStatus === 'local'
                    ? 'Saved locally'
                    : 'Save'}
            </span>
          </button>
          <button
            type="button"
            className="vr-studio__icon-btn vr-studio__icon-btn--accent"
            onClick={() => void handleSaveWorld(true)}
            title="Publish to Class VR Gallery & Submit for Grading"
          >
            <Globe size={14} />
            <span className="d-none d-xl-inline">Publish</span>
          </button>
          <button
            type="button"
            className="vr-studio__icon-btn"
            onClick={handleToggleFullscreen}
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>
      </div>

      {/* Guided 5-Step School Campus Final Project Stepper */}
      {showGuide && !isImmersive && (
        <div className="vr-studio__mission-bar">
          <div className="vr-studio__mission-steps">
            <strong style={{ color: '#7dd3fc' }}>🏫 Campus Project Steps:</strong>
            <button
              type="button"
              className={`vr-studio__mission-pill ${project.environment.startsWith('aus-') ? 'is-done' : ''}`}
              style={{ cursor: 'pointer' }}
              onClick={() => setLeftTab('world')}
            >
              1. Pick Campus Sky
            </button>
            <button
              type="button"
              className={`vr-studio__mission-pill ${project.objects.some((o) => o.kind === 'campus-building' || o.kind === 'glass-atrium') ? 'is-done' : ''}`}
              style={{ cursor: 'pointer' }}
              onClick={() => {
                setLeftTab('objects');
                setAssetSearch('');
              }}
            >
              2. Place Buildings
            </button>
            <button
              type="button"
              className={`vr-studio__mission-pill ${project.objects.some((o) => o.kind === 'campus-tree' || o.kind === 'campus-fountain' || o.kind === 'sports-court') ? 'is-done' : ''}`}
              style={{ cursor: 'pointer' }}
              onClick={() => {
                setLeftTab('objects');
                setAssetSearch('');
              }}
            >
              3. Courtyard &amp; Nature
            </button>
            <button
              type="button"
              className={`vr-studio__mission-pill ${questDone.styled || project.objects.some((o) => o.interaction === 'info' || o.interaction === 'quiz') ? 'is-done' : ''}`}
              style={{ cursor: 'pointer' }}
              onClick={() => glbInputRef.current?.click()}
            >
              4. Import 3D / Tour Pins
            </button>
            <button
              type="button"
              className={`vr-studio__mission-pill ${questDone.played ? 'is-done' : ''}`}
              style={{ cursor: 'pointer' }}
              onClick={() => {
                setViewMode('walkthrough');
                setQuestDone((q) => ({ ...q, played: true }));
              }}
            >
              5. Walk, Record &amp; Publish!
            </button>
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

      {/* WORKSPACE */}
      <div className={`vr-studio__workspace ${isImmersive ? 'vr-studio__workspace--immersive' : ''}`}>
        {/* LEFT DOCK */}
        {!isImmersive && (
          <aside className="vr-studio__dock">
            <div className="vr-studio__dock-tabs">
              <button
                type="button"
                className={`vr-studio__dock-tab ${leftTab === 'objects' ? 'is-active' : ''}`}
                onClick={() => setLeftTab('objects')}
              >
                43 Assets
              </button>
              <button
                type="button"
                className={`vr-studio__dock-tab ${leftTab === 'world' ? 'is-active' : ''}`}
                onClick={() => setLeftTab('world')}
              >
                World FX
              </button>
              <button
                type="button"
                className={`vr-studio__dock-tab ${leftTab === 'saved' ? 'is-active' : ''}`}
                onClick={() => setLeftTab('saved')}
              >
                Worlds
              </button>
            </div>

            <div className="vr-studio__dock-scroll">
              {leftTab === 'objects' && (
                <>
                  <div className="d-flex gap-2">
                    <div className="position-relative flex-grow-1">
                      <Search
                        size={13}
                        style={{
                          position: 'absolute',
                          left: 10,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          color: '#64748b'
                        }}
                      />
                      <input
                        type="text"
                        className="vr-studio__input"
                        style={{ paddingLeft: 30 }}
                        placeholder="Search 43 models..."
                        value={assetSearch}
                        onChange={(e) => setAssetSearch(e.target.value)}
                      />
                    </div>
                    <button
                      type="button"
                      className="vr-studio__icon-btn"
                      onClick={() => glbInputRef.current?.click()}
                      title="Import external .GLB or .GLTF 3D model"
                    >
                      <Upload size={13} /> .GLB
                    </button>
                  </div>

                  {placingAsset ? (
                    <div
                      style={{
                        padding: '0.55rem',
                        borderRadius: '10px',
                        background: 'rgba(6,182,212,0.18)',
                        border: '1px solid rgba(34,211,238,0.5)',
                        fontSize: '0.73rem'
                      }}
                    >
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <strong>Click ground: {placingAsset.label}</strong>
                        <button
                          type="button"
                          className="vr-studio__icon-btn"
                          style={{ padding: '0.12rem 0.3rem' }}
                          onClick={() => setPlacingAsset(null)}
                        >
                          <X size={12} />
                        </button>
                      </div>
                      <span style={{ color: '#94a3b8' }}>Press Esc to cancel placement.</span>
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.69rem', color: '#94a3b8' }}>
                      Click to spawn · <strong>Shift+Click</strong> to place directly on ground.
                    </div>
                  )}

                  {customModels.length > 0 && (
                    <div>
                      <div className="vr-studio__section-label">
                        My Custom 3D Models ({customModels.length})
                      </div>
                      <div className="vr-studio__asset-grid">
                        {customModels.map((cm) => (
                          <button
                            key={cm.id}
                            type="button"
                            className="vr-studio__asset-card"
                            style={{ borderColor: 'rgba(34, 211, 238, 0.45)' }}
                            draggable
                            onDragStart={(ev) => {
                              ev.dataTransfer.setData('application/x-vr-custom-id', cm.id);
                              ev.dataTransfer.effectAllowed = 'copy';
                            }}
                            onClick={() => spawnCustomModel(cm)}
                          >
                            <div
                              className="vr-studio__asset-thumb"
                              style={{
                                background: `radial-gradient(circle at 50% 45%, ${(cm.parts[0]?.color || '#00f0ff')}2a 0%, rgba(2, 6, 23, 0.88) 78%)`
                              }}
                            >
                              {assetThumbnails[`custom:${cm.id}`] ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={assetThumbnails[`custom:${cm.id}`]}
                                  alt={cm.name}
                                  className="vr-studio__asset-thumb-img"
                                  loading="lazy"
                                  draggable={false}
                                />
                              ) : (
                                <span className="vr-studio__asset-thumb-shimmer" aria-hidden="true" />
                              )}
                              <span className="vr-studio__asset-thumb-plus" aria-hidden="true">
                                <Plus size={12} />
                              </span>
                            </div>
                            <span className="vr-studio__asset-name">{cm.name}</span>
                            <span className="vr-studio__asset-desc">
                              Custom · {cm.parts.length} parts
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {categories.map((cat) => {
                    const items = filteredAssets.filter((a) => a.category === cat);
                    if (items.length === 0) return null;
                    return (
                      <div key={cat}>
                        <div className="vr-studio__section-label">{cat}</div>
                        <div className="vr-studio__asset-grid">
                          {items.map((asset) => (
                            <button
                              key={asset.kind}
                              type="button"
                              className="vr-studio__asset-card"
                              draggable
                              onDragStart={(ev) => {
                                ev.dataTransfer.setData('application/x-vr-asset-kind', asset.kind);
                                ev.dataTransfer.effectAllowed = 'copy';
                              }}
                              onClick={(ev) => {
                                if (ev.shiftKey) {
                                  setPlacingAsset(asset);
                                  showToast(`Click ground to place ${asset.label}`);
                                } else {
                                  spawnAsset(asset);
                                }
                              }}
                            >
                              <div
                                className="vr-studio__asset-thumb"
                                style={{
                                  background: `radial-gradient(circle at 50% 45%, ${asset.defaultColor}28 0%, rgba(2, 6, 23, 0.88) 78%)`
                                }}
                              >
                                {assetThumbnails[asset.kind] ? (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={assetThumbnails[asset.kind]}
                                    alt={asset.label}
                                    className="vr-studio__asset-thumb-img"
                                    loading="lazy"
                                    draggable={false}
                                  />
                                ) : (
                                  <span className="vr-studio__asset-thumb-shimmer" aria-hidden="true" />
                                )}
                                <span className="vr-studio__asset-thumb-plus" aria-hidden="true">
                                  <Plus size={12} />
                                </span>
                              </div>
                              <span className="vr-studio__asset-name">{asset.label}</span>
                              <span className="vr-studio__asset-desc">{asset.description}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </>
              )}

              {leftTab === 'world' && (
                <>
                  <div>
                    <div className="vr-studio__section-label">8 Immersive Skyboxes</div>
                    <div className="d-flex flex-column gap-2">
                      {Object.values(VR_ENVIRONMENTS).map((env) => (
                        <button
                          key={env.id}
                          type="button"
                          className={`vr-studio__env-card ${project.environment === env.id ? 'is-active' : ''}`}
                          onClick={() => switchEnvironment(env.id)}
                        >
                          <span
                            className="vr-studio__env-swatch"
                            style={{
                              background: `linear-gradient(160deg, ${env.skyTop} 0%, ${env.skyHorizon} 65%, ${env.accentColor} 100%)`
                            }}
                          />
                          <div>
                            <div style={{ fontSize: '0.77rem', fontWeight: 700 }}>{env.name}</div>
                            <div style={{ fontSize: '0.65rem', color: '#94a3b8', lineHeight: 1.25 }}>
                              {env.tagline}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Quick 1-Click Mood Presets */}
                  <div>
                    <div className="vr-studio__section-label">1-Click World Moods</div>
                    <div className="vr-studio__mood-grid">
                      <button
                        type="button"
                        className="vr-studio__nudge-btn"
                        onClick={() => {
                          switchEnvironment('aus-campus');
                          setProject((p) => ({
                            ...p,
                            lighting: { ...p.lighting, sunElevation: 44, bloomGlow: false, weather: 'clear' }
                          }));
                        }}
                      >
                        🇦🇺 AU Daylight
                      </button>
                      <button
                        type="button"
                        className="vr-studio__nudge-btn"
                        onClick={() => {
                          switchEnvironment('aus-sunset');
                          setProject((p) => ({
                            ...p,
                            lighting: { ...p.lighting, sunElevation: 12, bloomGlow: true, bloomStrength: 0.45, weather: 'clear' }
                          }));
                        }}
                      >
                        🌅 Golden Hour
                      </button>
                      <button type="button" className="vr-studio__nudge-btn" onClick={() => applyQuickMood('night')}>
                        🌙 Cyber Night
                      </button>
                      <button type="button" className="vr-studio__nudge-btn" onClick={() => applyQuickMood('volcano')}>
                        🌋 Volcano Glow
                      </button>
                    </div>
                  </div>

                  {/* Weather & HDR Bloom */}
                  <div>
                    <div className="vr-studio__section-label">Dynamic Weather & HDR Bloom</div>
                    <div className="d-flex flex-column gap-2">
                      <div className="vr-studio__field">
                        <span className="vr-studio__field-row">Weather System</span>
                        <select
                          className="vr-studio__select"
                          value={project.lighting.weather}
                          onChange={(e) =>
                            setProject((p) => ({
                              ...p,
                              lighting: { ...p.lighting, weather: e.target.value as VrWeatherMode }
                            }))
                          }
                        >
                          <option value="clear">Clear Ambient Dust</option>
                          <option value="neon-rain">Cyber Neon Rain</option>
                          <option value="snowstorm">Alpine Snowstorm</option>
                          <option value="meteors">Cosmic Meteor Field</option>
                          <option value="embers">Volcanic Rising Embers</option>
                        </select>
                      </div>

                      <div className="d-flex gap-2">
                        <button
                          type="button"
                          className={`vr-studio__icon-btn flex-grow-1 justify-content-center ${project.lighting.bloomGlow ? 'is-on' : ''}`}
                          onClick={() =>
                            setProject((p) => ({
                              ...p,
                              lighting: { ...p.lighting, bloomGlow: !p.lighting.bloomGlow }
                            }))
                          }
                        >
                          <Flame size={13} /> HDR Bloom
                        </button>
                        <button
                          type="button"
                          className={`vr-studio__icon-btn flex-grow-1 justify-content-center ${project.lighting.showGrid ? 'is-on' : ''}`}
                          onClick={() =>
                            setProject((p) => ({
                              ...p,
                              lighting: { ...p.lighting, showGrid: !p.lighting.showGrid }
                            }))
                          }
                        >
                          <Grid size={13} /> Floor Grid
                        </button>
                      </div>

                      {!easyMode && project.lighting.bloomGlow && (
                        <>
                          <div className="vr-studio__field">
                            <div className="vr-studio__field-row">
                              <span>Bloom Strength</span>
                              <span>{project.lighting.bloomStrength.toFixed(2)}</span>
                            </div>
                            <input
                              type="range"
                              className="vr-studio__range"
                              min={0.1}
                              max={2.0}
                              step={0.05}
                              value={project.lighting.bloomStrength}
                              onChange={(e) =>
                                setProject((p) => ({
                                  ...p,
                                  lighting: { ...p.lighting, bloomStrength: Number(e.target.value) }
                                }))
                              }
                            />
                          </div>
                          <div className="vr-studio__field">
                            <div className="vr-studio__field-row">
                              <span>Bloom Radius</span>
                              <span>{project.lighting.bloomRadius.toFixed(2)}</span>
                            </div>
                            <input
                              type="range"
                              className="vr-studio__range"
                              min={0.1}
                              max={1.2}
                              step={0.05}
                              value={project.lighting.bloomRadius}
                              onChange={(e) =>
                                setProject((p) => ({
                                  ...p,
                                  lighting: { ...p.lighting, bloomRadius: Number(e.target.value) }
                                }))
                              }
                            />
                          </div>
                        </>
                      )}

                      {!easyMode && (
                        <>
                          {/* Time of Day Sun Angle */}
                          <div className="vr-studio__field">
                            <div className="vr-studio__field-row">
                              <span>Sun Elevation (Time of Day)</span>
                              <span>{project.lighting.sunElevation}°</span>
                            </div>
                            <input
                              type="range"
                              className="vr-studio__range"
                              min={8}
                              max={85}
                              step={1}
                              value={project.lighting.sunElevation}
                              onChange={(e) =>
                                setProject((p) => ({
                                  ...p,
                                  lighting: { ...p.lighting, sunElevation: Number(e.target.value) }
                                }))
                              }
                            />
                          </div>

                          <div className="vr-studio__field">
                            <div className="vr-studio__field-row">
                              <span>Sun Azimuth</span>
                              <span>{project.lighting.sunAzimuth}°</span>
                            </div>
                            <input
                              type="range"
                              className="vr-studio__range"
                              min={0}
                              max={360}
                              step={5}
                              value={project.lighting.sunAzimuth}
                              onChange={(e) =>
                                setProject((p) => ({
                                  ...p,
                                  lighting: { ...p.lighting, sunAzimuth: Number(e.target.value) }
                                }))
                              }
                            />
                          </div>

                          <div className="vr-studio__field">
                            <div className="vr-studio__field-row">
                              <span>Volumetric Fog</span>
                              <span>{(project.lighting.fogDensity * 100).toFixed(1)}%</span>
                            </div>
                            <input
                              type="range"
                              className="vr-studio__range"
                              min={0}
                              max={0.045}
                              step={0.002}
                              value={project.lighting.fogDensity}
                              onChange={(e) =>
                                setProject((p) => ({
                                  ...p,
                                  lighting: { ...p.lighting, fogDensity: Number(e.target.value) }
                                }))
                              }
                            />
                          </div>

                          <div className="vr-studio__field">
                            <div className="vr-studio__field-row">
                              <span>3D Particles</span>
                              <span>{project.lighting.particleCount}</span>
                            </div>
                            <input
                              type="range"
                              className="vr-studio__range"
                              min={100}
                              max={2000}
                              step={100}
                              value={project.lighting.particleCount}
                              onChange={(e) =>
                                setProject((p) => ({
                                  ...p,
                                  lighting: { ...p.lighting, particleCount: Number(e.target.value) }
                                }))
                              }
                            />
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </>
              )}

              {leftTab === 'saved' && (
                <>
                  <div className="d-flex gap-2">
                    <button
                      type="button"
                      className="vr-studio__icon-btn flex-grow-1 justify-content-center"
                      onClick={handleExportJson}
                    >
                      <Download size={13} /> Export JSON
                    </button>
                    <button
                      type="button"
                      className="vr-studio__icon-btn flex-grow-1 justify-content-center"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload size={13} /> Import
                    </button>
                  </div>

                  <div>
                    <div className="vr-studio__section-label">Starter VR Templates</div>
                    <div className="d-flex flex-column gap-2">
                      {VR_WORLD_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          className="vr-studio__env-card"
                          onClick={() => loadTemplate(tpl)}
                        >
                          <div>
                            <div style={{ fontSize: '0.78rem', fontWeight: 700 }}>{tpl.name}</div>
                            <div style={{ fontSize: '0.65rem', color: '#94a3b8' }}>
                              {tpl.objects.length} objects · {VR_ENVIRONMENTS[tpl.environment].name}
                            </div>
                          </div>
                        </button>
                      ))}
                      <button
                        type="button"
                        className="vr-studio__env-card"
                        onClick={() => {
                          setProject({
                            id: makeId('world'),
                            name: 'Blank VR World',
                            author: 'Student Creator',
                            description: 'Custom VR world built from scratch.',
                            environment: 'holo-lab',
                            lighting: {
                              ambientIntensity: 1.15,
                              sunIntensity: 1.8,
                              sunElevation: 55,
                              sunAzimuth: 40,
                              fogDensity: 0.008,
                              particleCount: 400,
                              weather: 'clear',
                              bloomGlow: true,
                              bloomStrength: 0.55,
                              bloomRadius: 0.4,
                              showGrid: true
                            },
                            objects: [],
                            updatedAt: new Date().toISOString()
                          });
                          setSelectedId(null);
                          setSolvedQuizzes([]);
                          showToast('Started blank VR canvas');
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '0.78rem', fontWeight: 700 }}>+ Blank VR Canvas</div>
                          <div style={{ fontSize: '0.65rem', color: '#94a3b8' }}>
                            Build your virtual reality from scratch
                          </div>
                        </div>
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="vr-studio__section-label">My Saved VR Worlds ({savedWorlds.length})</div>
                    {savedWorlds.length === 0 ? (
                      <div style={{ fontSize: '0.73rem', color: '#64748b' }}>
                        Click Save in the top bar to store your custom VR creations here.
                      </div>
                    ) : (
                      <div className="d-flex flex-column gap-2">
                        {savedWorlds.map((w) => (
                          <div key={w.id} className="vr-studio__hierarchy-item">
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
                                setProject(cloneProject(w));
                                setSelectedId(w.objects[0]?.id ?? null);
                                setSolvedQuizzes([]);
                                showToast(`Opened "${w.name}"`);
                              }}
                            >
                              <div className="d-flex align-items-center gap-1 fw-semibold">
                                <FolderOpen size={12} /> {w.name}
                              </div>
                              <div style={{ fontSize: '0.65rem', color: '#94a3b8' }}>
                                {w.objects.length} objects · {(VR_ENVIRONMENTS[w.environment] ?? VR_ENVIRONMENTS['cyber-neon']).name}
                              </div>
                            </button>
                            <button
                              type="button"
                              className="vr-studio__icon-btn"
                              style={{ padding: '0.2rem 0.35rem' }}
                              onClick={() => handleDeleteSavedWorld(w.id)}
                              title="Delete saved world"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </aside>
        )}

        {/* CENTER 3D VIEWPORT */}
        <div
          className="vr-studio__viewport"
          style={{
            cursor: viewMode === 'editor' ? viewportCursor : undefined,
            outline: isDragOverCanvas ? '2px dashed #38bdf8' : undefined,
            outlineOffset: isDragOverCanvas ? '-4px' : undefined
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
          onDoubleClick={handleDoubleClick}
          onDragOver={handleViewportDragOver}
          onDragLeave={() => setIsDragOverCanvas(false)}
          onDrop={handleViewportDrop}
          onWheel={handleWheel}
          onContextMenu={(e) => e.preventDefault()}
        >
          <div ref={canvasHostRef} className="vr-studio__canvas-host" />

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
              <strong>3D Graphics Context Paused</strong>
              <span style={{ fontSize: '0.82rem', color: '#94a3b8', maxWidth: 340 }}>
                Your browser paused WebGL graphics (e.g. after sleep or GPU reset). Your VR world edits are safely auto-saved.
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

          {/* TOP HUD */}
          <div
            className="vr-studio__hud-top"
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
          >
            <div className="d-flex flex-wrap gap-2">
              <span className="vr-studio__hud-pill">
                <Compass size={13} /> {hudStats.heading}° · {hudStats.fps} FPS
              </span>
              <span className="vr-studio__hud-pill">
                <Layers size={13} /> {project.objects.length} objects
              </span>
              {totalQuizzes > 0 && (
                <span className="vr-studio__hud-pill" style={{ borderColor: 'rgba(52,211,153,0.5)', color: '#6ee7b7' }}>
                  <Trophy size={13} /> VR Quests: {solvedQuizzes.length}/{totalQuizzes}
                </span>
              )}
              {(viewMode === 'walkthrough' || viewMode === 'vr-stereo') && (
                <button
                  type="button"
                  className="vr-studio__hud-pill"
                  style={{
                    cursor: 'pointer',
                    borderColor: flyMode ? 'rgba(34,211,238,0.8)' : undefined,
                    color: flyMode ? '#67e8f9' : undefined
                  }}
                  onClick={() => setFlyMode((f) => !f)}
                >
                  <Wind size={13} /> {flyMode ? 'Jetpack: ON' : 'Jetpack: OFF'}
                </button>
              )}
              {viewMode === 'vr-stereo' && (
                <span className="vr-studio__hud-pill">
                  IPD
                  <input
                    type="range"
                    min={0.04}
                    max={0.11}
                    step={0.004}
                    value={stereoIpd}
                    onChange={(e) => setStereoIpd(Number(e.target.value))}
                    style={{ width: 64, accentColor: '#06b6d4' }}
                  />
                </span>
              )}
            </div>

            <div className="d-flex gap-2">
              {viewMode === 'editor' && (
                <>
                  <button
                    type="button"
                    className="vr-studio__hud-pill"
                    style={{ cursor: 'pointer', opacity: snapToGrid ? 1 : 0.65 }}
                    onClick={() => setSnapToGrid((s) => !s)}
                  >
                    <Grid size={13} /> Snap: {snapToGrid ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    className="vr-studio__hud-pill"
                    style={{ cursor: 'pointer' }}
                    onClick={setTopDownBlueprintView}
                    title="Switch to Top-Down Blueprint View for easy layout alignment"
                  >
                    <Eye size={13} /> Top-Down
                  </button>
                </>
              )}
              <button
                type="button"
                className="vr-studio__hud-pill"
                style={{ cursor: 'pointer' }}
                onClick={resetCamera}
              >
                <RotateCcw size={13} /> Reset View
              </button>
            </div>
          </div>

          {/* Floating 3D Gizmo Toolbar (Editor Mode) */}
          {viewMode === 'editor' && (
            <div
              className="vr-studio__gizmo-bar"
              aria-label="3D Transform Gizmo Tools"
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className={`vr-studio__gizmo-btn ${gizmoMode === 'translate' ? 'is-active' : ''}`}
                onClick={() => setGizmoMode('translate')}
                title="Move Gizmo (W)"
              >
                <Move size={13} /> Move (W)
              </button>
              <button
                type="button"
                className={`vr-studio__gizmo-btn ${gizmoMode === 'rotate' ? 'is-active' : ''}`}
                onClick={() => setGizmoMode('rotate')}
                title="Rotate Gizmo (E)"
              >
                <RotateCw size={13} /> Rotate (E)
              </button>
              <button
                type="button"
                className={`vr-studio__gizmo-btn ${gizmoMode === 'scale' ? 'is-active' : ''}`}
                onClick={() => setGizmoMode('scale')}
                title="Scale Gizmo (R)"
              >
                <Scaling size={13} /> Scale (R)
              </button>
            </div>
          )}

          {/* Tactical Mini-Radar (First-Person VR Mode) */}
          {viewMode === 'walkthrough' && (
            <div className="vr-studio__radar" aria-label="Tactical Mini-Radar">
              <div className="vr-studio__radar-grid" />
              {project.objects.map((o) => {
                const rx = 50 + (o.position[0] / 28) * 44;
                const rz = 50 + (o.position[2] / 28) * 44;
                if (rx < 6 || rx > 94 || rz < 6 || rz > 94) return null;
                return (
                  <span
                    key={o.id}
                    className="vr-studio__radar-dot"
                    style={{ left: `${rx}%`, top: `${rz}%`, backgroundColor: o.color, color: o.color }}
                  />
                );
              })}
              <span
                className="vr-studio__radar-player"
                style={{
                  left: `${Math.max(8, Math.min(92, 50 + (hudStats.posX / 28) * 44))}%`,
                  top: `${Math.max(8, Math.min(92, 50 + (hudStats.posZ / 28) * 44))}%`
                }}
              />
            </div>
          )}

          {/* Reticle + Gaze Prompt */}
          {viewMode === 'walkthrough' && (
            <>
              <div className={`vr-studio__reticle ${hoveredPrompt ? 'is-hovered' : ''}`} />
              {hoveredPrompt && <div className="vr-studio__gaze-prompt">{hoveredPrompt}</div>}
            </>
          )}

          {/* Dual-Eye Stereoscopic Lens Vignette */}
          {viewMode === 'vr-stereo' && (
            <div className="vr-studio__stereo-overlay">
              <div className="vr-studio__stereo-eye" />
              <div className="vr-studio__stereo-eye" />
            </div>
          )}

          {/* Hologram Info Popup */}
          {activeInfo && (
            <div
              className="vr-studio__info-popup"
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
            >
              <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                <div className="fw-bold" style={{ color: '#67e8f9', fontSize: '0.96rem' }}>
                  {activeInfo.title}
                </div>
                <button
                  type="button"
                  className="vr-studio__icon-btn"
                  style={{ padding: '0.2rem 0.35rem' }}
                  onClick={() => setActiveInfo(null)}
                >
                  <X size={13} />
                </button>
              </div>
              <p className="mb-0" style={{ fontSize: '0.84rem', color: '#e2e8f0', lineHeight: 1.45 }}>
                {activeInfo.body}
              </p>
            </div>
          )}

          {/* Interactive VR Quiz Quest Modal */}
          {activeQuiz && (
            <div
              className="vr-studio__info-popup"
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
            >
              <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                <div className="fw-bold d-flex align-items-center gap-2" style={{ color: '#67e8f9', fontSize: '0.94rem' }}>
                  <Trophy size={15} /> {activeQuiz.title}
                </div>
                <button
                  type="button"
                  className="vr-studio__icon-btn"
                  style={{ padding: '0.2rem 0.35rem' }}
                  onClick={() => setActiveQuiz(null)}
                >
                  <X size={13} />
                </button>
              </div>
              <p className="mb-2 fw-semibold" style={{ fontSize: '0.85rem', color: '#f8fafc' }}>
                {activeQuiz.quiz.question}
              </p>
              <div className="d-flex flex-column gap-2">
                {activeQuiz.quiz.options.map((opt, idx) => {
                  const isPicked = activeQuiz.picked === idx;
                  const isRight = activeQuiz.picked !== null && idx === activeQuiz.quiz.correctIndex;
                  const cls = isRight ? 'is-correct' : isPicked ? 'is-wrong' : '';
                  return (
                    <button
                      key={idx}
                      type="button"
                      className={`vr-studio__quiz-opt ${cls}`}
                      onClick={() => handlePickQuizOption(idx)}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {activeQuiz.picked !== null && activeQuiz.quiz.explanation && (
                <div
                  className="mt-2 p-2 rounded-3 d-flex align-items-start gap-2"
                  style={{ background: 'rgba(15,23,42,0.85)', fontSize: '0.76rem', color: '#cbd5e1' }}
                >
                  <CheckCircle2 size={14} style={{ color: '#34d399', flexShrink: 0, marginTop: 2 }} />
                  <span>{activeQuiz.quiz.explanation}</span>
                </div>
              )}
            </div>
          )}

          {toast && <div className="vr-studio__toast">{toast}</div>}

          {/* Bottom Controls + D-Pad */}
          <div
            className="vr-studio__hud-bottom"
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
          >
            <div className="vr-studio__controls-hint">
              {viewMode === 'editor' ? (
                <>
                  <strong>W/E/R</strong> 3D Gizmo · <strong>F</strong> Focus · <strong>Drag</strong> Orbit ·{' '}
                  <strong>Shift+Drag</strong> Pan · <strong>Scroll</strong> Zoom
                </>
              ) : viewMode === 'cinematic' ? (
                <>
                  <strong>Cinematic Showcase</strong> — Auto-orbiting your 3D world · Click <strong>Video</strong> to record a `.webm` tour!
                </>
              ) : (
                <>
                  <strong>WASD</strong> Walk · <strong>G</strong> Jetpack Fly · <strong>Space</strong> Jump/Up ·{' '}
                  <strong>Drag</strong> Look 360° · <strong>Click Object</strong> Trigger · <strong>Esc</strong> Exit
                </>
              )}
            </div>

            {(viewMode === 'walkthrough' || viewMode === 'vr-stereo') && (
              <div className="vr-studio__dpad" aria-label="On-screen VR movement controls">
                <div />
                <button
                  type="button"
                  className="vr-studio__dpad-btn"
                  onPointerDown={() => setVirtualKey('w', true)}
                  onPointerUp={() => setVirtualKey('w', false)}
                  onPointerLeave={() => setVirtualKey('w', false)}
                >
                  W
                </button>
                <div />
                <button
                  type="button"
                  className="vr-studio__dpad-btn"
                  onPointerDown={() => setVirtualKey('a', true)}
                  onPointerUp={() => setVirtualKey('a', false)}
                  onPointerLeave={() => setVirtualKey('a', false)}
                >
                  A
                </button>
                <button
                  type="button"
                  className="vr-studio__dpad-btn"
                  onPointerDown={() => setVirtualKey('s', true)}
                  onPointerUp={() => setVirtualKey('s', false)}
                  onPointerLeave={() => setVirtualKey('s', false)}
                >
                  S
                </button>
                <button
                  type="button"
                  className="vr-studio__dpad-btn"
                  onPointerDown={() => setVirtualKey('d', true)}
                  onPointerUp={() => setVirtualKey('d', false)}
                  onPointerLeave={() => setVirtualKey('d', false)}
                >
                  D
                </button>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT DOCK: INSPECTOR & HIERARCHY */}
        {!isImmersive && (
          <aside className="vr-studio__dock vr-studio__dock--right">
            <div className="vr-studio__dock-scroll">
              {selectedObject ? (
                <>
                  <div className="d-flex align-items-center justify-content-between">
                    <div className="vr-studio__section-label mb-0">Object Inspector</div>
                    <div className="d-flex gap-1">
                      <button
                        type="button"
                        className={`vr-studio__icon-btn ${selectedObject.locked ? 'is-on' : ''}`}
                        style={{
                          padding: '0.25rem 0.45rem',
                          color: selectedObject.locked ? '#fde047' : undefined,
                          borderColor: selectedObject.locked ? 'rgba(250, 204, 21, 0.55)' : undefined
                        }}
                        onClick={() => {
                          const nextLocked = !selectedObject.locked;
                          updateSelected({ locked: nextLocked });
                          showToast(nextLocked ? `Locked ${selectedObject.name}` : `Unlocked ${selectedObject.name}`);
                        }}
                        title={selectedObject.locked ? 'Unlock object' : 'Lock object in place'}
                      >
                        {selectedObject.locked ? <Lock size={12} /> : <Unlock size={12} />}
                      </button>
                      <button
                        type="button"
                        className="vr-studio__icon-btn"
                        style={{ padding: '0.25rem 0.45rem' }}
                        onClick={duplicateSelected}
                        title="Duplicate (Ctrl+D)"
                      >
                        <Copy size={12} />
                      </button>
                      <button
                        type="button"
                        className="vr-studio__icon-btn"
                        style={{ padding: '0.25rem 0.45rem', color: '#fda4af' }}
                        onClick={deleteSelected}
                        title="Delete (Del)"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  <div className="vr-studio__field">
                    <span className="vr-studio__field-row">Name</span>
                    <input
                      type="text"
                      className="vr-studio__input"
                      value={selectedObject.name}
                      onChange={(e) => updateSelected({ name: e.target.value })}
                    />
                  </div>

                  {(selectedObject.kind === 'text-banner' ||
                    selectedObject.kind === 'campus-gate' ||
                    selectedObject.kind === 'campus-classroom' ||
                    selectedObject.kind === 'campus-gym' ||
                    selectedObject.kind === 'campus-canteen') && (
                    <div className="vr-studio__field">
                      <span className="vr-studio__field-row">
                        {selectedObject.kind === 'text-banner' ? '3D Hologram Text' : 'Building / Gate Sign Text'}
                      </span>
                      <input
                        type="text"
                        className="vr-studio__input"
                        value={selectedObject.bannerText ?? ''}
                        onChange={(e) => updateSelected({ bannerText: e.target.value })}
                        placeholder="e.g. BLOCK A - SCIENCE"
                      />
                    </div>
                  )}

                  {/* Easy Mode 1-Click Move Pad OR Pro Mode X/Y/Z */}
                  {easyMode ? (
                    <div className="vr-studio__field">
                      <span className="vr-studio__field-row">Move Object (1-Click)</span>
                      <div className="vr-studio__nudge-grid">
                        <button type="button" className="vr-studio__nudge-btn" onClick={() => nudgeSelected(0, 0.5, 0)}>
                          ⬆ Up
                        </button>
                        <button type="button" className="vr-studio__nudge-btn" onClick={() => nudgeSelected(0, 0, -1)}>
                          ↑ Forward
                        </button>
                        <button type="button" className="vr-studio__nudge-btn" onClick={() => nudgeSelected(0, -0.5, 0)}>
                          ⬇ Down
                        </button>
                        <button type="button" className="vr-studio__nudge-btn" onClick={() => nudgeSelected(-1, 0, 0)}>
                          ← Left
                        </button>
                        <button type="button" className="vr-studio__nudge-btn" onClick={() => nudgeSelected(0, 0, 1)}>
                          ↓ Back
                        </button>
                        <button type="button" className="vr-studio__nudge-btn" onClick={() => nudgeSelected(1, 0, 0)}>
                          → Right
                        </button>
                      </div>
                      <div className="d-flex gap-1 mt-1">
                        <button
                          type="button"
                          className="vr-studio__nudge-btn flex-grow-1"
                          onClick={dropSelectedToGround}
                          title="Snap object flush onto the ground plane (Y = 0)"
                        >
                          ⬇ Drop to Ground
                        </button>
                        <button
                          type="button"
                          className="vr-studio__nudge-btn"
                          onClick={() => {
                            if (selectedObject.locked) {
                              showToast(`"${selectedObject.name}" is locked.`);
                              return;
                            }
                            updateSelected({ rotation: [0, 0, 0], scale: 1 });
                            showToast(`Reset rotation & scale on ${selectedObject.name}`);
                          }}
                          title="Reset rotation to 0° and scale to 1.0x"
                        >
                          ↺ 0° / 1x
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="vr-studio__field">
                      <span className="vr-studio__field-row">Position (X / Y / Z)</span>
                      <div className="vr-studio__axis-grid">
                        {(['X', 'Y', 'Z'] as const).map((axis, idx) => (
                          <div key={axis} className="vr-studio__field">
                            <span style={{ fontSize: '0.65rem', color: '#94a3b8' }}>{axis}</span>
                            <input
                              type="number"
                              step={snapToGrid ? 0.5 : 0.1}
                              className="vr-studio__input"
                              value={selectedObject.position[idx]}
                              onChange={(e) => {
                                const nextPos: [number, number, number] = [...selectedObject.position];
                                nextPos[idx] = Number(e.target.value) || 0;
                                updateSelected({ position: nextPos });
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="vr-studio__field">
                    <div className="vr-studio__field-row">
                      <span>Rotation Y</span>
                      <span>{Math.round(selectedObject.rotation[1])}°</span>
                    </div>
                    <input
                      type="range"
                      className="vr-studio__range"
                      min={-180}
                      max={180}
                      step={5}
                      value={selectedObject.rotation[1]}
                      onChange={(e) =>
                        updateSelected({
                          rotation: [
                            selectedObject.rotation[0],
                            Number(e.target.value),
                            selectedObject.rotation[2]
                          ]
                        })
                      }
                    />
                  </div>

                  <div className="vr-studio__field">
                    <div className="vr-studio__field-row">
                      <span>Scale</span>
                      <span>{selectedObject.scale.toFixed(2)}x</span>
                    </div>
                    <input
                      type="range"
                      className="vr-studio__range"
                      min={0.25}
                      max={4.5}
                      step={0.05}
                      value={selectedObject.scale}
                      onChange={(e) => updateSelected({ scale: Number(e.target.value) })}
                    />
                  </div>

                  <div className="vr-studio__field">
                    <span className="vr-studio__field-row">Color</span>
                    <div className="vr-studio__swatch-row">
                      {COLOR_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          className={`vr-studio__swatch ${selectedObject.color.toLowerCase() === hex ? 'is-active' : ''}`}
                          style={{ backgroundColor: hex }}
                          onClick={() => updateSelected({ color: hex })}
                          aria-label={`Set color ${hex}`}
                        />
                      ))}
                      <input
                        type="color"
                        value={selectedObject.color}
                        onChange={(e) => updateSelected({ color: e.target.value })}
                        style={{
                          width: 24,
                          height: 24,
                          border: 'none',
                          background: 'transparent',
                          cursor: 'pointer'
                        }}
                      />
                    </div>
                  </div>

                  <div className="vr-studio__field">
                    <span className="vr-studio__field-row">{easyMode ? 'Look / Style' : 'Material Shader'}</span>
                    <select
                      className="vr-studio__select"
                      value={selectedObject.material}
                      onChange={(e) => updateSelected({ material: e.target.value as VrMaterialStyle })}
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
                      <span>{selectedObject.emissiveIntensity.toFixed(1)}</span>
                    </div>
                    <input
                      type="range"
                      className="vr-studio__range"
                      min={0}
                      max={3}
                      step={0.1}
                      value={selectedObject.emissiveIntensity}
                      onChange={(e) => updateSelected({ emissiveIntensity: Number(e.target.value) })}
                    />
                  </div>

                  <button
                    type="button"
                    className={`vr-studio__icon-btn justify-content-center ${selectedObject.castLight ? 'is-on' : ''}`}
                    onClick={() => updateSelected({ castLight: !selectedObject.castLight })}
                  >
                    <Sparkles size={13} /> Emit Real-Time Point Light: {selectedObject.castLight ? 'ON' : 'OFF'}
                  </button>

                  <div className="vr-studio__field">
                    <span className="vr-studio__field-row">Motion Behavior</span>
                    <select
                      className="vr-studio__select"
                      value={selectedObject.animation}
                      onChange={(e) => updateSelected({ animation: e.target.value as VrAnimationMode })}
                    >
                      <option value="none">Static</option>
                      <option value="spin">Continuous Spin</option>
                      <option value="float">Zero-G Float</option>
                      <option value="pulse">Energy Pulse</option>
                      <option value="orbit">Orbit World Center</option>
                    </select>
                  </div>

                  {selectedObject.animation !== 'none' && (
                    <div className="vr-studio__field">
                      <div className="vr-studio__field-row">
                        <span>Motion Speed</span>
                        <span>{selectedObject.animationSpeed.toFixed(1)}x</span>
                      </div>
                      <input
                        type="range"
                        className="vr-studio__range"
                        min={0.2}
                        max={3}
                        step={0.1}
                        value={selectedObject.animationSpeed}
                        onChange={(e) => updateSelected({ animationSpeed: Number(e.target.value) })}
                      />
                    </div>
                  )}

                  {/* VR Interactive Trigger */}
                  <div className="vr-studio__field">
                    <span className="vr-studio__field-row">VR Click / Gaze Action</span>
                    <select
                      className="vr-studio__select"
                      value={selectedObject.interaction}
                      onChange={(e) => {
                        const nextAction = e.target.value as VrInteractionAction;
                        updateSelected({
                          interaction: nextAction,
                          quiz:
                            nextAction === 'quiz' && !selectedObject.quiz
                              ? {
                                  question: 'What STEAM concept does this object represent?',
                                  options: ['Physics & Energy', 'Biology & Life', 'Engineering Design'],
                                  correctIndex: 0,
                                  explanation: 'Great job completing this VR Quest checkpoint!'
                                }
                              : selectedObject.quiz
                        });
                      }}
                    >
                      <option value="none">None</option>
                      <option value="info">Show Hologram Info Card</option>
                      <option value="quiz">Interactive VR Quiz Quest</option>
                      <option value="teleport">Teleport Player Here</option>
                      <option value="burst">Plasma Shockwave Burst</option>
                      <option value="synth-pad">Musical Synth Pad</option>
                      <option value="chime">Play Spatial Chime</option>
                    </select>
                  </div>

                  {selectedObject.interaction === 'synth-pad' && (
                    <div className="vr-studio__field">
                      <span className="vr-studio__field-row">Musical Synth Note</span>
                      <select
                        className="vr-studio__select"
                        value={selectedObject.synthNoteHz ?? 440}
                        onChange={(e) => updateSelected({ synthNoteHz: Number(e.target.value) })}
                      >
                        {SYNTH_NOTES.map((n) => (
                          <option key={n.hz} value={n.hz}>
                            {n.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {selectedObject.interaction === 'info' && (
                    <>
                      <div className="vr-studio__field">
                        <span className="vr-studio__field-row">Hotspot Title</span>
                        <input
                          type="text"
                          className="vr-studio__input"
                          value={selectedObject.infoTitle ?? ''}
                          onChange={(e) => updateSelected({ infoTitle: e.target.value })}
                        />
                      </div>
                      <div className="vr-studio__field">
                        <span className="vr-studio__field-row">Hotspot Lore / Note</span>
                        <textarea
                          rows={2}
                          className="vr-studio__textarea"
                          value={selectedObject.infoBody ?? ''}
                          onChange={(e) => updateSelected({ infoBody: e.target.value })}
                        />
                      </div>
                    </>
                  )}

                  {selectedObject.interaction === 'quiz' && selectedObject.quiz && (
                    <>
                      <div className="vr-studio__field">
                        <span className="vr-studio__field-row">Quiz Question</span>
                        <textarea
                          rows={2}
                          className="vr-studio__textarea"
                          value={selectedObject.quiz.question}
                          onChange={(e) =>
                            updateSelected({
                              quiz: { ...selectedObject.quiz!, question: e.target.value }
                            })
                          }
                        />
                      </div>
                      {selectedObject.quiz.options.map((opt, idx) => (
                        <div key={idx} className="vr-studio__field">
                          <span className="vr-studio__field-row">
                            Option {idx + 1} {selectedObject.quiz?.correctIndex === idx ? '✓ (Correct)' : ''}
                          </span>
                          <input
                            type="text"
                            className="vr-studio__input"
                            value={opt}
                            onChange={(e) => {
                              const nextOpts: [string, string, string] = [...selectedObject.quiz!.options];
                              nextOpts[idx] = e.target.value;
                              updateSelected({
                                quiz: { ...selectedObject.quiz!, options: nextOpts }
                              });
                            }}
                          />
                        </div>
                      ))}
                      <div className="vr-studio__field">
                        <span className="vr-studio__field-row">Correct Option</span>
                        <select
                          className="vr-studio__select"
                          value={selectedObject.quiz.correctIndex}
                          onChange={(e) =>
                            updateSelected({
                              quiz: { ...selectedObject.quiz!, correctIndex: Number(e.target.value) }
                            })
                          }
                        >
                          <option value={0}>Option 1</option>
                          <option value={1}>Option 2</option>
                          <option value={2}>Option 3</option>
                        </select>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <div
                  style={{
                    padding: '0.9rem',
                    borderRadius: '12px',
                    background: 'rgba(30,41,59,0.4)',
                    border: '1px dashed rgba(148,163,184,0.22)',
                    fontSize: '0.76rem',
                    color: '#94a3b8'
                  }}
                >
                  Select any 3D object to drag it with the live <strong>W/E/R 3D Gizmo</strong> or edit its shader, point light, animation, and VR Quiz/Teleport trigger.
                </div>
              )}

              {/* Scene Hierarchy */}
              <div style={{ borderTop: '1px solid rgba(148,163,184,0.14)', paddingTop: '0.7rem' }}>
                <div className="vr-studio__section-label">Scene Hierarchy ({project.objects.length})</div>
                <div className="d-flex flex-column gap-1">
                  {project.objects.map((obj) => (
                    <button
                      key={obj.id}
                      type="button"
                      className={`vr-studio__hierarchy-item ${selectedId === obj.id ? 'is-selected' : ''}`}
                      onClick={() => {
                        setSelectedId(obj.id);
                        orbitGoalRef.current = null;
                        orbitRef.current.target.set(obj.position[0], obj.position[1], obj.position[2]);
                      }}
                    >
                      <span className="d-flex align-items-center gap-2 text-truncate">
                        <span
                          className="vr-studio__asset-dot"
                          style={{ backgroundColor: obj.color, color: obj.color, flexShrink: 0 }}
                        />
                        <span className="text-truncate">{obj.name}</span>
                      </span>
                      <span style={{ fontSize: '0.62rem', color: '#64748b', textTransform: 'uppercase' }}>
                        {obj.interaction === 'quiz' ? 'QUIZ' : obj.animation !== 'none' ? obj.animation : obj.kind.split('-')[0]}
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
