'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Atom,
  Box,
  Camera,
  CameraOff,
  CheckCircle2,
  Crosshair,
  Download,
  Globe,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  LAB_QUIZZES,
  MOLECULES,
  PLANETS,
  SHAPES,
  type ArLabId,
  type MoleculeId,
  type ShapeId,
  type Vec3
} from '@/features/ar/ar-data';
import {
  drawRealisticPlanet,
  drawRealisticSun,
  drawSpaceBackdrop
} from '@/features/ar/solar-renderer';

type PolyRenderMode = 'solid' | 'xray' | 'wireframe';

const LABS: Array<{
  id: ArLabId;
  title: string;
  subject: string;
  description: string;
  icon: typeof Globe;
  tone: string;
}> = [
  {
    id: 'solar',
    title: 'AR Solar System Explorer',
    subject: 'Astronomy',
    description: 'All 8 planets, Earth’s Moon, Saturn’s rings, asteroid belt, and tap-to-inspect telemetry.',
    icon: Globe,
    tone: 'blue'
  },
  {
    id: 'molecule',
    title: 'AR Molecular & Atomic Lab',
    subject: 'Chemistry',
    description: '5 interactive 3D molecules with single/double bonds, valence orbits, and CPK space-filling mode.',
    icon: Atom,
    tone: 'teal'
  },
  {
    id: 'geometry',
    title: 'AR 3D Polyhedra Studio',
    subject: 'Mathematics',
    description: 'Lit 3D Platonic & geodesic solids with Explode-Faces slider and live Euler formula verification.',
    icon: Box,
    tone: 'indigo'
  }
];

// Deterministic asteroid belt for zero-flicker rendering

const ASTEROIDS = Array.from({ length: 48 }, (_, i) => ({
  angle: (i / 48) * Math.PI * 2 + (i % 5) * 0.08,
  radius: 126 + (i % 7) * 2.2,
  y: ((i % 5) - 2) * 1.4
}));

function rotatePoint([x, y, z]: Vec3, rx: number, ry: number): Vec3 {
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;

  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y2 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;

  return [x1, y2, z2];
}

function projectPoint([x, y, z]: Vec3, cx: number, cy: number, zoom: number) {
  const fov = 420;
  const scale = (fov / (fov + z + 190)) * zoom;
  return {
    x: cx + x * scale,
    y: cy + y * scale,
    scale: Math.max(0.15, scale),
    z
  };
}

function drawShadedSphere(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  highlight: string,
  base: string,
  shadow: string
) {
  const grad = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.12, x, y, r);
  grad.addColorStop(0, highlight);
  grad.addColorStop(0.55, base);
  grad.addColorStop(1, shadow);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
}

