#!/usr/bin/env bash
# Usage: paper-pdfs.sh archive | publish DIR. Archives each freshly typeset paper under its version id on the paper-pdfs branch, or copies the published papers' PDFs into DIR; see papers/README.md.
set -euo pipefail
cd "$(dirname "$0")/.."
imported=$(jq -r .importedHead versions-frozen.json)

archive() {
  local slug sha path export_index
  export_index=$(mktemp -d)
  export GIT_INDEX_FILE=$export_index/index
  git read-tree origin/paper-pdfs
  for pdf in */main.pdf; do
    [ -f "$pdf" ] || continue
    slug=$(dirname "$pdf")
    # Same range as gen-versions.mjs: empty means the newest version is a frozen one, archived long ago.
    sha=$(git log -1 --format=%H HEAD "^$imported" -- "$slug/")
    path=$slug/${sha:0:8}.pdf
    if [ -z "$sha" ] || [ -n "$(git ls-files --full-name --cached -- ":(top)$path")" ]; then continue; fi
    git update-index --add --cacheinfo "100644,$(git hash-object -w "$pdf"),$path"
    echo "archiving $path"
  done
  local tree commit
  tree=$(git write-tree)
  commit=$(git rev-parse origin/paper-pdfs)
  if [ "$tree" != "$(git rev-parse 'origin/paper-pdfs^{tree}')" ]; then
    commit=$(git commit-tree "$tree" -p origin/paper-pdfs -m "archive: paper PDFs at $(git rev-parse HEAD)")
    git push -q origin "$commit:refs/heads/paper-pdfs"
  fi
  git update-ref refs/heads/paper-pdfs "$commit"
}

publish() {
  local out=$1 slug
  mkdir -p "$out"
  for meta in */paper.json; do
    slug=$(dirname "$meta")
    # A draft is typeset and archived, but none of its PDFs reach the site.
    if [ "$(jq -r '.draft // false' "$meta")" = true ]; then continue; fi
    git -C "$(git rev-parse --show-toplevel)" archive paper-pdfs "$slug" | tar -x -C "$out"
    if [ -f "$slug/main.pdf" ]; then cp "$slug/main.pdf" "$out/$slug.pdf"; else echo "::warning::$slug did not typeset; its latest PDF is missing"; fi
  done
}

case "${1:-}" in
  archive) archive ;;
  publish) publish "$(realpath -m "$OLDPWD/$2")" ;;
  *) echo "usage: paper-pdfs.sh archive | publish DIR" >&2; exit 2 ;;
esac
