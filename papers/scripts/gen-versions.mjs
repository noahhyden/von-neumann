// gen-versions.mjs - build frontend/src/papers-versions.ts from versions-frozen.json plus git history since the import (see papers/README.md).

import { readdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

// papers/ is one up from scripts/, the repo root two up; git runs with cwd = repoRoot.
const papersRoot = join(import.meta.dirname, "..");
const repoRoot = join(import.meta.dirname, "..", "..");

// Candidate refs holding archived PDFs, most-local first; PAPER_PDFS_REF overrides for tests.
const PDF_REFS = [
  process.env.PAPER_PDFS_REF,
  "paper-pdfs",
  "origin/paper-pdfs",
].filter(Boolean);

/** Run git at the repo root; return trimmed stdout, or null if git errors. */
function git(args) {
  try {
    return execFileSync("git", args, { cwd: repoRoot, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

/** The "<slug>/<shortSha>.pdf" paths archived on paper-pdfs; see README, "Reading the PDF archive". */
function archivedPdfs() {
  for (const ref of PDF_REFS) {
    const out = git(["ls-tree", "-r", "--name-only", ref]);
    if (out !== null) {
      return new Set(out.split("\n").map((s) => s.trim()).filter((s) => s.endsWith(".pdf")));
    }
  }
  return new Set();
}

const SOURCE = "https://github.com/noahhyden/noahhyden.com/tree";
// Versions from before the import: the import rewrote commit ids, and the archived PDFs carry the old ones.
const frozen = JSON.parse(readFileSync(join(papersRoot, "versions-frozen.json"), "utf8"));
const archived = archivedPdfs();

// Discover paper slugs the same way gen-index does: papers/<slug>/paper.json, drafts excluded.
const slugs = readdirSync(papersRoot, { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name !== "scripts" && d.name !== "node_modules")
  .filter((d) => existsSync(join(papersRoot, d.name, "paper.json")))
  .filter((d) => !JSON.parse(readFileSync(join(papersRoot, d.name, "paper.json"), "utf8")).draft)
  .map((d) => d.name)
  .sort();

/** Versions for one slug, newest first: commits touching papers/<slug>/ since the import, then the frozen ones. */
function versionsFor(slug) {
  // NUL-delimited fields, newline-delimited records: full sha, author date (YYYY-MM-DD), subject.
  const out = git(["log", "--date=short", "--format=%H%x00%ad%x00%s", "HEAD", `^${frozen.importedHead}`, "--", `papers/${slug}/`]);
  const old = frozen.versions[slug] ?? [];
  if (!out) return old;
  return out
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [sha, date, ...rest] = line.split("\0");
      const shortSha = sha.slice(0, 8); // fixed length: %h grows with the repo and would orphan archived PDFs
      const subject = rest.join("\0"); // a subject can (rarely) contain a NUL-free remainder
      const relPdf = `${slug}/${shortSha}.pdf`;
      const hasPdf = archived.has(relPdf);
      return {
        shortSha,
        sha,
        date,
        subject,
        // Site-root-relative, matching the existing papers/<slug>.pdf convention.
        pdf: `papers/${slug}/${shortSha}.pdf`,
        // Frozen source at this commit, the fallback when no PDF is archived.
        sourceUrl: `${SOURCE}/${sha}/apps/von-neumann/papers/${slug}`,
        hasPdf,
      };
    })
    .concat(old);
}

const byslug = {};
let total = 0;
for (const slug of slugs) {
  const v = versionsFor(slug);
  byslug[slug] = v;
  total += v.length;
}

if (git(["cat-file", "-e", frozen.importedHead]) === null) {
  console.warn("gen-versions: the import commit is missing (shallow clone?), so new versions are left out. In CI, check out with fetch-depth: 0.");
}

const out = `/**
 * papers-versions.ts - GENERATED at build time by papers/scripts/gen-versions.mjs.
 * Do not edit by hand, and do not commit: this file is gitignored. It is derived
 * from git history (a version = every commit touching papers/<slug>/), so its
 * newest entry names the current commit's own SHA and therefore cannot live in a
 * committed file (see gen-versions.mjs and papers-index.ts). Pure data, zero pimas
 * imports (Layer A, CLAUDE.md 7): the reactive skin reads this list, never writes it.
 * Regenerate with: npm run gen:versions (from papers/), or it runs in frontend build.
 */

export interface VersionMeta {
  /** Abbreviated commit hash; the version's stable id and PDF filename stem. */
  shortSha: string;
  /** Full commit hash (used for the source-tree link). */
  sha: string;
  /** Author date, ISO YYYY-MM-DD. */
  date: string;
  /** Commit subject line. */
  subject: string;
  /** Site-root-relative path to this version's archived PDF: papers/<slug>/<shortSha>.pdf */
  pdf: string;
  /** GitHub link to the paper's frozen source at this commit (the no-PDF fallback). */
  sourceUrl: string;
  /** True when the PDF is archived on the paper-pdfs branch; else link sourceUrl. */
  hasPdf: boolean;
}

export const PAPER_VERSIONS: Record<string, VersionMeta[]> = ${JSON.stringify(byslug, null, 2)};
`;

const outPath = join(import.meta.dirname, "..", "..", "frontend", "src", "papers-versions.ts");
writeFileSync(outPath, out);
console.log(`gen-versions: wrote ${outPath} with ${total} version(s) across ${slugs.length} paper(s).`);
