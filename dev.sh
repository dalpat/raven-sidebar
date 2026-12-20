#!/bin/bash
set -euo pipefail

UUID="raven-sidebar@dalpat.github.io"
SHELL_DATA="${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell"

pin_version_above_store_releases() {
    python3 - "$SHELL_DATA/extensions/$UUID/metadata.json" <<'PY'
import json, sys
path = sys.argv[1]
with open(path) as f:
    metadata = json.load(f)
metadata['version'] = 999999
with open(path, 'w') as f:
    json.dump(metadata, f, indent=2)
PY
    rm -rf "$SHELL_DATA/extension-updates/$UUID"
}

"$(dirname "${BASH_SOURCE[0]}")/install.sh"
pin_version_above_store_releases

echo "Starting a nested GNOME Shell. Run 'gnome-extensions enable $UUID' inside it."
MUTTER_DEBUG_DUMMY_MODE_SPECS="${1:-1920x1080}" SHELL_DEBUG=backtrace-warnings \
    dbus-run-session -- gnome-shell --devkit
