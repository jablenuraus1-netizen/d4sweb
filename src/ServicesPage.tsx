import { useEffect, useMemo, useState } from 'react';
import { BUILDS } from './data';
import { BuildEmblem } from './components/BuildEmblem';
import { Reveal } from './components/Reveal';
import { TiltCard } from './components/TiltCard';
import { MinimalNeuroOverlay, NeuroIcon } from './components/neurons';

type Category = 'All' | 'Automation' | 'Software' | 'Web Apps';
const categories: Category[] = ['All', 'Automation', 'Software', 'Web Apps'];
const categoryOf = (group: string): Exclude<Category, 'All'> =>
  group === 'Services' ? 'Automation' : group === 'Web Apps' ? 'Web Apps' : 'Software';
const bookingHref = (name: string) => '#/book?topic=' + encodeURIComponent(name);

export function ServicesPage() {
  const [active, setActive] = useState<Category>('All');
  const featured = BUILDS.filter((build) => build.featured);
  const remaining = BUILDS.filter((build) => !build.featured);

  const counts = useMemo(() => ({
    All: BUILDS.length,
    Automation: BUILDS.filter((build) => categoryOf(build.group) === 'Automation').length,
    Software: BUILDS.filter((build) => categoryOf(build.group) === 'Software').length,
    'Web Apps': BUILDS.filter((build) => categoryOf(build.group) === 'Web Apps').length,
  }), []);

  const featuredVisible = active === 'All' ? featured : [];
  const visible = active === 'All'
    ? remaining
    : BUILDS.filter((build) => categoryOf(build.group) === active);
  const groups: Exclude<Category, 'All'>[] = ['Automation', 'Software', 'Web Apps'];

  useEffect(() => {
    document.title = 'Services | D4S Platform — Automation, Software & Web Apps';
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', 'Explore D4S workflow automation, tailored business software and web applications.');
    return () => {
      document.title = 'D4S Platform | AI Automation, Web & SaaS Development in Dhaka';
    };
  }, []);

  const renderCard = (build: typeof BUILDS[number], index: number) => (
    <Reveal key={build.id} delay={(index % 2) * 70} className="reveal-stretch">
      <TiltCard href={bookingHref(build.name)} className="build-card services-build-card">
        <div className="build-card-top">
          <BuildEmblem variant={build.emblem} delayIndex={index} />
          <span className="build-group-label">{categoryOf(build.group)}</span>
        </div>
        <h3 className="build-card-title">{build.name}</h3>
        <p className="build-card-desc">{build.shortDescription}</p>
        <p className="services-best-for"><strong>Best for:</strong> {build.bestFor}</p>
        <ul className="check-list services-includes">
          {build.whatYouGet.slice(0, 3).map((item) => <li key={item}>{item}</li>)}
        </ul>
        <div className="build-card-footer">
          <span className="build-card-meta">{build.timeline}</span>
          <span className="card-open-link">
            Discuss this build <span aria-hidden="true">↗</span>
          </span>
        </div>
        <MinimalNeuroOverlay mode="card" />
      </TiltCard>
    </Reveal>
  );

  return (
    <div className={`services-redesign${active === "All" ? "" : " is-filtered"}`}>
      <section className="page-hero services-page-hero">
        <div className="container">
          <div className="page-intro-copy">
            <p className="eyebrow">
              <NeuroIcon variant="cluster" size={15} />
              Services
            </p>
            <h1 className="page-title">Systems that keep working after you log off</h1>
            <p className="page-lead">
              Practical automation, focused business software, and web applications built around the way your team works.
            </p>
            <a className="btn-primary services-page-cta" href="#/book">
              Discuss your project <span aria-hidden="true">→</span>
            </a>
          </div>
          <div className="controls-bar services-controls">
            <div className="filter-row" role="group" aria-label="Filter services by category">
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  aria-pressed={active === category}
                  className={`filter-btn${active === category ? ' is-active' : ''}`}
                  onClick={() => setActive(category)}
                >
                  {category}
                  <span className="filter-count">{counts[category]}</span>
                </button>
              ))}
            </div>
          </div>
          {featuredVisible.length > 0 && (
            <div className="cards-grid cards-grid--two services-cards-grid">
              {featuredVisible.map((build, index) => renderCard(build, index))}
            </div>
          )}
        </div>
      </section>

      {active === 'All' ? (
        <section className="section">
          <div className="container" aria-live="polite">
            {groups.map((group) => {
              const items = visible.filter((build) => categoryOf(build.group) === group);
              if (!items.length) return null;
              return (
                <div className="services-group" key={group}>
                  <div className="section-head">
                    <div>
                      <p className="eyebrow">Explore our capabilities</p>
                      <h2 className="section-title">{group}</h2>
                    </div>
                  </div>
                  <div className="cards-grid cards-grid--two services-cards-grid">
                    {items.map((build, index) => renderCard(build, index))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="services-filtered-results" aria-live="polite" aria-label={active + ' services'}>
          <div className="container">
            <div className="cards-grid cards-grid--two services-cards-grid">
              {visible.map((build, index) => renderCard(build, index))}
            </div>
          </div>
        </section>
      )}

      <section className="section-tight">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">A clear path forward</p>
              <h2 className="section-title">From first conversation to handover</h2>
            </div>
          </div>
          <div className="process-grid services-process-grid">
            {[
              ['01', 'Discover', 'Understand the workflow and the problem to solve.'],
              ['02', 'Design', 'Shape the approach, scope, and practical details.'],
              ['03', 'Build', 'Develop and check the agreed system.'],
              ['04', 'Handover', 'Walk through the system and hand over documentation.'],
            ].map(([number, title, description], index) => (
              <Reveal key={number} delay={(index % 2) * 80} className="reveal-stretch">
                <article className="process-card">
                  <div className="process-top">
                    <span className="process-num">{number}</span>
                  </div>
                  <h3 className="detail-section-title">{title}</h3>
                  <p className="services-process-copy">{description}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="glass-panel services-handover-panel">
            <p className="eyebrow">A useful handover</p>
            <h2 className="section-title">What you receive</h2>
            <ul className="services-handover-list">
              {[
                'Working system',
                'Clear documentation',
                'Handover walkthrough',
                'Support terms agreed before work starts',
              ].map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="container">
          <div className="cta-panel services-final-cta">
            <div>
              <p className="eyebrow">Next step</p>
              <h2 className="section-title">Let’s make the work flow better.</h2>
              <p className="section-subtitle">
                Tell us what you need to improve or build, and we’ll discuss a practical next step.
              </p>
            </div>
            <a className="btn-primary" href="#/book">Contact D4S <span aria-hidden="true">→</span></a>
          </div>
        </div>
      </section>
    </div>
  );
}
