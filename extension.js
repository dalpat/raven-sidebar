import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import St from 'gi://St';
import Gio from 'gi://Gio';
import Clutter from 'gi://Clutter';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import { Sidebar } from './components/Sidebar.js';

export default class RavenSidebarExtension extends Extension {
    enable() {
        this._sidebar = new Sidebar();
        this._buildButton();
        this._registerKeybinding();
    }

    disable() {
        Main.wm.removeKeybinding('toggle-raven');

        if (this._buttonSignalId) {
            this._button.disconnect(this._buttonSignalId);
            this._buttonSignalId = null;
        }
        if (this._button) {
            this._button.destroy();
            this._button = null;
        }
        if (this._sidebar) {
            this._sidebar.destroy();
            this._sidebar = null;
        }
    }

    _buildButton() {
        this._button = new PanelMenu.Button(0.0, this.metadata.name, true);
        this._button.add_child(new St.Icon({
            gicon:       Gio.icon_new_for_string(`${this.path}/icons/raven-sidebar-symbolic.svg`),
            style_class: 'system-status-icon',
        }));
        // Mouse click, touch tap, or Enter / Space when the button has focus.
        this._buttonSignalId = this._button.connect('event', (_b, event) => {
            const type = event.type();
            const key = type === Clutter.EventType.KEY_PRESS ? event.get_key_symbol() : null;
            const activate = type === Clutter.EventType.BUTTON_PRESS ||
                type === Clutter.EventType.TOUCH_BEGIN ||
                [Clutter.KEY_Return, Clutter.KEY_KP_Enter, Clutter.KEY_space].includes(key);
            if (!activate) return Clutter.EVENT_PROPAGATE;
            this._sidebar.toggle();
            return Clutter.EVENT_STOP;
        });
        Main.panel.addToStatusArea(this.uuid, this._button, 0, 'right');
    }

    _registerKeybinding() {
        Main.wm.addKeybinding(
            'toggle-raven',
            this.getSettings(),
            Meta.KeyBindingFlags.NONE,
            // POPUP: the shortcut also closes the sidebar while it holds the keyboard.
            Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW | Shell.ActionMode.POPUP,
            () => this._sidebar.toggle(),
        );
    }
}
