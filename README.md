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
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## GitHub ready

This repository is ready to push as-is. `package.json` is in the root.

```bash
git init
git add .
git commit -m "D4S Platform website"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/d4s-platform.git
git push -u origin main
```

GitHub Pages deployment is included in `.github/workflows/deploy-pages.yml`.
After pushing, open repository Settings, then Pages, and set Source to GitHub Actions.

## Booking form endpoint

The booking form submits to the Google Apps Script web app configured at build time.

For local development, create a local `.env` file (never commit it) and set:

```bash
VITE_APPS_SCRIPT_URL=https://script.google.com/macros/s/DEPLOYMENT_ID/exec
```

For GitHub Pages, add `VITE_APPS_SCRIPT_URL` under Settings → Secrets and variables → Actions → Variables. The URL is a public endpoint, not a credential. Do not put private keys, tokens, passwords, or service-account credentials in any `VITE_*` variable: Vite embeds those values in the public browser bundle.

If the endpoint is absent, booking requests are stored only in the visitor's browser and can be copied or downloaded. A local save is not a server-side booking confirmation.

## Google AI Studio

Import this GitHub repository in Build mode with Add files, then Import from GitHub.
Or paste the prompt from `AI_STUDIO_PROMPT.md`.

## Edit content

All builds, outcomes, scenarios, process and stats live in `src/data.ts`.
Layout and animation: `src/index.css`. Pages and form: `src/App.tsx`.
Background: `src/components/NeuralBackground.tsx`.


Update: every product/build card has its own little animated emblem (orbiting node, pulse ring, product-specific motion). Footer rebuilt as a light centered minimal footer.

Final UI fix: equal-height cards with Open link pinned to the bottom, true-circle hero orbit, two-column live panel, calmer type scale, search clear button and group counts, aligned detail/process/about/booking spacing, mobile bottom padding removed.

## Final debug pass

Canonical routes: `#/`, `#/services`, `#/services/:id`, `#/work`, `#/work/:slug`, `#/process`, `#/about`, `#/book`.
Aliases also work: `#/builds`, `#/products`, `#/outcomes`, including older detail ids such as `#/builds/ai-workflow-automation` and `#/outcomes/vat-firm-automation`.
Booking prefill link example: `#/book?topic=LandFlow%20AI`.
See `DEBUG_REPORT.md` for the full check list.
