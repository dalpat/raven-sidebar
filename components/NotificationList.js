import St from 'gi://St';
import Clutter from 'gi://Clutter';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import { Component, disconnectSafely } from './Component.js';
import { NotificationItem } from './NotificationItem.js';

// Live notification list. Connects to MessageTray signals and manages NotificationItem
// instances. Call refresh() to pick up any notifications that arrived while hidden.
export class NotificationList extends Component {
    constructor() {
        super();
        this._entries         = []; // [{ notification, item: NotificationItem, signalIds: [] }]
        this._sourceSignalIds = new Map(); // source → [signalId]
        this.actor            = this._build();
        this._addCleanup(() => this._removeAll());
        this._connectTray();
    }

    // Re-scan all existing tray sources. Safe to call multiple times (deduped internally).
    refresh() {
        for (const source of Main.messageTray.getSources())
            for (const notif of source.notifications)
                this._add(notif);
    }

    // --- private ---

    // Disconnect per-source and per-notification signals and drop all rows.
    _removeAll() {
        for (const [source, ids] of this._sourceSignalIds)
            for (const id of ids) disconnectSafely(source, id);
        this._sourceSignalIds.clear();

        for (const entry of this._entries) {
            for (const id of entry.signalIds)
                disconnectSafely(entry.notification, id);
            entry.item.destroy();
        }
        this._entries = [];
    }

    _build() {
        const box = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            x_expand:    true,
            style_class: 'raven-notif-list',
        });

        // Header row
        const headerBox = new St.BoxLayout({ style_class: 'raven-notif-list-header' });
        this._countLabel = new St.Label({
            text:        'NOTIFICATIONS',
            x_expand:    true,
            style_class: 'raven-notif-count-label',
        });
        headerBox.add_child(this._countLabel);

        this._clearBtn = new St.Button({
            label:       'Clear all',
            can_focus:   true,
            style_class: 'raven-clear-btn',
            visible:     false,
        });
        this._clearBtn.connect('clicked', () => this._clearAll());
        headerBox.add_child(this._clearBtn);
        box.add_child(headerBox);

        // Item list
        this._list = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            x_expand:    true,
            style_class: 'raven-notif-items',
        });
        box.add_child(this._list);

        // Empty state
        this._emptyLabel = new St.Label({
            text:        'No notifications',
            style_class: 'raven-notif-empty',
        });
        box.add_child(this._emptyLabel);

        return box;
    }

    _connectTray() {
        // _connect() disconnects these on clean-up
        this._connect(Main.messageTray, 'source-added',
            (_tray, source) => this._listenToSource(source));
        this._connect(Main.messageTray, 'source-removed',
            (_tray, source) => this._unlistenSource(source));

        for (const source of Main.messageTray.getSources())
            this._listenToSource(source);
    }

    _listenToSource(source) {
        if (this._sourceSignalIds.has(source)) return;
        const ids = [
            source.connect('notification-added',   this._guard((_s, n) => this._add(n))),
            source.connect('notification-removed', this._guard((_s, n) => this._remove(n))),
        ];
        for (const n of source.notifications) this._add(n);
        this._sourceSignalIds.set(source, ids);
    }

    _unlistenSource(source) {
        const ids = this._sourceSignalIds.get(source);
        if (!ids) return;
        for (const id of ids) disconnectSafely(source, id);
        this._sourceSignalIds.delete(source);
    }

    _add(notification) {
        if (this._entries.find(e => e.notification === notification)) return;
        const item      = new NotificationItem({ notification });
        const signalIds = [
            notification.connect('destroy', this._guard(() => this._remove(notification))),
        ];
        this._entries.push({ notification, item, signalIds });
        this._list.add_child(item.actor);
        this._updateUI();
    }

    _remove(notification) {
        const idx = this._entries.findIndex(e => e.notification === notification);
        if (idx < 0) return;
        const entry = this._entries[idx];
        for (const id of entry.signalIds)
            disconnectSafely(notification, id);
        this._list.remove_child(entry.item.actor);
        entry.item.destroy();
        this._entries.splice(idx, 1);
        this._updateUI();
    }

    // Like GNOME's own "Clear": resident notifications (ones an app asks to keep) stay.
    _clearAll() {
        for (const { notification } of [...this._entries]) {
            if (notification.resident) continue;
            try { notification.destroy(); } catch (_) { this._remove(notification); }
        }
    }

    _updateUI() {
        const count              = this._entries.length;
        this._emptyLabel.visible = count === 0;
        this._clearBtn.visible   = count > 0;
        this._countLabel.text    = count > 0 ? `NOTIFICATIONS  (${count})` : 'NOTIFICATIONS';
    }
}
