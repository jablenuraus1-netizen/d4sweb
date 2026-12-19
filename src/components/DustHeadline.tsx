const MOTES = [
  { left: '6%', top: '65%', size: 4, dur: '4.8s', delay: '0s' },
  { left: '16%', top: '38%', size: 3, dur: '5.6s', delay: '1.1s' },
  { left: '28%', top: '76%', size: 3.5, dur: '4.4s', delay: '0.6s' },
  { left: '42%', top: '28%', size: 3, dur: '6.1s', delay: '1.8s' },
  { left: '54%', top: '70%', size: 4, dur: '5.2s', delay: '0.3s' },
  { left: '67%', top: '32%', size: 3, dur: '4.9s', delay: '1.5s' },
  { left: '78%', top: '68%', size: 3.5, dur: '5.4s', delay: '0.9s' },
  { left: '90%', top: '44%', size: 3, dur: '4.6s', delay: '2.1s' },
];

interface DustHeadlineProps {
  text: string;
}

export function DustHeadline({ text }: DustHeadlineProps) {
  return (
    <div className="dust-headline-wrap">
      <div className="dust-motes" aria-hidden="true">
        {MOTES.map((mote, i) => (
          <span
            key={i}
            className="dust-mote"
            style={{
              left: mote.left,
              top: mote.top,
              width: mote.size,
              height: mote.size,
              animationDuration: mote.dur,
              animationDelay: mote.delay,
            }}
          />
        ))}
      </div>
      <h1 className="dust-headline">{text}</h1>
    </div>
  );
}
