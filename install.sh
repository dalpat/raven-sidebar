#!/bin/bash
set -euo pipefail

UUID="raven-sidebar@dalpat.github.io"
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEST="${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell/extensions/$UUID"

echo "Copying files to $DEST"
rm -rf "${DEST:?}"
mkdir -p "$DEST"
cp -r "$SRC"/{extension.js,metadata.json,stylesheet.css,components,icons,schemas,LICENSE} "$DEST"/
rm -rf "$DEST/components/__tests__"
glib-compile-schemas "$DEST/schemas"

echo "Done. Log out and log in again, then run:"
echo "  gnome-extensions enable $UUID"
