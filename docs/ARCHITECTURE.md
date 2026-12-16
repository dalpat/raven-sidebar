# Raven Sidebar: how the code is built

## Map

```
extension.js              panel button + Super+\ shortcut; creates the Sidebar
components/
  Sidebar.js              the sliding panel: TabBar + WidgetsPage + NotificationsPage;
                          holds the keyboard while open (Tab, arrows, Escape)
  TabBar.js               "Widgets" / "Notifications" tabs
  WidgetsPage.js          builds every widget listed in widgets/index.js
  NotificationsPage.js    DndSwitch above a NotificationList
  NotificationList.js     live list of GNOME's notifications (NotificationItem rows)
  DndSwitch.js            Do Not Disturb row, bound to GNOME's setting

  Building blocks
  Component.js            base class: this.actor + signals that are cleaned up in destroy()
  BaseWidget.js           what every widget looks like (see "Add a widget")
  LevelRow.js             icon + name + percent + GNOME slider
  StreamLevel.js          ties one sound stream to a LevelRow, both ways
  MediaPlayers.js         service (no UI): finds music players over D-Bus (MPRIS)

  widgets/                one file per widget; index.js sets the order
    ClockWidget, MediaWidget, AudioWidgets (volume, microphone),
    AppVolumeWidget, BrightnessWidget, CalendarWidget
stylesheet.css            all styles
icons/raven-sidebar-symbolic.svg   the panel icon
```

## Rules

1. **Never block the shell.** D-Bus calls are async. No `spawn_sync`, no sync file reads.
2. **No polling.** React to signals. A timer is fine only while the sidebar is open
   (`onSidebarOpen` starts it, `onSidebarClose` stops it), like the clock.
3. **Clean up through the base class.** Use `this._connect(obj, signal, fn)` for signals
   on objects you do not own, and `this._addCleanup(fn)` for anything else (timers,
   services). They run once when Raven is turned off. Wrap other callbacks (a service's
   `onChange`, a timer) in `this._guard(fn)`: if GNOME destroys the widget first (at
   logout), they stop doing anything.
4. **Widgets draw; services talk to the system.** Put D-Bus or device code in its own
   class (like `MediaPlayers.js`) or use GNOME's objects (the mixer, `brightnessManager`).
5. **Reuse GNOME's parts** (slider, switch, mixer) instead of drawing your own.
6. **Keyboard first.** Every control that does something can take focus
   (`can_focus: true` on buttons) and has an `accessible_name` when it shows only an
   icon. Text that does nothing is a label, not a button. The sidebar holds the keyboard
   while open, so Tab and the arrow keys reach your widget with no extra code.
7. **Styles go in `stylesheet.css`**, class names start with `raven-`, and colours come
   from the theme (`-st-accent-color`, the text colour). No fixed colours.

## Add a widget

1. Create `components/widgets/MyWidget.js`:

   ```js
   import St from 'gi://St';
   import { BaseWidget } from '../BaseWidget.js';

   export class MyWidget extends BaseWidget {
       static get section() { return 'My Section'; } // optional heading above it
       static isAvailable(deps) { return true; }      // optional: skip it on some systems

       constructor(deps) {                            // deps.mixer = GNOME's sound mixer
           super(deps);
           this.actor = new St.Label({ text: 'Hello' });
       }

       onSidebarOpen() {}   // refresh, start timers
       onSidebarClose() {}  // stop timers

       destroy() {          // free your own things, then:
           super.destroy();
       }
   }
   ```

   To hide the widget when it has nothing to show, set `this.actor.visible = false`.
   Its heading hides with it.
2. Add `MyWidget` to the `WIDGETS` list in `components/widgets/index.js`, where it should
   appear.
3. Add its styles to `stylesheet.css`.
4. Check: `npm run lint`, `npm test`, then try it with `./dev.sh`.

If a widget fails while it is built, the page shows a small error label in its place, the
parts it had already made are cleaned up, and the other widgets keep working.
