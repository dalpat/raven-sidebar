import St from 'gi://St';
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GObject from 'gi://GObject';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import { Component } from './Component.js';

const SCHEMA = 'org.gnome.desktop.notifications';

// "Do Not Disturb" row with GNOME Shell's own switch. It is bound to GNOME's
// setting (Do Not Disturb = banners off), so it stays in sync with the switch
// in the clock menu both ways, with no signal code of our own.
export class DndSwitch extends Component {
    constructor() {
        super();
        this._settings = new Gio.Settings({ schema_id: SCHEMA });
        this.actor = this._build();
        const button = this.actor;
        this._settings.bind('show-banners', button, 'checked',
            Gio.SettingsBindFlags.INVERT_BOOLEAN);
        this._addCleanup(() => Gio.Settings.unbind(button, 'checked'));
    }

    // --- private ---

    _build() {
        const toggle = new PopupMenu.Switch(false);
        // Only the row takes clicks; the switch just shows the state.
        toggle.reactive = false;
        const row = new St.BoxLayout({ x_expand: true });
        row.add_child(new St.Label({
            text:        'Do Not Disturb',
            x_expand:    true,
            y_align:     Clutter.ActorAlign.CENTER,
            style_class: 'raven-dnd-label',
        }));
        row.add_child(toggle);

        const button = new St.Button({
            style_class:     'raven-dnd-row',
            toggle_mode:     true,
            can_focus:       true,
            x_expand:        true,
            accessible_name: 'Do Not Disturb',
            child:           row,
        });
        button.bind_property('checked', toggle, 'state', GObject.BindingFlags.SYNC_CREATE);
        return button;
    }
}
