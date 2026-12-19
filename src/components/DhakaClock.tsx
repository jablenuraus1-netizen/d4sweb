import { useEffect, useState } from 'react';
import { formatDhakaDateTime } from '../config';
import { NeuroIcon } from './neurons';

export function DhakaClock() {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const { weekday, dateLabel, timeLabel } = formatDhakaDateTime(now);

  return (
    <div className="live-panel" role="region" aria-label="Live Dhaka clock and studio status">
      <div className="live-panel-cell">
        <span className="live-label">
          <NeuroIcon variant="single-node" size={14} />
          Dhaka · BST
        </span>
        <span className="live-primary">{timeLabel}</span>
        <span className="live-secondary">
          {weekday}, {dateLabel}
        </span>
      </div>
      <div className="live-panel-cell">
        <span className="live-label">Availability</span>
        <span className="live-primary">Open for builds</span>
        <span className="live-secondary">30 min free discovery call</span>
      </div>
    </div>
  );
}
