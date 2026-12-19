import type { NeuronProps } from './types';

interface MinimalNeuroOverlayProps extends NeuronProps {
  mode?: 'card' | 'divider';
}

export function MinimalNeuroOverlay({
  className = '',
  mode = 'card',
}: MinimalNeuroOverlayProps) {
  if (mode === 'divider') {
    return (
      <span
        className={`neuro-divider${className ? ` ${className}` : ''}`}
        aria-hidden="true"
      >
        <span className="neuro-divider-pulse" />
      </span>
    );
  }

  return (
    <span
      className={`neuro-card-overlay${className ? ` ${className}` : ''}`}
      aria-hidden="true"
    >
      <span className="neuro-card-line" />
      <span className="neuro-card-node neuro-card-node--left" />
      <span className="neuro-card-node neuro-card-node--right" />
      <span className="neuro-card-pulse" />
    </span>
  );
}
