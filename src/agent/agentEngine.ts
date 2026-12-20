import {
  BUILDS,
  FOUNDER,
  HOME_STATS,
  OUTCOMES,
  PROCESS_STEPS,
  type BuildItem,
} from '../data';
import { SITE } from '../config';

export interface AgentLink {
  label: string;
  href: string;
}

export interface AgentReply {
  text: string;
  links?: AgentLink[];
  suggestions?: string[];
  contextBuildId?: string;
}

const STOP_WORDS = new Set([
  'a','an','and','are','as','at','be','can','do','does','for','from','how','i','in','is',
  'it','me','my','of','on','or','our','please','tell','the','to','what','when','where',
  'which','who','why','with','you','your','about','show','want','need','would','could',
]);

export function normalizeAgentText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9+\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function words(value: string): string[] {
  return normalizeAgentText(value)
    .split(' ')
    .filter((word) => word.length > 1 && !STOP_WORDS.has(word));
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      current[j] = Math.min(
        current[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    previous = current;
  }
  return previous[b.length];
}

function tokenMatch(queryToken: string, candidateToken: string): boolean {
  if (queryToken === candidateToken) return true;
  if (queryToken.length < 4 || candidateToken.length < 4) return false;
  return levenshtein(queryToken, candidateToken) <= (Math.max(queryToken.length, candidateToken.length) >= 8 ? 2 : 1);
}

function scoreText(query: string, candidate: string): number {
  const q = words(query);
  const c = words(candidate);
  if (!q.length || !c.length) return 0;
  const matched = q.filter((token) => c.some((candidateToken) => tokenMatch(token, candidateToken)));
  const coverage = matched.length / q.length;
  const precision = matched.length / Math.max(1, Math.min(c.length, q.length + 2));
  const phraseBoost = normalizeAgentText(candidate).includes(normalizeAgentText(query)) ? 0.35 : 0;
  return Math.min(1, coverage * 0.68 + precision * 0.22 + phraseBoost);
}

function buildText(build: BuildItem): string {
  return [
    build.name, build.group, build.shortDescription, build.description, build.bestFor,
    build.timeline, ...build.whatYouGet, ...build.scenarios, ...build.sampleFlow,
  ].join(' ');
}

function findBuilds(query: string): Array<{ build: BuildItem; score: number }> {
  return BUILDS
    .map((build) => ({ build, score: scoreText(query, buildText(build)) }))
    .sort((a, b) => b.score - a.score);
}

function isQuestion(query: string, patterns: RegExp): boolean {
  return patterns.test(normalizeAgentText(query));
}

function buildLink(build: BuildItem): AgentLink {
  return { label: 'View ' + build.name, href: '#/services/' + build.id };
}

function bookingLink(topic?: string): AgentLink {
  return {
    label: 'Book a free consultation',
    href: topic ? '#/book?topic=' + encodeURIComponent(topic) : '#/book',
  };
}

function bestBuildReply(build: BuildItem, query: string): AgentReply {
  const q = normalizeAgentText(query);
  if (/(timeline|how long|duration|weeks|timeframe|delivery time)/.test(q)) {
    return {
      text: build.name + ' has a listed delivery timeline of **' + build.timeline + '**. The exact schedule depends on the agreed scope.',
      links: [buildLink(build), bookingLink(build.name)],
      contextBuildId: build.id,
    };
  }
  if (/(what.*get|include|deliverable|feature|provide|comes with)/.test(q)) {
    return {
      text: '**' + build.name + '** includes:\n' + build.whatYouGet.map((item) => '- ' + item).join('\n'),
      links: [buildLink(build), bookingLink(build.name)],
      contextBuildId: build.id,
    };
  }
  if (/(best for|who.*for|suitable|fit|use case|scenario)/.test(q)) {
    return {
      text: '**Best for:** ' + build.bestFor + '\n\n**Example use cases:**\n' + build.scenarios.map((item) => '- ' + item).join('\n'),
      links: [buildLink(build), bookingLink(build.name)],
      contextBuildId: build.id,
    };
  }
  return {
    text: '**' + build.name + '** (' + build.group + ')\n\n' + build.shortDescription +
      '\n\n**Typical timeline:** ' + build.timeline +
      '\n\n**Best for:** ' + build.bestFor,
    links: [buildLink(build), bookingLink(build.name)],
    suggestions: ['What is included?', 'Who is it best for?', 'How long does it take?'],
    contextBuildId: build.id,
  };
}

export function answerAgentQuery(
  rawQuery: string,
  currentHash = '#/',
  contextBuildId?: string,
  pageText?: string,
): AgentReply {
  const query = rawQuery.trim();
  const q = normalizeAgentText(query);
  if (!q) return { text: 'Type a question about D4S services, software, outcomes, or how the site works.' };

  if (/(^|\b)(hi|hello|hey|salam|assalamu alaikum)(\b|$)/.test(q)) {
    return {
      text: 'Hello. I can explain D4S services, compare builds, show delivery timelines, summarize outcomes, and take you to the booking form. I use the published information on this site.',
      suggestions: ['Show all services', 'Compare two services', 'How does the process work?'],
    };
  }

  if (/(price|pricing|cost|how much|rate|budget|fee|charge)/.test(q)) {
    return {
      text: 'The D4S site does not publish fixed prices for these builds. I will not guess a price. The booking form includes a budget field so you can share a range and discuss scope with the team.',
      links: [bookingLink(), { label: 'Browse services', href: '#/services' }],
    };
  }

  if (/(book|booking|consult|appointment|contact|talk to|speak to|hire|start a project)/.test(q)) {
    return {
      text: 'D4S offers a free 30-minute consultation. The booking form asks for the project topic, goal, preferred Dhaka date and time, and contact details. Nothing is submitted until you complete the form and press its confirmation button.',
      links: [bookingLink(), { label: 'View contact details', href: '#/about' }],
    };
  }

  if (/(email|phone|address|location|where.*based|office|opening hours|working hours)/.test(q)) {
    return {
      text: '**D4S Platform**\n- Location: ' + SITE.city +
        '\n- Email: ' + SITE.email +
        '\n- Hours: ' + SITE.hours +
        '\n- Time zone: ' + SITE.timezone,
      links: [bookingLink(), { label: 'About D4S', href: '#/about' }],
    };
  }

  if (/(process|workflow|how.*work|steps|delivery method)/.test(q)) {
    return {
      text: '**D4S delivery process:**\n' + PROCESS_STEPS.map((step) =>
        '- **' + step.number + ' · ' + step.title + '** (' + step.duration + '): ' + step.description,
      ).join('\n'),
      links: [{ label: 'View the process page', href: '#/process' }, bookingLink()],
    };
  }

  if (/(about d4s|who are you|founder|company|team|design for solution)/.test(q)) {
    return {
      text: '**' + SITE.brand + ' — ' + SITE.fullName + '**\n' + FOUNDER.bio +
        '\n\n**Focus:** ' + FOUNDER.expertiseLine +
        '\n\n**Location:** ' + FOUNDER.location,
      links: [{ label: 'About D4S', href: '#/about' }, bookingLink()],
    };
  }

  if (/(stat|how many|number of services|total services|total builds)/.test(q)) {
    return {
      text: 'The site currently lists **' + BUILDS.length + ' builds** across Services, Software, and Web Apps. Home page highlights: ' +
        HOME_STATS.map((stat) => stat.value + ' — ' + stat.label).join('; ') + '.',
      links: [{ label: 'Browse all builds', href: '#/services' }],
    };
  }

  if (/(outcome|case stud|result|portfolio|previous work|example project)/.test(q)) {
    const matching = OUTCOMES
      .map((outcome) => ({ outcome, score: scoreText(query, [outcome.title, outcome.category, outcome.summary, outcome.challenge, outcome.solution, outcome.relatedBuildName].join(' ')) }))
      .sort((a, b) => b.score - a.score);
    const best = matching[0];
    if (best && best.score >= 0.16) {
      return {
        text: '**' + best.outcome.title + '**\n' + best.outcome.summary +
          '\n\n**Challenge:** ' + best.outcome.challenge +
          '\n\n**Solution:** ' + best.outcome.solution +
          '\n\n**Reported results:**\n' + best.outcome.results.map((r) => '- ' + r.value + ' — ' + r.label).join('\n'),
        links: [{ label: 'Read this outcome', href: '#/work/' + best.outcome.slug }, { label: 'Browse all outcomes', href: '#/work' }],
      };
    }
    return {
      text: 'The site has ' + OUTCOMES.length + ' published outcome examples. Open the Work page to review their summaries and reported results.',
      links: [{ label: 'Browse outcomes', href: '#/work' }],
    };
  }

  if (/(list|show|all|browse).*(service|software|web app|build)|(service|software|web app).*(list|catalog|available)/.test(q)) {
    return {
      text: '**D4S builds (' + BUILDS.length + '):**\n' + BUILDS.map((build) => '- ' + build.name + ' — ' + build.group).join('\n'),
      links: [{ label: 'Browse all builds', href: '#/services' }],
    };
  }

  if (/(current page|this page|where am i|what page)/.test(q)) {
    const route = currentHash.replace(/^#/, '').split('?')[0] || '/';
    const labels: Record<string, string> = {
      '/': 'Home', '/services': 'Services', '/work': 'Work', '/process': 'Process', '/about': 'About', '/book': 'Booking',
    };
    return { text: 'You are on the **' + (labels[route] || route) + '** page.' + (pageText ? '\n\nSelected page content: ' + pageText.slice(0, 700) : '') };
  }

  if (/(compare|difference|versus| vs )/.test(q)) {
    const ranked = findBuilds(query).filter((item) => item.score >= 0.18).slice(0, 2);
    if (ranked.length === 2) {
      const [first, second] = ranked;
      return {
        text: '**' + first.build.name + ' vs ' + second.build.name + '**\n\n' +
          '**' + first.build.name + ':** ' + first.build.shortDescription + '\nTimeline: ' + first.build.timeline +
          '\n\n**' + second.build.name + ':** ' + second.build.shortDescription + '\nTimeline: ' + second.build.timeline,
        links: [buildLink(first.build), buildLink(second.build), bookingLink()],
      };
    }
    return { text: 'Name the two D4S builds you want compared, for example: “Compare CRM & Client Portal with Business Management Software”.', links: [{ label: 'Browse builds', href: '#/services' }] };
  }

  if (pageText && /(file|document|attachment|uploaded|summarize|summary|csv|json)/.test(q)) {
    return {
      text: 'I extracted this text locally from **' + 'the attached file or selected content' + '**. Here is the available excerpt (up to 1,400 characters):\\n\\n' + pageText.slice(0, 1400) + (pageText.length > 1400 ? '\\n\\nThe excerpt is truncated. This offline engine does not run a generative model over attachments.' : ''),
    };
  }

  if (pageText && /(explain|what is this|what does this|selected|this section|this element)/.test(q)) {
    return { text: 'The selected page element says:\n\n' + pageText.slice(0, 1400) + '\n\nI can explain the wording shown, but I cannot infer hidden functionality from the visual element alone.' };
  }

  const ranked = findBuilds(query);
  const best = ranked[0];
  if (best && best.score >= 0.20) {
    return bestBuildReply(best.build, query);
  }

  if (contextBuildId && /(more|details|it|that|this|timeline|features|include|who|how long)/.test(q)) {
    const contextBuild = BUILDS.find((build) => build.id === contextBuildId);
    if (contextBuild) return bestBuildReply(contextBuild, query);
  }

  if (/(service|software|automation|website|web app|app|system|build)/.test(q)) {
    return {
      text: 'I could not confidently match that phrase to one specific D4S build. Browse the published catalog, or tell me the business problem you want to solve and I will match it to the closest listed option.',
      links: [{ label: 'Browse all builds', href: '#/services' }, bookingLink()],
    };
  }

  return {
    text: 'I do not have a reliable answer for that from the published D4S site content. I will not make one up. Try asking about a service name, features, delivery timeline, outcomes, the process, contact details, or booking.',
    suggestions: ['Show all services', 'What is the delivery process?', 'How do I book a consultation?'],
  };
}
