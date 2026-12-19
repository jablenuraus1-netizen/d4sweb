# D4S Platform

Design For Solution. Multi-page website for an AI automation, software and web app studio in Dhaka, Bangladesh.

D4S systems that keep working after you log off.

## Pages

- Home, animated D4S headline, round glass neural image
- Services & Software, one merged list with a sub-page for every build
  - Services: AI workflow automation, operations automation, document processing, data automation
  - Software: LandFlow AI, D4S Tax Intelligence, business management, CRM, inventory and POS, HR and payroll, school, clinic, billing, subscription software
  - Web apps: custom web apps, websites, e-commerce, booking systems, Android apps
- Outcomes, with a sub-page for each example solution
- Process, About, Book Consultation with full 3-step form, 404

No black ticker ribbon. No tag boxes. No floating buttons. Animated neural background, tap to fire a synapse.

## Run locally

```bash
npm ci
npm run dev
```

## Verify a change

```bash
npm test
npm run typecheck
npm run build
npm audit --audit-level=high
```

Use Node.js 20 or newer and npm. See [CONTRIBUTING.md](CONTRIBUTING.md) for the contributor workflow.

## Deployment

GitHub Pages deployment is configured in `.github/workflows/deploy-pages.yml`. The workflow builds and tests pull requests but does not deploy pull-request code. Deployment is performed from the configured default-branch workflow.

Do not push experimental work directly to `main`. Use a separate branch and pull request, inspect the complete diff, wait for required checks, and preview the booking flow before merging. Never bypass branch protection or force-push shared branches.

## Booking form endpoint

The booking form submits to the Google Apps Script web app configured at build time.

For local development, create a local `.env` file (never commit it) and set:

```bash
VITE_APPS_SCRIPT_URL=https://script.google.com/macros/s/DEPLOYMENT_ID/exec
```

For GitHub Pages, configure `VITE_APPS_SCRIPT_URL` under Settings → Secrets and variables → Actions → Variables. The URL is a public endpoint, not a credential. Do not put private keys, tokens, passwords, or service-account credentials in any `VITE_*` variable: Vite embeds those values in the public browser bundle.

If the endpoint is absent, booking requests are stored only in the visitor's browser and can be copied or downloaded. A local save is not a server-side booking confirmation. When the configured Apps Script endpoint is called with `mode: 'no-cors'`, the browser cannot inspect the response; the UI must not imply that the spreadsheet definitely accepted the booking.

The Apps Script receiver is external to this repository. Its deployment status and production settings must be checked separately. See [docs/BOOKING_ENDPOINT_OPERATIONS.md](docs/BOOKING_ENDPOINT_OPERATIONS.md) and [docs/REPOSITORY_SECURITY.md](docs/REPOSITORY_SECURITY.md).

## Google AI Studio

**Start here before asking Google AI Studio to edit this repository:** read [`AI_STUDIO_START_HERE.md`](AI_STUDIO_START_HERE.md) first, then follow [`AI_STUDIO_PROMPT.md`](AI_STUDIO_PROMPT.md). The start-here file requires the agent to inspect the project, report what it read, and wait for your specific change request before editing. This is an instruction, not a technical access-control mechanism; verify that AI Studio confirms it read the file.

AI Studio may be used to propose code changes, but treat its output like any other untrusted contribution:
1. Work on a new review branch, never directly on `main`.
2. Do not grant it permission to change repository settings, branch protection, Actions secrets, or deployment configuration unless that exact change is intended.
3. Never paste credentials or commit `.env` files.
4. Review the full diff, especially workflow files, package scripts, dependencies, form handling, and generated configuration.
5. Run the verification commands above and use a pull request before merging.

## Edit content

All builds, outcomes, scenarios, process and stats live in `src/data.ts`. Layout and animation: `src/index.css`. Pages and form: `src/App.tsx`. Background: `src/components/NeuralBackground.tsx`.

## Routing

Canonical routes: `#/`, `#/services`, `#/services/:id`, `#/work`, `#/work/:slug`, `#/process`, `#/about`, `#/book`.

Aliases also work: `#/builds`, `#/products`, `#/outcomes`, including older detail ids such as `#/builds/ai-workflow-automation` and `#/outcomes/vat-firm-automation`.

Booking prefill link example: `#/book?topic=LandFlow%20AI`.

See `DEBUG_REPORT.md` for the UI and route check list.
