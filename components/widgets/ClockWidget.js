import St from 'gi://St';
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import { BaseWidget } from '../BaseWidget.js';

export class ClockWidget extends BaseWidget {
    constructor() {
        super();
        this._timerId = 0;
        this.actor = this._build();
        this._addCleanup(() => this.onSidebarClose());
        this._tick();
    }

    onSidebarOpen() {
        this._tick();
        if (!this._timerId)
            this._scheduleNextMinute();
    }

    onSidebarClose() {
        if (this._timerId)
            GLib.source_remove(this._timerId);
        this._timerId = 0;
    }

    _scheduleNextMinute() {
        const secondsLeft = 60 - GLib.DateTime.new_now_local().get_second();
        this._timerId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, secondsLeft, () => {
            this._tick();
            this._scheduleNextMinute();
            return GLib.SOURCE_REMOVE;
        });
    }

    _tick() {
        const now = GLib.DateTime.new_now_local();
        const hour = now.get_hour();
        const minute = String(now.get_minute()).padStart(2, '0');
        this._dayLabel.text = now.format('%A');
        this._dateLabel.text = `${now.format('%B')} ${now.get_day_of_month()}`;
        this._timeLabel.text = `${hour % 12 || 12}:${minute} ${hour >= 12 ? 'PM' : 'AM'}`;
    }

    _build() {
        const box = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            x_expand: true,
            style_class: 'raven-clock-box',
        });
        this._dayLabel = new St.Label({ style_class: 'raven-clock-day' });
        this._dateLabel = new St.Label({ style_class: 'raven-clock-date' });
        this._timeLabel = new St.Label({ style_class: 'raven-clock-time' });
        box.add_child(this._dayLabel);
        box.add_child(this._dateLabel);
        box.add_child(this._timeLabel);
        return box;
    }
}
