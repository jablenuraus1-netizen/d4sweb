import { useEffect } from 'react';
import {
  createCanvasErrorLogger,
  measureContainer,
  NEURO_PALETTE,
  setupCanvasSize,
  useCanvasMount,
} from './types';
import type { NeuronProps } from './types';

interface MyelinAxonProcessProps extends NeuronProps {
  steps?: number;
}

export function MyelinAxonProcess({
  className = '',
  intensity = 1,
  autoFire = true,
  steps = 4,
}: MyelinAxonProcessProps) {
  const { canvasRef, inViewRef, reducedMotion } = useCanvasMount<HTMLCanvasElement>();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const logError = createCanvasErrorLogger('MyelinAxonProcess');
    const motionScale = reducedMotion ? 0.45 : 1;

    const wrap = canvas.parentElement;
    let { width, height } = measureContainer(wrap, 600, 64);
    let ctx = setupCanvasSize(canvas, width, height);
    if (!ctx) return;

    const alphaScale = Math.max(0.3, Math.min(1.3, intensity));
    const count = Math.max(2, steps);
    let rafId = 0;
    let disposed = false;
    let progress = 0;

    const drawHighway = (p: number) => {
      if (!ctx || width <= 0 || height <= 0) return;
      ctx.clearRect(0, 0, width, height);

      const isVertical = width < 480 && height > width * 0.45;
      const pad = isVertical ? 26 : 36;
      const length = Math.max(10, (isVertical ? height : width) - pad * 2);
      const stepSpan = length / (count - 1);

      const pointAt = (d: number) =>
        isVertical ? { x: width * 0.5, y: pad + d } : { x: pad + d, y: height * 0.5 };

      const start = pointAt(0);
      const end = pointAt(length);

      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.strokeStyle = `rgba(${NEURO_PALETTE.teal}, ${(0.45 * alphaScale).toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      for (let i = 0; i < count - 1; i++) {
        const s0 = pointAt(i * stepSpan + 14);
        const s1 = pointAt((i + 1) * stepSpan - 14);
        if ((isVertical ? s1.y - s0.y : s1.x - s0.x) > 12) {
          ctx.beginPath();
          ctx.moveTo(s0.x, s0.y);
          ctx.lineTo(s1.x, s1.y);
          ctx.strokeStyle = `rgba(${NEURO_PALETTE.cyan}, ${(0.24 * alphaScale).toFixed(3)})`;
          ctx.lineWidth = 10;
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.lineCap = 'butt';
        }
      }

      for (let i = 0; i < count; i++) {
        const pt = pointAt(i * stepSpan);
        const dist = Math.abs(p - i);
        const flash = p >= 0 && p <= count - 0.1 ? Math.max(0, 1 - dist * 2.2) : 0;

        if (flash > 0.04) {
          const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 16 + flash * 12);
          g.addColorStop(0, `rgba(${NEURO_PALETTE.light}, ${(flash * 0.88 * alphaScale).toFixed(3)})`);
          g.addColorStop(0.5, `rgba(${NEURO_PALETTE.bright}, ${(flash * 0.4 * alphaScale).toFixed(3)})`);
          g.addColorStop(1, 'rgba(0, 229, 212, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 16 + flash * 12, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 5.5 + flash * 2.5, 0, Math.PI * 2);
        ctx.fillStyle = flash > 0.25 ? `rgba(${NEURO_PALETTE.light}, 0.96)` : `rgba(${NEURO_PALETTE.bright}, 0.78)`;
        ctx.fill();
        ctx.strokeStyle = `rgba(${NEURO_PALETTE.cyan}, 0.55)`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      if (p >= 0 && p < count - 1) {
        const idx = Math.floor(p);
        const frac = p - idx;
        const fromPt = pointAt(idx * stepSpan);
        const toPt = pointAt((idx + 1) * stepSpan);
        const arcHeight = Math.sin(frac * Math.PI) * 13;
        const px = fromPt.x + (toPt.x - fromPt.x) * frac + (isVertical ? arcHeight : 0);
        const py = fromPt.y + (toPt.y - fromPt.y) * frac - (isVertical ? 0 : arcHeight);

        const g = ctx.createRadialGradient(px, py, 0, px, py, 14);
        g.addColorStop(0, `rgba(${NEURO_PALETTE.light}, 1)`);
        g.addColorStop(0.45, `rgba(${NEURO_PALETTE.bright}, 0.58)`);
        g.addColorStop(1, 'rgba(0, 229, 212, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, 14, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const handleResize = () => {
      try {
        const next = measureContainer(wrap, 600, 64);
        width = next.width;
        height = next.height;
        ctx = setupCanvasSize(canvas, width, height);
        drawHighway(autoFire ? progress : -1);
      } catch (err) {
        logError(err);
      }
    };

    const ro = typeof ResizeObserver !== 'undefined' && wrap ? new ResizeObserver(handleResize) : null;
    if (ro && wrap) ro.observe(wrap);
    window.addEventListener('resize', handleResize);

    // Draw initial frame synchronously on mount
    try {
      drawHighway(autoFire ? progress : -1);
    } catch (err) {
      logError(err);
    }

    if (!autoFire) {
      return () => {
        ro?.disconnect();
        window.removeEventListener('resize', handleResize);
      };
    }

    const totalCycle = count + 1.2;
    const draw = () => {
      if (disposed) return;
      rafId = window.requestAnimationFrame(draw);
      if (!inViewRef.current || document.visibilityState === 'hidden') return;
      try {
        progress = (progress + 0.017 * motionScale) % totalCycle;
        drawHighway(progress);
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
    };
  }, [canvasRef, inViewRef, reducedMotion, intensity, autoFire, steps]);

  return (
    <canvas
      ref={canvasRef}
      className={`neuron-canvas neuron-canvas--axon${className ? ` ${className}` : ''}`}
      aria-hidden="true"
    />
  );
}
