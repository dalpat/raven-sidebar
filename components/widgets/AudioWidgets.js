import Gvc from 'gi://Gvc';
import { SliderWidget } from './SliderWidget.js';

// Slider for one audio stream of GNOME Shell's mixer.
class AudioWidget extends SliderWidget {
    constructor(deps, { icon, label, changedSignal }) {
        super(deps, { icon, label });
        this._mixer = deps.mixer;
        this._connect(this._mixer, 'state-changed', () => this.refresh());
        this._connect(this._mixer, changedSignal,   () => this.refresh());
        this.refresh();
    }

    refresh() {
        if (this._mixer.get_state() !== Gvc.MixerControlState.READY) return;
        const stream = this._getStream();
        if (!stream) return;
        const level = Math.min(stream.volume / this._mixer.get_vol_max_norm(), 1.0);
        this._show(level);
        this._updateIcon(level, stream.is_muted);
    }

    // --- private ---

    _getStream() { return null; }

    _updateIcon(_level, _muted) {}

    _apply(value) {
        const stream = this._getStream();
        if (!stream) return false;
        stream.volume = value * this._mixer.get_vol_max_norm();
        stream.push_volume();
        this._updateIcon(value, false);
        return true;
    }
}

export class VolumeWidget extends AudioWidget {
    static get section() { return 'Audio & Display'; }

    constructor(deps) {
        super(deps, {
            icon:          'audio-volume-medium-symbolic',
            label:         'Volume',
            changedSignal: 'default-sink-changed',
        });
    }

    _getStream() { return this._mixer.get_default_sink(); }

    _updateIcon(level, muted) {
        let name;
        if (muted || level <= 0) name = 'audio-volume-muted-symbolic';
        else if (level < 0.33)   name = 'audio-volume-low-symbolic';
        else if (level < 0.66)   name = 'audio-volume-medium-symbolic';
        else                     name = 'audio-volume-high-symbolic';
        this._icon.icon_name = name;
    }
}

export class MicWidget extends AudioWidget {
    constructor(deps) {
        super(deps, {
            icon:          'audio-input-microphone-symbolic',
            label:         'Microphone',
            changedSignal: 'default-source-changed',
        });
    }

    _getStream() { return this._mixer.get_default_source(); }
}
