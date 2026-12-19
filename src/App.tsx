import { useEffect, useMemo, useRef, useState } from 'react';
import type { BuildGroup } from './data';
import {
  BUILD_GROUPS,
  BUILDS,
  FOUNDER,
  HOME_STATS,
  OUTCOMES,
  POPULAR_BUILD_IDS,
  PROCESS_STEPS,
  resolveBuild,
  resolveOutcome,
} from './data';
import { SITE } from './config';
import { clearStoredRecord, sanitizeBookingTopic } from './lib/formSubmit';
import { D4SMark } from './components/D4SMark';
import { HeroVisual } from './components/HeroVisual';
import { DhakaClock } from './components/DhakaClock';
import { BuildEmblem } from './components/BuildEmblem';
import { BookingPage } from './components/BookingPage';
import { Reveal } from './components/Reveal';
import { TiltCard } from './components/TiltCard';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  BrainClusterNeuron,
  MinimalNeuroOverlay,
  MyelinAxonProcess,
  NeuroIcon,
  NeuronNetworkBackground,
  ParticleNeuron,
} from './components/neurons';

type ParsedRoute =
  | { page: 'home' }
  | { page: 'services' }
  | { page: 'service-detail'; id: string }
  | { page: 'work' }
  | { page: 'work-detail'; slug: string }
  | { page: 'process' }
  | { page: 'about' }
  | { page: 'book'; topic: string }
  | { page: 'notfound'; raw: string };

