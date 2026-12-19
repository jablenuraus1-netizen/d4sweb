import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

export interface NeuronProps {
  className?: string;
  intensity?: number;
  autoFire?: boolean;
  interactive?: boolean;
}

/** Strict 2-3 colour D4S neural palette */
export const NEURO_PALETTE = {
  teal: '0, 201, 200', // #00c9c8
  bright: '0, 229, 212', // #00e5d4
  cyan: '34, 211, 238', // #22d3ee
  light: '238, 247, 247', // #eef7f7
  dark: '#071014',
} as const;

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

/**
 * Tracks element visibility strictly as a pause/resume flag.
 * Uses threshold: 0 and ignores zero-size initial rects so a canvas never gets
 * stuck `false` on initial mount or inside transitioning route wrappers.
 */
export function useInViewRef(ref: RefObject<Element | null>): RefObject<boolean> {
  const inViewRef = useRef<boolean>(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      inViewRef.current = true;
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const rect = entry.boundingClientRect;
          if (rect.width <= 0 || rect.height <= 0) {
            // Layout not settled yet — keep active until real geometry exists
            inViewRef.current = true;
            continue;
          }
          inViewRef.current = entry.isIntersecting;
        }
      },
      { threshold: 0 },
    );

    observer.observe(el);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) {
          inViewRef.current = true;
        } else {
          inViewRef.current = rect.bottom > 0 && rect.top < window.innerHeight;
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [ref]);

  return inViewRef;
}

export function measureContainer(
  el: Element | null,
  fallbackWidth: number,
  fallbackHeight: number,
): { width: number; height: number } {
  if (!el) return { width: fallbackWidth, height: fallbackHeight };
  const rect = el.getBoundingClientRect();
  return {
    width: rect.width > 1 ? rect.width : fallbackWidth,
    height: rect.height > 1 ? rect.height : fallbackHeight,
  };
}

export function setupCanvasSize(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  skipInlineSize = false,
): CanvasRenderingContext2D | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return ctx;
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.floor(width));
  const h = Math.max(1, Math.floor(height));
  const targetW = Math.floor(w * dpr);
  const targetH = Math.floor(h * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  if (!skipInlineSize) {
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

export function createCanvasErrorLogger(componentName: string) {
  let logged = false;
  return (err: unknown) => {
    if (logged) return;
    logged = true;
    if (import.meta.env.DEV) {
      console.error(`[${componentName}] canvas render error:`, err);
    }
  };
}

export function useCanvasMount<T extends HTMLCanvasElement>() {
  const canvasRef = useRef<T | null>(null);
  const inViewRef = useInViewRef(canvasRef);
  const reducedMotion = usePrefersReducedMotion();
  return { canvasRef, inViewRef, reducedMotion };
}
