import React, { useEffect, useRef } from 'react';

const SHARDS = [
  {
    // Upper-left teal geometric plane
    vertices: [
      [-0.24, -0.34],
      [-0.08, -0.40],
      [-0.05, -0.15],
      [-0.29, -0.16]
    ],
    orbitRadiusX: 0.035,
    orbitRadiusY: 0.025,
    speed: 0.34,
    phase: 0.4,
    rotSpeed: 0.16,
    fill: 'rgba(45, 212, 191, 0.09)',
    stroke: 'rgba(94, 234, 212, 0.42)'
  },
  {
    // Lower-left cyan translucent facet
    vertices: [
      [-0.25, 0.09],
      [-0.10, 0.12],
      [-0.09, 0.33],
      [-0.24, 0.28]
    ],
    orbitRadiusX: 0.03,
    orbitRadiusY: 0.032,
    speed: -0.28,
    phase: 2.1,
    rotSpeed: -0.14,
    fill: 'rgba(56, 189, 248, 0.075)',
    stroke: 'rgba(125, 211, 252, 0.34)'
  },
  {
    // Right-side burnt orange shard
    vertices: [
      [0.06, -0.05],
      [0.34, -0.14],
      [0.39, 0.12],
      [0.08, 0.09]
    ],
    orbitRadiusX: 0.04,
    orbitRadiusY: 0.028,
    speed: 0.31,
    phase: 3.9,
    rotSpeed: 0.12,
    fill: 'rgba(234, 88, 12, 0.11)',
    stroke: 'rgba(251, 146, 60, 0.46)'
  },
  {
    // Soft secondary center-top slate shard for 3D depth
    vertices: [
      [-0.02, -0.29],
      [0.14, -0.24],
      [0.10, -0.06],
      [-0.07, -0.11]
    ],
    orbitRadiusX: 0.025,
    orbitRadiusY: 0.02,
    speed: -0.24,
    phase: 5.1,
    rotSpeed: 0.18,
    fill: 'rgba(148, 163, 184, 0.055)',
    stroke: 'rgba(148, 163, 184, 0.24)'
  }
];

const RINGS = [
  {
    rxScale: 0.24,
    ryScale: 0.125,
    baseTilt: -0.58,
    tiltWobble: 0.22,
    tiltSpeed: 0.35,
    color: 'rgba(94, 234, 212, 0.65)',
    lineWidth: 1.5,
    nodeColor: '#E2E8F0',
    nodeGlow: 'rgba(94, 234, 212, 0.9)',
    nodeSpeed: 0.62,
    nodePhase: 0.8
  },
  {
    rxScale: 0.215,
    ryScale: 0.15,
    baseTilt: 0.46,
    tiltWobble: 0.28,
    tiltSpeed: -0.28,
    color: 'rgba(234, 88, 12, 0.72)',
    lineWidth: 1.6,
    nodeColor: '#FED7AA',
    nodeGlow: 'rgba(249, 115, 22, 0.95)',
    nodeSpeed: -0.54,
    nodePhase: 2.6
  },
  {
    rxScale: 0.175,
    ryScale: 0.088,
    baseTilt: 1.08,
    tiltWobble: 0.34,
    tiltSpeed: 0.42,
    color: 'rgba(56, 189, 248, 0.55)',
    lineWidth: 1.25,
    nodeColor: '#BAE6FD',
    nodeGlow: 'rgba(56, 189, 248, 0.85)',
    nodeSpeed: 0.78,
    nodePhase: 4.3
  },
  {
    rxScale: 0.145,
    ryScale: 0.23,
    baseTilt: -0.18,
    tiltWobble: 0.24,
    tiltSpeed: -0.36,
    color: 'rgba(148, 163, 184, 0.36)',
    lineWidth: 1.15,
    nodeColor: '#FFFFFF',
    nodeGlow: 'rgba(148, 163, 184, 0.65)',
    nodeSpeed: 0.48,
    nodePhase: 5.5
  },
  {
    rxScale: 0.27,
    ryScale: 0.095,
    baseTilt: 0.14,
    tiltWobble: 0.19,
    tiltSpeed: 0.22,
    color: 'rgba(45, 212, 191, 0.35)',
    lineWidth: 1.1,
    nodeColor: null
  }
];

