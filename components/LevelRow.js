import St from 'gi://St';
import Clutter from 'gi://Clutter';
import Pango from 'gi://Pango';
import { Slider } from 'resource:///org/gnome/shell/ui/slider.js';
import { Component } from './Component.js';

export class LevelRow extends Component {
    constructor({ iconName, gicon, label, onChange }) {
        super();
        this._onChange = onChange;
        this._changing = false;
        this.actor = this._build({ iconName, gicon, label });
    }

    setLevel(value) {
        // The system reports in-between states while onChange runs; showing them would undo the drag.
        if (this._changing)
            return;
        this._slider.block_signal_handler(this._sliderChangedId);
        this._slider.value = value;
        this._slider.unblock_signal_handler(this._sliderChangedId);
        this._showPercent(value);
    }

    setStatus(text) {
        this._percentLabel.text = text;
    }

    setIconName(name) {
        this._icon.icon_name = name;
    }

    _showPercent(value) {
        this._percentLabel.text = `${Math.round(value * 100)}%`;
    }

    _onSliderChanged() {
        if (this._changing)
            return;
        this._changing = true;
        let applied;
        try {
            applied = this._onChange(this._slider.value);
        } finally {
            this._changing = false;
        }
        if (applied)
            this._showPercent(this._slider.value);
    }

    _build({ iconName, gicon, label }) {
        const box = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            x_expand: true,
            style_class: 'raven-level-row',
        });

        this._icon = new St.Icon({ icon_size: 16 });
        if (gicon)
            this._icon.gicon = gicon;
        else
            this._icon.icon_name = iconName;
        this._nameLabel = new St.Label({
            text: label,
            x_expand: true,
            style_class: 'raven-slider-label',
        });
        this._nameLabel.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        this._percentLabel = new St.Label({ text: '—', style_class: 'raven-slider-perc' });

        const header = new St.BoxLayout({ style_class: 'raven-slider-header' });
        header.add_child(this._icon);
        header.add_child(this._nameLabel);
        header.add_child(this._percentLabel);

        this._slider = new Slider(0);
        this._slider.accessible_name = label;
        this._sliderChangedId = this._slider.connect('notify::value', () => this._onSliderChanged());

        box.add_child(header);
        box.add_child(this._slider);
        return box;
    }
}
