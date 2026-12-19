export type NeuroIconVariant = 'single-node' | 'dendrite' | 'synapse' | 'axon' | 'cluster';

interface NeuroIconProps {
  variant?: NeuroIconVariant;
  size?: number;
  className?: string;
}

export function NeuroIcon({
  variant = 'single-node',
  size = 16,
  className = '',
}: NeuroIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`neuro-icon neuro-icon--${variant}${className ? ` ${className}` : ''}`}
      aria-hidden="true"
    >
      {variant === 'single-node' && (
        <>
          <circle cx="12" cy="12" r="8" strokeOpacity="0.28" />
          <circle cx="12" cy="12" r="3.4" fill="currentColor" className="neuro-ico-pulse" />
        </>
      )}

      {variant === 'dendrite' && (
        <>
          <circle cx="10" cy="12" r="2.6" fill="currentColor" className="neuro-ico-pulse" />
          <path d="M12.6 12H20" strokeOpacity="0.8" />
          <path d="M8.2 10L4.5 6M7.6 12H3.5M8.2 14L4.5 18" strokeOpacity="0.7" />
          <circle cx="20" cy="12" r="1.4" fill="currentColor" />
        </>
      )}

      {variant === 'synapse' && (
        <>
          <circle cx="6.5" cy="12" r="2.5" fill="currentColor" />
          <circle cx="17.5" cy="12" r="2.5" stroke="#22d3ee" className="neuro-ico-pulse" />
          <path d="M9.5 12H14.5" strokeDasharray="2 2.2" className="neuro-ico-dash" />
        </>
      )}

      {variant === 'axon' && (
        <>
          <circle cx="4.5" cy="12" r="2.2" fill="currentColor" />
          <path d="M6.7 12H17.3" strokeOpacity="0.6" />
          <rect x="9.5" y="10" width="5" height="4" rx="2" fill="currentColor" fillOpacity="0.32" />
          <circle cx="19.5" cy="12" r="2.2" stroke="#22d3ee" className="neuro-ico-pulse" />
        </>
      )}

      {variant === 'cluster' && (
        <>
          <path d="M12 6L6 16.5M12 6L18 16.5M6 16.5H18" strokeOpacity="0.45" />
          <circle cx="12" cy="6" r="2.3" fill="currentColor" className="neuro-ico-pulse" />
          <circle cx="6" cy="16.5" r="2.1" fill="#22d3ee" />
          <circle cx="18" cy="16.5" r="2.1" fill="currentColor" />
        </>
      )}
    </svg>
  );
}