function drawAmbientGlow(ctx, cx, cy, minDim, time) {
  const breathe = Math.sin(time * 0.45) * 0.04;

  // Deep base wash
  ctx.fillStyle = '#0D1317';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  // Upper-center teal radial aura
  const tealRadius = minDim * (0.62 + breathe);
  const tealGrad = ctx.createRadialGradient(
    cx - minDim * 0.06,
    cy - minDim * 0.12,
    0,
    cx - minDim * 0.06,
    cy - minDim * 0.12,
    tealRadius
  );
  tealGrad.addColorStop(0, 'rgba(34, 130, 128, 0.34)');
  tealGrad.addColorStop(0.5, 'rgba(17, 68, 72, 0.16)');
  tealGrad.addColorStop(1, 'rgba(13, 19, 23, 0)');
  ctx.fillStyle = tealGrad;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  // Warm burnt-orange accent aura on lower-right
  const warmRadius = minDim * (0.46 - breathe * 0.5);
  const warmGrad = ctx.createRadialGradient(
    cx + minDim * 0.22,
    cy + minDim * 0.12,
    0,
    cx + minDim * 0.22,
    cy + minDim * 0.12,
    warmRadius
  );
  warmGrad.addColorStop(0, 'rgba(194, 78, 32, 0.20)');
  warmGrad.addColorStop(0.55, 'rgba(124, 45, 18, 0.08)');
  warmGrad.addColorStop(1, 'rgba(13, 19, 23, 0)');
  ctx.fillStyle = warmGrad;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

function drawShards(ctx, cx, cy, scale, time) {
  SHARDS.forEach((shard) => {
    const ox = Math.cos(time * shard.speed + shard.phase) * shard.orbitRadiusX * scale;
    const oy = Math.sin(time * shard.speed * 0.85 + shard.phase) * shard.orbitRadiusY * scale;
    const angle = Math.sin(time * shard.rotSpeed + shard.phase) * 0.28 + time * shard.rotSpeed * 0.35;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    // Compute local centroid for smooth rotation around itself
    let avgX = 0;
    let avgY = 0;
    shard.vertices.forEach(([vx, vy]) => {
      avgX += vx;
      avgY += vy;
    });
    avgX /= shard.vertices.length;
    avgY /= shard.vertices.length;

    ctx.save();
    ctx.beginPath();
    shard.vertices.forEach(([vx, vy], idx) => {
      const dx = (vx - avgX) * scale;
      const dy = (vy - avgY) * scale;
      const rx = dx * cosA - dy * sinA;
      const ry = dx * sinA + dy * cosA;
      const px = cx + avgX * scale + ox + rx;
      const py = cy + avgY * scale + oy + ry;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();

    ctx.fillStyle = shard.fill;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = shard.stroke;
    ctx.stroke();
    ctx.restore();
  });
}

function drawParticleWave(ctx, width, cy, scale, time) {
  const waveBaseY = cy + scale * 0.16;
  const cols = Math.max(46, Math.min(96, Math.floor(width / 18)));
  const rows = 5;

  for (let r = 0; r < rows; r++) {
    const rowRatio = r / (rows - 1);
    const phaseShift = r * 0.65;
    const freq = 0.011 + r * 0.0022;
    const amp = scale * (0.042 + (r % 2) * 0.016);
    const isWarm = r % 2 === 1;

    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const x = u * width;
      const edgeFade = Math.sin(u * Math.PI);
      const y =
        waveBaseY +
        (rowRatio - 0.5) * scale * 0.055 +
        Math.sin(x * freq + time * (0.95 + r * 0.12) + phaseShift) * amp +
        Math.cos(x * freq * 0.55 - time * 0.6 + r) * (amp * 0.45);

      const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(u * 10 + time * 1.4 + r));
      const alpha = Math.max(0.08, edgeFade * (0.28 + 0.42 * pulse));
      const dotR = 1.0 + edgeFade * 1.15;

      ctx.beginPath();
      ctx.arc(x, y, dotR, 0, Math.PI * 2);
      ctx.fillStyle = isWarm
        ? `rgba(234, 108, 56, ${alpha.toFixed(3)})`
        : `rgba(79, 209, 197, ${alpha.toFixed(3)})`;
      ctx.fill();
    }
  }
}

function drawKineticRings(ctx, cx, cy, scale, time) {
  RINGS.forEach((ring, index) => {
    const tilt = ring.baseTilt + Math.sin(time * ring.tiltSpeed + index * 1.1) * ring.tiltWobble;
    const rx = ring.rxScale * scale * (1 + 0.06 * Math.sin(time * 0.5 + index));
    const ry = ring.ryScale * scale * (1 + 0.08 * Math.cos(time * 0.45 + index * 0.7));

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);

    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = ring.lineWidth;
    ctx.stroke();

    if (ring.nodeColor) {
      const t = time * ring.nodeSpeed + ring.nodePhase;
      const nx = Math.cos(t) * rx;
      const ny = Math.sin(t) * ry;

      const glow = ctx.createRadialGradient(nx, ny, 0, nx, ny, 12);
      glow.addColorStop(0, ring.nodeGlow);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(nx, ny, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(nx, ny, 3.1, 0, Math.PI * 2);
      ctx.fillStyle = ring.nodeColor;
      ctx.fill();
    }

    ctx.restore();
  });
}

export default function KineticHeroCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animFrame = 0;
    let width = 0;
    let height = 0;
    const pointer = { targetX: 0, targetY: 0, x: 0, y: 0 };

    const handleResize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const handlePointerMove = (e) => {
      if (!width || !height) return;
      pointer.targetX = ((e.clientX / width) - 0.5) * 28;
      pointer.targetY = ((e.clientY / height) - 0.5) * 18;
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const startTime = performance.now();

    const renderFrame = (now) => {
      const elapsed = prefersReducedMotion ? 1.8 : (now - startTime) * 0.001;

      pointer.x += (pointer.targetX - pointer.x) * 0.05;
      pointer.y += (pointer.targetY - pointer.y) * 0.05;

      const minDim = Math.min(width, height);
      const scale = Math.max(minDim, 520);
      const cx = width * 0.5 + pointer.x;
      const cy = height * 0.46 + pointer.y;

      ctx.save();
      // Ambient glow uses pixel bounds; reset transform briefly for full fillRect, then restore scaled coords
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      drawAmbientGlow(ctx, cx * dpr, cy * dpr, minDim * dpr, elapsed);
      ctx.restore();

      drawParticleWave(ctx, width, cy, scale, elapsed);
      drawShards(ctx, cx, cy, scale, elapsed);
      drawKineticRings(ctx, cx, cy, scale, elapsed);

      if (!prefersReducedMotion) {
        animFrame = window.requestAnimationFrame(renderFrame);
      }
    };

    animFrame = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(animFrame);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full block select-none"
    />
  );
}
