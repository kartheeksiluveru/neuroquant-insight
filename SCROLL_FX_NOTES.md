# NeuroQuant scroll choreography notes

## Recon map

| Area | Current component / anchor | Notes |
| --- | --- | --- |
| Navigation | `src/routes/index.tsx` — `.topbar` | Shared navigation header; no scroll compaction exists yet. |
| Hero, headline, orbit art, lede, pills | `src/components/live-hero-terminal.tsx` — `#home` | Orbit art is an animated SVG with its own transform, so scroll movement must live on a wrapper. The first headline line is `Read the market`; the gradient line is the existing `<em>`. |
| Search, quote, chart card | `src/components/live-hero-terminal.tsx` — `.hero-chart-card` | Contains the existing selected ticker, live quote values, and an iframe carousel. Excluded from panel scrubbing. |
| Hero insight cards | `src/components/live-hero-terminal.tsx` — `#anomalies`, `.hero-priority-card`, `.hero-macro-card` | These are inside the hero and remain outside below-hero scrubbing. |
| Directional Outlook | `src/components/directional-outlook.tsx` — `.directional-outlook` | Rendered directly after the hero. |
| Live Watchlist stat tiles, toolbar, table | `src/components/live-market-console.tsx` — `#watchlist`, `.live-stats`, `.console-toolbar`, `.universe-panel` | Animate the stat children and panel/header independently to avoid nested scrub transforms. |
| Threshold Studio | `src/components/live-market-console.tsx` — `#threshold-studio`, `.signal-panel` | Two side-by-side panels. |
| Asset Deep Dive, layer cards, boardroom, catalysts | `src/components/live-market-console.tsx` — `#boardroom`, `.deep-dive-grid > article`, `.deep-dive-lower` | Keep the outer panel and its children from receiving nested scrub transforms. |
| Global news wire | `src/components/news-wire.tsx` — `#news-wire`, `.wire-terminal` | Existing news content and controls remain unchanged. |
| CTA and footer | `src/routes/index.tsx` — `.footer-cta` | CTA anchor did not exist; add `id="cta"` only. |

## Anchors and existing reveals

Existing anchors found: `home`, `watchlist`, `anomalies`, `boardroom`, and `news-wire`. The CTA block had no id. `methodology` exists, but is not one of the six requested rail anchors. No `.rv` reveal classes or page-level reveal `IntersectionObserver` were found in the React app; `three-lockup.tsx` uses an observer only to manage its 3D logo lifecycle and will not be changed.

## Reference and palette constraint

The uploaded HTML contains the “top-to-bottom scroll choreography” reference implementation. Its section-color grading changes the page background and accent colors. The user's explicit instruction to preserve the current palette takes precedence, so that color-grading portion is intentionally excluded. Motion, rail, dock, nav compaction, star streaks, and card spotlight retain the app's existing palette.

## Baseline and verification constraints

Baseline text and viewport screenshots were not captured before implementation: Playwright is not installed in this workspace, and local browser access is unavailable in this chat. No baseline text diff or browser console/trace/reduced-motion/responsive screenshot result will be claimed without those tools. Build and static/source checks will be reported separately.

## Scrub target policy

`.sc` will be applied to below-hero section headings, cards and independent stat/layer tiles. It will not be applied to the hero, any hero/chart iframe descendants, nav, floating dock, or both an ancestor and descendant at once. Headings receive `.wp` separately. Reduced-motion defaults leave all content visible without scroll transforms.
