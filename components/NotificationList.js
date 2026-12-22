import St from 'gi://St';
import Clutter from 'gi://Clutter';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import { Component } from './Component.js';
import { NotificationItem } from './NotificationItem.js';

export class NotificationList extends Component {
    constructor() {
        super();
        this._items = new Map();
        this._sourceSignalIds = new Map();
        this.actor = this._build();

        this._addCleanup(() => this._removeAll());
        this._connect(Main.messageTray, 'source-added', (_tray, source) => this._watchSource(source));
        this._connect(Main.messageTray, 'source-removed', (_tray, source) => this._unwatchSource(source));
        for (const source of Main.messageTray.getSources())
            this._watchSource(source);
    }

    refresh() {
        for (const source of Main.messageTray.getSources()) {
            for (const notification of source.notifications)
                this._add(notification);
        }
    }

    _watchSource(source) {
        if (this._sourceSignalIds.has(source))
            return;
        this._sourceSignalIds.set(source, [
            source.connect('notification-added', (_source, notification) => this._add(notification)),
            source.connect('notification-removed', (_source, notification) => this._remove(notification)),
        ]);
        for (const notification of source.notifications)
            this._add(notification);
    }

    _unwatchSource(source) {
        for (const id of this._sourceSignalIds.get(source) ?? [])
            source.disconnect(id);
        this._sourceSignalIds.delete(source);
    }

    _add(notification) {
        if (this._items.has(notification))
            return;
        const item = new NotificationItem(notification);
        const destroyId = notification.connect('destroy', () => this._remove(notification));
        this._items.set(notification, { item, destroyId });
        this._list.add_child(item.actor);
        this._updateHeader();
    }

    _remove(notification) {
        const entry = this._items.get(notification);
        if (!entry)
            return;
        notification.disconnect(entry.destroyId);
        entry.item.destroy();
        this._items.delete(notification);
        this._updateHeader();
    }

    _removeAll() {
        for (const notification of [...this._items.keys()])
            this._remove(notification);
        for (const source of [...this._sourceSignalIds.keys()])
            this._unwatchSource(source);
    }

    _clearAll() {
        for (const notification of [...this._items.keys()]) {
            if (!notification.resident)
                notification.destroy();
        }
    }

    _updateHeader() {
        const count = this._items.size;
        this._emptyLabel.visible = count === 0;
        this._clearButton.visible = count > 0;
        this._countLabel.text = count > 0 ? `NOTIFICATIONS  (${count})` : 'NOTIFICATIONS';
    }

    _build() {
        const box = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            x_expand: true,
            style_class: 'raven-notif-list',
        });

        const header = new St.BoxLayout({ style_class: 'raven-notif-list-header' });
        this._countLabel = new St.Label({
            text: 'NOTIFICATIONS',
            x_expand: true,
            style_class: 'raven-notif-count-label',
        });
        this._clearButton = new St.Button({
            label: 'Clear all',
            can_focus: true,
            visible: false,
            style_class: 'raven-clear-btn',
        });
        this._clearButton.connect('clicked', () => this._clearAll());
        header.add_child(this._countLabel);
        header.add_child(this._clearButton);

        this._list = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            x_expand: true,
            style_class: 'raven-notif-items',
        });
        this._emptyLabel = new St.Label({
            text: 'No notifications',
            style_class: 'raven-notif-empty',
        });

        box.add_child(header);
        box.add_child(this._list);
        box.add_child(this._emptyLabel);
        return box;
    }
}
