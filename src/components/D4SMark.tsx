interface D4SMarkProps {
  size?: number;
  light?: boolean;
}

export function D4SMark({ size = 38, light = false }: D4SMarkProps) {
  return (
    <span
      className={`d4s-mark${light ? ' d4s-mark--light' : ''}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <span className="d4s-mark-ring">
        <span className="d4s-mark-dot" />
      </span>
      <span className="d4s-mark-label" style={{ fontSize: Math.round(size * 0.34) }}>
        D4S
      </span>
    </span>
  );
}
