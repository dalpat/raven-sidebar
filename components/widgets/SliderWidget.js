import St from 'gi://St';
import Clutter from 'gi://Clutter';
import { BaseWidget } from '../BaseWidget.js';
import { SliderBar } from '../SliderBar.js';

// Shared card for volume, microphone and brightness: icon, label, percentage
// and a slider. Subclasses implement refresh() (call _show) and _apply(value).
export class SliderWidget extends BaseWidget {
    constructor(deps, { icon, label }) {
        super(deps);
        this._slider = new SliderBar({ onChange: v => this._onSliderChange(v) });
        this.actor   = this._build(icon, label);
    }

    onSidebarOpen() {
        this.refresh();
    }

    // Read the current level from the system and show it.
    refresh() {}

    destroy() {
        this._slider.destroy();
        super.destroy();
    }

    // --- private ---

    // Write a level (0–1) to the system. Returns false if there is no device.
    _apply(_value) { return false; }

    _show(value) {
        this._slider.setValue(value);
        this._showPercent(value);
    }

    _showPercent(value) {
        this._percLabel.text = `${Math.round(value * 100)}%`;
    }

    _onSliderChange(value) {
        if (this._apply(value)) this._showPercent(value);
    }

    _build(icon, label) {
        const section = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            x_expand:    true,
            style_class: 'raven-slider-section',
        });

        const header = new St.BoxLayout({ style_class: 'raven-slider-header' });
        this._icon = new St.Icon({ icon_name: icon, icon_size: 16 });
        this._percLabel = new St.Label({ text: '—', style_class: 'raven-slider-perc' });
        header.add_child(this._icon);
        header.add_child(new St.Label({
            text:        label,
            x_expand:    true,
            style_class: 'raven-slider-label',
        }));
        header.add_child(this._percLabel);

        section.add_child(header);
        section.add_child(this._slider.actor);
        return section;
    }
}
