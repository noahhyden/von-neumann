# frontend - von-neumann's interactive surface

This is the monorepo's **central frontend**: the place where the project's models
run live in the browser, built entirely on [**pimas**](https://github.com/noahhyden/pimas)
(the repo rule is pimas-only - no other reactive framework; see [`../CLAUDE.md`](../CLAUDE.md)).
The reactive core runs the model *and* renders the page.

> **Building locally:** the frontend consumes pimas from npm as
> [`pimas-ui`](https://www.npmjs.com/package/pimas-ui) (aliased to the bare `pimas`
> specifier in [`package.json`](package.json)), so `npm ci` here resolves it like any
> other registry dependency - no sibling checkout or source build required.

It is organized as a **shell that hosts one surface per model**, so each module
keeps its own slice - the frontend just presents them. As `power-budget`,
`launch-economics`, and the rest arrive, each gets its own surface here; they don't
fuse into one giant simulation.

## Surfaces

### Overview - the front page

The landing surface: a plain-language explanation of what the project is, its
methodology (every number sourced, gaps marked not guessed), and a live per-module
roadmap status (which of the eight modules are done, which are in progress, and the
known open gaps). Click any module row to open its surface.

### Sources - the bibliography

The project-wide bibliography, consolidated from every module's `REFERENCES.md` into
one page: every source, a link where one exists, the specific quantity it grounds, and
a strength tag (peer-reviewed vs vendor vs wiki cross-check). The data lives in the
pure, tested [`src/sources.ts`](src/sources.ts); an inline `Cite` marker on figures
across the other surfaces reveals the exact paper on hover or keyboard focus.

### Full mission (`mission`) - live

The flagship end-to-end surface (first in the nav). It runs the **whole operation as
one pure fold** over all four models: launch a seed, fly it to a heliocentric
distance, split its solar power between building and thinking, replicate, and price
the launch-mass payoff. Drag the five knobs - or jump to a destination (Earth orbit,
Mars, the belt, Jupiter, deep space) - and the entire six-stage chain recomputes,
including a plain-language verdict on whether the operation *succeeds* at that distance
and split. Move the probe far enough out and it visibly starves: the manufacturing
share of the inverse-square power drops below what replication needs, and the factory
never reaches target. Composes the parity-tested `mission.ts` port (itself a
composition of the other four ports); reactive via signals + one memo (no
store/speculate - the fold is cheap to re-run on every drag).

### The swarm (`swarm`) - live

A settlement front filling a galaxy, live **on a canvas**: press **play** and watch the
reachable star field light up from one homeworld as probes settle and re-launch; drag
the knobs (star count, offspring, probe speed) and reseed the galaxy. The canvas reads
the fold's per-star settlement buffers each frame and redraws - one `<canvas>` + a
single effect, **never a DOM node per star** (the rendering discipline that scales,
§7). Deterministic: same seed, same spread, every run (mulberry32 byte-identical to the
Python). Toggle between the three travel policies (powered and two gravitational
slingshots), switch **perfect info vs light-speed lag** (probes decide from stale,
light-delayed views and race for the same star, with a live "slowdown vs perfect info"
readout), and hover any star to read its coordination lag from home. Parity-tested TS
port of `swarm`; the one remaining slice is the 200k-star WebGL render engine.

### Across scales (`spine`) - live

The cross-scale surface. Where "Full mission" composes the single-probe modules, this
threads **one** factory through all three *scales* - the single factory, the local fleet,
and the galaxy - so a number that was guessed at one scale is **derived** instead. Its
headline: the galaxy model's per-star manufacturing dwell (time to build offspring before
they leave) used to be an unsourced **zero** (instant replication); here it is derived from
the same factory build physics the fleet uses, and shown to be a negligible tax on galactic
exploration. Drag the star count and offspring, toggle the travel policy, and read the same
build cadence weighed at each scale: it *is* the fleet's doubling clock (transit is days),
yet is a rounding error against a multi-million-year galactic fill (transit dwarfs it). For
the fast slingshot policies a live A/B measures the dwell's cost directly (~0.4%); for
powered it shows the analytic fraction (~1e-6). Parity-tested TS port of `spine`.