export function ArLabsExperience() {
  const [activeLab, setActiveLab] = useState<ArLabId>('solar');

  // Lab-specific states
  const [selectedPlanet, setSelectedPlanet] = useState('Earth');
  const [orbitSpeed, setOrbitSpeed] = useState(1.0);
  const [showOrbits, setShowOrbits] = useState(true);

  const [moleculeId, setMoleculeId] = useState<MoleculeId>('h2o');
  const [spaceFilling, setSpaceFilling] = useState(false);
  const [showElectrons, setShowElectrons] = useState(true);

  const [shapeId, setShapeId] = useState<ShapeId>('icosahedron');
  const [polyMode, setPolyMode] = useState<PolyRenderMode>('solid');
  const [explodeAmount, setExplodeAmount] = useState(0);

  // Shared AR HUD & Camera states
  const [autoRotate, setAutoRotate] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [zoom, setZoom] = useState(1.0);
  const [cameraOn, setCameraOn] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [placeMode, setPlaceMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [telemetry, setTelemetry] = useState({ pitch: 26, yaw: 23, fps: 60 });

  // Mini-quiz state per lab
  const [quizAnswers, setQuizAnswers] = useState<Partial<Record<ArLabId, number>>>({});

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const rotRef = useRef({ x: 0.46, y: 0.4 });
  const anchorRef = useRef({ x: 0.5, y: 0.5, ripple: 0 });
  const planetHitsRef = useRef<Array<{ name: string; x: number; y: number; r: number }>>([]);
  const dragRef = useRef<{ active: boolean; moved: boolean; lastX: number; lastY: number }>({
    active: false,
    moved: false,
    lastX: 0,
    lastY: 0
  });

  // Track fullscreen state
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Optional live camera stream
  useEffect(() => {
    let cancelled = false;

    async function startCamera() {
      setCameraError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera API is not supported in this browser. Running in Simulated AR HUD.');
        setCameraOn(false);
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
        setCameraError('Camera permission denied or no camera detected. Using Simulated AR HUD.');
        setCameraOn(false);
      }
    }

    if (cameraOn) {
      void startCamera();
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
  }, [cameraOn, facingMode]);

  const simStartTimeRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setZoom((z) => Math.max(0.55, Math.min(2.0, Number((z - e.deltaY * 0.001).toFixed(2)))));
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, []);

  // Main 3D AR Render Loop
  useEffect(() => {
    let rafId = 0;
    let frameCount = 0;
    let lastFpsCheck = performance.now();
    if (simStartTimeRef.current === null) {
      simStartTimeRef.current = performance.now();
    }
    const startTime = simStartTimeRef.current;

    function render(now: number) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      frameCount += 1;
      if (now - lastFpsCheck >= 500) {
        const fps = Math.round((frameCount * 1000) / (now - lastFpsCheck));
        setTelemetry({
          pitch: Math.round((rotRef.current.x * 180) / Math.PI),
          yaw: Math.round(((rotRef.current.y * 180) / Math.PI) % 360),
          fps
        });
        frameCount = 0;
        lastFpsCheck = now;
      }

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      const w = rect.width;
      const h = rect.height;
      const cx = w * anchorRef.current.x;
      const cy = h * anchorRef.current.y;
      const elapsed = (now - startTime) / 1000;

      ctx.clearRect(0, 0, w, h);

      // Deep space Milky Way & multi-spectral starfield in Simulated AR mode
      if (!cameraOn && activeLab === 'solar') {
        drawSpaceBackdrop(ctx, w, h, elapsed);
      }

      // AR Surface Tracking Grid & Anchor Ring
      ctx.strokeStyle = cameraOn ? 'rgba(56, 189, 248, 0.28)' : 'rgba(129, 140, 248, 0.16)';
      ctx.lineWidth = 1;
      for (let g = -5; g <= 5; g += 1) {
        const p1 = projectPoint(rotatePoint([g * 40, 108, -200], rotRef.current.x * 0.35, rotRef.current.y * 0.2), cx, cy, zoom);
        const p2 = projectPoint(rotatePoint([g * 40, 108, 200], rotRef.current.x * 0.35, rotRef.current.y * 0.2), cx, cy, zoom);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        const q1 = projectPoint(rotatePoint([-200, 108, g * 40], rotRef.current.x * 0.35, rotRef.current.y * 0.2), cx, cy, zoom);
        const q2 = projectPoint(rotatePoint([200, 108, g * 40], rotRef.current.x * 0.35, rotRef.current.y * 0.2), cx, cy, zoom);
        ctx.beginPath();
        ctx.moveTo(q1.x, q1.y);
        ctx.lineTo(q2.x, q2.y);
        ctx.stroke();
      }

      // Anchor placement ripple ring
      if (anchorRef.current.ripple > 0.01) {
        const rip = anchorRef.current.ripple;
        ctx.strokeStyle = `rgba(56, 189, 248, ${rip.toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 75 * zoom, (1.2 - rip) * 60, (1.2 - rip) * 20, 0, 0, Math.PI * 2);
        ctx.stroke();
        anchorRef.current.ripple = Math.max(0, rip - 0.03);
      }

      if (autoRotate && !dragRef.current.active) {
        rotRef.current.y += 0.0065;
      }

      // ================================================================
      // LAB 1: AR SOLAR SYSTEM EXPLORER
      // ================================================================
      if (activeLab === 'solar') {
        const drawList: Array<{ z: number; draw: () => void }> = [];
        const hits: Array<{ name: string; x: number; y: number; r: number }> = [];
        const sunProj = projectPoint(rotatePoint([0, 0, 0], rotRef.current.x, rotRef.current.y), cx, cy, zoom);

        if (showOrbits) {
          for (const planet of PLANETS) {
            if (planet.orbit === 0) continue;
            ctx.strokeStyle =
              planet.name === selectedPlanet ? 'rgba(56, 189, 248, 0.55)' : 'rgba(255, 255, 255, 0.12)';
            ctx.lineWidth = planet.name === selectedPlanet ? 1.5 : 0.9;
            ctx.beginPath();
            for (let s = 0; s <= 72; s += 1) {
              const a = (s / 72) * Math.PI * 2;
              const pt = projectPoint(
                rotatePoint([Math.cos(a) * planet.orbit, 0, Math.sin(a) * planet.orbit], rotRef.current.x, rotRef.current.y),
                cx,
                cy,
                zoom
              );
              if (s === 0) ctx.moveTo(pt.x, pt.y);
              else ctx.lineTo(pt.x, pt.y);
            }
            ctx.stroke();

            // Glowing orbital wake trail behind planet
            const currentAngle = elapsed * planet.speed * orbitSpeed;
            ctx.strokeStyle =
              planet.name === selectedPlanet ? 'rgba(56, 189, 248, 0.85)' : 'rgba(148, 163, 184, 0.35)';
            ctx.lineWidth = planet.name === selectedPlanet ? 2.2 : 1.4;
            ctx.beginPath();
            for (let t = 0; t <= 14; t += 1) {
              const a = currentAngle - (t / 14) * 0.45;
              const pt = projectPoint(
                rotatePoint([Math.cos(a) * planet.orbit, 0, Math.sin(a) * planet.orbit], rotRef.current.x, rotRef.current.y),
                cx,
                cy,
                zoom
              );
              if (t === 0) ctx.moveTo(pt.x, pt.y);
              else ctx.lineTo(pt.x, pt.y);
            }
            ctx.stroke();
          }
        }

        // Asteroid belt between Mars and Jupiter
        for (let i = 0; i < ASTEROIDS.length; i += 1) {
          const rock = ASTEROIDS[i];
          const a = rock.angle + elapsed * 0.12 * orbitSpeed;
          const pt = projectPoint(
            rotatePoint([Math.cos(a) * rock.radius, rock.y, Math.sin(a) * rock.radius], rotRef.current.x, rotRef.current.y),
            cx,
            cy,
            zoom
          );
          ctx.fillStyle = i % 3 === 0 ? 'rgba(226, 232, 240, 0.65)' : 'rgba(148, 163, 184, 0.45)';
          const rockSize = (i % 4 === 0 ? 2.4 : 1.6) * pt.scale;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, rockSize * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }

        for (const planet of PLANETS) {
          const angle = elapsed * planet.speed * orbitSpeed;
          const worldPos: Vec3 =
            planet.orbit === 0
              ? [0, 0, 0]
              : [Math.cos(angle) * planet.orbit, 0, Math.sin(angle) * planet.orbit];
          const rotated = rotatePoint(worldPos, rotRef.current.x, rotRef.current.y);
          const proj = projectPoint(rotated, cx, cy, zoom);
          const r = Math.max(3.5, planet.radius * proj.scale);

          hits.push({ name: planet.name, x: proj.x, y: proj.y, r: Math.max(14, r + 6) });

          drawList.push({
            z: proj.z,
            draw: () => {
              if (planet.name === 'Sun') {
                drawRealisticSun(ctx, proj.x, proj.y, r, elapsed);
              } else {
                drawRealisticPlanet(ctx, planet, proj.x, proj.y, r, sunProj.x, sunProj.y, elapsed);
              }

              if (planet.name === selectedPlanet) {
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(proj.x, proj.y, r + 4, 0, Math.PI * 2);
                ctx.stroke();
                ctx.lineWidth = 1;
              }

              // Earth's orbiting Moon
              if (planet.hasMoon) {
                const mAngle = elapsed * 4.2 * orbitSpeed;
                const mPos: Vec3 = [
                  worldPos[0] + Math.cos(mAngle) * 16,
                  Math.sin(mAngle) * 4,
                  worldPos[2] + Math.sin(mAngle) * 16
                ];
                const mProj = projectPoint(rotatePoint(mPos, rotRef.current.x, rotRef.current.y), cx, cy, zoom);
                drawShadedSphere(ctx, mProj.x, mProj.y, Math.max(2, 2.3 * mProj.scale), '#f8fafc', '#cbd5e1', '#1e293b');
              }

              // Jupiter's 4 Galilean moons (Io, Europa, Ganymede, Callisto)
              if (planet.name === 'Jupiter') {
                for (let m = 0; m < 4; m += 1) {
                  const mAngle = elapsed * (2.6 - m * 0.45) * orbitSpeed + m * 1.6;
                  const mDist = 17 + m * 4.2;
                  const mPos: Vec3 = [
                    worldPos[0] + Math.cos(mAngle) * mDist,
                    Math.sin(mAngle + m) * 1.8,
                    worldPos[2] + Math.sin(mAngle) * mDist
                  ];
                  const mProj = projectPoint(rotatePoint(mPos, rotRef.current.x, rotRef.current.y), cx, cy, zoom);
                  ctx.fillStyle = m === 0 ? '#fde047' : '#e2e8f0';
                  ctx.beginPath();
                  ctx.arc(mProj.x, mProj.y, Math.max(1.2, 1.5 * mProj.scale), 0, Math.PI * 2);
                  ctx.fill();
                }
              }

              if (showLabels) {
                ctx.fillStyle = planet.name === selectedPlanet ? '#38bdf8' : '#f8fafc';
                ctx.font = planet.name === selectedPlanet ? '700 12px sans-serif' : '600 10.5px sans-serif';
                ctx.fillText(planet.name, proj.x + r + 6, proj.y + 4);
              }
            }
          });
        }

        planetHitsRef.current = hits;
        drawList.sort((a, b) => b.z - a.z).forEach((d) => d.draw());
      }

      // ================================================================
      // LAB 2: AR MOLECULAR & ATOMIC LAB
      // ================================================================
      else if (activeLab === 'molecule') {
        const mol = MOLECULES[moleculeId];
        const projected = mol.atoms.map((atom) => {
          const rot = rotatePoint(atom.pos, rotRef.current.x, rotRef.current.y);
          return { ...atom, ...projectPoint(rot, cx, cy, zoom) };
        });

        // Orbiting valence electrons visual ring
        if (showElectrons) {
          ctx.strokeStyle = 'rgba(45, 212, 191, 0.28)';
          ctx.lineWidth = 1.2;
          for (let ring = 0; ring < 2; ring += 1) {
            ctx.beginPath();
            for (let s = 0; s <= 48; s += 1) {
              const a = (s / 48) * Math.PI * 2;
              const rx = ring === 0 ? 102 : 84;
              const p: Vec3 =
                ring === 0
                  ? [Math.cos(a) * rx, Math.sin(a) * 42, Math.sin(a) * rx * 0.7]
                  : [Math.cos(a) * rx * 0.7, Math.cos(a) * 52, Math.sin(a) * rx];
              const pt = projectPoint(rotatePoint(p, rotRef.current.x, rotRef.current.y), cx, cy, zoom);
              if (s === 0) ctx.moveTo(pt.x, pt.y);
              else ctx.lineTo(pt.x, pt.y);
            }
            ctx.stroke();

            const ea = elapsed * (ring === 0 ? 2.6 : -2.1) + ring * 2;
            const rx = ring === 0 ? 102 : 84;
            const ep: Vec3 =
              ring === 0
                ? [Math.cos(ea) * rx, Math.sin(ea) * 42, Math.sin(ea) * rx * 0.7]
                : [Math.cos(ea) * rx * 0.7, Math.cos(ea) * 52, Math.sin(ea) * rx];
            const ept = projectPoint(rotatePoint(ep, rotRef.current.x, rotRef.current.y), cx, cy, zoom);
            ctx.fillStyle = '#2dd4bf';
            ctx.beginPath();
            ctx.arc(ept.x, ept.y, 4 * ept.scale, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Draw single & double bonds (hidden in space-filling CPK mode)
        if (!spaceFilling) {
          for (const bond of mol.bonds) {
            const a = projected[bond.from];
            const b = projected[bond.to];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const len = Math.hypot(dx, dy) || 1;
            const nx = (-dy / len) * 4.5;
            const ny = (dx / len) * 4.5;

            const offsets = bond.order === 2 ? [-1, 1] : [0];
            for (const off of offsets) {
              ctx.strokeStyle = 'rgba(226, 232, 240, 0.85)';
              ctx.lineWidth = bond.order === 2 ? 3.5 : 5;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(a.x + nx * off, a.y + ny * off);
              ctx.lineTo(b.x + nx * off, b.y + ny * off);
              ctx.stroke();
            }
          }
        }

        // Draw shaded 3D atoms back-to-front
        [...projected]
          .sort((a, b) => b.z - a.z)
          .forEach((atom) => {
            const radiusScale = spaceFilling ? 1.85 : 1.05;
            const r = Math.max(8, atom.r * atom.scale * radiusScale);
            drawShadedSphere(ctx, atom.x, atom.y, r, atom.highlight, atom.color, '#09090b');

            if (showLabels) {
              ctx.fillStyle = atom.label === 'H' ? '#0f172a' : '#ffffff';
              ctx.font = '700 13px sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(atom.label, atom.x, atom.y);
            }
          });
        ctx.textAlign = 'start';
        ctx.textBaseline = 'alphabetic';
      }

      // ================================================================
      // LAB 3: AR 3D POLYHEDRA STUDIO (LIT FACES + EXPLODE)
      // ================================================================
      else {
        const shape = SHAPES[shapeId];
        const rotatedVerts = shape.vertices.map((v) => rotatePoint(v, rotRef.current.x, rotRef.current.y));

        const lightDir: Vec3 = [0.45, -0.65, -0.6];
        const lightLen = Math.hypot(...lightDir);
        const lx = lightDir[0] / lightLen;
        const ly = lightDir[1] / lightLen;
        const lz = lightDir[2] / lightLen;

        const faceItems = shape.faces.map((faceIdxList, faceNumber) => {
          // Compute face centroid & normal in rotated 3D space
          let mx = 0;
          let my = 0;
          let mz = 0;
          for (const vi of faceIdxList) {
            mx += rotatedVerts[vi][0];
            my += rotatedVerts[vi][1];
            mz += rotatedVerts[vi][2];
          }
          mx /= faceIdxList.length;
          my /= faceIdxList.length;
          mz /= faceIdxList.length;

          // Outward unit vector from origin through centroid (convex solids centered at 0)
          const cLen = Math.hypot(mx, my, mz) || 1;
          const nx = mx / cLen;
          const ny = my / cLen;
          const nz = mz / cLen;

          const offsetDist = (explodeAmount / 100) * 48;
          const pts = faceIdxList.map((vi) => {
            const v = rotatedVerts[vi];
            const exploded: Vec3 = [v[0] + nx * offsetDist, v[1] + ny * offsetDist, v[2] + nz * offsetDist];
            return projectPoint(exploded, cx, cy, zoom);
          });

          const avgZ = pts.reduce((sum, p) => sum + p.z, 0) / pts.length;
          const intensity = Math.max(0.22, Math.min(1, 0.45 + (nx * lx + ny * ly + nz * lz) * 0.55));
          return { pts, avgZ, intensity, faceNumber };
        });

        // Painter's algorithm: sort faces back to front
        faceItems.sort((a, b) => b.avgZ - a.avgZ);

        for (const face of faceItems) {
          ctx.beginPath();
          face.pts.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.closePath();

          if (polyMode === 'solid') {
            const rCol = Math.round(79 + face.intensity * 85);
            const gCol = Math.round(70 + face.intensity * 135);
            const bCol = Math.round(215 + face.intensity * 40);
            ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, 0.78)`;
            ctx.fill();
            ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
            ctx.lineWidth = 1.6;
            ctx.stroke();
          } else if (polyMode === 'xray') {
            ctx.fillStyle = `rgba(56, 189, 248, ${(0.12 + face.intensity * 0.16).toFixed(2)})`;
            ctx.fill();
            ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
            ctx.lineWidth = 1.8;
            ctx.stroke();
          } else {
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.2;
            ctx.stroke();
          }
        }

        // Draw vertex markers when not exploded
        if (explodeAmount === 0) {
          const projectedVerts = rotatedVerts.map((v) => projectPoint(v, cx, cy, zoom));
          projectedVerts.forEach((pt, idx) => {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
            ctx.fillStyle = '#c084fc';
            ctx.fill();
            if (showLabels) {
              ctx.fillStyle = '#f8fafc';
              ctx.font = '600 10px sans-serif';
              ctx.fillText(`V${idx + 1}`, pt.x + 6, pt.y - 4);
            }
          });
        }
      }

      // Corner AR Scanner Reticle Brackets
      const bLen = 18;
      const pad = 12;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 2;
      const corners = [
        [pad, pad, 1, 1],
        [w - pad, pad, -1, 1],
        [pad, h - pad, 1, -1],
        [w - pad, h - pad, -1, -1]
      ];
      for (const [x, y, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(x + dx * bLen, y);
        ctx.lineTo(x, y);
        ctx.lineTo(x, y + dy * bLen);
        ctx.stroke();
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    }

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [
    activeLab,
    autoRotate,
    cameraOn,
    explodeAmount,
    moleculeId,
    orbitSpeed,
    polyMode,
    selectedPlanet,
    shapeId,
    showElectrons,
    showLabels,
    showOrbits,
    spaceFilling,
    zoom
  ]);

  function handleSnapshot() {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const octx = out.getContext('2d');
    if (!octx) return;

    if (cameraOn && videoRef.current && videoRef.current.readyState >= 2) {
      octx.drawImage(videoRef.current, 0, 0, out.width, out.height);
    } else {
      const grad = octx.createRadialGradient(
        out.width * 0.5,
        out.height * 0.4,
        20,
        out.width * 0.5,
        out.height * 0.5,
        out.width * 0.7
      );
      grad.addColorStop(0, '#1e1b4b');
      grad.addColorStop(1, '#09090b');
      octx.fillStyle = grad;
      octx.fillRect(0, 0, out.width, out.height);
    }
    octx.drawImage(canvas, 0, 0);

    const link = document.createElement('a');
    link.download = `steam-ccw-ar-${activeLab}.png`;
    link.href = out.toDataURL('image/png');
    link.click();
  }

  function handleToggleFullscreen() {
    if (!stageRef.current) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void stageRef.current.requestFullscreen?.();
    }
  }

  const activePlanetInfo = PLANETS.find((p) => p.name === selectedPlanet) ?? PLANETS[3];
  const activeMolecule = MOLECULES[moleculeId];
  const activeShape = SHAPES[shapeId];
  const activeQuiz = LAB_QUIZZES[activeLab];
  const selectedQuizAnswer = quizAnswers[activeLab];

  const eulerValue = activeShape.vertices.length - activeShape.edges.length + activeShape.faces.length;

  return (
    <div className="space-y-4">
      {/* Lab Selector Cards */}
      <div className="row g-3">
        {LABS.map((lab) => {
          const Icon = lab.icon;
          const isActive = activeLab === lab.id;
          return (
            <div key={lab.id} className="col-md-4">
              <button
                type="button"
                onClick={() => setActiveLab(lab.id)}
                className={`card h-100 w-100 text-start p-3 border ${
                  isActive ? 'border-primary shadow-sm' : ''
                }`}
                style={{ cursor: 'pointer' }}
              >
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <span className={`sq sq--${lab.tone}`}>
                    <Icon size={16} />
                  </span>
                  <Badge variant={isActive ? 'default' : 'secondary'}>{lab.subject}</Badge>
                </div>
                <div className="fw-bold text-strong mb-1">{lab.title}</div>
                <div className="small text-muted">{lab.description}</div>
              </button>
            </div>
          );
        })}
      </div>

      {/* Main AR Stage Card */}
      <Card className="overflow-hidden">
        <CardHeader className="d-flex flex-column flex-xl-row align-items-xl-center justify-content-between gap-3">
          <div>
            <CardTitle className="d-flex align-items-center gap-2">
              <Sparkles size={18} />
              {LABS.find((l) => l.id === activeLab)?.title}
            </CardTitle>
            <CardDescription>
              Drag to orbit · Scroll to zoom · {activeLab === 'solar' ? 'Click any planet to inspect · ' : ''}Toggle Camera AR or Tap-to-Place
            </CardDescription>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={cameraOn ? 'default' : 'secondary'}
              onClick={() => setCameraOn((prev) => !prev)}
            >
              {cameraOn ? <CameraOff size={15} /> : <Camera size={15} />}
              {cameraOn ? 'Stop Camera' : 'Camera AR'}
            </Button>
            {cameraOn ? (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))}
              >
                <RefreshCw size={15} /> Flip Cam
              </Button>
            ) : null}
            <Button
              type="button"
              size="sm"
              variant={placeMode ? 'default' : 'secondary'}
              onClick={() => setPlaceMode((prev) => !prev)}
            >
              <Crosshair size={15} /> {placeMode ? 'Tap Surface…' : 'Tap-to-Place'}
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={() => setAutoRotate((prev) => !prev)}>
              {autoRotate ? <Pause size={15} /> : <Play size={15} />}
              {autoRotate ? 'Pause' : 'Spin'}
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={handleSnapshot}>
              <Download size={15} /> Snapshot
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={handleToggleFullscreen}>
              {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                rotRef.current = { x: 0.46, y: 0.4 };
                anchorRef.current = { x: 0.5, y: 0.5, ripple: 1 };
                setZoom(1.0);
                setExplodeAmount(0);
              }}
            >
              <RotateCcw size={15} /> Reset
            </Button>
          </div>
        </CardHeader>

        <div className="card-body pt-0">
          {cameraError ? (
            <div className="alert alert-warning small mb-3" role="status">
              {cameraError}
            </div>
          ) : null}

          <div className="row g-3">
            {/* 3D AR Viewport */}
            <div className="col-lg-8">
              <div
                ref={stageRef}
                className="position-relative rounded-3 overflow-hidden border"
                style={{
                  height: isFullscreen ? '100vh' : 460,
                  background: 'radial-gradient(circle at 50% 40%, #1e1b4b 0%, #09090b 100%)'
                }}
              >
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="position-absolute top-0 start-0 w-100 h-100"
                  style={{ objectFit: 'cover', display: cameraOn ? 'block' : 'none' }}
                />
                <canvas
                  ref={canvasRef}
                  className="position-relative w-100 h-100"
                  style={{ cursor: placeMode ? 'crosshair' : 'grab', touchAction: 'none' }}
                  onPointerDown={(e) => {
                    if (placeMode) {
                      const rect = e.currentTarget.getBoundingClientRect();
                      anchorRef.current = {
                        x: Math.max(0.15, Math.min(0.85, (e.clientX - rect.left) / rect.width)),
                        y: Math.max(0.2, Math.min(0.8, (e.clientY - rect.top) / rect.height)),
                        ripple: 1
                      };
                      setPlaceMode(false);
                      return;
                    }
                    dragRef.current = { active: true, moved: false, lastX: e.clientX, lastY: e.clientY };
                  }}
                  onPointerMove={(e) => {
                    if (!dragRef.current.active) return;
                    const dx = e.clientX - dragRef.current.lastX;
                    const dy = e.clientY - dragRef.current.lastY;
                    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragRef.current.moved = true;
                    rotRef.current.y += dx * 0.01;
                    rotRef.current.x = Math.max(-1.45, Math.min(1.45, rotRef.current.x + dy * 0.01));
                    dragRef.current.lastX = e.clientX;
                    dragRef.current.lastY = e.clientY;
                  }}
                  onPointerUp={(e) => {
                    const wasClick = dragRef.current.active && !dragRef.current.moved;
                    dragRef.current.active = false;
                    if (wasClick && activeLab === 'solar') {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const px = e.clientX - rect.left;
                      const py = e.clientY - rect.top;
                      const hit = planetHitsRef.current.find(
                        (p) => Math.hypot(p.x - px, p.y - py) <= p.r
                      );
                      if (hit) setSelectedPlanet(hit.name);
                    }
                  }}
                  onPointerLeave={() => {
                    dragRef.current.active = false;
                  }}
                />

                {/* Top-Left Live AR HUD */}
                <div
                  className="position-absolute top-0 start-0 m-3 px-2 py-1 rounded d-flex align-items-center gap-2"
                  style={{ background: 'rgba(15, 23, 42, 0.78)', color: '#e2e8f0', fontSize: '0.72rem' }}
                >
                  <span
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: '50%',
                      background: cameraOn ? '#22c55e' : '#38bdf8',
                      display: 'inline-block'
                    }}
                  />
                  <strong>{cameraOn ? 'LIVE CAMERA AR' : 'SIMULATED AR HUD'}</strong>
                  <span className="opacity-75">· TRACKING LOCKED</span>
                </div>

                {/* Bottom-Right Telemetry */}
                <div
                  className="position-absolute bottom-0 end-0 m-3 px-2 py-1 rounded"
                  style={{
                    background: 'rgba(15, 23, 42, 0.72)',
                    color: '#cbd5e1',
                    fontSize: '0.7rem',
                    fontFamily: 'monospace'
                  }}
                >
                  PITCH {telemetry.pitch}° · YAW {telemetry.yaw}° · {zoom.toFixed(2)}x · {telemetry.fps} FPS
                </div>
              </div>
            </div>

            {/* Right-Hand Interactive Inspector & Controls */}
            <div className="col-lg-4 d-flex flex-column gap-3">
              {/* Shared Controls */}
              <div className="p-3 rounded-3 border bg-body-tertiary">
                <div className="small fw-semibold text-strong mb-2">Viewport Controls</div>
                <label className="form-label small mb-1" htmlFor="ar-zoom">
                  Scale / Zoom ({zoom.toFixed(2)}x)
                </label>
                <input
                  id="ar-zoom"
                  type="range"
                  min={0.55}
                  max={2.0}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="form-range mb-2"
                />
                <div className="form-check">
                  <input
                    id="ar-labels"
                    type="checkbox"
                    className="form-check-input"
                    checked={showLabels}
                    onChange={(e) => setShowLabels(e.target.checked)}
                  />
                  <label htmlFor="ar-labels" className="form-check-label small">
                    Show 3D holographic labels
                  </label>
                </div>
              </div>

              {/* Solar System Inspector */}
              {activeLab === 'solar' ? (
                <div className="p-3 rounded-3 border bg-body-tertiary">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="small fw-semibold text-strong">Solar System Controls</span>
                    <div className="form-check m-0">
                      <input
                        id="ar-orbits"
                        type="checkbox"
                        className="form-check-input"
                        checked={showOrbits}
                        onChange={(e) => setShowOrbits(e.target.checked)}
                      />
                      <label htmlFor="ar-orbits" className="form-check-label small">
                        Orbits
                      </label>
                    </div>
                  </div>

                  <label className="form-label small mb-1" htmlFor="ar-orbit-speed">
                    Orbital Time Speed ({orbitSpeed.toFixed(1)}x)
                  </label>
                  <input
                    id="ar-orbit-speed"
                    type="range"
                    min={0.2}
                    max={4.0}
                    step={0.2}
                    value={orbitSpeed}
                    onChange={(e) => setOrbitSpeed(Number(e.target.value))}
                    className="form-range mb-2"
                  />

                  <div className="d-flex flex-wrap gap-1 mb-3">
                    {PLANETS.map((planet) => (
                      <button
                        key={planet.name}
                        type="button"
                        className={`btn btn-sm ${
                          selectedPlanet === planet.name ? 'btn-primary' : 'btn-outline-secondary'
                        }`}
                        onClick={() => setSelectedPlanet(planet.name)}
                      >
                        {planet.name}
                      </button>
                    ))}
                  </div>

                  <div className="fw-bold text-strong mb-1">{activePlanetInfo.name}</div>
                  <div className="row g-1 small text-muted mb-2">
                    <div className="col-6">Diameter: {activePlanetInfo.diameter}</div>
                    <div className="col-6">Distance: {activePlanetInfo.distance}</div>
                    <div className="col-6">Orbit: {activePlanetInfo.orbitPeriod}</div>
                    <div className="col-6">Temp: {activePlanetInfo.temperature}</div>
                  </div>
                  <div className="small text-muted">{activePlanetInfo.fact}</div>
                </div>
              ) : null}

              {/* Molecule Inspector */}
              {activeLab === 'molecule' ? (
                <div className="p-3 rounded-3 border bg-body-tertiary">
                  <div className="small fw-semibold text-strong mb-2">Select 3D Molecule</div>
                  <div className="d-flex flex-wrap gap-1 mb-3">
                    {(['h2o', 'co2', 'ch4', 'nh3', 'ethanol'] as MoleculeId[]).map((id) => (
                      <button
                        key={id}
                        type="button"
                        className={`btn btn-sm ${moleculeId === id ? 'btn-primary' : 'btn-outline-secondary'}`}
                        onClick={() => setMoleculeId(id)}
                      >
                        {MOLECULES[id].formula}
                      </button>
                    ))}
                  </div>

                  <div className="d-flex gap-3 mb-3">
                    <div className="form-check">
                      <input
                        id="ar-cpk"
                        type="checkbox"
                        className="form-check-input"
                        checked={spaceFilling}
                        onChange={(e) => setSpaceFilling(e.target.checked)}
                      />
                      <label htmlFor="ar-cpk" className="form-check-label small">
                        Space-Filling (CPK)
                      </label>
                    </div>
                    <div className="form-check">
                      <input
                        id="ar-electrons"
                        type="checkbox"
                        className="form-check-input"
                        checked={showElectrons}
                        onChange={(e) => setShowElectrons(e.target.checked)}
                      />
                      <label htmlFor="ar-electrons" className="form-check-label small">
                        Valence Orbits
                      </label>
                    </div>
                  </div>

                  <div className="fw-bold text-strong mb-1">
                    {activeMolecule.name} ({activeMolecule.formula})
                  </div>
                  <div className="row g-1 small text-muted mb-2">
                    <div className="col-6">Shape: {activeMolecule.geometry}</div>
                    <div className="col-6">Angle: {activeMolecule.angle}</div>
                    <div className="col-6">Polarity: {activeMolecule.polarity}</div>
                    <div className="col-6">Mass: {activeMolecule.molarMass}</div>
                  </div>
                  <div className="small text-muted">{activeMolecule.summary}</div>
                </div>
              ) : null}

              {/* Geometry Inspector */}
              {activeLab === 'geometry' ? (
                <div className="p-3 rounded-3 border bg-body-tertiary">
                  <div className="small fw-semibold text-strong mb-2">Select 3D Polyhedron</div>
                  <div className="d-flex flex-wrap gap-1 mb-3">
                    {(['cube', 'tetrahedron', 'octahedron', 'pyramid', 'icosahedron'] as ShapeId[]).map((id) => (
                      <button
                        key={id}
                        type="button"
                        className={`btn btn-sm text-capitalize ${
                          shapeId === id ? 'btn-primary' : 'btn-outline-secondary'
                        }`}
                        onClick={() => setShapeId(id)}
                      >
                        {id}
                      </button>
                    ))}
                  </div>

                  <div className="small fw-semibold text-strong mb-1">Render Mode</div>
                  <div className="btn-group btn-group-sm w-100 mb-3" role="group">
                    {(['solid', 'xray', 'wireframe'] as PolyRenderMode[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        className={`btn ${polyMode === mode ? 'btn-primary' : 'btn-outline-secondary'}`}
                        onClick={() => setPolyMode(mode)}
                      >
                        {mode === 'solid' ? 'Hologram' : mode === 'xray' ? 'X-Ray' : 'Wireframe'}
                      </button>
                    ))}
                  </div>

                  <label className="form-label small mb-1" htmlFor="ar-explode">
                    Explode Faces ({explodeAmount}%)
                  </label>
                  <input
                    id="ar-explode"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={explodeAmount}
                    onChange={(e) => setExplodeAmount(Number(e.target.value))}
                    className="form-range mb-2"
                  />

                  <div className="fw-bold text-strong mb-1">{activeShape.name}</div>
                  <div className="small text-muted mb-1">
                    V ({activeShape.vertices.length}) − E ({activeShape.edges.length}) + F ({activeShape.faces.length}) ={' '}
                    <strong className="text-success">{eulerValue}</strong> (Euler’s Formula)
                  </div>
                  <div className="small text-muted">
                    Surface Area: <code>{activeShape.surfaceFormula}</code> · Volume: <code>{activeShape.volumeFormula}</code>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </Card>

      {/* Interactive AR Knowledge Check */}
      <Card>
        <CardHeader>
          <CardTitle className="h6 mb-0 d-flex align-items-center gap-2">
            <CheckCircle2 size={16} />
            AR Lab Quick Check
          </CardTitle>
          <CardDescription>{activeQuiz.question}</CardDescription>
        </CardHeader>
        <div className="card-body pt-0">
          <div className="d-flex flex-wrap gap-2 mb-2">
            {activeQuiz.options.map((opt, idx) => {
              const isSelected = selectedQuizAnswer === idx;
              const isCorrect = idx === activeQuiz.correctIndex;
              let btnClass = 'btn-outline-secondary';
              if (selectedQuizAnswer !== undefined) {
                if (isCorrect) btnClass = 'btn-success';
                else if (isSelected) btnClass = 'btn-danger';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  className={`btn btn-sm ${btnClass}`}
                  onClick={() => setQuizAnswers((prev) => ({ ...prev, [activeLab]: idx }))}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {selectedQuizAnswer !== undefined ? (
            <div
              className={`small mt-2 ${
                selectedQuizAnswer === activeQuiz.correctIndex ? 'text-success' : 'text-danger'
              }`}
            >
              {selectedQuizAnswer === activeQuiz.correctIndex ? 'Correct! ' : 'Not quite. '}
              {activeQuiz.explanation}
            </div>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
