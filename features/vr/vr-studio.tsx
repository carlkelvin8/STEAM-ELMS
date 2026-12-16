'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Camera,
  Compass,
  Copy,
  Download,
  Eye,
  FolderOpen,
  Gamepad2,
  Glasses,
  Grid,
  Layers,
  Maximize2,
  Minimize2,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import { vrAudio } from '@/features/vr/vr-audio';
import {
  buildAtmosphereParticles,
  buildEnvironmentGround,
  buildSelectionRing,
  buildSkyDome,
  buildVrObjectGroup,
  disposeObject3D
} from '@/features/vr/vr-scene-builder';
import { VR_WORLD_TEMPLATES } from '@/features/vr/vr-templates';
import {
  VR_ASSET_CATALOG,
  VR_ENVIRONMENTS,
  type VrAnimationMode,
  type VrAssetCatalogItem,
  type VrEnvironmentId,
  type VrInteractionAction,
  type VrMaterialStyle,
  type VrSceneObject,
  type VrViewMode,
  type VrWorldProject
} from '@/features/vr/vr-types';
import '@/features/vr/vr-studio.css';

const STORAGE_KEY = 'steam-ccw-vr-worlds-v1';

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

function cloneProject(project: VrWorldProject): VrWorldProject {
  return JSON.parse(JSON.stringify(project)) as VrWorldProject;
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function VrCreatorStudio() {
  const [project, setProject] = useState<VrWorldProject>(() => cloneProject(VR_WORLD_TEMPLATES[0]));
  const [history, setHistory] = useState<VrWorldProject[]>([]);
  const [savedWorlds, setSavedWorlds] = useState<VrWorldProject[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(VR_WORLD_TEMPLATES[0].objects[1]?.id ?? null);
  const [viewMode, setViewMode] = useState<VrViewMode>('editor');
  const [leftTab, setLeftTab] = useState<'objects' | 'world' | 'saved'>('objects');
  const [placingAsset, setPlacingAsset] = useState<VrAssetCatalogItem | null>(null);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [audioOn, setAudioOn] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [stereoIpd, setStereoIpd] = useState(0.064);
  const [xrSupported, setXrSupported] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [activeInfo, setActiveInfo] = useState<{ title: string; body: string } | null>(null);
  const [hudStats, setHudStats] = useState({ fps: 60, heading: 0, posX: 0, posZ: 11 });

  const studioRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Three.js mutable refs
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const stereoCameraRef = useRef<THREE.StereoCamera | null>(null);
  const objectsRootRef = useRef<THREE.Group | null>(null);
  const envRootRef = useRef<THREE.Group | null>(null);
  const selectionRingRef = useRef<THREE.Mesh | null>(null);
  const particlesRef = useRef<THREE.Points | null>(null);

  // Live state mirrors for the 60fps animation loop
  const projectRef = useRef(project);
  const viewModeRef = useRef(viewMode);
  const selectedIdRef = useRef(selectedId);
  const placingAssetRef = useRef(placingAsset);
  const snapRef = useRef(snapToGrid);
  const stereoIpdRef = useRef(stereoIpd);
  const audioOnRef = useRef(audioOn);

  projectRef.current = project;
  viewModeRef.current = viewMode;
  selectedIdRef.current = selectedId;
  placingAssetRef.current = placingAsset;
  snapRef.current = snapToGrid;
  stereoIpdRef.current = stereoIpd;
  audioOnRef.current = audioOn;

  // Camera controller refs
  const orbitRef = useRef({
    yaw: 0.42,
    pitch: 0.36,
    distance: 15.5,
    target: new THREE.Vector3(0, 1.8, 0)
  });

  const fpRef = useRef({
    pos: new THREE.Vector3(0, 1.75, 11.5),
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
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  // Load saved worlds & check WebXR support
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as VrWorldProject[];
        if (Array.isArray(parsed)) setSavedWorlds(parsed);
      }
    } catch {
      // ignore storage errors
    }

    const nav = navigator as Navigator & {
      xr?: { isSessionSupported?: (mode: string) => Promise<boolean> };
    };
    if (nav.xr?.isSessionSupported) {
      nav.xr
        .isSessionSupported('immersive-vr')
        .then((ok) => setXrSupported(Boolean(ok)))
        .catch(() => setXrSupported(false));
    }
  }, []);

  // Fullscreen listener
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Spatial ambient audio management
  useEffect(() => {
    const preset = VR_ENVIRONMENTS[project.environment];
    if (audioOn) {
      vrAudio.startAmbient(preset.audioBaseHz);
    } else {
      vrAudio.stopAmbient();
    }
    return () => {
      vrAudio.stopAmbient();
    };
  }, [audioOn, project.environment]);

  // Helper to commit project mutations with undo history
  const commitProject = useCallback((updater: (prev: VrWorldProject) => VrWorldProject) => {
    setProject((prev) => {
      setHistory((h) => [...h.slice(-19), cloneProject(prev)]);
      const next = updater(prev);
      return { ...next, updatedAt: new Date().toISOString() };
    });
  }, []);

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setProject(previous);
      showToast('Undid last change');
      return h.slice(0, -1);
    });
  }, [showToast]);

  const spawnAsset = useCallback(
    (asset: VrAssetCatalogItem, pos?: [number, number, number]) => {
      const id = makeId('obj');
      const offsetAngle = Math.random() * Math.PI * 2;
      const fallbackPos: [number, number, number] = [
        Math.round(Math.cos(offsetAngle) * 3.5 * 2) / 2,
        asset.defaultY,
        Math.round(Math.sin(offsetAngle) * 3.5 * 2) / 2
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
        emissiveIntensity: asset.defaultMaterial === 'neon' || asset.defaultMaterial === 'hologram' ? 1.5 : 0.4,
        animation: asset.defaultAnimation,
        animationSpeed: 1,
        interaction: asset.kind === 'torus-portal' ? 'teleport' : asset.kind === 'info-monolith' ? 'info' : 'burst',
        infoTitle: asset.label,
        infoBody: asset.description
      };

      commitProject((prev) => ({
        ...prev,
        objects: [...prev.objects, newObj]
      }));
      setSelectedId(id);
      if (audioOnRef.current) vrAudio.playChime('place');
      showToast(`Added ${asset.label}`);
    },
    [commitProject, showToast]
  );

  const selectedObject = useMemo(
    () => project.objects.find((o) => o.id === selectedId) ?? null,
    [project.objects, selectedId]
  );

  const updateSelected = useCallback(
    (patch: Partial<VrSceneObject>) => {
      if (!selectedId) return;
      setProject((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        objects: prev.objects.map((o) => (o.id === selectedId ? { ...o, ...patch } : o))
      }));
    },
    [selectedId]
  );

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
    const targetName = selectedObject?.name ?? 'object';
    commitProject((prev) => ({
      ...prev,
      objects: prev.objects.filter((o) => o.id !== selectedId)
    }));
    setSelectedId(null);
    showToast(`Removed ${targetName}`);
  }, [commitProject, selectedId, selectedObject?.name, showToast]);

  // Keyboard shortcuts + WASD movement listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (isTyping) return;

      const key = e.key.toLowerCase();
      keysRef.current[key] = true;

      if (e.key === 'Escape') {
        if (placingAssetRef.current) {
          setPlacingAsset(null);
        } else if (viewModeRef.current !== 'editor') {
          setViewMode('editor');
        }
      }

      if (viewModeRef.current === 'editor') {
        if ((e.ctrlKey || e.metaKey) && key === 'z') {
          e.preventDefault();
          handleUndo();
        } else if ((e.ctrlKey || e.metaKey) && key === 'd' && selectedIdRef.current) {
          e.preventDefault();
          duplicateSelected();
        } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIdRef.current) {
          e.preventDefault();
          deleteSelected();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [deleteSelected, duplicateSelected, handleUndo]);

  // Mobile gyroscope look in VR modes
  useEffect(() => {
    if (viewMode === 'editor') return;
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

  // Initialize Three.js WebGL Renderer + Scene + Main Loop
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      70,
      Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight),
      0.1,
      260
    );
    cameraRef.current = camera;

    const stereoCam = new THREE.StereoCamera();
    stereoCam.eyeSep = stereoIpdRef.current;
    stereoCameraRef.current = stereoCam;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.xr.enabled = true;
    rendererRef.current = renderer;

    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const envRoot = new THREE.Group();
    envRoot.name = '__env__';
    scene.add(envRoot);
    envRootRef.current = envRoot;

    const objectsRoot = new THREE.Group();
    objectsRoot.name = '__objects__';
    scene.add(objectsRoot);
    objectsRootRef.current = objectsRoot;

    const selRing = buildSelectionRing();
    scene.add(selRing);
    selectionRingRef.current = selRing;

    const resizeObserver = new ResizeObserver(() => {
      if (!host || !rendererRef.current || !cameraRef.current) return;
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    });
    resizeObserver.observe(host);

    let lastTime = performance.now();
    let fpsFrames = 0;
    let lastFpsCheck = performance.now();

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const elapsed = now * 0.001;

      fpsFrames += 1;
      if (now - lastFpsCheck >= 500) {
        const fps = Math.round((fpsFrames * 1000) / (now - lastFpsCheck));
        const mode = viewModeRef.current;
        const yawDeg =
          mode === 'editor'
            ? Math.round(((orbitRef.current.yaw * 180) / Math.PI + 360) % 360)
            : Math.round((((-fpRef.current.yaw * 180) / Math.PI) % 360 + 360) % 360);
        setHudStats({
          fps,
          heading: yawDeg,
          posX: Math.round(fpRef.current.pos.x * 10) / 10,
          posZ: Math.round(fpRef.current.pos.z * 10) / 10
        });
        fpsFrames = 0;
        lastFpsCheck = now;
      }

      // Animate atmospheric particles
      if (particlesRef.current) {
        const envId = projectRef.current.environment;
        if (envId === 'ocean-abyss') {
          particlesRef.current.rotation.y += dt * 0.05;
          particlesRef.current.position.y = ((elapsed * 0.6) % 6) - 2;
        } else if (envId === 'alpine-aurora') {
          particlesRef.current.rotation.y += dt * 0.04;
          particlesRef.current.position.y = -((elapsed * 0.8) % 6) + 3;
        } else {
          particlesRef.current.rotation.y += dt * 0.025;
        }
      }

      // Animate user-placed 3D objects
      const objMap = new Map(projectRef.current.objects.map((o) => [o.id, o]));
      if (objectsRootRef.current) {
        for (const child of objectsRootRef.current.children) {
          const data = objMap.get(child.name);
          if (!data) continue;

          // Sub-part animations (electrons, drone rotors, beacon cores)
          child.traverse((sub) => {
            if (sub.userData?.subSpin) {
              sub.rotation.y += dt * Number(sub.userData.subSpin) * data.animationSpeed;
            }
          });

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

          // Burst feedback scale pop
          const burstUntil = burstTimersRef.current[data.id];
          if (burstUntil && now < burstUntil) {
            const rem = (burstUntil - now) / 550;
            child.scale.setScalar(data.scale * (1 + Math.sin(rem * Math.PI) * 0.38));
          }
        }
      }

      // Update selection halo ring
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

      // Camera movement
      const mode = viewModeRef.current;
      if (mode === 'editor') {
        const orb = orbitRef.current;
        const x = orb.target.x + orb.distance * Math.sin(orb.yaw) * Math.cos(orb.pitch);
        const y = orb.target.y + orb.distance * Math.sin(orb.pitch);
        const z = orb.target.z + orb.distance * Math.cos(orb.yaw) * Math.cos(orb.pitch);
        camera.position.set(x, Math.max(0.5, y), z);
        camera.lookAt(orb.target);
      } else {
        // First-Person / Stereoscopic VR locomotion
        const fp = fpRef.current;
        const keys = keysRef.current;
        const speed = (keys['shift'] ? 9.5 : 5.2) * dt;
        const forward = new THREE.Vector3(-Math.sin(fp.yaw), 0, -Math.cos(fp.yaw));
        const right = new THREE.Vector3(Math.cos(fp.yaw), 0, -Math.sin(fp.yaw));

        if (keys['w'] || keys['arrowup']) fp.pos.addScaledVector(forward, speed);
        if (keys['s'] || keys['arrowdown']) fp.pos.addScaledVector(forward, -speed);
        if (keys['d'] || keys['arrowright']) fp.pos.addScaledVector(right, speed);
        if (keys['a'] || keys['arrowleft']) fp.pos.addScaledVector(right, -speed);

        // Jump physics
        if (keys[' '] && fp.onGround) {
          fp.velY = 6.2;
          fp.onGround = false;
        }
        fp.velY -= 16.5 * dt;
        fp.pos.y += fp.velY * dt;
        if (fp.pos.y <= 1.75) {
          fp.pos.y = 1.75;
          fp.velY = 0;
          fp.onGround = true;
        }

        // Clamp within world bounds
        fp.pos.x = THREE.MathUtils.clamp(fp.pos.x, -58, 58);
        fp.pos.z = THREE.MathUtils.clamp(fp.pos.z, -58, 58);

        camera.position.copy(fp.pos);
        const euler = new THREE.Euler(fp.pitch, fp.yaw, 0, 'YXZ');
        camera.quaternion.setFromEuler(euler);
      }

      // Render (Standard or Side-by-Side Stereoscopic Dual-Eye VR)
      if (mode === 'vr-stereo' && !renderer.xr.isPresenting) {
        const size = renderer.getSize(new THREE.Vector2());
        const halfW = Math.floor(size.x / 2);
        const fullH = size.y;
        stereoCam.eyeSep = stereoIpdRef.current;
        camera.updateMatrixWorld();
        stereoCam.update(camera);

        renderer.setScissorTest(true);
        // Left eye
        renderer.setScissor(0, 0, halfW, fullH);
        renderer.setViewport(0, 0, halfW, fullH);
        renderer.render(scene, stereoCam.cameraL);
        // Right eye
        renderer.setScissor(halfW, 0, size.x - halfW, fullH);
        renderer.setViewport(halfW, 0, size.x - halfW, fullH);
        renderer.render(scene, stereoCam.cameraR);
        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, size.x, fullH);
      } else {
        renderer.setScissorTest(false);
        renderer.render(scene, camera);
      }
    };

    renderer.setAnimationLoop(animate);

    return () => {
      renderer.setAnimationLoop(null);
      resizeObserver.disconnect();
      disposeObject3D(scene);
      renderer.dispose();
    };
  }, []);

  // Rebuild environment (skybox, fog, lights, ground, particles) when environment/lighting changes
  useEffect(() => {
    const scene = sceneRef.current;
    const envRoot = envRootRef.current;
    if (!scene || !envRoot) return;

    while (envRoot.children.length > 0) {
      const child = envRoot.children[0];
      envRoot.remove(child);
      disposeObject3D(child);
    }

    const preset = VR_ENVIRONMENTS[project.environment];
    scene.fog = new THREE.FogExp2(preset.fogColor, project.lighting.fogDensity);
    scene.background = new THREE.Color(preset.skyTop);

    envRoot.add(buildSkyDome(project.environment));
    envRoot.add(buildEnvironmentGround(project.environment, project.lighting));

    const particles = buildAtmosphereParticles(project.environment, project.lighting.particleCount);
    particlesRef.current = particles;
    envRoot.add(particles);

    // Lighting rig
    const hemi = new THREE.HemisphereLight(
      preset.ambientColor,
      preset.groundColor,
      project.lighting.ambientIntensity
    );
    envRoot.add(hemi);

    const sun = new THREE.DirectionalLight(preset.sunColor, project.lighting.sunIntensity);
    sun.position.set(16, 26, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 90;
    sun.shadow.camera.left = -28;
    sun.shadow.camera.right = 28;
    sun.shadow.camera.top = 28;
    sun.shadow.camera.bottom = -28;
    envRoot.add(sun);

    if (project.lighting.bloomGlow) {
      const accentLight1 = new THREE.PointLight(preset.accentColor, 3.5, 36);
      accentLight1.position.set(-10, 7, -8);
      envRoot.add(accentLight1);

      const accentLight2 = new THREE.PointLight(preset.gridColor, 3.0, 36);
      accentLight2.position.set(10, 6, 8);
      envRoot.add(accentLight2);
    }
  }, [project.environment, project.lighting]);

  // Sync user 3D objects into the Three.js scene
  useEffect(() => {
    const root = objectsRootRef.current;
    if (!root) return;

    while (root.children.length > 0) {
      const child = root.children[0];
      root.remove(child);
      disposeObject3D(child);
    }

    for (const obj of project.objects) {
      root.add(buildVrObjectGroup(obj));
    }
  }, [project.objects]);

  // Viewport pointer interaction (orbit/look + raycast select/place/trigger)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = {
      active: true,
      button: e.button,
      moved: false,
      lastX: e.clientX,
      lastY: e.clientY
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    if (Math.abs(dx) + Math.abs(dy) > 3) dragRef.current.moved = true;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;

    if (viewMode === 'editor') {
      const orb = orbitRef.current;
      if (dragRef.current.button === 2 || e.shiftKey) {
        // Pan target
        const panSpeed = orb.distance * 0.0014;
        const right = new THREE.Vector3(Math.cos(orb.yaw), 0, -Math.sin(orb.yaw));
        const forward = new THREE.Vector3(-Math.sin(orb.yaw), 0, -Math.cos(orb.yaw));
        orb.target.addScaledVector(right, -dx * panSpeed);
        orb.target.addScaledVector(forward, dy * panSpeed);
      } else {
        orb.yaw -= dx * 0.0065;
        orb.pitch = THREE.MathUtils.clamp(orb.pitch + dy * 0.0055, 0.06, 1.42);
      }
    } else {
      fpRef.current.yaw -= dx * 0.0042;
      fpRef.current.pitch = THREE.MathUtils.clamp(fpRef.current.pitch - dy * 0.0038, -1.25, 1.25);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const wasClick = !dragRef.current.moved;
    dragRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (!wasClick) return;

    const host = canvasHostRef.current;
    const camera = cameraRef.current;
    const objectsRoot = objectsRootRef.current;
    const envRoot = envRootRef.current;
    if (!host || !camera || !objectsRoot || !envRoot) return;

    const rect = host.getBoundingClientRect();
    let ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    if (viewMode === 'vr-stereo') {
      // Map left or right eye half to full NDC
      const relX = (e.clientX - rect.left) / rect.width;
      const halfRel = relX < 0.5 ? relX * 2 : (relX - 0.5) * 2;
      ndcX = halfRel * 2 - 1;
    }

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);

    // Click-to-place mode in Editor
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

    // Raycast against placed 3D objects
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
        // Trigger VR interaction!
        if (hitObj.interaction === 'info') {
          setActiveInfo({
            title: hitObj.infoTitle || hitObj.name,
            body: hitObj.infoBody || 'Interactive VR STEAM object.'
          });
          if (audioOn) vrAudio.playChime('chime');
        } else if (hitObj.interaction === 'teleport') {
          fpRef.current.pos.set(hitObj.position[0], 1.75, hitObj.position[2] + 2.8);
          if (audioOn) vrAudio.playChime('teleport');
          showToast(`Teleported to ${hitObj.name}`);
        } else if (hitObj.interaction === 'burst') {
          burstTimersRef.current[hitObj.id] = performance.now() + 550;
          if (audioOn) vrAudio.playChime('burst');
          showToast(`${hitObj.name} energy surge!`);
        } else if (hitObj.interaction === 'chime') {
          burstTimersRef.current[hitObj.id] = performance.now() + 400;
          vrAudio.playChime('chime');
          showToast(`Resonance triggered on ${hitObj.name}`);
        }
      }
    } else if (viewMode === 'editor') {
      setSelectedId(null);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (viewMode !== 'editor') return;
    orbitRef.current.distance = THREE.MathUtils.clamp(
      orbitRef.current.distance + e.deltaY * 0.012,
      4.5,
      48
    );
  };

  // Save / Load / Export / Import / Snapshot / WebXR
  const handleSaveWorld = () => {
    const updated: VrWorldProject = { ...project, updatedAt: new Date().toISOString() };
    const nextList = [updated, ...savedWorlds.filter((w) => w.id !== updated.id)].slice(0, 12);
    setSavedWorlds(nextList);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
      showToast(`Saved "${updated.name}" to My VR Worlds`);
    } catch {
      showToast('Could not save to local storage');
    }
  };

  const handleDeleteSavedWorld = (id: string) => {
    const nextList = savedWorlds.filter((w) => w.id !== id);
    setSavedWorlds(nextList);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
    } catch {
      // ignore
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'vr-world'}.vrworld.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported .vrworld.json file');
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
        setProject(cloneProject({ ...parsed, id: makeId('world') }));
        setSelectedId(parsed.objects[0]?.id ?? null);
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
    showToast('Captured 3D VR snapshot!');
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

  const switchEnvironment = (envId: VrEnvironmentId) => {
    const preset = VR_ENVIRONMENTS[envId];
    commitProject((prev) => ({
      ...prev,
      environment: envId,
      lighting: {
        ...prev.lighting,
        ambientIntensity: preset.defaultAmbient,
        sunIntensity: preset.defaultSun,
        fogDensity: preset.defaultFogDensity
      }
    }));
    showToast(`Environment: ${preset.name}`);
  };

  const loadTemplate = (tpl: VrWorldProject) => {
    const copy = cloneProject(tpl);
    copy.id = makeId('world');
    setProject(copy);
    setSelectedId(copy.objects[0]?.id ?? null);
    setActiveInfo(null);
    showToast(`Loaded template: ${tpl.name}`);
  };

  const resetCamera = () => {
    orbitRef.current = {
      yaw: 0.42,
      pitch: 0.36,
      distance: 15.5,
      target: new THREE.Vector3(0, 1.8, 0)
    };
    fpRef.current = {
      pos: new THREE.Vector3(0, 1.75, 11.5),
      yaw: 0,
      pitch: 0,
      velY: 0,
      onGround: true
    };
  };

  const setVirtualKey = (key: string, down: boolean) => {
    keysRef.current[key] = down;
  };

  const categories: Array<VrAssetCatalogItem['category']> = [
    'STEAM & Sci-Fi',
    'Architecture',
    'Primitives'
  ];

  const isImmersive = viewMode !== 'editor';

  return (
    <div
      ref={studioRef}
      className={`vr-studio ${isFullscreen ? 'vr-studio--fullscreen' : ''}`}
    >
      {/* Hidden JSON importer */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.vrworld.json"
        style={{ display: 'none' }}
        onChange={handleImportJson}
      />

      {/* Top Command Bar */}
      <div className="vr-studio__topbar">
        <div className="vr-studio__title-group">
          <span className="vr-studio__badge">
            <Sparkles size={13} /> VR Studio 3D
          </span>
          <input
            type="text"
            className="vr-studio__name-input"
            value={project.name}
            aria-label="VR World Name"
            onChange={(e) => setProject((p) => ({ ...p, name: e.target.value }))}
          />
        </div>

        {/* 3 View Modes */}
        <div className="vr-studio__modes" role="tablist" aria-label="VR Studio Modes">
          <button
            type="button"
            className={`vr-studio__mode-btn ${viewMode === 'editor' ? 'is-active' : ''}`}
            onClick={() => {
              setViewMode('editor');
              setActiveInfo(null);
            }}
          >
            <Layers size={15} /> Studio Editor
          </button>
          <button
            type="button"
            className={`vr-studio__mode-btn ${viewMode === 'walkthrough' ? 'is-active' : ''}`}
            onClick={() => {
              setViewMode('walkthrough');
              setPlacingAsset(null);
              showToast('First-Person VR: WASD to move, drag to look, click objects!');
            }}
          >
            <Gamepad2 size={15} /> First-Person VR
          </button>
          <button
            type="button"
            className={`vr-studio__mode-btn ${viewMode === 'vr-stereo' ? 'is-active' : ''}`}
            onClick={() => {
              setViewMode('vr-stereo');
              setPlacingAsset(null);
              showToast('Dual-Eye Stereoscopic VR active — enter Fullscreen for Headset!');
            }}
          >
            <Glasses size={15} /> Dual-Eye VR
          </button>
        </div>

        {/* Quick Actions */}
        <div className="vr-studio__actions">
          {xrSupported && (
            <button
              type="button"
              className="vr-studio__icon-btn vr-studio__icon-btn--accent"
              onClick={handleEnterWebXR}
            >
              <Eye size={14} /> WebXR Headset
            </button>
          )}
          <button
            type="button"
            className={`vr-studio__icon-btn ${audioOn ? 'is-on' : ''}`}
            onClick={() => setAudioOn((v) => !v)}
            title="Toggle Spatial Ambient Audio"
          >
            {audioOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
            <span className="d-none d-xl-inline">Audio</span>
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
            onClick={handleSaveWorld}
            title="Save VR World"
          >
            <Save size={14} />
            <span className="d-none d-xl-inline">Save</span>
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
            className="vr-studio__icon-btn"
            onClick={handleToggleFullscreen}
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <div className={`vr-studio__workspace ${isImmersive ? 'vr-studio__workspace--immersive' : ''}`}>
        {/* LEFT DOCK: Asset Library / Environment / Saved Worlds */}
        {!isImmersive && (
          <aside className="vr-studio__dock">
            <div className="vr-studio__dock-tabs">
              <button
                type="button"
                className={`vr-studio__dock-tab ${leftTab === 'objects' ? 'is-active' : ''}`}
                onClick={() => setLeftTab('objects')}
              >
                3D Assets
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
                  {placingAsset ? (
                    <div
                      style={{
                        padding: '0.6rem',
                        borderRadius: '10px',
                        background: 'rgba(6,182,212,0.18)',
                        border: '1px solid rgba(34,211,238,0.5)',
                        fontSize: '0.75rem'
                      }}
                    >
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <strong>Click ground to place: {placingAsset.label}</strong>
                        <button
                          type="button"
                          className="vr-studio__icon-btn"
                          style={{ padding: '0.15rem 0.35rem' }}
                          onClick={() => setPlacingAsset(null)}
                        >
                          <X size={12} />
                        </button>
                      </div>
                      <span style={{ color: '#94a3b8' }}>Or press Esc to cancel placement.</span>
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                      Click any asset to spawn it, or Shift-click to place directly on the ground.
                    </div>
                  )}

                  {categories.map((cat) => (
                    <div key={cat}>
                      <div className="vr-studio__section-label">{cat}</div>
                      <div className="vr-studio__asset-grid">
                        {VR_ASSET_CATALOG.filter((a) => a.category === cat).map((asset) => (
                          <button
                            key={asset.kind}
                            type="button"
                            className="vr-studio__asset-card"
                            onClick={(ev) => {
                              if (ev.shiftKey) {
                                setPlacingAsset(asset);
                                showToast(`Click the 3D ground to place ${asset.label}`);
                              } else {
                                spawnAsset(asset);
                              }
                            }}
                          >
                            <div className="d-flex align-items-center justify-content-between w-100">
                              <span
                                className="vr-studio__asset-dot"
                                style={{ backgroundColor: asset.defaultColor, color: asset.defaultColor }}
                              />
                              <Plus size={12} style={{ color: '#64748b' }} />
                            </div>
                            <span className="vr-studio__asset-name">{asset.label}</span>
                            <span className="vr-studio__asset-desc">{asset.description}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </>
              )}

              {leftTab === 'world' && (
                <>
                  <div>
                    <div className="vr-studio__section-label">Immersive Skyboxes</div>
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
                            <div style={{ fontSize: '0.78rem', fontWeight: 700 }}>{env.name}</div>
                            <div style={{ fontSize: '0.66rem', color: '#94a3b8', lineHeight: 1.25 }}>
                              {env.tagline}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="vr-studio__section-label">Atmosphere & Lighting</div>
                    <div className="d-flex flex-column gap-2">
                      <div className="vr-studio__field">
                        <div className="vr-studio__field-row">
                          <span>Ambient Light</span>
                          <span>{project.lighting.ambientIntensity.toFixed(2)}</span>
                        </div>
                        <input
                          type="range"
                          className="vr-studio__range"
                          min={0.15}
                          max={2}
                          step={0.05}
                          value={project.lighting.ambientIntensity}
                          onChange={(e) =>
                            setProject((p) => ({
                              ...p,
                              lighting: { ...p.lighting, ambientIntensity: Number(e.target.value) }
                            }))
                          }
                        />
                      </div>

                      <div className="vr-studio__field">
                        <div className="vr-studio__field-row">
                          <span>Sun Intensity</span>
                          <span>{project.lighting.sunIntensity.toFixed(2)}</span>
                        </div>
                        <input
                          type="range"
                          className="vr-studio__range"
                          min={0.2}
                          max={3}
                          step={0.1}
                          value={project.lighting.sunIntensity}
                          onChange={(e) =>
                            setProject((p) => ({
                              ...p,
                              lighting: { ...p.lighting, sunIntensity: Number(e.target.value) }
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
                          max={1800}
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

                      <div className="d-flex gap-2 mt-1">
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
                          <Grid size={13} /> Grid
                        </button>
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
                          <Sparkles size={13} /> Neon Lights
                        </button>
                      </div>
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
                            <div style={{ fontSize: '0.66rem', color: '#94a3b8' }}>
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
                              fogDensity: 0.009,
                              particleCount: 400,
                              bloomGlow: true,
                              showGrid: true
                            },
                            objects: [],
                            updatedAt: new Date().toISOString()
                          });
                          setSelectedId(null);
                          showToast('Started blank VR canvas');
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '0.78rem', fontWeight: 700 }}>+ Blank VR Canvas</div>
                          <div style={{ fontSize: '0.66rem', color: '#94a3b8' }}>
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
                                showToast(`Opened "${w.name}"`);
                              }}
                            >
                              <div className="d-flex align-items-center gap-1 fw-semibold">
                                <FolderOpen size={12} /> {w.name}
                              </div>
                              <div style={{ fontSize: '0.65rem', color: '#94a3b8' }}>
                                {w.objects.length} objects · {VR_ENVIRONMENTS[w.environment].name}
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

        {/* CENTER: LIVE 3D WEBGL / VR VIEWPORT */}
        <div
          className="vr-studio__viewport"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onWheel={handleWheel}
          onContextMenu={(e) => e.preventDefault()}
        >
          <div ref={canvasHostRef} className="vr-studio__canvas-host" />

          {/* Top Floating HUD */}
          <div className="vr-studio__hud-top">
            <div className="d-flex flex-wrap gap-2">
              <span className="vr-studio__hud-pill">
                <Compass size={13} /> {hudStats.heading}° · {hudStats.fps} FPS
              </span>
              <span className="vr-studio__hud-pill">
                {project.objects.length} 3D Objects · {VR_ENVIRONMENTS[project.environment].name}
              </span>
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
                <button
                  type="button"
                  className={`vr-studio__hud-pill ${snapToGrid ? '' : ''}`}
                  style={{ cursor: 'pointer', opacity: snapToGrid ? 1 : 0.65 }}
                  onClick={() => setSnapToGrid((s) => !s)}
                >
                  <Grid size={13} /> Snap: {snapToGrid ? 'ON' : 'OFF'}
                </button>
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

          {/* Reticle for First-Person */}
          {viewMode === 'walkthrough' && <div className="vr-studio__reticle" />}

          {/* Stereoscopic Dual-Eye Lens Overlay */}
          {viewMode === 'vr-stereo' && (
            <div className="vr-studio__stereo-overlay">
              <div className="vr-studio__stereo-eye" />
              <div className="vr-studio__stereo-eye" />
            </div>
          )}

          {/* Interactive Info Hologram Popup */}
          {activeInfo && (
            <div className="vr-studio__info-popup">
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

          {/* Toast feedback */}
          {toast && <div className="vr-studio__toast">{toast}</div>}

          {/* Bottom Controls Hint + Virtual D-Pad in Immersive Modes */}
          <div className="vr-studio__hud-bottom">
            <div className="vr-studio__controls-hint">
              {viewMode === 'editor' ? (
                <>
                  <strong>Drag</strong> Orbit · <strong>Shift+Drag</strong> Pan · <strong>Scroll</strong> Zoom ·{' '}
                  <strong>Click</strong> Select Object
                </>
              ) : (
                <>
                  <strong>WASD / Arrows</strong> Walk · <strong>Shift</strong> Sprint · <strong>Space</strong> Jump ·{' '}
                  <strong>Drag</strong> Look 360° · <strong>Click Object</strong> Interact · <strong>Esc</strong> Exit
                </>
              )}
            </div>

            {isImmersive && (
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

        {/* RIGHT DOCK: Object Inspector & Scene Hierarchy */}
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

                  {/* Name */}
                  <div className="vr-studio__field">
                    <span className="vr-studio__field-row">Name</span>
                    <input
                      type="text"
                      className="vr-studio__input"
                      value={selectedObject.name}
                      onChange={(e) => updateSelected({ name: e.target.value })}
                    />
                  </div>

                  {/* Position X Y Z */}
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

                  {/* Rotation Y & Scale */}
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

                  {/* Color & Material */}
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
                    <span className="vr-studio__field-row">Material Shader</span>
                    <select
                      className="vr-studio__select"
                      value={selectedObject.material}
                      onChange={(e) => updateSelected({ material: e.target.value as VrMaterialStyle })}
                    >
                      <option value="standard">Standard PBR</option>
                      <option value="metallic">Metallic Chrome</option>
                      <option value="neon">Neon Emissive</option>
                      <option value="hologram">Hologram Wireframe</option>
                      <option value="glass">Frosted Glass</option>
                    </select>
                  </div>

                  <div className="vr-studio__field">
                    <div className="vr-studio__field-row">
                      <span>Emissive Glow</span>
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

                  {/* Motion & Behavior */}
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
                      onChange={(e) =>
                        updateSelected({ interaction: e.target.value as VrInteractionAction })
                      }
                    >
                      <option value="none">None</option>
                      <option value="info">Show Hologram Info Card</option>
                      <option value="teleport">Teleport Player Here</option>
                      <option value="burst">Energy Surge Burst</option>
                      <option value="chime">Play Spatial Synth Chime</option>
                    </select>
                  </div>

                  {selectedObject.interaction === 'info' && (
                    <>
                      <div className="vr-studio__field">
                        <span className="vr-studio__field-row">Hotspot Title</span>
                        <input
                          type="text"
                          className="vr-studio__input"
                          value={selectedObject.infoTitle ?? ''}
                          onChange={(e) => updateSelected({ infoTitle: e.target.value })}
                          placeholder="e.g. Quantum Core"
                        />
                      </div>
                      <div className="vr-studio__field">
                        <span className="vr-studio__field-row">Hotspot Lore / STEAM Note</span>
                        <textarea
                          rows={2}
                          className="vr-studio__textarea"
                          value={selectedObject.infoBody ?? ''}
                          onChange={(e) => updateSelected({ infoBody: e.target.value })}
                          placeholder="Explain the science or story behind this object..."
                        />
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
                  Select any 3D object in the viewport or scene hierarchy below to edit its position, shader, glow, animation, and VR interaction trigger.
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
                      <span style={{ fontSize: '0.64rem', color: '#64748b', textTransform: 'uppercase' }}>
                        {obj.animation !== 'none' ? obj.animation : obj.kind.split('-')[0]}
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
