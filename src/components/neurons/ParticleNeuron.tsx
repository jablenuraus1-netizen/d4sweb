import { useEffect } from 'react';
import {
  createCanvasErrorLogger,
  measureContainer,
  NEURO_PALETTE,
  setupCanvasSize,
  useCanvasMount,
} from './types';
import type { NeuronProps } from './types';

interface Particle {
  tx: number;
  ty: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  jitter: number;
  normX: number;
}

export function ParticleNeuron({
  className = '',
  intensity = 1,
  autoFire = true,
  interactive = true,
}: NeuronProps) {
  const { canvasRef, inViewRef, reducedMotion } = useCanvasMount<HTMLCanvasElement>();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const logError = createCanvasErrorLogger('ParticleNeuron');
    const motionScale = reducedMotion ? 0.4 : 1;

    const wrap = canvas.parentElement;
    let { width, height } = measureContainer(wrap, 720, 190);
    let ctx = setupCanvasSize(canvas, width, height);
    if (!ctx) return;

    const alphaScale = Math.max(0.25, Math.min(1.3, intensity));
    let isMobile = width < 640;
    const count = isMobile ? 120 : 280;

    const buildTargets = (w: number, h: number): Particle[] => {
      const somaX = w * 0.28;
      const somaY = h * 0.5;
      const pts: Particle[] = [];

      for (let i = 0; i < count; i++) {
        let tx = somaX;
        let ty = somaY;
        const pick = i / count;

        if (pick < 0.32) {
          const branch = (i % 5) - 2;
          const t = Math.random();
          tx = somaX - t * w * 0.22;
          ty = somaY + branch * h * 0.16 * t + (Math.random() - 0.5) * 14;
        } else if (pick < 0.54) {
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.sqrt(Math.random()) * Math.min(w, h) * 0.2;
          tx = somaX + Math.cos(ang) * rad;
          ty = somaY + Math.sin(ang) * rad;
        } else if (pick < 0.84) {
          const t = Math.random();
          tx = somaX + t * w * 0.54;
          ty = somaY + Math.sin(t * Math.PI * 1.6) * h * 0.08 + (Math.random() - 0.5) * 12;
        } else {
          const branch = (i % 4) - 1.5;
          const t = Math.random();
          tx = w * 0.82 + t * w * 0.14;
          ty = somaY + branch * h * 0.22 * t + (Math.random() - 0.5) * 12;
        }

        pts.push({
          tx,
          ty,
          x: tx,
          y: ty,
          vx: 0,
          vy: 0,
          r: 1.0 + Math.random() * 1.5,
          jitter: Math.random() * Math.PI * 2,
          normX: Math.max(0, Math.min(1, tx / Math.max(1, w))),
        });
      }
      return pts;
    };

    let particles = buildTargets(width, height);
    const pointer = { x: -9999, y: -9999, active: false };
    let rafId = 0;
    let disposed = false;
    let wave = -0.3;

    const renderFrame = () => {
      if (!ctx || width <= 0 || height <= 0) return;
      ctx.clearRect(0, 0, width, height);

      if (autoFire) {
        wave += 0.0085 * motionScale;
        if (wave > 1.35) wave = -0.3;
      }

      for (const p of particles) {
        p.jitter += 0.04 * motionScale;
        const targetX = p.tx + Math.cos(p.jitter) * 2.2;
        const targetY = p.ty + Math.sin(p.jitter * 1.1) * 2.2;

        p.vx += (targetX - p.x) * 0.045;
        p.vy += (targetY - p.y) * 0.045;

        if (pointer.active && !isMobile) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.1 && dist < 85) {
            const force = ((85 - dist) / 85) * 1.65;
            p.vx += (dx / dist) * force;
            p.vy += (dy / dist) * force;
          }
        }

        p.vx *= 0.84;
        p.vy *= 0.84;
        p.x += p.vx;
        p.y += p.vy;

        const waveBoost = autoFire ? Math.max(0, 1 - Math.abs(p.normX - wave) * 6.5) : 0;
        const alpha = Math.min(0.92, (0.24 + waveBoost * 0.58) * alphaScale);
        const rad = p.r + waveBoost * 1.25;

        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fillStyle =
          waveBoost > 0.35
            ? `rgba(${NEURO_PALETTE.light}, ${alpha.toFixed(3)})`
            : `rgba(${NEURO_PALETTE.teal}, ${alpha.toFixed(3)})`;
        ctx.fill();
      }
    };

    const handleResize = () => {
      try {
        const next = measureContainer(wrap, 720, 190);
        width = next.width;
        height = next.height;
        isMobile = width < 640;
        ctx = setupCanvasSize(canvas, width, height);
        particles = buildTargets(width, height);
        renderFrame();
      } catch (err) {
        logError(err);
      }
    };

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !interactive || !wrap) return;
      const rect = wrap.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active =
        pointer.x >= -20 && pointer.x <= rect.width + 20 && pointer.y >= -20 && pointer.y <= rect.height + 20;
    };

    const handleLeave = (e: PointerEvent) => {
      if (!e.relatedTarget) pointer.active = false;
    };

    const ro = typeof ResizeObserver !== 'undefined' && wrap ? new ResizeObserver(handleResize) : null;
    if (ro && wrap) ro.observe(wrap);
    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerout', handleLeave, { passive: true });

    // Draw initial frame synchronously on mount
    try {
      renderFrame();
    } catch (err) {
      logError(err);
    }

    const draw = () => {
      if (disposed) return;
      rafId = window.requestAnimationFrame(draw);
      if (!inViewRef.current || document.visibilityState === 'hidden') return;
      try {
        renderFrame();
      } catch (err) {
        logError(err);
      }
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerout', handleLeave);
    };
  }, [canvasRef, inViewRef, reducedMotion, intensity, autoFire, interactive]);

  return (
    <canvas
      ref={canvasRef}
      className={`neuron-canvas neuron-canvas--particles${className ? ` ${className}` : ''}`}
      aria-hidden="true"
    />
  );
}
