import St from 'gi://St';
import Clutter from 'gi://Clutter';
import Pango from 'gi://Pango';
import { Slider } from 'resource:///org/gnome/shell/ui/slider.js';
import { Component } from './Component.js';

// One labelled level control: icon, name, percentage and GNOME Shell's own
// slider (themed, keyboard, scroll and screen reader support).
// Props: { iconName?, gicon?, label, onChange(value 0–1) → false if not applied }
// API: setLevel(value), setStatus(text), setIconName(name), setGicon(gicon)
export class LevelRow extends Component {
    constructor({ iconName, gicon, label, onChange }) {
        super();
        this._onChange = onChange ?? (() => {});
        // setLevel() must not report our own updates back through onChange.
        this._updating = false;
        // While onChange runs, the system may report back an in-between state
        // (e.g. "volume set, still muted"). Moving the slider then would undo
        // the user's change, so setLevel() waits until onChange is done.
        this._changing = false;
        this.actor = this._build({ iconName, gicon, label });
    }

    setLevel(value) {
        if (this._changing) return;
        this._updating = true;
        this._slider.value = value;
        this._updating = false;
        this._showPercent(value);
    }

    setStatus(text) {
        this._percLabel.text = text;
    }

    setIconName(name) {
        this._icon.icon_name = name;
    }

    setGicon(gicon) {
        this._icon.gicon = gicon;
    }

    // --- private ---

    _showPercent(value) {
        this._percLabel.text = `${Math.round(value * 100)}%`;
    }

    _build({ iconName, gicon, label }) {
        const box = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            x_expand:    true,
            style_class: 'raven-level-row',
        });

        const header = new St.BoxLayout({ style_class: 'raven-slider-header' });
        this._icon = new St.Icon({ icon_size: 16 });
        if (gicon) this._icon.gicon = gicon;
        else this._icon.icon_name = iconName ?? 'audio-x-generic-symbolic';
        this._nameLabel = new St.Label({
            text:        label,
            x_expand:    true,
            style_class: 'raven-slider-label',
        });
        this._nameLabel.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        this._percLabel = new St.Label({ text: '—', style_class: 'raven-slider-perc' });
        header.add_child(this._icon);
        header.add_child(this._nameLabel);
        header.add_child(this._percLabel);

        this._slider = new Slider(0);
        this._slider.accessible_name = label;
        this._slider.connect('notify::value', () => {
            if (this._updating || this._changing) return;
            this._changing = true;
            let applied;
            try {
                applied = this._onChange(this._slider.value);
            } finally {
                this._changing = false;
            }
            // onChange returns false when there is no device to change.
            if (applied !== false) this._showPercent(this._slider.value);
        });

        box.add_child(header);
        box.add_child(this._slider);
        return box;
    }
}
