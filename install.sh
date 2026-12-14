#!/bin/bash
# Copy Raven Sidebar from this folder into the GNOME extensions folder.
set -euo pipefail

UUID="raven-sidebar@dalpat.github.io"
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEST="${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell/extensions/$UUID"

echo "Copying files to $DEST"
# Remove the old copy first, so deleted files do not stay behind. If DEST is a
# symlink, rm removes only the link, never the folder it points to.
rm -rf "${DEST:?}"
mkdir -p "$DEST"
cp -r "$SRC"/{extension.js,metadata.json,stylesheet.css,components,icons,schemas,LICENSE} "$DEST"/
rm -rf "$DEST/components/__tests__"

echo "Compiling schemas"
glib-compile-schemas "$DEST/schemas"

echo "Done. Log out and log in again, then run:"
echo "  gnome-extensions enable $UUID"
