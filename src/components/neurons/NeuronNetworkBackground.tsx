import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  createCanvasErrorLogger,
  NEURO_PALETTE,
  setupCanvasSize,
  usePrefersReducedMotion,
} from './types';
import type { NeuronProps } from './types';

interface MeshNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
  energy: number;
}

interface BurstRay {
  angle: number;
  len: number;
  speed: number;
  width: number;
}

interface SynapseBurst {
  x: number;
  y: number;
  age: number; // 0..1 normalized progress
  speed: number;
  maxRadius: number;
  rays: BurstRay[];
}

interface Pulse {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  t: number;
  speed: number;
}

export function NeuronNetworkBackground({
  className = '',
  intensity = 1,
  autoFire = true,
  interactive = true,
}: NeuronProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const burstCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const burstCanvas = burstCanvasRef.current;
    if (!canvas || !burstCanvas) return;

    const logError = createCanvasErrorLogger('NeuronNetworkBackground');
    const motionScale = reducedMotion ? 0.35 : 1;

    const getViewportSize = () => ({
      w: Math.max(1, window.innerWidth || document.documentElement.clientWidth || 1280),
      h: Math.max(1, window.innerHeight || document.documentElement.clientHeight || 720),
    });

    let { w: width, h: height } = getViewportSize();
    let ctx = setupCanvasSize(canvas, width, height, true);
    let bCtx = setupCanvasSize(burstCanvas, width, height, true);
    if (!ctx || !bCtx) return;

    let isMobile = width < 760;
    const nodeCount = isMobile ? 34 : 72;
    let linkDist = isMobile ? 128 : 176;
    const alphaScale = Math.max(0.3, Math.min(1.4, intensity));

    const nodes: MeshNode[] = Array.from({ length: nodeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.42,
      vy: (Math.random() - 0.5) * 0.42,
      r: 1.5 + Math.random() * 2.0,
      phase: Math.random() * Math.PI * 2,
      energy: 0,
    }));

    const bursts: SynapseBurst[] = [];
    const pulses: Pulse[] = [];
    const pointer = { x: -9999, y: -9999, active: false };
    let rafId = 0;
    let frame = 0;
    let burstDirty = false;
    let disposed = false;

    const handleResize = () => {
      try {
        const next = getViewportSize();
        const prevW = width || next.w;
        const prevH = height || next.h;
        width = next.w;
        height = next.h;
        isMobile = width < 760;
        linkDist = isMobile ? 128 : 176;
        ctx = setupCanvasSize(canvas, width, height, true);
        bCtx = setupCanvasSize(burstCanvas, width, height, true);

        // Gently keep existing nodes proportional across resizes
        if (prevW > 0 && prevH > 0) {
          for (const n of nodes) {
            n.x = (n.x / prevW) * width;
            n.y = (n.y / prevH) * height;
          }
        }
      } catch (err) {
        logError(err);
      }
    };

    const spawnBurstAt = (clientX: number, clientY: number) => {
      try {
        const rect = burstCanvas.getBoundingClientRect();
        const x = rect.width > 0 ? clientX - rect.left : clientX;
        const y = rect.height > 0 ? clientY - rect.top : clientY;

        const rayCount = isMobile ? 8 : 10;
        const baseAngle = Math.random() * Math.PI * 2;
        const rays: BurstRay[] = Array.from({ length: rayCount }, (_, idx) => ({
          angle: baseAngle + (idx / rayCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.28,
          len: (isMobile ? 24 : 34) + Math.random() * (isMobile ? 16 : 24),
          speed: 0.92 + Math.random() * 0.34,
          width: 1.3 + Math.random() * 0.7,
        }));

        if (bursts.length >= 6) {
          bursts.shift();
        }
        bursts.push({
          x,
          y,
          age: 0,
          speed: reducedMotion ? 0.02 : isMobile ? 0.025 : 0.021,
          maxRadius: isMobile ? 116 : 158,
          rays,
        });

        // Excite nearby mesh nodes & spawn edge pulses on background layer
        const near = nodes
          .map((n) => ({ n, d: Math.hypot(n.x - x, n.y - y) }))
          .filter((item) => item.d < 300)
          .sort((a, b) => a.d - b.d)
          .slice(0, isMobile ? 5 : 8);

        for (const item of near) {
          item.n.energy = Math.min(1, item.n.energy + 0.95);
          pulses.push({
            fromX: x,
            fromY: y,
            toX: item.n.x,
            toY: item.n.y,
            t: 0,
            speed: (0.032 + Math.random() * 0.024) * (reducedMotion ? 0.7 : 1),
          });
        }
      } catch (err) {
        logError(err);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !interactive) return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = rect.width > 0 ? e.clientX - rect.left : e.clientX;
      pointer.y = rect.height > 0 ? e.clientY - rect.top : e.clientY;
      pointer.active = true;
    };

    const handlePointerOut = (e: PointerEvent) => {
      if (!e.relatedTarget) {
        pointer.active = false;
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!interactive) return;
      spawnBurstAt(e.clientX, e.clientY);
    };

    const drawBursts = () => {
      if (!bCtx || width <= 0 || height <= 0) return;

      if (bursts.length === 0) {
        if (burstDirty) {
          bCtx.clearRect(0, 0, width, height);
          burstDirty = false;
        }
        return;
      }

      burstDirty = true;
      bCtx.clearRect(0, 0, width, height);

      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.age += b.speed;
        if (b.age >= 1) {
          bursts.splice(i, 1);
          continue;
        }

        const ease = 1 - Math.pow(1 - b.age, 3);
        const fade = Math.pow(1 - b.age, 1.3);

        // Central synapse flash glow
        if (b.age < 0.5) {
          const flashAlpha = (1 - b.age / 0.5) * 0.65;
          const flashRadius = 12 + ease * 30;
          const flash = bCtx.createRadialGradient(b.x, b.y, 0, b.x, b.y, flashRadius);
          flash.addColorStop(0, `rgba(${NEURO_PALETTE.light}, ${(flashAlpha * 0.98).toFixed(3)})`);
          flash.addColorStop(0.45, `rgba(${NEURO_PALETTE.bright}, ${(flashAlpha * 0.6).toFixed(3)})`);
          flash.addColorStop(1, 'rgba(0, 229, 212, 0)');
          bCtx.fillStyle = flash;
          bCtx.beginPath();
          bCtx.arc(b.x, b.y, flashRadius, 0, Math.PI * 2);
          bCtx.fill();
        }

        // Three staggered concentric teal synapse rings
        const ringDefs = [
          { delay: 0, scale: 0.44, color: NEURO_PALETTE.light, alpha: 0.8, lw: 1.7 },
          { delay: 0.08, scale: 0.74, color: NEURO_PALETTE.bright, alpha: 0.7, lw: 1.8 },
          { delay: 0.16, scale: 1.0, color: NEURO_PALETTE.cyan, alpha: 0.52, lw: 1.4 },
        ];

        for (const ring of ringDefs) {
          const local = (b.age - ring.delay) / (1 - ring.delay);
          if (local <= 0 || local >= 1) continue;
          const rEase = 1 - Math.pow(1 - local, 3);
          const rAlpha = (1 - local) * ring.alpha;
          const radius = 6 + rEase * b.maxRadius * ring.scale;

          bCtx.beginPath();
          bCtx.arc(b.x, b.y, radius, 0, Math.PI * 2);
          bCtx.strokeStyle = `rgba(${ring.color}, ${rAlpha.toFixed(3)})`;
          bCtx.lineWidth = ring.lw * (1 - local * 0.4);
          bCtx.stroke();
        }

        // Radiating synapse pulse lines
        bCtx.lineCap = 'round';
        for (const ray of b.rays) {
          const rProg = Math.min(1, b.age * ray.speed * 1.15);
          const rEase = 1 - Math.pow(1 - rProg, 2.4);
          const startDist = 7 + rEase * b.maxRadius * 0.56;
          const endDist = startDist + ray.len * (1 - rProg * 0.52);

          const x1 = b.x + Math.cos(ray.angle) * startDist;
          const y1 = b.y + Math.sin(ray.angle) * startDist;
          const x2 = b.x + Math.cos(ray.angle) * endDist;
          const y2 = b.y + Math.sin(ray.angle) * endDist;

          const grad = bCtx.createLinearGradient(x1, y1, x2, y2);
          grad.addColorStop(0, 'rgba(0, 229, 212, 0)');
          grad.addColorStop(0.58, `rgba(${NEURO_PALETTE.bright}, ${(fade * 0.74).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${NEURO_PALETTE.light}, ${(fade * 0.92).toFixed(3)})`);

          bCtx.beginPath();
          bCtx.moveTo(x1, y1);
          bCtx.lineTo(x2, y2);
          bCtx.strokeStyle = grad;
          bCtx.lineWidth = ray.width;
          bCtx.stroke();
        }
        bCtx.lineCap = 'butt';
      }
    };

    const drawMesh = () => {
      if (!ctx || width <= 0 || height <= 0) return;
      frame += 1;
      ctx.clearRect(0, 0, width, height);

      if (autoFire && frame % 72 === 0 && pulses.length < 24) {
        const a = nodes[Math.floor(Math.random() * nodes.length)];
        const b = nodes.find((n) => n !== a && Math.hypot(n.x - a.x, n.y - a.y) < linkDist);
        if (b) {
          a.energy = Math.max(a.energy, 0.65);
          pulses.push({
            fromX: a.x,
            fromY: a.y,
            toX: b.x,
            toY: b.y,
            t: 0,
            speed: 0.02 * (reducedMotion ? 0.6 : 1),
          });
        }
      }

      // Soft desktop mouse halo
      if (pointer.active && !isMobile) {
        const glow = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 185);
        glow.addColorStop(0, `rgba(${NEURO_PALETTE.bright}, ${(0.11 * alphaScale).toFixed(3)})`);
        glow.addColorStop(1, 'rgba(0, 201, 200, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 185, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const n of nodes) {
        n.x += n.vx * motionScale;
        n.y += n.vy * motionScale;
        n.phase += 0.022 * motionScale;
        n.energy = Math.max(0, n.energy - 0.013);
        if (n.x < -14) n.x = width + 14;
        if (n.x > width + 14) n.x = -14;
        if (n.y < -14) n.y = height + 14;
        if (n.y > height + 14) n.y = -14;
      }

      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < linkDist) {
            const mx = pointer.active
              ? Math.max(0, 1 - Math.hypot((a.x + b.x) / 2 - pointer.x, (a.y + b.y) / 2 - pointer.y) / 200)
              : 0;
            const alpha = ((1 - d / linkDist) * 0.21 + Math.max(a.energy, b.energy) * 0.22 + mx * 0.16) * alphaScale;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(${NEURO_PALETTE.teal}, ${Math.min(0.62, alpha).toFixed(3)})`;
            ctx.lineWidth = 0.9 + mx * 0.55;
            ctx.stroke();
          }
        }
      }

      for (const n of nodes) {
        const mouseBoost = pointer.active
          ? Math.max(0, 1 - Math.hypot(n.x - pointer.x, n.y - pointer.y) / 165) * 0.38
          : 0;
        const alpha = Math.min(0.95, (0.42 + Math.sin(n.phase) * 0.18 + n.energy * 0.36 + mouseBoost) * alphaScale);
        const radius = n.r + n.energy * 1.6 + mouseBoost * 1.5;

        if (n.energy > 0.08 || mouseBoost > 0.06) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, radius * 3.0, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${NEURO_PALETTE.bright}, ${(0.1 + n.energy * 0.14).toFixed(3)})`;
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(n.x, n.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${NEURO_PALETTE.bright}, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.t += p.speed;
        if (p.t >= 1) {
          pulses.splice(i, 1);
          continue;
        }
        const px = p.fromX + (p.toX - p.fromX) * p.t;
        const py = p.fromY + (p.toY - p.fromY) * p.t;
        const a = Math.sin(p.t * Math.PI);
        ctx.beginPath();
        ctx.arc(px, py, 2.7, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${NEURO_PALETTE.light}, ${(a * 0.92 * alphaScale).toFixed(3)})`;
        ctx.fill();
      }
    };

    const tick = () => {
      if (disposed) return;
      rafId = window.requestAnimationFrame(tick);
      if (document.visibilityState === 'hidden') return;
      try {
        drawMesh();
        drawBursts();
      } catch (err) {
        logError(err);
      }
    };

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => handleResize())
        : null;
    ro?.observe(document.documentElement);

    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerout', handlePointerOut, { passive: true });
    document.addEventListener('pointerdown', handlePointerDown, { capture: true, passive: true });

    // Draw initial frame synchronously on mount so it's never blank
    try {
      drawMesh();
      drawBursts();
    } catch (err) {
      logError(err);
    }

    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerout', handlePointerOut);
      document.removeEventListener('pointerdown', handlePointerDown, { capture: true });
    };
  }, [reducedMotion, intensity, autoFire, interactive]);

  const layers = (
    <>
      <canvas
        ref={canvasRef}
        className={`neural-canvas${className ? ` ${className}` : ''}`}
        aria-hidden="true"
      />
      <canvas
        ref={burstCanvasRef}
        className="neural-burst-canvas"
        aria-hidden="true"
      />
    </>
  );

  // Portal directly into document.body so no transform/backdrop-filter/isolation
  // ancestor can trap the ambient mesh or clip the full-screen burst overlay.
  if (typeof document !== 'undefined' && document.body) {
    return createPortal(layers, document.body);
  }
  return layers;
}
