import type { PlanetData } from './ar-data';

const NEBULA_STARS = Array.from({ length: 140 }, (_, i) => {
  const tints = [
    '226, 232, 240', // white
    '191, 219, 254', // O/B blue-white
    '254, 240, 138', // G warm yellow
    '254, 215, 170'  // K/M amber
  ];
  return {
    x: ((i * 73 + 17) % 1000) / 1000,
    y: ((i * 137 + 41) % 1000) / 1000,
    size: (i % 4 === 0 ? 1.55 : i % 3 === 0 ? 1.1 : 0.65),
    phase: i * 0.73,
    tint: tints[i % tints.length]
  };
});

export function drawSpaceBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  elapsed: number
) {
  // Deep space radial gradient
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
  bg.addColorStop(0, '#0b1024');
  bg.addColorStop(0.55, '#050814');
  bg.addColorStop(1, '#02040a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Milky Way diagonal dust band
  ctx.save();
  ctx.translate(w * 0.5, h * 0.48);
  ctx.rotate(-0.36);
  const band = ctx.createLinearGradient(0, -h * 0.28, 0, h * 0.28);
  band.addColorStop(0, 'rgba(56, 189, 248, 0)');
  band.addColorStop(0.35, 'rgba(99, 102, 241, 0.06)');
  band.addColorStop(0.5, 'rgba(56, 189, 248, 0.085)');
  band.addColorStop(0.65, 'rgba(139, 92, 246, 0.055)');
  band.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = band;
  ctx.fillRect(-w, -h * 0.28, w * 2, h * 0.56);
  ctx.restore();

  // Multi-spectral twinkling stars
  for (const star of NEBULA_STARS) {
    const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(elapsed * 1.6 + star.phase));
    const sx = star.x * w;
    const sy = star.y * h;
    ctx.fillStyle = `rgba(${star.tint}, ${twinkle.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, star.size, 0, Math.PI * 2);
    ctx.fill();

    if (star.size > 1.4 && twinkle > 0.85) {
      ctx.strokeStyle = `rgba(${star.tint}, ${(twinkle * 0.35).toFixed(2)})`;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(sx - 4, sy);
      ctx.lineTo(sx + 4, sy);
      ctx.moveTo(sx, sy - 4);
      ctx.lineTo(sx, sy + 4);
      ctx.stroke();
    }
  }

  // Subtle periodic shooting star
  const cycle = elapsed % 9;
  if (cycle < 1.1) {
    const t = cycle / 1.1;
    const startX = w * 0.15 + t * w * 0.55;
    const startY = h * 0.1 + t * h * 0.24;
    const tail = ctx.createLinearGradient(startX - 48, startY - 20, startX, startY);
    tail.addColorStop(0, 'rgba(224, 242, 254, 0)');
    tail.addColorStop(1, `rgba(224, 242, 254, ${(1 - t) * 0.85})`);
    ctx.strokeStyle = tail;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(startX - 48, startY - 20);
    ctx.lineTo(startX, startY);
    ctx.stroke();
  }
}

export function drawRealisticSun(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  elapsed: number
) {
  const pulse = 1 + 0.05 * Math.sin(elapsed * 2.4);

  // Outer volumetric solar wind halo
  const outerHalo = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 3.4 * pulse);
  outerHalo.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
  outerHalo.addColorStop(0.28, 'rgba(245, 158, 11, 0.26)');
  outerHalo.addColorStop(0.65, 'rgba(234, 88, 12, 0.08)');
  outerHalo.addColorStop(1, 'rgba(234, 88, 12, 0)');
  ctx.fillStyle = outerHalo;
  ctx.beginPath();
  ctx.arc(x, y, r * 3.4 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Animated solar prominence arcs
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < 3; i += 1) {
    const a = elapsed * 0.22 + i * ((Math.PI * 2) / 3);
    const px = Math.cos(a) * r * 0.96;
    const py = Math.sin(a) * r * 0.96;
    ctx.strokeStyle = `rgba(251, 146, 60, ${(0.35 + 0.2 * Math.sin(elapsed * 3 + i)).toFixed(2)})`;
    ctx.lineWidth = Math.max(1.2, r * 0.07);
    ctx.beginPath();
    ctx.arc(px, py, r * 0.22, a - 0.9, a + 0.9);
    ctx.stroke();
  }
  ctx.restore();

  // Photosphere base with limb darkening
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();

  const photosphere = ctx.createRadialGradient(x - r * 0.15, y - r * 0.15, r * 0.08, x, y, r);
  photosphere.addColorStop(0, '#fffbeb');
  photosphere.addColorStop(0.35, '#fde047');
  photosphere.addColorStop(0.75, '#f59e0b');
  photosphere.addColorStop(1, '#c2410c');
  ctx.fillStyle = photosphere;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);

  // Animated convection granulation & sunspots
  for (let i = 0; i < 10; i += 1) {
    const spin = elapsed * 0.35 + i * 0.9;
    const gx = x + Math.sin(spin) * r * 0.58;
    const gy = y + Math.cos(spin * 0.7 + i) * r * 0.52;
    const gr = r * (0.14 + (i % 3) * 0.05);
    const cell = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    cell.addColorStop(0, i % 4 === 0 ? 'rgba(154, 52, 18, 0.32)' : 'rgba(254, 249, 195, 0.28)');
    cell.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = cell;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Subtle horizontal anamorphic lens flare
  const flare = ctx.createLinearGradient(x - r * 2.6, y, x + r * 2.6, y);
  flare.addColorStop(0, 'rgba(254, 243, 199, 0)');
  flare.addColorStop(0.5, 'rgba(254, 243, 199, 0.22)');
  flare.addColorStop(1, 'rgba(254, 243, 199, 0)');
  ctx.fillStyle = flare;
  ctx.fillRect(x - r * 2.6, y - 1, r * 5.2, 2);
}

function drawSaturnRingsHalf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  half: 'back' | 'front'
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.34);

  ctx.beginPath();
  if (half === 'back') {
    ctx.rect(-r * 2.8, -r * 1.4, r * 5.6, r * 1.4);
  } else {
    ctx.rect(-r * 2.8, 0, r * 5.6, r * 1.4);
  }
  ctx.clip();

  // Outer A-ring
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.68)';
  ctx.lineWidth = Math.max(2, r * 0.22);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 2.18, r * 0.62, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Cassini Division (dark gap)
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.lineWidth = Math.max(0.8, r * 0.06);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.95, r * 0.55, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Bright B-ring
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.85)';
  ctx.lineWidth = Math.max(1.8, r * 0.28);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.72, r * 0.49, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Inner C-ring (faint)
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.35)';
  ctx.lineWidth = Math.max(1, r * 0.12);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.42, r * 0.4, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

export function drawRealisticPlanet(
  ctx: CanvasRenderingContext2D,
  planet: PlanetData,
  x: number,
  y: number,
  r: number,
  sunX: number,
  sunY: number,
  elapsed: number
) {
  // Direction from planet toward the Sun for accurate day/night terminator
  const dx = sunX - x;
  const dy = sunY - y;
  const dist = Math.hypot(dx, dy) || 1;
  const lx = dx / dist;
  const ly = dy / dist;

  // Back half of Saturn rings or Uranus tilted ring
  if (planet.hasRings) {
    drawSaturnRingsHalf(ctx, x, y, r, 'back');
  } else if (planet.name === 'Uranus') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(1.38);
    ctx.strokeStyle = 'rgba(165, 243, 252, 0.36)';
    ctx.lineWidth = Math.max(1, r * 0.12);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.68, r * 0.34, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Atmospheric outer glow (Earth, Venus, Gas Giants)
  if (planet.name === 'Earth' || planet.name === 'Venus' || planet.name === 'Neptune') {
    const atmoColor =
      planet.name === 'Earth'
        ? 'rgba(56, 189, 248, 0.32)'
        : planet.name === 'Venus'
          ? 'rgba(253, 224, 71, 0.25)'
          : 'rgba(96, 165, 250, 0.28)';
    const atmo = ctx.createRadialGradient(x, y, r * 0.85, x, y, r * 1.24);
    atmo.addColorStop(0, atmoColor);
    atmo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = atmo;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.24, 0, Math.PI * 2);
    ctx.fill();
  }

  // Clipped planet sphere + procedural surface details
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();

  // Base sun-lit sphere gradient
  const baseGrad = ctx.createRadialGradient(
    x + lx * r * 0.42,
    y + ly * r * 0.42,
    r * 0.08,
    x - lx * r * 0.15,
    y - ly * r * 0.15,
    r * 1.25
  );
  baseGrad.addColorStop(0, planet.highlight);
  baseGrad.addColorStop(0.55, planet.color);
  baseGrad.addColorStop(1, planet.shadow);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);

  // Planet-specific procedural surface textures
  const spin = elapsed * 0.45;
  if (planet.name === 'Earth') {
    // Rotating continents
    ctx.fillStyle = 'rgba(34, 197, 94, 0.58)';
    for (let i = 0; i < 4; i += 1) {
      const cxOff = ((spin * 14 + i * 28) % (r * 2.4)) - r * 1.2;
      const cyOff = ((i % 2 === 0 ? -0.25 : 0.28) * r);
      ctx.beginPath();
      ctx.ellipse(x + cxOff, y + cyOff, r * 0.34, r * 0.2, i * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Polar ice cap
    ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
    ctx.beginPath();
    ctx.ellipse(x, y - r * 0.88, r * 0.52, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wispy white clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
    for (let i = 0; i < 3; i += 1) {
      const wx = ((spin * 20 + i * 33) % (r * 2.4)) - r * 1.2;
      ctx.beginPath();
      ctx.ellipse(x + wx, y + (i - 1) * r * 0.36, r * 0.45, r * 0.1, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (planet.name === 'Jupiter') {
    // Cloud bands
    const bands = [
      { y: -0.52, h: 0.16, c: 'rgba(254, 243, 199, 0.55)' },
      { y: -0.22, h: 0.18, c: 'rgba(154, 52, 18, 0.48)' },
      { y: 0.08, h: 0.15, c: 'rgba(254, 215, 170, 0.52)' },
      { y: 0.38, h: 0.16, c: 'rgba(124, 45, 18, 0.45)' }
    ];
    for (const b of bands) {
      ctx.fillStyle = b.c;
      ctx.fillRect(x - r, y + b.y * r, r * 2, b.h * r);
    }
    // Great Red Spot
    const spotX = ((spin * 18) % (r * 2.4)) - r * 1.2;
    ctx.fillStyle = 'rgba(220, 38, 38, 0.75)';
    ctx.beginPath();
    ctx.ellipse(x + spotX, y + r * 0.24, r * 0.24, r * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (planet.name === 'Saturn') {
    const bands = [
      { y: -0.45, h: 0.14, c: 'rgba(254, 249, 195, 0.4)' },
      { y: -0.1, h: 0.16, c: 'rgba(180, 83, 9, 0.25)' },
      { y: 0.25, h: 0.14, c: 'rgba(254, 240, 138, 0.35)' }
    ];
    for (const b of bands) {
      ctx.fillStyle = b.c;
      ctx.fillRect(x - r, y + b.y * r, r * 2, b.h * r);
    }
  } else if (planet.name === 'Mars') {
    // Dark basalt region + polar ice cap
    ctx.fillStyle = 'rgba(127, 29, 29, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.15, y + r * 0.1, r * 0.4, r * 0.26, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(248, 250, 252, 0.75)';
    ctx.beginPath();
    ctx.ellipse(x, y - r * 0.88, r * 0.36, r * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (planet.name === 'Mercury') {
    ctx.fillStyle = 'rgba(55, 65, 81, 0.45)';
    ctx.beginPath();
    ctx.arc(x - r * 0.25, y - r * 0.15, r * 0.2, 0, Math.PI * 2);
    ctx.arc(x + r * 0.3, y + r * 0.2, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else if (planet.name === 'Neptune') {
    ctx.fillStyle = 'rgba(219, 234, 254, 0.42)';
    ctx.fillRect(x - r * 0.7, y - r * 0.25, r * 1.1, r * 0.08);
    ctx.fillStyle = 'rgba(30, 58, 138, 0.55)';
    ctx.beginPath();
    ctx.ellipse(x + r * 0.15, y + r * 0.15, r * 0.26, r * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Deep day/night terminator shadow on away side
  const terminator = ctx.createRadialGradient(
    x + lx * r * 0.65,
    y + ly * r * 0.65,
    r * 0.25,
    x - lx * r * 0.55,
    y - ly * r * 0.55,
    r * 1.45
  );
  terminator.addColorStop(0, 'rgba(0, 0, 0, 0)');
  terminator.addColorStop(0.55, 'rgba(2, 6, 23, 0.28)');
  terminator.addColorStop(1, 'rgba(2, 6, 23, 0.88)');
  ctx.fillStyle = terminator;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);

  ctx.restore();

  // Front half of Saturn rings or Uranus tilted ring
  if (planet.hasRings) {
    drawSaturnRingsHalf(ctx, x, y, r, 'front');
  } else if (planet.name === 'Uranus') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(1.38);
    ctx.strokeStyle = 'rgba(165, 243, 252, 0.48)';
    ctx.lineWidth = Math.max(1, r * 0.12);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.68, r * 0.34, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }
}
