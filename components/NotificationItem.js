import St from 'gi://St';
import Clutter from 'gi://Clutter';
import Pango from 'gi://Pango';
import { Component } from './Component.js';

// One notification row. Props: { notification }
// It follows changes to the notification (GNOME updates the same object when
// an app replaces a notification, e.g. progress or message counts).
// The dismiss button calls notification.destroy(), which the list hears.
export class NotificationItem extends Component {
    constructor({ notification }) {
        super();
        this._notification = notification;
        this.actor         = this._build();
        for (const prop of ['title', 'body', 'gicon'])
            this._connect(notification, `notify::${prop}`, () => this._sync());
        this._sync();
    }

    // --- private ---

    _sync() {
        const n = this._notification;
        this._title.text = n.title || 'Notification';
        this._body.text = n.body || '';
        this._body.visible = !!n.body;
        if (n.gicon) this._icon.gicon = n.gicon;
        else this._icon.icon_name = 'dialog-information-symbolic';
    }

    _build() {
        const item = new St.BoxLayout({
            x_expand:    true,
            style_class: 'raven-notif-item',
        });

        this._icon = new St.Icon({ icon_size: 20, style_class: 'raven-notif-icon' });
        item.add_child(this._icon);

        const textBox = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            x_expand:    true,
            style_class: 'raven-notif-text-box',
        });
        this._title = new St.Label({ x_expand: true, style_class: 'raven-notif-title' });
        this._body = new St.Label({ x_expand: true, style_class: 'raven-notif-body' });
        this._body.clutter_text.set_line_wrap(true);
        this._body.clutter_text.set_ellipsize(Pango.EllipsizeMode.END);
        textBox.add_child(this._title);
        textBox.add_child(this._body);
        item.add_child(textBox);

        const dismiss = new St.Button({
            style_class: 'raven-dismiss-btn',
            can_focus: true,
            accessible_name: 'Dismiss notification',
            child: new St.Icon({
                icon_name:   'window-close-symbolic',
                icon_size:   14,
                style_class: 'raven-dismiss-icon',
            }),
        });
        dismiss.connect('clicked', () => this._notification.destroy());
        item.add_child(dismiss);

        return item;
    }
}
