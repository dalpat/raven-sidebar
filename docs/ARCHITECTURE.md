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
  MediaPlayers.js         picks the player to show from GNOME's own MPRIS code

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
   services). `destroy()` runs them once, newest first, when Raven is turned off.
4. **Reuse GNOME's parts** (slider, switch, mixer, MPRIS, `brightnessManager`) instead of
   writing your own.
5. **Keep it small.** No code for cases that cannot happen, no defensive layers "just in
   case". If something breaks, GNOME logs it and we fix the cause.
6. **Keyboard first.** Every control that does something can take focus
   (`can_focus: true` on buttons) and has an `accessible_name` when it shows only an
   icon. Text that does nothing is a label, not a button. The sidebar holds the keyboard
   while open, so Tab and the arrow keys reach your widget with no extra code.
7. **Styles go in `stylesheet.css`**, class names start with `raven-`, and colours come
   from the theme (`-st-accent-color`, the text colour). No fixed colours. Cards use the
   shared `raven-card` class.
8. **Zero comments.** Names and structure explain the code. A comment is a last resort,
   only when the code cannot show *why* something is done, and never says *what* it does.
   Before writing one, try a better name or a smaller function first.
9. **One style, checked by ESLint** (`npm run lint`): 4 spaces, single quotes, braces only
   where needed, no aligned values.

## Add a widget

1. Create `components/widgets/MyWidget.js`:

   ```js
   import St from 'gi://St';
   import { BaseWidget } from '../BaseWidget.js';

   export class MyWidget extends BaseWidget {
       static section = 'My Section';

       constructor(deps) {
           super();
           this.actor = new St.Label({ text: 'Hello' });
       }

       onSidebarOpen() {}

       onSidebarClose() {}
   }
   ```

   - `section` (optional) adds a heading above the widget.
   - `static isAvailable(deps)` (optional) returns false to skip the widget on some systems.
   - `deps.mixer` is GNOME's sound mixer.
   - `onSidebarOpen` refreshes and starts timers; `onSidebarClose` stops them.
   - Register clean-up with `this._connect` and `this._addCleanup`; override `destroy()`
     only for children you create yourself, and call `super.destroy()` last.

   To hide the widget when it has nothing to show, set `this.actor.visible = false`.
   Its heading hides with it.
2. Add `MyWidget` to the `WIDGETS` list in `components/widgets/index.js`, where it should
   appear.
3. Add its styles to `stylesheet.css`.
4. Check: `npm run lint`, `npm test`, then try it with `./dev.sh`.
