import { useRef } from 'react';
import type { PointerEvent, ReactNode } from 'react';

interface TiltCardProps {
  href: string;
  className?: string;
  children: ReactNode;
}

/**
 * Lightweight 3D pointer tilt/lift card wrapper.
 * Updates CSS custom properties directly so there are zero React re-renders per frame.
 */
export function TiltCard({ href, className = 'build-card', children }: TiltCardProps) {
  const cardRef = useRef<HTMLAnchorElement | null>(null);

  const handlePointerMove = (e: PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 9;
    const ry = (px - 0.5) * 9;

    el.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
    el.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
    el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
    el.classList.add('is-tilting');
  };

  const resetTilt = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--gx', '20%');
    el.style.setProperty('--gy', '0%');
    el.classList.remove('is-tilting');
  };

  return (
    <a
      ref={cardRef}
      href={href}
      className={`${className} tilt-card`}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      onPointerCancel={resetTilt}
      onBlur={resetTilt}
    >
      {children}
    </a>
  );
}