### The fleet (`multi-probe`) - live

A small, **deterministic, seeded** fleet running live: one probe copies itself, the
copies disperse outward and copy again. Drag the knobs (start distance, vitamin pool,
dispersal, fleet cap, transit time + jitter) and **scrub through the 40-year mission**
to watch two charts move - fleet size (cyan) and the dispersal frontier in AU (amber) -
plus a scatter of where every probe ends up along the Sun→distance axis. The two
ceilings from the earlier modules reappear: a finite vitamin pool (the electronics wall
at fleet scale) and 1/d² power vs dispersal (the spatial power wall). The RNG is
mulberry32 threaded through the fold - byte-identical to the Python - so it replays
bit-for-bit: same seed, same fleet. Parity-tested TS port of `multi-probe`.

### The electronics wall (`closure-sim`) - live

`closure-sim`'s "electronics wall" essay began life as a static page - but its
headline chart was a *hand-faked* curve (`Math.pow(t, 2.4)`) and its results were
hard-coded strings (`~29 years`, `~17 years`, `never`). This surface **is** that
essay now - the **real model, running live**: drag the assumptions and the
simulation recomputes; preview "make its own chips" as a *speculation* - the exact
after-state, computed against a shadow of the reactive graph, with **nothing
committed** - then commit only if you like it; and watch the model explain *which
ceiling* is binding. The whole page is ~11 KB gzipped.

| closure-sim concept | how it shows up here | pimas power |
| --- | --- | --- |
| the closure ratio, doubling time, time-to-target | live readouts | `createMemo` over the same pure functions |
| the replication sim (adaptive ODE, sampled daily) | the growth chart (real `sim().steps`) | fine-grained subscribe - only changed outputs re-render |
| the electronics-wall analysis (`analysis.py`) | "speculate: make its own chips" | **`speculate`** - exact what-if, free rollback, no commit |
| the emergent binding regime | the regime timeline + a causal sentence | **explain** (model-derived) |
| - | the "agent surface" panel | `pimas/agent` - subscribe / speculate / explain, zero extra wiring |

The point: `analysis.py` is a *hand-rolled* speculate (deep-copy the factory,
toggle a field, re-run the whole sim, diff, discard). Here that is a first-class
primitive - `speculate(apply, read)` against the live graph.

### Launch economics (`launch-economics`) - live

The second surface (switch via the nav at the top of the page). Drag the **mass
closure** and watch **launch-mass leverage** - installed kg per launched kg - and the
mission cost move: at high closure you launch only a seed; at low closure you end up
launching everything. It runs the parity-tested TS port of `launch-economics` coupled
to closure, live in pimas (signals + a memo - no store/speculate needed for this
simpler model).

### Power budget (`power-budget`) - live

The third surface. Split a power budget between making and thinking (total power,
compute share, hardware efficiency, radiator temperature) and watch compute
throughput, brain-equivalents (~20 W / ~1e18 FLOPS anchor), and how many orders of
magnitude the compute runs above the hard **Landauer** thermodynamic floor (k·T·ln2).
Parity-tested TS port of `power-budget`, live in pimas.

### The single probe (`probe-sim`) - live

The fourth surface. Drag a solar probe out past Mars and Jupiter and watch its
delivered power - and the compute headroom that power buys - collapse as the inverse
square of distance. Composes the environment (inverse-square) with the compute model,
parity-tested TS port of `probe-sim`, live in pimas. (The probe's full replication
range awaits a sourced per-module mass breakdown - an open `[GAP]` in the module.)

## Layout

```
src/
  model.ts               faithful TS port of closure-sim's math (models + closure + replication + wall)
  model.test.ts          parity test - the port must reproduce the Python CLI exactly (node --test)
  contract/pimas-contract.test.ts framework canary - exercises ONLY pimas primitives (see "pimas canary" below)
  scenarios.ts           the two example factories, transcribed from modules/closure-sim/scenarios/*.yaml
  sources.ts             the project-wide bibliography (pure data); sources.test.ts guards its integrity
  coordination.ts        the light-speed coordination-rung logic (pure); coordination.test.ts covers it
  spine.ts               the cross-scale integrator (pure); spine.test.ts parity-guards it vs modules/spine/run.py
  spine-model.ts         the spine as a pimas graph: signals + memos over the three-scale fold
  reactive-model.ts      the model as a pimas graph: store + signals + memos + speculate + agent bridge
  chart.tsx              the growth chart, driven by the real sim output
  main.tsx               the page
  smoke.ts               headless integration check (reactive graph + speculate rollback + bridge)
```

