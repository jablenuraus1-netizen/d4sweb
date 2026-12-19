import { ClassicSynapseNeuron } from './neurons';

export function HeroVisual() {
  return (
    <div className="hero-visual-stage" aria-label="Animated neural glass sphere representing D4S systems">
      <div className="orbit-frame">
        <span className="orbit-aura" aria-hidden="true" />
        <span className="orbit-ring orbit-ring--outer">
          <span className="orbit-node" />
        </span>
        <span className="orbit-ring orbit-ring--mid">
          <span className="orbit-node orbit-node--bottom" />
        </span>
        <span className="orbit-ring orbit-ring--inner">
          <span className="orbit-node orbit-node--side" />
        </span>

        <div className="glass-circle-core">
          <div className="glass-circle-inner">
            <ClassicSynapseNeuron intensity={1.08} autoFire interactive />
            <span className="glass-sheen" />
          </div>
        </div>
      </div>
    </div>
  );
}
