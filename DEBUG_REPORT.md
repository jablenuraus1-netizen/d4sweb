# D4S Platform, Final Debug Report

Date: 2026-12-19

## Fixed in this final folder

- `src/config.ts` trims `VITE_FORM_ENDPOINT`, so a value with spaces still works.
- Routing parses query strings. `#/book?topic=LandFlow%20AI` now opens the booking form prefilled instead of 404.
- Route aliases work both ways: `#/builds` and `#/products` open Services, `#/outcomes` opens Outcomes, and older detail ids resolve to the current pages.
- Booking date validation uses the Dhaka date, not UTC.
- Booking payload includes a subject line for form endpoints.
- Search trims spaces and also searches the short description.
- Outcome filter buttons show counts.
- Live Dhaka clock shows day and seconds.
- Dead CSS removed: ticker, device badge, floating to-top button, sticky mobile bar, tag boxes, and the old mobile bottom padding. No hide hacks left.
- Type imports cleaned up in `src/App.tsx`.

## Checked

- 19 builds: 4 Services, 10 Software, 5 Web Apps. Every build id is unique and every card has its own animated emblem icon.
- 5 outcome pages with unique slugs.
- No chatbot, dashboard, ticker, tag boxes, tool-name chips, floating buttons, sticky bottom bar, or device badge in `src/`.
- Hero has one button, round glass image, true-circle orbit, and a two-column live panel.
- Cards are equal height with Open pinned to the bottom. Search has a clear button and group counts.
- Booking form: 3 steps, validation, live summary, consent, prefill, reference ID, endpoint POST with local save, copy and download fallback.
- Footer is light, centered, and minimal on all pages.
- `package.json` is in the root, Vite `base: './'`, GitHub Pages workflow included, Node 20 pinned in `.nvmrc`.

## Run

```bash
npm install
npm run dev
npm run build
```

## Booking endpoint

Copy `.env.example` to `.env` and set `VITE_FORM_ENDPOINT`, or add it in GitHub under Settings, Secrets and variables, Actions, Variables.
Without an endpoint, requests save in the visitor browser and can be copied or downloaded from the success screen.


## v1.3.1 all-pages mobile layout fix
- Header stays on one row on mobile: brand left, compact Book Free pill and menu button right, no second row.
- Founder SS circle centered inside its dashed orbit, visual sized to viewport, no empty offset gap.
- Hero orbit rings centered on the round glass visual.
- Checked every page at mobile width: home, services, service detail, outcomes, outcome detail, process, about, booking, and 404.
- No horizontal overflow, cards stack in one column, search and chips fit, booking steps fit three across, form inputs use 16px text, buttons and tap targets sized for touch.
