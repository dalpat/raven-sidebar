import Gvc from 'gi://Gvc';
import { disconnectSafely } from '../Component.js';
import { SliderWidget } from './SliderWidget.js';

// Slider for one audio stream of GNOME Shell's mixer. It follows the default
// stream, and that stream's volume and mute, so changes made elsewhere (keys,
// Quick Settings, other apps) show up here too.
class AudioWidget extends SliderWidget {
    constructor(deps, { icon, label, changedSignal }) {
        super(deps, { icon, label });
        this._mixer = deps.mixer;
        this._stream = null;
        this._streamIds = [];
        this._connect(this._mixer, 'state-changed', () => this.refresh());
        this._connect(this._mixer, changedSignal,   () => this.refresh());
        this.refresh();
    }

    refresh() {
        const ready = this._mixer.get_state() === Gvc.MixerControlState.READY;
        const stream = ready ? this._getStream() : null;
        this._watchStream(stream);
        if (!stream) return;
        const level = Math.min(stream.volume / this._mixer.get_vol_max_norm(), 1.0);
        this._show(level);
        this._updateIcon(level, stream.is_muted);
    }

    destroy() {
        this._watchStream(null);
        super.destroy();
    }

    // --- private ---

    _getStream() { return null; }

    // Listen to volume and mute of `stream` only, dropping the old stream.
    _watchStream(stream) {
        if (stream === this._stream) return;
        for (const id of this._streamIds) disconnectSafely(this._stream, id);
        this._streamIds = [];
        this._stream = stream;
        if (!stream) return;
        for (const signal of ['notify::volume', 'notify::is-muted'])
            this._streamIds.push(stream.connect(signal, () => this.refresh()));
    }

    _updateIcon(_level, _muted) {}

    _apply(value) {
        const stream = this._getStream();
        if (!stream) return false;
        stream.volume = value * this._mixer.get_vol_max_norm();
        stream.push_volume(); // notify::volume then calls refresh() for the icon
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
