import St from 'gi://St';
import Clutter from 'gi://Clutter';
import { Slider } from 'resource:///org/gnome/shell/ui/slider.js';
import { BaseWidget } from '../BaseWidget.js';

// Shared card for volume, microphone and brightness: icon, label, percentage
// and GNOME Shell's own slider (themed, keyboard, scroll and screen reader
// support). Subclasses implement refresh() (call _show) and _apply(value).
export class SliderWidget extends BaseWidget {
    constructor(deps, { icon, label }) {
        super(deps);
        this._slider = new Slider(0);
        this._slider.accessible_name = label;
        // Our own value updates (from _show) must not be written back to the
        // system, so they set this flag while they change the slider.
        this._showing = false;
        this._slider.connect('notify::value', () => {
            if (!this._showing) this._onSliderChange(this._slider.value);
        });
        this.actor = this._build(icon, label);
    }

    onSidebarOpen() {
        this.refresh();
    }

    // Read the current level from the system and show it.
    refresh() {}

    // --- private ---

    // Write a level (0–1) to the system. Returns false if there is no device.
    _apply(_value) { return false; }

    _show(value) {
        this._showing = true;
        this._slider.value = value;
        this._showing = false;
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
        section.add_child(this._slider);
        return section;
    }
}
