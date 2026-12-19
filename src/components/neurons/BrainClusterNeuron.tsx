import { useEffect } from 'react';
import {
  createCanvasErrorLogger,
  measureContainer,
  NEURO_PALETTE,
  setupCanvasSize,
  useCanvasMount,
} from './types';
import type { NeuronProps } from './types';

interface Soma {
  rx: number;
  ry: number;
  r: number;
  phase: number;
  energy: number;
}

interface Link {
  a: number;
  b: number;
  curve: number;
}

interface CurvedPulse {
  link: number;
  t: number;
  speed: number;
  dir: 1 | -1;
}

interface Burst {
  x: number;
  y: number;
  r: number;
  life: number;
}

function quadPt(ax: number, ay: number, cx: number, cy: number, bx: number, by: number, t: number) {
  const mt = 1 - t;
  return {
    x: mt * mt * ax + 2 * mt * t * cx + t * t * bx,
    y: mt * mt * ay + 2 * mt * t * cy + t * t * by,
  };
}

export function BrainClusterNeuron({
  className = '',
  intensity = 1,
  autoFire = true,
}: NeuronProps) {
  const { canvasRef, inViewRef, reducedMotion } = useCanvasMount<HTMLCanvasElement>();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const logError = createCanvasErrorLogger('BrainClusterNeuron');
    const motionScale = reducedMotion ? 0.4 : 1;

    const wrap = canvas.parentElement;
    let { width, height } = measureContainer(wrap, 320, 320);
    let ctx = setupCanvasSize(canvas, width, height);
    if (!ctx) return;

    const alphaScale = Math.max(0.3, Math.min(1.3, intensity));
    const isMobile = width < 320;

    const somas: Soma[] = [
      { rx: 0.5, ry: 0.5, r: 11, phase: 0, energy: 0 },
      { rx: 0.2, ry: 0.26, r: 6.5, phase: 1.1, energy: 0 },
      { rx: 0.8, ry: 0.24, r: 7, phase: 2.3, energy: 0 },
      { rx: 0.16, ry: 0.72, r: 6.5, phase: 3.4, energy: 0 },
      { rx: 0.84, ry: 0.72, r: 7, phase: 4.5, energy: 0 },
      { rx: 0.5, ry: 0.14, r: 5.5, phase: 5.2, energy: 0 },
      { rx: 0.5, ry: 0.86, r: 5.5, phase: 2.9, energy: 0 },
    ].slice(0, isMobile ? 5 : 7);

    const links: Link[] = [
      { a: 0, b: 1, curve: -0.18 },
      { a: 0, b: 2, curve: 0.16 },
      { a: 0, b: 3, curve: 0.18 },
      { a: 0, b: 4, curve: -0.16 },
      { a: 1, b: 2, curve: -0.22 },
      { a: 3, b: 4, curve: 0.22 },
      ...(isMobile
        ? []
        : [
            { a: 0, b: 5, curve: 0.12 },
            { a: 0, b: 6, curve: -0.12 },
            { a: 1, b: 5, curve: -0.14 },
            { a: 2, b: 5, curve: 0.14 },
            { a: 3, b: 6, curve: 0.14 },
            { a: 4, b: 6, curve: -0.14 },
          ]),
    ];

    const pulses: CurvedPulse[] = [];
    const bursts: Burst[] = [];
    let rafId = 0;
    let disposed = false;
    let frame = 0;
    let breath = 0;

    const getCtrl = (ax: number, ay: number, bx: number, by: number, curve: number) => {
      const mx = (ax + bx) / 2;
      const my = (ay + by) / 2;
      const dx = bx - ax;
      const dy = by - ay;
      return { x: mx - dy * curve, y: my + dx * curve };
    };

    const drawScene = (bPhase: number) => {
      if (!ctx || width <= 0 || height <= 0) return;
      ctx.clearRect(0, 0, width, height);

      for (const lk of links) {
        const sa = somas[lk.a];
        const sb = somas[lk.b];
        const ax = sa.rx * width;
        const ay = sa.ry * height;
        const bx = sb.rx * width;
        const by = sb.ry * height;
        const c = getCtrl(ax, ay, bx, by, lk.curve);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo(c.x, c.y, bx, by);
        ctx.strokeStyle = `rgba(${NEURO_PALETTE.teal}, ${(0.32 * alphaScale).toFixed(3)})`;
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }

      for (let i = 0; i < somas.length; i++) {
        const s = somas[i];
        const sx = s.rx * width;
        const sy = s.ry * height;
        const b = Math.sin(bPhase + s.phase) * 0.18 + 0.82;
        const rad = s.r * (0.94 + b * 0.1 + s.energy * 0.25);

        const aura = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad * 3.8);
        aura.addColorStop(0, `rgba(${NEURO_PALETTE.bright}, ${((0.3 + s.energy * 0.38) * alphaScale).toFixed(3)})`);
        aura.addColorStop(1, 'rgba(0, 201, 200, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(sx, sy, rad * 3.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(sx, sy, rad * 0.65, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${NEURO_PALETTE.light}, ${((0.62 + s.energy * 0.38) * alphaScale).toFixed(3)})`;
        ctx.fill();
      }

      for (const bt of bursts) {
        ctx.beginPath();
        ctx.arc(bt.x, bt.y, bt.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${NEURO_PALETTE.cyan}, ${(bt.life * 0.6 * alphaScale).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      for (const p of pulses) {
        const lk = links[p.link];
        const sa = somas[lk.a];
        const sb = somas[lk.b];
        const ax = sa.rx * width;
        const ay = sa.ry * height;
        const bx = sb.rx * width;
        const by = sb.ry * height;
        const c = getCtrl(ax, ay, bx, by, lk.curve);
        const t = p.dir === 1 ? p.t : 1 - p.t;
        const pt = quadPt(ax, ay, c.x, c.y, bx, by, t);

        const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 9);
        g.addColorStop(0, `rgba(${NEURO_PALETTE.light}, 0.98)`);
        g.addColorStop(0.5, `rgba(${NEURO_PALETTE.bright}, 0.5)`);
        g.addColorStop(1, 'rgba(0, 229, 212, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const handleResize = () => {
      try {
        const next = measureContainer(wrap, 320, 320);
        width = next.width;
        height = next.height;
        ctx = setupCanvasSize(canvas, width, height);
        drawScene(breath);
      } catch (err) {
        logError(err);
      }
    };

    const ro = typeof ResizeObserver !== 'undefined' && wrap ? new ResizeObserver(handleResize) : null;
    if (ro && wrap) ro.observe(wrap);
    window.addEventListener('resize', handleResize);

    // Draw initial frame synchronously on mount
    try {
      drawScene(breath);
    } catch (err) {
      logError(err);
    }

    const draw = () => {
      if (disposed) return;
      rafId = window.requestAnimationFrame(draw);
      if (!inViewRef.current || document.visibilityState === 'hidden') return;
      try {
        frame += 1;
        breath += 0.025 * motionScale;

        if (autoFire && frame % 34 === 0 && pulses.length < 8) {
          const idx = Math.floor(Math.random() * links.length);
          pulses.push({
            link: idx,
            t: 0,
            speed: (0.018 + Math.random() * 0.012) * motionScale,
            dir: Math.random() > 0.5 ? 1 : -1,
          });
        }

        for (const s of somas) {
          s.energy = Math.max(0, s.energy - 0.022);
        }

        for (let i = pulses.length - 1; i >= 0; i--) {
          const p = pulses[i];
          p.t += p.speed;
          if (p.t >= 1) {
            const lk = links[p.link];
            const target = somas[p.dir === 1 ? lk.b : lk.a];
            target.energy = 1;
            bursts.push({ x: target.rx * width, y: target.ry * height, r: target.r, life: 1 });
            pulses.splice(i, 1);
          }
        }

        for (let i = bursts.length - 1; i >= 0; i--) {
          const b = bursts[i];
          b.r += 1.4;
          b.life -= 0.032;
          if (b.life <= 0) bursts.splice(i, 1);
        }

        drawScene(breath);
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
  }, [canvasRef, inViewRef, reducedMotion, intensity, autoFire]);

  return (
    <canvas
      ref={canvasRef}
      className={`neuron-canvas neuron-canvas--cluster${className ? ` ${className}` : ''}`}
      aria-hidden="true"
    />
  );
}
