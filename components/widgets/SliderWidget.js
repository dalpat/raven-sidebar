import St from 'gi://St';
import Clutter from 'gi://Clutter';
import { BaseWidget } from '../BaseWidget.js';
import { LevelRow } from '../LevelRow.js';

export class SliderWidget extends BaseWidget {
    constructor({ icon, label }) {
        super();
        this._row = new LevelRow({
            iconName: icon,
            label,
            onChange: value => this._apply(value),
        });
        this.actor = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            x_expand: true,
            style_class: 'raven-card',
        });
        this.actor.add_child(this._row.actor);
    }

    onSidebarOpen() {
        this.refresh();
    }

    refresh() {}

    _apply(_value) {
        return false;
    }
}
