# NeuroQuant redesign port notes

## Stack
- React 19.2 with TanStack Start/Router, built by Vite 8.
- Tailwind CSS v4 is available, with shadcn/Radix UI primitives and Lucide icons already in the repo.
- Global CSS entry: `src/styles.css`; route-specific presentation is injected from `src/styles/site.css`, `src/styles/liquid-glass.css`, and `src/styles/tokens.css` in `src/routes/index.tsx`.
- Existing fonts are Space Grotesk and JetBrains Mono; no new runtime dependency is needed.

## Page sections and files
- Nav, top-level hero placement, CTA, footer: `src/routes/index.tsx`.
- Hero quote/chart controls, chart iframe, right signal/radar/macro cards, threshold studio, live cycle, asset deep dive, watchlist summary/search/filters/table: `src/components/live-market-console.tsx`.
- Directional Outlook: `src/components/directional-outlook.tsx`.
- Global news wire and channel controls: `src/components/news-wire.tsx`.
- Candle carousel source is the existing `public/candle-carousel.html`; it remains untouched.
- Portal/landing transition remains in `src/components/orbital-launch-gate.tsx`.

## Baseline notes
- No `baseline.txt` or screenshots were produced before the CSS edit. The production URL could not be fetched from this environment, and starting a local preview is blocked with `listen EPERM` on the local port. This means a before/after text diff and the requested viewport captures are unavailable; they are not being represented as completed.
- The supplied screenshot and redesign HTML were used as the visual references. The redesign HTML's DOM, demo data, and scripts were not copied.

## Port notes
- The active app's nav has no back-to-landing anchor in its header. Its existing transition control is rendered by `OrbitalLaunchGate` as a sibling button and reverses the portal animation. It is styled as the left nav pill without changing its transition behavior or adding duplicate text.
- The requested 150-star canvas and scroll reveal observer were not added because the task limits this port to presentation and no new continuously running off-screen animation. The background instead uses static layered CSS gradients and the existing grid texture.
- The chart interval buttons live inside the iframe and remain untouched, as required. The app-owned search, quote, and chart container retain their current behavior.

## Reference
`/Users/karthik/Downloads/NeuroQuant — Adaptive Market Intelligence (Redesign).html` is the visual authority for the supplied prompt. Its DOM, demo values, and script are not being ported. The existing React copy, API data, IDs, controls, and iframe remain the source of truth.
