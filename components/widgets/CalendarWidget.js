import St from 'gi://St';
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import { BaseWidget } from '../BaseWidget.js';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export class CalendarWidget extends BaseWidget {
    static get section() { return 'Calendar'; }

    constructor(deps) {
        super(deps);
        this._calDate = GLib.DateTime.new_now_local();
        this._today = this._calDate;
        this.actor = this._build();
    }

    // Redraw when the day has changed since the last draw. Follow "today" into
    // a new month, unless the user paged to another month.
    onSidebarOpen() {
        const now = GLib.DateTime.new_now_local();
        if (now.format('%F') === this._today.format('%F')) return;
        if (this._calDate.format('%Y-%m') === this._today.format('%Y-%m'))
            this._calDate = now;
        this._today = now;
        this._render();
    }

    _build() {
        const section = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            x_expand: true,
            style_class: 'raven-calendar-section',
        });

        this._grid = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            x_expand: true,
            style_class: 'raven-calendar',
        });
        this._render();
        section.add_child(this._grid);
        return section;
    }

    _render() {
        this._grid.destroy_all_children();

        const year = this._calDate.get_year();
        const month = this._calDate.get_month();
        const today = this._today;

        const header = new St.BoxLayout({
            x_expand: true,
            style_class: 'raven-cal-header-row',
        });

        const prev = this._navButton('‹', 'Previous month', -1);

        const monthLabel = new St.Label({
            text: `${this._calDate.format('%B')} ${year}`,
            x_expand: true,
            style_class: 'raven-cal-month-label',
        });

        const next = this._navButton('›', 'Next month', 1);

        header.add_child(prev);
        header.add_child(monthLabel);
        header.add_child(next);
        this._grid.add_child(header);

        const headRow = new St.BoxLayout({ x_expand: true });
        for (const [i, d] of WEEKDAYS.entries()) {
            const isWeekend = i === 0 || i === 6;
            headRow.add_child(
                new St.Label({
                    text: d,
                    x_expand: true,
                    style_class: `raven-cal-weekday-label${isWeekend ? ' raven-cal-weekday-weekend' : ''}`,
                }),
            );
        }
        this._grid.add_child(headRow);

        const startOffset = new Date(year, month - 1, 1).getDay();
        const daysInMonth = new Date(year, month, 0).getDate();

        // Days are plain text: clicking a day does nothing, so it takes no focus.
        const cell = (text, styleClass) => new St.Bin({
            x_expand: true,
            style_class: styleClass,
            child: new St.Label({
                text,
                x_align: Clutter.ActorAlign.CENTER,
                y_align: Clutter.ActorAlign.CENTER,
            }),
        });
        const makeBlank = () => cell('', 'raven-cal-day');

        let col = startOffset;
        let row = new St.BoxLayout({ x_expand: true });

        for (let i = 0; i < startOffset; i++) row.add_child(makeBlank());

        for (let day = 1; day <= daysInMonth; day++) {
            const dayOfWeek = (startOffset + day - 1) % 7;
            const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
            const isToday =
                year === today.get_year() &&
                month === today.get_month() &&
                day === today.get_day_of_month();

            let cls = 'raven-cal-day';
            if (isToday) cls += ' raven-cal-today';
            else if (isWeekend) cls += ' raven-cal-weekend';

            row.add_child(cell(String(day), cls));

            if (++col === 7) {
                this._grid.add_child(row);
                row = new St.BoxLayout({ x_expand: true });
                col = 0;
            }
        }

        if (col > 0) {
            while (col < 7) {
                row.add_child(makeBlank());
                col++;
            }
            this._grid.add_child(row);
        }
    }

    // ‹ or › button. After the month redraws, the new button keeps the focus.
    _navButton(label, accessibleName, months) {
        const button = new St.Button({
            label,
            can_focus: true,
            accessible_name: accessibleName,
            style_class: 'raven-cal-nav',
        });
        button.connect('clicked', () => {
            const hadFocus = button.has_key_focus();
            this._calDate = this._calDate.add_months(months);
            this._render();
            if (hadFocus) (months < 0 ? this._prevButton : this._nextButton).grab_key_focus();
        });
        if (months < 0) this._prevButton = button;
        else this._nextButton = button;
        return button;
    }
}