## Build and test notes

- Differential test: `gen-diff.mjs` runs seeded random factories through the TS port; `diff_check.py` recomputes them with the Python closure-sim and asserts agreement. Seeded, never `Math.random` (CLAUDE.md 7), so failures reproduce.

```sh
node scripts/gen-diff.mjs && (cd ../closure-sim && uv run python ../frontend/scripts/diff_check.py)
```

- `serve-dist.mjs` exists because browsers refuse `<script type="module">` over `file://` (module CORS); it serves the exact built bytes that `von-neumann-deploy.yml` deploys.
- `build.mjs` runs `papers/scripts/gen-versions.mjs` first; `src/papers-versions.ts` is gitignored because it names the current commit's SHA (empty if git history is missing, so shallow clones build).
- The bundle keeps a `/*! ... */` legal banner through minification: it embeds pimas (MIT), see [THIRD_PARTY_NOTICES](../THIRD_PARTY_NOTICES).

## Develop

```sh
npm install          # resolves pimas from npm (alias -> pimas-ui)
npm test             # Layer A - node --test - parity against the Python model (no pimas)
npm run test:contract# Layer B - node --test - the pimas primitive contract
npm run smoke        # Layer C - headless integration through the pimas graph
npm run build        # -> dist/ (app.js + index.html), reports gzipped size
npm run preview      # build, then serve dist/ at http://localhost:8000 (Ctrl-C to stop)
npx serve dist       # or any static server; open the page
```

The page is an ES-module SPA (`<script type="module">`), so browsers refuse to load
`app.js` over `file://` - opening `dist/index.html` by double-click shows a blank
page. Serve the folder instead: `npm run preview` (the same build von-neumann-deploy.yml deploys,
then esbuild's static server), or any static server.

## Preview a change before merge

There is no staging deploy: `main` is what publishes (issue #23). So a change is
checked *before* merge, two ways, and neither needs a merge-to-check:

- **On the PR.** CI uploads the rendered artifacts to the run so a reviewer can
  download them without merging: `frontend-dist` (this built bundle) and, for any
  paper the diff touches, `paper-pdfs` (the typeset PDFs). Serve the unzipped
  `frontend-dist` folder (see the note above); open a `paper-pdfs` PDF directly.
- **Locally, at CI parity.** `npm run preview` reproduces the exact CI build and
  serves it. (In-app links to paper PDFs 404 locally: von-neumann-deploy.yml injects those into
  `dist/papers/` only at deploy time; review the PDFs via the `paper-pdfs` artifact.)

## Layered tests (attribution by blame surface)

pimas is first-party and single-maintainer, so telling **framework** breakage apart
from **our** breakage matters. The tests are layered:

- **Layer A** (`npm test`, glob `src/*.test.ts`) imports only the pure TS model - a failure is *our*
  model logic, never pimas.
- **Layer B** (`npm run test:contract`, `src/contract/*.test.ts`) imports *only* pimas primitives
  (`createSignal`/`createMemo`/`speculate`/`untrack`, `createStore`/`onStoreWrite`,
  `createAgentBridge`) against the exact `pimas-ui` version pinned by the lockfile -
  with A green and our tree unchanged, a Layer B failure is **pimas**.

pimas changes only arrive when we deliberately bump the `pimas-ui` version in
`package.json`, at which point A/B rerun on that bump in CI. When Layer B fails
against a new pimas, that's verified framework breakage - flag it in pimas, don't
work around it here.

Each surface is faithful to its module (parity-tested against the Python). Every
figure on the page traces to a published source: the consolidated bibliography lives
on the **Sources** surface and in [`src/sources.ts`](src/sources.ts), with per-module
detail in each module's `REFERENCES.md`.
