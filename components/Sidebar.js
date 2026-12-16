import St from 'gi://St';
import Clutter from 'gi://Clutter';
import Shell from 'gi://Shell';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import { ensureActorVisibleInScrollView } from 'resource:///org/gnome/shell/misc/animationUtils.js';
import { Component } from './Component.js';
import { TabBar, TAB } from './TabBar.js';
import { WidgetsPage } from './WidgetsPage.js';
import { NotificationsPage } from './NotificationsPage.js';

const WIDTH = 380;
const DURATION = 250;

// The sliding panel, with the tab bar and the two pages. API: toggle(), show(), hide().
//
// _root covers the primary monitor while open. It catches clicks and taps
// outside the panel and the Escape key, and clips the panel to this monitor.
// While open the sidebar takes the keyboard (Main.pushModal, as GNOME's own
// menus do): Tab and the arrow keys move between its controls.
export class Sidebar extends Component {
    constructor() {
        super();
        this._open = false;
        this._grab = null;

        this._tabBar = new TabBar({ onSwitch: tab => this._onTabSwitch(tab) });
        this._widgetsPage = new WidgetsPage();
        this._notifsPage = new NotificationsPage();

        this._build();
        // Monitors changed while open: close; show() places it again.
        this._connect(Main.layoutManager, 'monitors-changed', () => this.hide());
        // Keep the focused control in view while moving with the keyboard.
        this._connect(global.stage, 'notify::key-focus', () => this._scrollToFocus());
    }

    toggle() {
        if (this._open) this.hide();
        else this.show();
    }

    show() {
        if (this._open) return;
        this._open = true;

        const monitor = this._getMonitor();
        const panelH = Main.panel.height;
        this._root.set_position(monitor.x, monitor.y);
        this._root.set_size(monitor.width, monitor.height);
        this._shell.set_position(monitor.width, panelH);
        this._shell.set_size(WIDTH, monitor.height - panelH);
        this._root.show();

        this._shell.remove_all_transitions();
        this._shell.ease({
            translation_x: -WIDTH,
            duration: DURATION,
            mode: Clutter.AnimationMode.EASE_OUT_QUAD,
        });

        this._grab = Main.pushModal(this._root, { actionMode: Shell.ActionMode.POPUP });
        this._focusFirst();

        this._widgetsPage.onSidebarOpen();
        this._notifsPage.onVisible();
    }

    hide() {
        if (!this._open) return;
        this._open = false;

        this._releaseKeyboard();
        this._widgetsPage.onSidebarClose();

        this._shell.remove_all_transitions();
        this._shell.ease({
            translation_x: 0,
            duration: DURATION,
            mode: Clutter.AnimationMode.EASE_OUT_QUAD,
            onComplete: () => this._root?.hide(),
        });
    }

    destroy() {
        this._open = false;
        this._releaseKeyboard();
        this._shell.remove_all_transitions();

        this._widgetsPage.destroy();
        this._notifsPage.destroy();
        this._tabBar.destroy();

        Main.layoutManager.removeChrome(this._root);
        global.focus_manager.remove_group(this._shell);
        this._root.destroy();
        this._root = null;
        this._shell = null;

        this._disconnectAll();
    }

    // --- private ---

    _releaseKeyboard() {
        if (!this._grab) return;
        Main.popModal(this._grab);
        this._grab = null;
    }

    // primaryMonitor can be null early in startup or in a nested
    // (devkit) shell where no primary is assigned — fall back safely.
    _getMonitor() {
        return Main.layoutManager.primaryMonitor ||
            Main.layoutManager.monitors[0] ||
            { x: 0, y: 0, width: 1920, height: 1080 };
    }

    _focusFirst() {
        this._shell.navigate_focus(null, St.DirectionType.TAB_FORWARD, false);
    }

    _scrollToFocus() {
        const focus = global.stage.key_focus;
        if (!this._open || !focus) return;
        for (const page of [this._widgetsPage, this._notifsPage]) {
            if (page.actor.visible && page.actor.contains(focus))
                ensureActorVisibleInScrollView(page.actor, focus);
        }
    }

    _build() {
        this._root = new St.Widget({
            reactive:           true,
            visible:            false,
            clip_to_allocation: true,
        });
        this._root.connect('button-press-event', (_a, event) => this._onPointer(event));
        this._root.connect('touch-event', (_a, event) => {
            if (event.type() !== Clutter.EventType.TOUCH_BEGIN) return Clutter.EVENT_PROPAGATE;
            return this._onPointer(event);
        });
        this._root.connect('key-press-event', (_a, event) => this._onKey(event));

        // 'popup-menu-content' gives the shell's themed menu surface; our
        // 'raven-sidebar' rules only change the shape, never the colours.
        this._shell = new St.BoxLayout({
            style_class: 'popup-menu-content raven-sidebar',
            orientation: Clutter.Orientation.VERTICAL,
            reactive:    true,
            width:       WIDTH,
        });
        this._shell.add_child(this._tabBar.actor);
        this._shell.add_child(this._widgetsPage.actor);
        this._shell.add_child(this._notifsPage.actor);
        this._notifsPage.actor.hide(); // start on the Widgets tab
        this._root.add_child(this._shell);
        global.focus_manager.add_group(this._shell);

        Main.layoutManager.addChrome(this._root, {
            affectsStruts:   false,
            trackFullscreen: false,
        });
    }

    // A click or tap outside the panel closes it.
    _onPointer(event) {
        const target = global.stage.get_event_actor(event);
        if (target && this._shell.contains(target)) return Clutter.EVENT_PROPAGATE;
        this.hide();
        return Clutter.EVENT_STOP;
    }

    _onKey(event) {
        const key = event.get_key_symbol();
        if (key === Clutter.KEY_Escape) {
            this.hide();
            return Clutter.EVENT_STOP;
        }
        // Focus was lost (e.g. the focused notification was dismissed):
        // the next Tab or arrow key starts again at the top.
        const moveKeys = [Clutter.KEY_Tab, Clutter.KEY_ISO_Left_Tab, Clutter.KEY_Up,
            Clutter.KEY_Down, Clutter.KEY_Left, Clutter.KEY_Right];
        const focus = global.stage.key_focus;
        if (moveKeys.includes(key) && !(focus && this._shell.contains(focus))) {
            this._focusFirst();
            return Clutter.EVENT_STOP;
        }
        return Clutter.EVENT_PROPAGATE;
    }

    _onTabSwitch(tab) {
        const toWidgets = tab === TAB.WIDGETS;
        this._widgetsPage.actor.visible = toWidgets;
        this._notifsPage.actor.visible = !toWidgets;
        if (!toWidgets) this._notifsPage.onVisible();
    }
}
