/** Computed value of a `:root` custom property (name without dashes), cached per theme; "" without a document. */
import { createSignal } from "pimas";

const cache = new Map<string, string>();
const [theme, setTheme] = createSignal(0);
/** Read in an effect that paints with token(), so it repaints when the theme changes. */
export const themeVersion = theme;

if (typeof document !== "undefined") {
  const changed = () => { cache.clear(); setTheme(theme() + 1); };
  new MutationObserver(changed).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  matchMedia("(prefers-color-scheme:dark)").addEventListener("change", changed);
}

export function token(name: string): string {
  const hit = cache.get(name);
  if (hit !== undefined) return hit;
  if (typeof document === "undefined") return "";
  const v = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
  if (v) cache.set(name, v);
  return v;
}
