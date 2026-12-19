import { useEffect, useRef } from 'react';
import {
  createCanvasErrorLogger,
  measureContainer,
  NEURO_PALETTE,
  setupCanvasSize,
  useCanvasMount,
} from './types';
import type { NeuronProps } from './types';

interface Pt {
  x: number;
  y: number;
}

interface BranchPath {
  pts: Pt[];
}

function sampleQuad(p0: Pt, p1: Pt, p2: Pt, t: number): Pt {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
  };
}

export function ClassicSynapseNeuron({
  className = '',
  intensity = 1,
  autoFire = true,
  interactive = true,
}: NeuronProps) {
  const { canvasRef, inViewRef, reducedMotion } = useCanvasMount<HTMLCanvasElement>();
  const fireRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const logError = createCanvasErrorLogger('ClassicSynapseNeuron');
    const motionScale = reducedMotion ? 0.45 : 1;

    const wrap = canvas.parentElement;
    let { width, height } = measureContainer(wrap, 300, 300);
    let ctx = setupCanvasSize(canvas, width, height);
    if (!ctx) return;

    const alphaScale = Math.max(0.3, Math.min(1.3, intensity));
    let rafId = 0;
    let disposed = false;
    let cycleT = autoFire ? 0 : -1; // Fire immediately on mount when autoFire is on
    let lastAutoFire = performance.now();
    let ambientPhase = 0;
    const localRipples: Array<{ x: number; y: number; r: number; maxR: number; life: number }> = [];

    const buildGeometry = (w: number, h: number) => {
      const soma: Pt = { x: w * 0.34, y: h * 0.5 };
      const axonEnd: Pt = { x: w * 0.78, y: h * 0.5 };
      const axonCtrl: Pt = { x: w * 0.56, y: h * 0.44 };
      const somaR = Math.max(16, Math.min(34, Math.min(w, h) * 0.1));

      const dendrites: BranchPath[] = [
        { pts: [soma, { x: w * 0.21, y: h * 0.28 }, { x: w * 0.09, y: h * 0.16 }] },
        { pts: [soma, { x: w * 0.18, y: h * 0.38 }, { x: w * 0.07, y: h * 0.34 }] },
        { pts: [soma, { x: w * 0.18, y: h * 0.54 }, { x: w * 0.06, y: h * 0.55 }] },
        { pts: [soma, { x: w * 0.2, y: h * 0.68 }, { x: w * 0.08, y: h * 0.76 }] },
        { pts: [soma, { x: w * 0.26, y: h * 0.77 }, { x: w * 0.18, y: h * 0.88 }] },
        { pts: [soma, { x: w * 0.27, y: h * 0.22 }, { x: w * 0.22, y: h * 0.1 }] },
      ];

      const terminals: BranchPath[] = [
        { pts: [axonEnd, { x: w * 0.85, y: h * 0.37 }, { x: w * 0.92, y: h * 0.28 }] },
        { pts: [axonEnd, { x: w * 0.86, y: h * 0.45 }, { x: w * 0.94, y: h * 0.43 }] },
        { pts: [axonEnd, { x: w * 0.86, y: h * 0.57 }, { x: w * 0.94, y: h * 0.59 }] },
        { pts: [axonEnd, { x: w * 0.84, y: h * 0.67 }, { x: w * 0.91, y: h * 0.76 }] },
      ];

      return { soma, somaR, axonEnd, axonCtrl, dendrites, terminals };
    };

    let geo = buildGeometry(width, height);

    const drawStaticGlow = (somaFlash = 0, terminalBurst = 0) => {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      const { soma, somaR, axonEnd, axonCtrl, dendrites, terminals } = geo;

      // Ambient soma aura
      const auraR = Math.max(1, somaR * (3.2 + somaFlash * 1.4));
      const aura = ctx.createRadialGradient(soma.x, soma.y, somaR * 0.2, soma.x, soma.y, auraR);
      aura.addColorStop(0, `rgba(${NEURO_PALETTE.bright}, ${((0.36 + somaFlash * 0.4) * alphaScale).toFixed(3)})`);
      aura.addColorStop(0.45, `rgba(${NEURO_PALETTE.teal}, ${((0.18 + somaFlash * 0.2) * alphaScale).toFixed(3)})`);
      aura.addColorStop(1, 'rgba(0, 201, 200, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(soma.x, soma.y, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Dendrites (left)
      for (const br of dendrites) {
        ctx.beginPath();
        ctx.moveTo(br.pts[0].x, br.pts[0].y);
        ctx.quadraticCurveTo(br.pts[1].x, br.pts[1].y, br.pts[2].x, br.pts[2].y);
        ctx.strokeStyle = `rgba(${NEURO_PALETTE.teal}, ${(0.48 * alphaScale).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        const mid = sampleQuad(br.pts[0], br.pts[1], br.pts[2], 0.56);
        const dirY = br.pts[2].y < soma.y ? -1 : 1;
        ctx.beginPath();
        ctx.moveTo(mid.x, mid.y);
        ctx.lineTo(mid.x - width * 0.045, mid.y + dirY * height * 0.065);
        ctx.strokeStyle = `rgba(${NEURO_PALETTE.teal}, ${(0.3 * alphaScale).toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(br.pts[2].x, br.pts[2].y, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${NEURO_PALETTE.cyan}, ${(0.76 * alphaScale).toFixed(3)})`;
        ctx.fill();
      }

      // Main axon (center-left -> right)
      ctx.beginPath();
      ctx.moveTo(soma.x, soma.y);
      ctx.quadraticCurveTo(axonCtrl.x, axonCtrl.y, axonEnd.x, axonEnd.y);
      ctx.strokeStyle = `rgba(${NEURO_PALETTE.bright}, ${((0.58 + somaFlash * 0.28) * alphaScale).toFixed(3)})`;
      ctx.lineWidth = 2.8;
      ctx.stroke();

      // Subtle axon sheath accents
      for (let i = 1; i <= 3; i++) {
        const p0 = sampleQuad(soma, axonCtrl, axonEnd, i * 0.22 - 0.06);
        const p1 = sampleQuad(soma, axonCtrl, axonEnd, i * 0.22 + 0.06);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.strokeStyle = `rgba(${NEURO_PALETTE.cyan}, ${(0.3 * alphaScale).toFixed(3)})`;
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.lineCap = 'butt';

      // Terminal branches (right)
      for (const br of terminals) {
        ctx.beginPath();
        ctx.moveTo(br.pts[0].x, br.pts[0].y);
        ctx.quadraticCurveTo(br.pts[1].x, br.pts[1].y, br.pts[2].x, br.pts[2].y);
        ctx.strokeStyle = `rgba(${NEURO_PALETTE.cyan}, ${((0.48 + terminalBurst * 0.38) * alphaScale).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        if (terminalBurst > 0.05) {
          const bAura = ctx.createRadialGradient(br.pts[2].x, br.pts[2].y, 0, br.pts[2].x, br.pts[2].y, 12 + terminalBurst * 16);
          bAura.addColorStop(0, `rgba(${NEURO_PALETTE.light}, ${(terminalBurst * 0.85 * alphaScale).toFixed(3)})`);
          bAura.addColorStop(0.5, `rgba(${NEURO_PALETTE.cyan}, ${(terminalBurst * 0.38 * alphaScale).toFixed(3)})`);
          bAura.addColorStop(1, 'rgba(34, 211, 238, 0)');
          ctx.fillStyle = bAura;
          ctx.beginPath();
          ctx.arc(br.pts[2].x, br.pts[2].y, 12 + terminalBurst * 16, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(br.pts[2].x, br.pts[2].y, 3.8 + terminalBurst * 1.8, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${NEURO_PALETTE.light}, ${((0.72 + terminalBurst * 0.28) * alphaScale).toFixed(3)})`;
        ctx.fill();
      }

      // Soma core
      const somaGrad = ctx.createRadialGradient(
        soma.x - somaR * 0.28,
        soma.y - somaR * 0.28,
        somaR * 0.1,
        soma.x,
        soma.y,
        somaR,
      );
      somaGrad.addColorStop(0, `rgba(${NEURO_PALETTE.light}, ${Math.min(1, 0.88 + somaFlash * 0.12)})`);
      somaGrad.addColorStop(0.45, `rgba(${NEURO_PALETTE.bright}, ${Math.min(1, 0.74 + somaFlash * 0.24)})`);
      somaGrad.addColorStop(1, `rgba(${NEURO_PALETTE.teal}, 0.28)`);
      ctx.beginPath();
      ctx.arc(soma.x, soma.y, somaR * (1 + somaFlash * 0.14), 0, Math.PI * 2);
      ctx.fillStyle = somaGrad;
      ctx.fill();
      ctx.strokeStyle = `rgba(${NEURO_PALETTE.bright}, 0.75)`;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Soma nucleus ring
      ctx.beginPath();
      ctx.arc(soma.x, soma.y, somaR * 0.42, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${NEURO_PALETTE.light}, 0.68)`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    };

    const renderFrame = (now: number) => {
      if (!ctx || width <= 0 || height <= 0) return;
      ambientPhase += 0.03 * motionScale;

      if (autoFire && cycleT < 0 && now - lastAutoFire > 2500) {
        cycleT = 0;
        lastAutoFire = now;
      }

      let somaFlash = Math.sin(ambientPhase) * 0.09 + 0.09;
      let terminalBurst = 0;
      const step = 0.0115 * motionScale;

      if (cycleT >= 0) {
        const prevT = cycleT;
        cycleT += step;
        if (cycleT >= 0.34 && cycleT <= 0.54) {
          somaFlash = Math.sin(((cycleT - 0.34) / 0.2) * Math.PI);
        }
        if (cycleT >= 0.72 && cycleT <= 1) {
          terminalBurst = Math.sin(((cycleT - 0.72) / 0.28) * Math.PI);
          if (prevT < 0.72) {
            for (const br of geo.terminals) {
              localRipples.push({
                x: br.pts[2].x,
                y: br.pts[2].y,
                r: 4,
                maxR: 26,
                life: 0.9,
              });
            }
          }
        }
        if (cycleT > 1) {
          cycleT = -1;
        }
      }

      drawStaticGlow(somaFlash, terminalBurst);

      // Draw active travelling pulses
      if (cycleT >= 0) {
        if (cycleT <= 0.38) {
          const p = cycleT / 0.38;
          for (const br of geo.dendrites) {
            const pt = sampleQuad(br.pts[2], br.pts[1], br.pts[0], p);
            const grad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 11);
            grad.addColorStop(0, `rgba(${NEURO_PALETTE.light}, 0.98)`);
            grad.addColorStop(0.5, `rgba(${NEURO_PALETTE.bright}, 0.5)`);
            grad.addColorStop(1, 'rgba(0, 229, 212, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 11, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        if (cycleT >= 0.42 && cycleT <= 0.76) {
          const p = (cycleT - 0.42) / 0.34;
          const pt = sampleQuad(geo.soma, geo.axonCtrl, geo.axonEnd, p);
          const trail = sampleQuad(geo.soma, geo.axonCtrl, geo.axonEnd, Math.max(0, p - 0.14));

          const tGrad = ctx.createLinearGradient(trail.x, trail.y, pt.x, pt.y);
          tGrad.addColorStop(0, 'rgba(0, 229, 212, 0)');
          tGrad.addColorStop(1, `rgba(${NEURO_PALETTE.light}, 0.98)`);
          ctx.beginPath();
          ctx.moveTo(trail.x, trail.y);
          ctx.lineTo(pt.x, pt.y);
          ctx.strokeStyle = tGrad;
          ctx.lineWidth = 4.2;
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.lineCap = 'butt';

          const pGrad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 18);
          pGrad.addColorStop(0, `rgba(${NEURO_PALETTE.light}, 1)`);
          pGrad.addColorStop(0.4, `rgba(${NEURO_PALETTE.cyan}, 0.65)`);
          pGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
          ctx.fillStyle = pGrad;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 18, 0, Math.PI * 2);
          ctx.fill();
        }

        if (cycleT >= 0.74 && cycleT <= 0.98) {
          const p = (cycleT - 0.74) / 0.24;
          for (const br of geo.terminals) {
            const pt = sampleQuad(br.pts[0], br.pts[1], br.pts[2], p);
            const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 10);
            g.addColorStop(0, `rgba(${NEURO_PALETTE.light}, 0.98)`);
            g.addColorStop(1, 'rgba(34, 211, 238, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 10, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      if (localRipples.length > 14) {
        localRipples.splice(0, localRipples.length - 14);
      }

      for (let i = localRipples.length - 1; i >= 0; i--) {
        const rp = localRipples[i];
        rp.r += (rp.maxR - rp.r) * 0.075 + 0.8;
        rp.life -= 0.026;
        if (rp.life <= 0) {
          localRipples.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${NEURO_PALETTE.cyan}, ${(rp.life * 0.54 * alphaScale).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    };

    const triggerFire = () => {
      cycleT = 0;
      lastAutoFire = performance.now();
      localRipples.push({
        x: geo.soma.x,
        y: geo.soma.y,
        r: geo.somaR * 0.9,
        maxR: Math.max(width, height) * 0.44,
        life: 1,
      });
    };
    fireRef.current = triggerFire;

    const handleResize = () => {
      try {
        const next = measureContainer(wrap, 300, 300);
        width = next.width;
        height = next.height;
        ctx = setupCanvasSize(canvas, width, height);
        geo = buildGeometry(width, height);
        renderFrame(performance.now());
      } catch (err) {
        logError(err);
      }
    };

    const ro = typeof ResizeObserver !== 'undefined' && wrap ? new ResizeObserver(handleResize) : null;
    if (ro && wrap) ro.observe(wrap);
    window.addEventListener('resize', handleResize);

    // Draw initial frame synchronously on mount
    try {
      renderFrame(performance.now());
    } catch (err) {
      logError(err);
    }

    const draw = (now: number) => {
      if (disposed) return;
      rafId = window.requestAnimationFrame(draw);
      if (!inViewRef.current || document.visibilityState === 'hidden') return;
      try {
        renderFrame(now);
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
      fireRef.current = null;
    };
  }, [canvasRef, inViewRef, reducedMotion, intensity, autoFire]);

  const handleClick = () => {
    if (interactive) fireRef.current?.();
  };

  return (
    <canvas
      ref={canvasRef}
      className={`neuron-canvas neuron-canvas--classic${interactive ? ' is-interactive' : ''}${className ? ` ${className}` : ''}`}
      onClick={handleClick}
      aria-label="Animated classic synapse neuron firing"
      role="img"
    />
  );
}
