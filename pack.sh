#!/bin/bash
# Build the ZIP for extensions.gnome.org.
#
# It packs the committed files (git HEAD), not your working copy, and only
# what the extension needs at runtime: no tests, docs, screenshots or
# compiled schemas.
#
# Usage: ./pack.sh [output-dir]     (default: dist/)
set -euo pipefail

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUT="$(mkdir -p "${1:-$SRC/dist}" && cd "${1:-$SRC/dist}" && pwd)"
SCHEMA=schemas/org.gnome.shell.extensions.raven-sidebar.gschema.xml

if [ -n "$(git -C "$SRC" status --porcelain -- extension.js metadata.json stylesheet.css components icons schemas)" ]; then
    echo "Note: you have uncommitted changes. They are NOT in the ZIP (it uses the last commit)."
fi

STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

git -C "$SRC" archive HEAD \
    extension.js metadata.json stylesheet.css LICENSE components 'icons/*.svg' "$SCHEMA" \
    | tar x -C "$STAGE"
rm -rf "$STAGE/components/__tests__"

gnome-extensions pack "$STAGE" --force --out-dir="$OUT" \
    --extra-source=components \
    --extra-source=icons \
    --extra-source=LICENSE \
    --schema="$STAGE/$SCHEMA"

ZIP="$OUT/raven-sidebar@dalpat.github.io.shell-extension.zip"
echo "Built: $ZIP ($(du -h "$ZIP" | cut -f1))"
echo "Upload it at https://extensions.gnome.org/upload/"
