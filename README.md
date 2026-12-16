# Raven Sidebar

<p align="center">
  <img src="icons/256x256/extension.png" alt="Raven Sidebar" width="120" height="120">
</p>

A right-hand sidebar for GNOME Shell with a clock, media controls, sound and brightness sliders, per-app volume, a calendar, and your notifications. It slides in from the edge and stays out of the way the rest of the time.

![Dark theme](assets/dark.png)
![Light theme](assets/light.png)

## What's in it

The sidebar has two tabs. The Widgets tab stacks:

- A clock
- **Media**: cover, title and previous / play / next for the player that is playing (any app that supports MPRIS: Spotify, browsers, most music apps)
- Volume, microphone and brightness sliders, which also follow changes made elsewhere
- **Per-app volume** for every app that is playing sound
- A month calendar you can page through

The Notifications tab has a **Do Not Disturb** switch (the same setting as in the clock menu) and mirrors the system tray: dismiss them one at a time or clear the lot.

The colours follow your system theme and accent automatically — light or dark, whatever accent you've chosen — so it always matches the rest of the desktop.

## Requirements

- GNOME Shell 48–51
- PulseAudio or PipeWire for the sound sliders

The brightness slider needs GNOME 49 or newer and a screen with a backlight that GNOME can control. On GNOME 48 it is hidden.

## Install

From source:

```bash
git clone https://github.com/dalpat/raven-sidebar.git
cd raven-sidebar
./install.sh
```

Log out and log in again so the shell can find the new files. Then turn on "Raven Sidebar" in the Extensions app, or run:

```bash
gnome-extensions enable raven-sidebar@dalpat.github.io
```

Run `./install.sh` again after an update. It replaces the old copy.

## Using it

Click the sidebar icon at the top-right of the panel, or press `Super + \`, to slide the sidebar in and out. Clicking anywhere outside it closes it.

It works with the keyboard too:

| Key | What it does |
|---|---|
| `Super + \` | Open or close the sidebar |
| `Tab` / `Shift + Tab`, arrow keys | Move between controls (the list scrolls along) |
| `Enter` / `Space` | Press the focused button or switch |
| `Left` / `Right` on a slider | Change the level |
| `Esc` | Close the sidebar |

## Settings

There's no preferences window yet, so the toggle shortcut lives in GSettings:

```bash
# rebind the toggle shortcut
gsettings --schemadir ~/.local/share/gnome-shell/extensions/raven-sidebar@dalpat.github.io/schemas \
  set org.gnome.shell.extensions.raven-sidebar toggle-raven "['<Super>n']"
```

## Developing

The code is plain ES modules, so there's no build step. `dev.sh` copies the extension into a nested GNOME Shell and launches it, which lets you test changes without disturbing your real session:

```bash
./dev.sh
```

How the code is built, and how to add a widget: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

Tests run with `npm test` (Vitest). Check the code style with `npm run lint` (ESLint).

## License

GPL-2.0-or-later — see [LICENSE](LICENSE). Notes for contributors are in [CONTRIBUTING.md](CONTRIBUTING.md).
