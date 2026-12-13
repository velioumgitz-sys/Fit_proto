import React, { useEffect, useRef } from 'react';

const POLYGON_LAYERS = [
  { radiusFactor: 0.115, sides: 6, angleOffset: 0.18, speed: 0.045, stroke: 'rgba(125, 211, 252, 0.46)', lineWidth: 1.1 },
  { radiusFactor: 0.145, sides: 5, angleOffset: 0.72, speed: -0.038, stroke: 'rgba(94, 234, 212, 0.48)', lineWidth: 1.1 },
  { radiusFactor: 0.175, sides: 6, angleOffset: -0.32, speed: 0.032, stroke: 'rgba(217, 91, 38, 0.48)', lineWidth: 1.05 },
  { radiusFactor: 0.21, sides: 5, angleOffset: 1.15, speed: -0.028, stroke: 'rgba(148, 198, 202, 0.45)', lineWidth: 1.1 },
  { radiusFactor: 0.248, sides: 6, angleOffset: 0.42, speed: 0.025, stroke: 'rgba(56, 189, 248, 0.52)', lineWidth: 1.15 },
  { radiusFactor: 0.29, sides: 5, angleOffset: -0.65, speed: -0.022, stroke: 'rgba(125, 211, 252, 0.44)', lineWidth: 1.1 },
  { radiusFactor: 0.345, sides: 6, angleOffset: 0.12, speed: 0.018, stroke: 'rgba(234, 88, 12, 0.52)', lineWidth: 1.15 },
  { radiusFactor: 0.405, sides: 5, angleOffset: 0.88, speed: -0.015, stroke: 'rgba(167, 196, 181, 0.42)', lineWidth: 1.1 },
  { radiusFactor: 0.49, sides: 6, angleOffset: -0.22, speed: 0.012, stroke: 'rgba(125, 211, 252, 0.36)', lineWidth: 1.15 },
  { radiusFactor: 0.62, sides: 5, angleOffset: 0.54, speed: -0.009, stroke: 'rgba(94, 234, 212, 0.32)', lineWidth: 1.15 },
  { radiusFactor: 0.78, sides: 6, angleOffset: -0.48, speed: 0.007, stroke: 'rgba(125, 211, 252, 0.22)', lineWidth: 1.1 }
];

function drawPolygon(ctx, cx, cy, radius, sides, rotation, strokeStyle, lineWidth) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const theta = rotation + (i * Math.PI * 2) / sides;
    const x = cx + Math.cos(theta) * radius;
    const y = cy + Math.sin(theta) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.restore();
}

export default function InnerPolygonCanvas() {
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

    handleResize();
    window.addEventListener('resize', handleResize);

    const startTime = performance.now();

    const render = (now) => {
      const t = prefersReducedMotion ? 0 : (now - startTime) * 0.001;
      const cx = width * 0.5;
      const cy = height * 0.5;
      const baseRadius = Math.max(width, height) * 0.92;
      const minDim = Math.min(width, height);

      // Deep charcoal base
      ctx.fillStyle = '#0E1217';
      ctx.fillRect(0, 0, width, height);

      // Subtle left-edge violet/indigo depth tint
      const indigoGlow = ctx.createRadialGradient(
        width * 0.02,
        height * 0.58,
        0,
        width * 0.02,
        height * 0.58,
        Math.max(width, height) * 0.55
      );
      indigoGlow.addColorStop(0, 'rgba(67, 56, 138, 0.24)');
      indigoGlow.addColorStop(0.55, 'rgba(39, 36, 92, 0.09)');
      indigoGlow.addColorStop(1, 'rgba(14, 18, 23, 0)');
      ctx.fillStyle = indigoGlow;
      ctx.fillRect(0, 0, width, height);

      // Warm burnt-orange halo ring around center polygons
      const orangeRadius = minDim * 0.58;
      const orangeHalo = ctx.createRadialGradient(cx, cy, orangeRadius * 0.28, cx, cy, orangeRadius);
      orangeHalo.addColorStop(0, 'rgba(20, 48, 52, 0)');
      orangeHalo.addColorStop(0.58, 'rgba(184, 72, 28, 0.17)');
      orangeHalo.addColorStop(1, 'rgba(14, 18, 23, 0)');
      ctx.fillStyle = orangeHalo;
      ctx.fillRect(0, 0, width, height);

      // Center teal radial glow
      const tealRadius = minDim * 0.36;
      const tealGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, tealRadius);
      tealGlow.addColorStop(0, 'rgba(94, 212, 200, 0.24)');
      tealGlow.addColorStop(0.55, 'rgba(42, 118, 120, 0.12)');
      tealGlow.addColorStop(1, 'rgba(14, 18, 23, 0)');
      ctx.fillStyle = tealGlow;
      ctx.fillRect(0, 0, width, height);

      // Concentric rotating polygons
      POLYGON_LAYERS.forEach((layer, idx) => {
        const breathe = 1 + Math.sin(t * 0.45 + idx * 0.6) * 0.014;
        const r = baseRadius * layer.radiusFactor * breathe;
        const rot = layer.angleOffset + t * layer.speed;
        drawPolygon(ctx, cx, cy, r, layer.sides, rot, layer.stroke, layer.lineWidth);
      });

      // Center concentric ring & glowing teal core dot
      const ringRadius = Math.max(24, Math.min(34, minDim * 0.036));
      const dotRadius = ringRadius * 0.46;

      ctx.beginPath();
      ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(104, 198, 190, 0.55)';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, dotRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#6DBBB3';
      ctx.fill();

      if (!prefersReducedMotion) {
        animFrame = window.requestAnimationFrame(render);
      }
    };

    animFrame = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animFrame);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-0 select-none"
    />
  );
}