function parseHashRoute(rawHash: string): ParsedRoute {
  // Collapse accidental double-hashes (e.g. "##/book" or "#/#/book")
  const withoutLeadingHashes = (rawHash || '').replace(/^#+/, '').replace(/^\/#+/, '/');
  // Strip any accidental trailing fragment inside the hash
  const beforeFragment = withoutLeadingHashes.split('#')[0] || '/';
  const [rawPath, hashQueryString = ''] = beforeFragment.split('?');
  const normalizedPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  const trimmedPath = normalizedPath.length > 1 ? normalizedPath.replace(/\/+$/, '') : '/';
  const segments = trimmedPath.split('/').filter(Boolean);
  const hashParams = new URLSearchParams(hashQueryString);
  const searchParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;

  const readParam = (...keys: string[]): string => {
    for (const k of keys) {
      const fromHash = hashParams.get(k);
      if (fromHash && fromHash.trim()) return sanitizeBookingTopic(fromHash);
    }
    if (searchParams) {
      for (const k of keys) {
        const fromSearch = searchParams.get(k);
        if (fromSearch && fromSearch.trim()) return sanitizeBookingTopic(fromSearch);
      }
    }
    return '';
  };

  if (segments.length === 0) return { page: 'home' };

  const root = segments[0].toLowerCase();

  if (root === 'services' || root === 'builds' || root === 'products') {
    if (segments.length === 1) return { page: 'services' };
    return { page: 'service-detail', id: segments[1] };
  }

  if (root === 'work' || root === 'outcomes') {
    if (segments.length === 1) return { page: 'work' };
    return { page: 'work-detail', slug: segments[1] };
  }

  if (root === 'process' && segments.length === 1) return { page: 'process' };
  if (root === 'about' && segments.length === 1) return { page: 'about' };
  if (
    (root === 'book' ||
      root === 'consultation' ||
      root === 'contact' ||
      root === 'inquiry' ||
      root === 'schedule') &&
    segments.length === 1
  ) {
    return {
      page: 'book',
      topic: readParam('topic', 'build', 'service', 'product'),
    };
  }

  return { page: 'notfound', raw: trimmedPath };
}

function navigate(hash: string) {
  const cleaned = hash.replace(/^#+/, '');
  const normalized = cleaned.startsWith('/') ? `#${cleaned}` : `#/${cleaned}`;
  if (window.location.hash === normalized) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  window.location.hash = normalized;
}

function bookingHref(topic: string): string {
  return `#/book?topic=${encodeURIComponent(topic)}`;
}

const NAV_ITEMS = [
  { label: 'Services', href: '#/services', match: ['services', 'service-detail'] },
  { label: 'Work', href: '#/work', match: ['work', 'work-detail'] },
  { label: 'Process', href: '#/process', match: ['process'] },
  { label: 'About', href: '#/about', match: ['about'] },
];

export function App() {
  const [hash, setHash] = useState<string>(() => window.location.hash || '#/');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [scrollProgress, setScrollProgress] = useState<number>(0);

  useEffect(() => {
    const onHashChange = () => {
      setHash(window.location.hash || '#/');
      setMobileMenuOpen(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
      setScrollProgress(0);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const updateProgress = () => {
      const doc = document.documentElement;
      const scrollTop = doc.scrollTop || document.body.scrollTop;
      const scrollHeight = doc.scrollHeight - doc.clientHeight;
      const pct = scrollHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / scrollHeight) * 100)) : 0;
      setScrollProgress(pct);
    };
    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, [hash]);

  const route = useMemo(() => parseHashRoute(hash), [hash]);
  const previousPageRef = useRef(route.page);

  useEffect(() => {
    if (previousPageRef.current === 'book' && route.page !== 'book') {
      clearStoredRecord();
    }
    previousPageRef.current = route.page;
  }, [route.page]);

  const routeKey = `${route.page}-${route.page === 'service-detail' ? route.id : route.page === 'work-detail' ? route.slug : ''}`;

  return (
    <div className="app-shell">
      <div className="scroll-progress-track" aria-hidden="true">
        <div className="scroll-progress-bar" style={{ width: `${scrollProgress}%` }} />
      </div>
      <NeuronNetworkBackground intensity={0.95} autoFire interactive />

      <header className="site-header">
        <div className="container header-inner">
          <a href="#/" className="brand-link" aria-label="D4S Platform Home">
            <D4SMark size={36} />
            <span className="brand-text">
              <span className="brand-name">{SITE.brand}</span>
              <span className="brand-sub">{SITE.fullName}</span>
            </span>
          </a>

          <nav className="desktop-nav" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const active = item.match.includes(route.page);
              return (
                <a
                  key={item.href}
                  href={item.href}
                  className={`nav-link${active ? ' is-active' : ''}`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="header-actions">
            <a href="#/book" className="header-cta header-cta-desktop">
              Book Free Call
            </a>
            <a href="#/book" className="header-cta header-cta-mobile">
              Book Free
            </a>
            <button
              type="button"
              className="menu-toggle"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((open) => !open)}
            >
              {mobileMenuOpen ? (
                <svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round">
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </header>

      {mobileMenuOpen && (
        <nav className="mobile-drawer" aria-label="Mobile navigation">
          <a
            href="#/"
            className={`mobile-drawer-link${route.page === 'home' ? ' is-active' : ''}`}
            onClick={() => setMobileMenuOpen(false)}
          >
            <span>Home</span>
            <span>→</span>
          </a>
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={`mobile-drawer-link${item.match.includes(route.page) ? ' is-active' : ''}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <span>{item.label}</span>
              <span>→</span>
            </a>
          ))}
          <a
            href="#/book"
            className={`mobile-drawer-link${route.page === 'book' ? ' is-active' : ''}`}
            onClick={() => setMobileMenuOpen(false)}
          >
            <span>Book 30 min Free Consultation</span>
            <span>→</span>
          </a>
        </nav>
      )}

      <main className="main-content">
        <ErrorBoundary resetKey={routeKey}>
          <div key={routeKey} className="route-stage">
            {route.page === 'home' && <HomeView />}
            {route.page === 'services' && <ServicesView />}
            {route.page === 'service-detail' && <ServiceDetailView rawId={route.id} />}
            {route.page === 'work' && <WorkView />}
            {route.page === 'work-detail' && <WorkDetailView rawSlug={route.slug} />}
            {route.page === 'process' && <ProcessView />}
            {route.page === 'about' && <AboutView />}
            {route.page === 'book' && (
              <BookingPage
                initialTopic={route.topic}
                currentHash={hash}
                onNavigate={navigate}
              />
            )}
            {route.page === 'notfound' && <NotFoundView raw={route.raw} />}
          </div>
        </ErrorBoundary>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <a href="#/" className="footer-brand-link" aria-label="D4S Platform Home">
              <D4SMark size={40} />
              <span className="footer-brand-name">
                {SITE.brand} — {SITE.fullName}
              </span>
            </a>
          </div>

          <nav className="footer-links" aria-label="Footer navigation">
            <a href="#/" className="footer-link">Home</a>
            <a href="#/services" className="footer-link">Services</a>
            <a href="#/work" className="footer-link">Work</a>
            <a href="#/process" className="footer-link">Process</a>
            <a href="#/about" className="footer-link">About</a>
            <a href="#/book" className="footer-link">Book</a>
          </nav>

          <MinimalNeuroOverlay mode="divider" />

          <p className="footer-meta">
            {SITE.city} · {SITE.hours}
          </p>

          <p className="footer-copy">© 2026 {SITE.brand}</p>
        </div>
      </footer>
    </div>
  );
}

function HomeView() {
  const featuredBuilds = BUILDS.filter((b) => POPULAR_BUILD_IDS.includes(b.id)).slice(0, 6);
  const featuredOutcomes = OUTCOMES.slice(0, 3);

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <p className="eyebrow">
              <NeuroIcon variant="dendrite" size={15} />
              Design For Solution · Dhaka
            </p>
            <h1 className="hero-headline">
              <span className="d4s-animated-word">D4S</span> systems that keep working after you log off
            </h1>
            <p className="hero-sub">
              AI workflow automation, focused business software, and fast web applications built for teams in Bangladesh and beyond.
            </p>
            <div className="hero-cta-wrap">
              <a href="#/book" className="btn-primary">
                Book 30 min Free Consultation
              </a>
            </div>
            <DhakaClock />
          </div>

          <HeroVisual />
        </div>
      </section>

      <section className="section-tight">
        <div className="container">
          <div className="stats-grid">
            {HOME_STATS.map((stat, idx) => (
              <Reveal key={stat.label} delay={idx * 65} className="reveal-stretch">
                <div className="stat-card" style={{ height: '100%' }}>
                  <p className="stat-value">{stat.value}</p>
                  <p className="stat-label">{stat.label}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal>
            <div className="section-head">
              <div>
                <p className="eyebrow">Services, Software &amp; Web Apps</p>
                <h2 className="section-title">One merged build list, ready to deploy</h2>
                <p className="section-subtitle">
                  From workflow automation to LandFlow AI and D4S Tax Intelligence—explore every build and see what you get.
                </p>
              </div>
              <a href="#/services" className="text-link">
                View all {BUILDS.length} builds →
              </a>
            </div>
          </Reveal>

          <div className="cards-grid">
            {featuredBuilds.map((build, idx) => (
              <Reveal key={build.id} delay={(idx % 3) * 70} className="reveal-stretch">
                <TiltCard href={`#/services/${build.id}`} className="build-card">
                  <div className="build-card-top">
                    <BuildEmblem variant={build.emblem} delayIndex={idx} />
                    <span className="build-group-label">{build.group}</span>
                  </div>
                  <h3 className="build-card-title">{build.name}</h3>
                  <p className="build-card-desc">{build.shortDescription}</p>
                  <div className="build-card-footer">
                    <span className="build-card-meta">{build.timeline}</span>
                    <span className="card-open-link">Open →</span>
                  </div>
                  <MinimalNeuroOverlay mode="card" />
                </TiltCard>
              </Reveal>
            ))}
          </div>
          <MinimalNeuroOverlay mode="divider" className="neuro-divider--wide" />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal>
            <div className="section-head">
              <div>
                <p className="eyebrow">Selected Outcomes</p>
                <h2 className="section-title">Calm systems, measurable relief</h2>
              </div>
              <a href="#/work" className="text-link">
                See all outcomes →
              </a>
            </div>
          </Reveal>

          <div className="cards-grid">
            {featuredOutcomes.map((outcome, idx) => (
              <Reveal key={outcome.slug} delay={idx * 75} className="reveal-stretch">
                <TiltCard href={`#/work/${outcome.slug}`} className="build-card">
                  <div className="build-card-top">
                    <span className="build-group-label">{outcome.category}</span>
                    <span className="build-card-meta">{outcome.results[0].value}</span>
                  </div>
                  <h3 className="build-card-title">{outcome.title}</h3>
                  <p className="build-card-desc">{outcome.summary}</p>
                  <div className="build-card-footer">
                    <span className="build-card-meta">{outcome.relatedBuildName}</span>
                    <span className="card-open-link">Open →</span>
                  </div>
                  <MinimalNeuroOverlay mode="card" />
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="container">
          <Reveal>
            <div className="cta-panel cta-panel--particles">
              <ParticleNeuron intensity={1} autoFire interactive />
              <div>
                <p className="eyebrow">Start Simply</p>
                <h2 className="section-title" style={{ marginBottom: 6 }}>
                  Ready to remove repetitive work?
                </h2>
                <p className="section-subtitle">
                  Bring one stubborn workflow or product idea to a free 30-minute consultation.
                </p>
              </div>
              <a href="#/book" className="btn-primary">
                Book 30 min Free Consultation
              </a>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}

function ServicesView() {
  const [activeGroup, setActiveGroup] = useState<'All' | BuildGroup>('All');
  const [query, setQuery] = useState<string>('');

  const groupCounts = useMemo(() => {
    const counts: Record<'All' | BuildGroup, number> = {
      All: BUILDS.length,
      Services: 0,
      Software: 0,
      'Web Apps': 0,
    };
    for (const b of BUILDS) {
      counts[b.group] += 1;
    }
    return counts;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BUILDS.filter((b) => {
      if (activeGroup !== 'All' && b.group !== activeGroup) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.shortDescription.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.group.toLowerCase().includes(q)
      );
    });
  }, [activeGroup, query]);

  return (
    <section className="page-hero">
      <div className="container">
        <p className="eyebrow">
          <NeuroIcon variant="cluster" size={15} />
          Services &amp; Software
        </p>
        <h1 className="page-title">Everything D4S builds, in one list</h1>
        <p className="page-lead" style={{ marginBottom: 30 }}>
          Automation services, ready-to-tailor software products, and custom web apps. Open any build to see what you get, timelines, and real usage scenarios.
        </p>

        <div className="controls-bar">
          <div className="filter-row" role="group" aria-label="Filter builds by group">
            {(['All', ...BUILD_GROUPS] as const).map((group) => {
              const active = activeGroup === group;
              return (
                <button
                  key={group}
                  type="button"
                  className={`filter-btn${active ? ' is-active' : ''}`}
                  onClick={() => setActiveGroup(group)}
                >
                  <span>{group}</span>
                  <span className="filter-count">{groupCounts[group]}</span>
                </button>
              );
            })}
          </div>

          <div className="search-wrap">
            <svg className="search-icon" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <input
              type="search"
              className="search-input"
              placeholder="Search builds or descriptions…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search services and software"
            />
            {query && (
              <button
                type="button"
                className="search-clear"
                aria-label="Clear search"
                onClick={() => setQuery('')}
              >
                ×
              </button>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <h2 className="detail-section-title">No builds match &ldquo;{query.trim()}&rdquo;</h2>
            <p className="section-subtitle" style={{ margin: '0 auto 18px' }}>
              Try clearing the search or switching back to all groups.
            </p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setQuery('');
                setActiveGroup('All');
              }}
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="cards-grid" style={{ paddingBottom: 72 }}>
            {filtered.map((build, idx) => (
              <Reveal key={build.id} delay={(idx % 3) * 55} className="reveal-stretch">
                <TiltCard href={`#/services/${build.id}`} className="build-card">
                  <div className="build-card-top">
                    <BuildEmblem variant={build.emblem} delayIndex={idx} />
                    <span className="build-group-label">{build.group}</span>
                  </div>
                  <h2 className="build-card-title">{build.name}</h2>
                  <p className="build-card-desc">{build.shortDescription}</p>
                  <div className="build-card-footer">
                    <span className="build-card-meta">{build.timeline}</span>
                    <span className="card-open-link">Open →</span>
                  </div>
                  <MinimalNeuroOverlay mode="card" />
                </TiltCard>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function ServiceDetailView({ rawId }: { rawId: string }) {
  const build = resolveBuild(rawId);

  if (!build) {
    return <NotFoundView raw={`/services/${rawId}`} />;
  }

  const related = BUILDS.filter((b) => b.group === build.group && b.id !== build.id).slice(0, 3);

  return (
    <section className="page-hero" style={{ paddingBottom: 72 }}>
      <div className="container">
        <a href="#/services" className="back-link">
          ← Back to Services &amp; Software
        </a>

        <div className="detail-layout">
          <div className="stack-gap">
            <div className="glass-panel">
              <div className="detail-header-row">
                <BuildEmblem variant={build.emblem} />
                <div>
                  <p className="eyebrow" style={{ marginBottom: 4 }}>
                    {build.group}
                  </p>
                  <h1 className="page-title" style={{ margin: 0, fontSize: 'clamp(1.75rem, 3.6vw, 2.55rem)' }}>
                    {build.name}
                  </h1>
                </div>
              </div>
              <p className="page-lead" style={{ marginBottom: 16 }}>
                {build.shortDescription}
              </p>
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{build.description}</p>
            </div>

            <div className="glass-panel">
              <h2 className="detail-section-title">What you get</h2>
              <ul className="check-list">
                {build.whatYouGet.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="glass-panel">
              <h2 className="detail-section-title">Sample workflow</h2>
              <div className="axon-track-wrap axon-track-wrap--compact">
                <MyelinAxonProcess steps={build.sampleFlow.length} autoFire intensity={0.95} />
              </div>
              <div className="flow-steps">
                {build.sampleFlow.map((stage, i) => (
                  <div key={stage} className="flow-step">
                    <span className="flow-step-num">0{i + 1}</span>
                    <span className="flow-step-text">{stage}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-panel">
              <h2 className="detail-section-title">Common scenarios</h2>
              <ul className="check-list">
                {build.scenarios.map((sc) => (
                  <li key={sc}>{sc}</li>
                ))}
              </ul>
            </div>
          </div>

          <aside className="glass-panel">
            <h2 className="detail-section-title">Build overview</h2>
            <div className="detail-kv">
              <div className="detail-kv-row">
                <span className="detail-kv-label">Category</span>
                <span className="detail-kv-value">{build.group}</span>
              </div>
              <div className="detail-kv-row">
                <span className="detail-kv-label">Typical timeline</span>
                <span className="detail-kv-value">{build.timeline}</span>
              </div>
              <div className="detail-kv-row">
                <span className="detail-kv-label">Best suited for</span>
                <span className="detail-kv-value">{build.bestFor}</span>
              </div>
            </div>
            <a href={bookingHref(build.name)} className="btn-primary" style={{ width: '100%' }}>
              Book Consultation for {build.name}
            </a>
          </aside>
        </div>

        {related.length > 0 && (
          <div style={{ marginTop: 52 }}>
            <h2 className="section-title" style={{ marginBottom: 22 }}>
              More in {build.group}
            </h2>
            <div className="cards-grid">
              {related.map((item, idx) => (
                <TiltCard key={item.id} href={`#/services/${item.id}`} className="build-card">
                  <div className="build-card-top">
                    <BuildEmblem variant={item.emblem} delayIndex={idx} />
                    <span className="build-group-label">{item.group}</span>
                  </div>
                  <h3 className="build-card-title">{item.name}</h3>
                  <p className="build-card-desc">{item.shortDescription}</p>
                  <div className="build-card-footer">
                    <span className="build-card-meta">{item.timeline}</span>
                    <span className="card-open-link">Open →</span>
                  </div>
                  <MinimalNeuroOverlay mode="card" />
                </TiltCard>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function WorkView() {
  const [category, setCategory] = useState<'All' | BuildGroup>('All');

  const counts = useMemo(() => {
    const map: Record<'All' | BuildGroup, number> = {
      All: OUTCOMES.length,
      Services: 0,
      Software: 0,
      'Web Apps': 0,
    };
    for (const o of OUTCOMES) {
      map[o.category] += 1;
    }
    return map;
  }, []);

  const filtered = useMemo(
    () => (category === 'All' ? OUTCOMES : OUTCOMES.filter((o) => o.category === category)),
    [category],
  );

  return (
    <section className="page-hero" style={{ paddingBottom: 72 }}>
      <div className="container">
        <p className="eyebrow">
          <NeuroIcon variant="synapse" size={15} />
          Outcomes
        </p>
        <h1 className="page-title">Example solutions &amp; outcomes</h1>
        <p className="page-lead" style={{ marginBottom: 28 }}>
          Real-world patterns showing how D4S Platform turns manual friction into calm, dependable workflows.
        </p>

        <div className="controls-bar">
          <div className="filter-row" role="group" aria-label="Filter outcomes by category">
            {(['All', ...BUILD_GROUPS] as const).map((group) => (
              <button
                key={group}
                type="button"
                className={`filter-btn${category === group ? ' is-active' : ''}`}
                onClick={() => setCategory(group)}
              >
                <span>{group}</span>
                <span className="filter-count">{counts[group]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="cards-grid cards-grid--two">
          {filtered.map((outcome, idx) => (
            <Reveal key={outcome.slug} delay={(idx % 2) * 70} className="reveal-stretch">
              <TiltCard href={`#/work/${outcome.slug}`} className="build-card">
                <div className="build-card-top">
                  <span className="build-group-label">{outcome.category}</span>
                  <span className="build-card-meta">{outcome.results[0].value} · {outcome.results[0].label.split(' ').slice(0, 2).join(' ')}</span>
                </div>
                <h2 className="build-card-title">{outcome.title}</h2>
                <p className="build-card-desc">{outcome.summary}</p>
                <div className="build-card-footer">
                  <span className="build-card-meta">{outcome.clientContext}</span>
                  <span className="card-open-link">Open →</span>
                </div>
                <MinimalNeuroOverlay mode="card" />
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function WorkDetailView({ rawSlug }: { rawSlug: string }) {
  const outcome = resolveOutcome(rawSlug);

  if (!outcome) {
    return <NotFoundView raw={`/work/${rawSlug}`} />;
  }

  return (
    <section className="page-hero" style={{ paddingBottom: 72 }}>
      <div className="container">
        <a href="#/work" className="back-link">
          ← Back to Outcomes
        </a>

        <p className="eyebrow">{outcome.category} Outcome</p>
        <h1 className="page-title">{outcome.title}</h1>
        <p className="page-lead" style={{ marginBottom: 28 }}>
          {outcome.clientContext}
        </p>

        <div className="metric-row">
          {outcome.results.map((r) => (
            <div key={r.label} className="metric-box">
              <p className="metric-val">{r.value}</p>
              <p className="metric-lbl">{r.label}</p>
            </div>
          ))}
        </div>

        <div className="detail-layout">
          <div className="stack-gap">
            <div className="glass-panel">
              <h2 className="detail-section-title">The challenge</h2>
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{outcome.challenge}</p>
            </div>
            <div className="glass-panel">
              <h2 className="detail-section-title">The solution</h2>
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{outcome.solution}</p>
            </div>
            <div className="glass-panel">
              <h2 className="detail-section-title">Key deliverables</h2>
              <ul className="check-list">
                {outcome.deliverables.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>
          </div>

          <aside className="glass-panel">
            <h2 className="detail-section-title">Related build</h2>
            <p style={{ color: 'var(--text-secondary)', marginTop: 0 }}>
              This outcome is powered by <strong style={{ color: 'var(--text-primary)' }}>{outcome.relatedBuildName}</strong>.
            </p>
            <div className="stack-gap" style={{ gap: 12 }}>
              <a href={bookingHref(outcome.relatedBuildName)} className="btn-primary" style={{ width: '100%' }}>
                Discuss a Similar Build
              </a>
              <a href={`#/services/${outcome.relatedBuildId}`} className="btn-secondary" style={{ width: '100%' }}>
                Explore {outcome.relatedBuildName}
              </a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

function ProcessView() {
  return (
    <section className="page-hero" style={{ paddingBottom: 72 }}>
      <div className="container">
        <p className="eyebrow">
          <NeuroIcon variant="axon" size={15} />
          How We Work
        </p>
        <h1 className="page-title">A calm, structured delivery process</h1>
        <p className="page-lead" style={{ marginBottom: 24 }}>
          Four clear stages from initial discovery call to production handover—so you always know what is being built and what happens next.
        </p>

        <div className="axon-track-wrap">
          <MyelinAxonProcess steps={PROCESS_STEPS.length} autoFire intensity={1} />
        </div>

        <div className="process-grid" style={{ marginBottom: 40 }}>
          {PROCESS_STEPS.map((step, idx) => (
            <Reveal key={step.number} delay={(idx % 2) * 80} className="reveal-stretch">
              <div className="process-card">
                <div className="process-top">
                  <span className="process-num">{step.number}</span>
                  <span className="process-duration">{step.duration}</span>
                </div>
                <h2 className="build-card-title">{step.title}</h2>
                <p className="build-card-desc">{step.description}</p>
                <ul className="check-list" style={{ marginTop: 'auto' }}>
                  {step.outputs.map((out) => (
                    <li key={out}>{out}</li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>

        <div className="cta-panel">
          <div>
            <h2 className="section-title" style={{ marginBottom: 6 }}>
              Start with Step 01
            </h2>
            <p className="section-subtitle">
              Book a free 30-minute consultation to map your highest-leverage workflow.
            </p>
          </div>
          <a href="#/book" className="btn-primary">
            Book 30 min Free Consultation
          </a>
        </div>
      </div>
    </section>
  );
}

function AboutView() {
  return (
    <section className="page-hero" style={{ paddingBottom: 72 }}>
      <div className="container">
        <div className="about-grid" style={{ marginBottom: 48 }}>
          <div className="founder-visual-wrap">
            <div className="founder-orbit" aria-label="Founder emblem centered in orbit">
              <BrainClusterNeuron autoFire intensity={0.95} />
              <span className="founder-orbit-ring" aria-hidden="true" />
              <span className="founder-orbit-ring-inner" aria-hidden="true" />
              <div className="founder-ss-circle">
                <span className="founder-ss-text">{FOUNDER.initials}</span>
                <span className="founder-ss-sub">Dhaka</span>
              </div>
            </div>
          </div>

          <div>
            <p className="eyebrow">
              <NeuroIcon variant="cluster" size={15} />
              About D4S Platform
            </p>
            <h1 className="page-title">Design For Solution</h1>
            <p style={{ fontSize: '1.12rem', color: 'var(--teal-bright)', fontWeight: 500, margin: '0 0 16px', lineHeight: 1.55 }}>
              {FOUNDER.expertiseLine}
            </p>
            <p style={{ color: 'var(--text-secondary)', margin: '0 0 22px', maxWidth: '62ch' }}>
              {FOUNDER.bio}
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', margin: '0 0 26px' }}>
              {FOUNDER.role} · {FOUNDER.location}
            </p>
            <a href="#/book" className="btn-primary">
              Book 30 min Free Consultation
            </a>
          </div>
        </div>

        <div className="cards-grid">
          {FOUNDER.principles.map((p, idx) => (
            <Reveal key={p.title} delay={idx * 75} className="reveal-stretch">
              <div className="glass-panel" style={{ height: '100%' }}>
                <h2 className="detail-section-title">{p.title}</h2>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.95rem' }}>{p.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function NotFoundView({ raw }: { raw: string }) {
  return (
    <section className="notfound-wrap">
      <div className="container">
        <p className="notfound-code">404</p>
        <h1 className="section-title">Page not found</h1>
        <p className="section-subtitle" style={{ margin: '0 auto 28px' }}>
          We could not find a page matching <code>{raw}</code>. Head back home or browse all services and software.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 12 }}>
          <a href="#/" className="btn-primary">
            Back to Home
          </a>
          <a href="#/services" className="btn-secondary">
            Browse Services &amp; Software
          </a>
        </div>
      </div>
    </section>
  );
}

export default App;
