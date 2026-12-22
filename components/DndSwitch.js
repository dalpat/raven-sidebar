import St from 'gi://St';
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GObject from 'gi://GObject';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import { Component } from './Component.js';

export class DndSwitch extends Component {
    constructor() {
        super();
        this._settings = new Gio.Settings({ schema_id: 'org.gnome.desktop.notifications' });
        this.actor = this._build();
        const button = this.actor;
        this._settings.bind('show-banners', button, 'checked',
            Gio.SettingsBindFlags.INVERT_BOOLEAN);
        this._addCleanup(() => Gio.Settings.unbind(button, 'checked'));
    }

    _build() {
        const toggle = new PopupMenu.Switch(false);
        // A reactive switch would flip itself on the same click and drift from the setting.
        toggle.reactive = false;
        const row = new St.BoxLayout({ x_expand: true });
        row.add_child(new St.Label({
            text: 'Do Not Disturb',
            x_expand: true,
            y_align: Clutter.ActorAlign.CENTER,
            style_class: 'raven-dnd-label',
        }));
        row.add_child(toggle);

        const button = new St.Button({
            style_class: 'raven-dnd-row',
            toggle_mode: true,
            can_focus: true,
            x_expand: true,
            accessible_name: 'Do Not Disturb',
            child: row,
        });
        button.bind_property('checked', toggle, 'state', GObject.BindingFlags.SYNC_CREATE);
        return button;
    }
}
