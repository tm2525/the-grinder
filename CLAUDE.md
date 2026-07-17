# The Grinder — Hybrid Workout Generator

A random workout generator for strength endurance (running, Hyrox, cycling). Generates
tough 45–120 minute sessions combining running with barbell, dumbbell, or bodyweight
work, lets the user log the weights they use each round, and charts progress per
exercise over time.

## Hard constraints — do not break these

1. **Zero dependencies, zero build step.** Vanilla JS, hand-written CSS, hand-built SVG
   chart. No npm packages, no bundler, no framework, no CDN links, no web fonts.
2. **Must work offline from `file://`.** This is why `index.html` uses plain ordered
   `<script>` tags instead of ES modules (modules are blocked by CORS on `file://`).
   Never convert to `import`/`export` unless also adding a build step is explicitly
   requested.
3. **Data lives in `localStorage`** under the single key `grinder-offline-v1`. Schema:
   `{ saved: Workout[], sessions: Session[], unit: "lb" | "kg" }`. If you change the
   schema, add a migration in `loadState()` and bump the key version — never silently
   lose user data.

## File map

| File | Contents |
|---|---|
| `index.html` | Shell; loads scripts in dependency order: data → generator → chart → app |
| `css/styles.css` | All styling. Design tokens in `:root` |
| `js/data.js` | Exercise pools (`POOLS`), run distances (`RUNS`), block `TEMPLATES`, `FINISHERS`, `WARMUP`/`COOLDOWN`, shared helpers (`pick`, `pickN`, `fmtEx`, `esc`, `todayStr`, `fmtDate`) |
| `js/generator.js` | `generate(modality, targetMin)` stacks random blocks to fill the time budget; `buildLog(workout)` builds an empty per-round weight log sheet |
| `js/chart.js` | `svgChart(data, unit, color)` returns an SVG string — top-round line (solid) + round-average line (dashed) |
| `js/app.js` | Global `state` object, `loadState`/`persist`, `render()` (full re-render into `#app`), all action functions, export/import backup |

## Architecture notes

- **Rendering:** `render()` rebuilds the whole `#app` innerHTML from `state`. Actions
  mutate `state`, call `persist()` if data changed, then `render()`.
- **Exception — weight inputs:** `setWeight()` mutates `state.log` directly *without*
  re-rendering, so typing doesn't blow away input focus. Keep it that way. Anything
  else that updates live-typed inputs must follow the same pattern.
- **XSS hygiene:** every user- or data-derived string interpolated into HTML goes
  through `esc()`. Inline `onclick` handlers are used throughout; string arguments
  passed into them must have quotes escaped (see `setChartExercise` call sites).
- **Templates:** each entry in `TEMPLATES` is a function `(pool) => block` returning
  `{ title, lines, minutes, intent, rounds, exercises }`. `rounds` controls how many
  weight-input boxes each exercise gets; `exercises` lists the loggable movement names
  (runs are never loggable). `minutes` is an estimate used by the duration budgeter.
- **Duration budget:** `generate()` reserves warm-up (10) + cool-down (8) minutes,
  fills the rest with blocks (+4 min rest between blocks), then adds a finisher if
  ≥5 min remain.
- **Chart data:** Progress tab shows, per session, `top` (max weight across rounds)
  and `avg` (mean across rounds) for the selected exercise.

## Common tasks

- **Add an exercise:** append to the right pool in `js/data.js` with
  `{ name, reps: [..options], note }` (+ optional `unit: "m"` for distance-based moves).
- **Add a workout format:** add a template function to `TEMPLATES` in `js/data.js`
  returning the block shape above. Estimate `minutes` honestly or the budgeter will
  over/under-fill sessions.
- **Add a modality (e.g. bike/erg):** add a pool in `POOLS`, an entry in `MOD_META`
  (in `js/app.js`), and make sure templates read from the pool generically (they do).

## Verification

No test framework. Minimum bar before considering a change done:

```bash
npm run check          # node --check on every js file
```

Then open `index.html` in a browser (or `npx serve .`) and manually verify:
generate a workout for each modality, type weights, save a session, check the
Progress tab chart, export, and re-import the export.
