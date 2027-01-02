/** The look is noahhyden.com's own (apps/site/src/design.ts); this adds only what the model surfaces need. build.mjs injects both. */
import { BASE_CSS as SITE_CSS } from "../../../site/src/design.ts";
export { FAVICON, THEME_JS } from "../../../site/src/design.ts";

export const BASE_CSS = `${SITE_CSS}
:root {
  --text: var(--ink); --muted: var(--granite); --panel: var(--ground);
  --metal: var(--laurel); --chip: var(--ocean); --good: var(--laurel); --bad: var(--falu);
  --lh-tight: 1.1; --lh-body: 1.64; --lh-mono: 1.55;
  --track-label: .14em;
  --sp-1: 6px; --sp-2: 12px; --sp-3: 20px; --sp-4: 28px; --sp-5: 52px; --sp-6: 80px;
  --radius: 3px;
  --measure: 72ch; --wrap: 1080px; --gutter: clamp(20px, 5vw, 40px);
}`;
