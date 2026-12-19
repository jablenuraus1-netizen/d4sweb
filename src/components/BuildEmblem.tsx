import type { EmblemVariant } from '../data';

interface BuildEmblemProps {
  variant: EmblemVariant;
  delayIndex?: number;
}

export function BuildEmblem({ variant, delayIndex = 0 }: BuildEmblemProps) {
  const orbitStyle = { animationDelay: `${-(delayIndex % 7) * 1.4}s` };

  return (
    <span className="emblem-frame" aria-hidden="true">
      <span className="emblem-orbit-dot" style={orbitStyle} />
      <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        {renderEmblemIcon(variant)}
      </svg>
    </span>
  );
}

function renderEmblemIcon(variant: EmblemVariant) {
  switch (variant) {
    case 'workflow':
      return (
        <>
          <circle cx="5" cy="12" r="2.2" stroke="#5eead4" className="emb-pulse" />
          <circle cx="19" cy="6" r="2.2" stroke="#38bdf8" className="emb-pulse" />
          <circle cx="19" cy="18" r="2.2" stroke="#2dd4bf" className="emb-pulse" />
          <path d="M7.2 12H12l4.8-5M12 12l4.8 5" stroke="#99f6e4" className="emb-dash" />
        </>
      );
    case 'operations':
      return (
        <>
          <circle cx="12" cy="12" r="6.8" stroke="#2dd4bf" className="emb-dash" />
          <circle cx="12" cy="12" r="2.6" stroke="#5eead4" className="emb-pulse" />
          <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" stroke="#38bdf8" className="emb-spin" />
        </>
      );
    case 'document':
      return (
        <>
          <rect x="5" y="3.5" width="14" height="17" rx="2.5" stroke="#5eead4" />
          <path d="M8.5 8h7M8.5 12h7M8.5 16h4" stroke="#99f6e4" />
          <line x1="4" y1="12" x2="20" y2="12" stroke="#38bdf8" strokeWidth="1.4" className="emb-scan" />
        </>
      );
    case 'data':
      return (
        <>
          <ellipse cx="12" cy="6" rx="7" ry="2.6" stroke="#5eead4" className="emb-bob" />
          <path d="M5 6v6c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6" stroke="#2dd4bf" />
          <path d="M5 12v6c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-6" stroke="#38bdf8" className="emb-dash" />
        </>
      );
    case 'landflow':
      return (
        <>
          <polygon points="12,3 21,8.2 12,13.4 3,8.2" stroke="#5eead4" className="emb-bob" />
          <path d="M3 13l9 5.2 9-5.2" stroke="#38bdf8" className="emb-dash" />
          <path d="M3 17l9 4.5 9-4.5" stroke="#2dd4bf" />
        </>
      );
    case 'tax':
      return (
        <>
          <rect x="5" y="3.5" width="14" height="17" rx="2.2" stroke="#5eead4" />
          <path d="M8.5 8h7" stroke="#38bdf8" />
          <path d="M8.5 13l2.2 2.2 4.8-4.4" stroke="#99f6e4" className="emb-pulse" />
          <path d="M8.5 17.5h4.5" stroke="#2dd4bf" />
        </>
      );
    case 'business':
      return (
        <>
          <line x1="8" y1="20" x2="8" y2="11" stroke="#38bdf8" strokeWidth="2.4" className="emb-bar-1" />
          <line x1="12" y1="20" x2="12" y2="6" stroke="#5eead4" strokeWidth="2.4" className="emb-bar-2" />
          <line x1="16" y1="20" x2="16" y2="9" stroke="#99f6e4" strokeWidth="2.4" className="emb-bar-3" />
          <path d="M4 20h16" stroke="#2dd4bf" />
        </>
      );
    case 'crm':
      return (
        <>
          <circle cx="9" cy="8.5" r="3" stroke="#5eead4" className="emb-bob" />
          <path d="M3.8 18.5c0-2.8 2.4-4.8 5.2-4.8s5.2 2 5.2 4.8" stroke="#2dd4bf" />
          <circle cx="17" cy="9" r="2.2" stroke="#38bdf8" className="emb-pulse" />
          <path d="M15.8 14.3c2.2.4 3.8 1.9 4.2 4.2" stroke="#38bdf8" />
        </>
      );
    case 'inventory':
      return (
        <>
          <path d="M12 3L4.5 7v10L12 21l7.5-4V7L12 3z" stroke="#5eead4" className="emb-bob" />
          <path d="M4.5 7L12 11l7.5-4M12 11v10" stroke="#38bdf8" />
        </>
      );
    case 'payroll':
      return (
        <>
          <rect x="3.5" y="6" width="17" height="12" rx="2.5" stroke="#5eead4" />
          <circle cx="12" cy="12" r="2.8" stroke="#99f6e4" className="emb-pulse" />
          <path d="M6.5 9.5h1M16.5 14.5h1" stroke="#38bdf8" />
        </>
      );
    case 'school':
      return (
        <>
          <path d="M2.5 9.5L12 5l9.5 4.5L12 14 2.5 9.5z" stroke="#5eead4" className="emb-bob" />
          <path d="M6.5 11.8v4.8c0 1.4 2.5 2.4 5.5 2.4s5.5-1 5.5-2.4v-4.8" stroke="#2dd4bf" />
          <path d="M21 10v5" stroke="#38bdf8" />
        </>
      );
    case 'clinic':
      return (
        <>
          <circle cx="12" cy="12" r="8" stroke="#2dd4bf" />
          <path d="M12 8v8M8 12h8" stroke="#5eead4" strokeWidth="2.1" className="emb-pulse" />
        </>
      );
    case 'billing':
      return (
        <>
          <path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2v-17z" stroke="#5eead4" />
          <path d="M9 8.5h6M9 12h6M9 15.5h3.5" stroke="#38bdf8" className="emb-dash" />
        </>
      );
    case 'subscription':
      return (
        <>
          <path d="M20 12a8 8 0 1 1-2.3-5.6" stroke="#5eead4" className="emb-spin" />
          <polyline points="17 3.5 20.5 6.2 17 8.5" stroke="#38bdf8" />
          <circle cx="12" cy="12" r="2.2" stroke="#99f6e4" className="emb-pulse" />
        </>
      );
    case 'webapp':
      return (
        <>
          <rect x="3" y="4.5" width="18" height="15" rx="2.5" stroke="#5eead4" />
          <path d="M3 9h18" stroke="#2dd4bf" />
          <path d="M9 13l-2 2 2 2M15 13l2 2-2 2" stroke="#38bdf8" className="emb-pulse" />
        </>
      );
    case 'website':
      return (
        <>
          <circle cx="12" cy="12" r="8.2" stroke="#5eead4" />
          <ellipse cx="12" cy="12" rx="3.8" ry="8.2" stroke="#38bdf8" className="emb-spin" />
          <path d="M4.2 12h15.6" stroke="#99f6e4" />
        </>
      );
    case 'ecommerce':
      return (
        <>
          <path d="M5 8h14l-1.2 11H6.2L5 8z" stroke="#5eead4" className="emb-bob" />
          <path d="M9 8V6.5a3 3 0 0 1 6 0V8" stroke="#38bdf8" />
          <circle cx="9.5" cy="12" r="0.9" fill="#99f6e4" />
          <circle cx="14.5" cy="12" r="0.9" fill="#99f6e4" />
        </>
      );
    case 'booking':
      return (
        <>
          <circle cx="12" cy="12" r="8" stroke="#5eead4" />
          <line x1="12" y1="12" x2="12" y2="7" stroke="#99f6e4" className="emb-tick" />
          <line x1="12" y1="12" x2="15.5" y2="14" stroke="#38bdf8" />
        </>
      );
    case 'android':
      return (
        <>
          <rect x="7" y="3.5" width="10" height="17" rx="2.4" stroke="#5eead4" className="emb-bob" />
          <circle cx="12" cy="17" r="0.8" fill="#99f6e4" />
          <path d="M9.5 7h5" stroke="#38bdf8" className="emb-pulse" />
        </>
      );
  }
}
