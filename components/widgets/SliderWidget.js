import St from 'gi://St';
import Clutter from 'gi://Clutter';
import { BaseWidget } from '../BaseWidget.js';
import { LevelRow } from '../LevelRow.js';

// A card with one LevelRow, for volume, microphone and brightness.
// Subclasses implement refresh() (show the system level on this._row) and
// _apply(value) (write it; return false if there is no device).
export class SliderWidget extends BaseWidget {
    constructor(deps, { icon, label }) {
        super(deps);
        this._row = new LevelRow({
            iconName: icon,
            label,
            onChange: value => this._apply(value),
        });
        this.actor = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            x_expand:    true,
            style_class: 'raven-slider-section',
        });
        this.actor.add_child(this._row.actor);
    }

    onSidebarOpen() {
        this.refresh();
    }

    // Read the current level from the system and show it.
    refresh() {}

    // --- private ---

    _apply(_value) { return false; }
}
