import Gvc from 'gi://Gvc';
import { SliderWidget } from './SliderWidget.js';
import { StreamLevel } from '../StreamLevel.js';

// Slider for the default speaker or microphone of GNOME Shell's mixer. It
// follows the default device, and its volume and mute, so changes made
// elsewhere (keys, Quick Settings, other apps) show up here too.
class DefaultStreamWidget extends SliderWidget {
    constructor(deps, { icon, label, changedSignal, iconFor }) {
        super(deps, { icon, label });
        this._mixer = deps.mixer;
        this._level = new StreamLevel(this._mixer, this._row, { iconFor });
        this._connect(this._mixer, 'state-changed', () => this.refresh());
        this._connect(this._mixer, changedSignal,   () => this.refresh());
        this.refresh();
    }

    refresh() {
        const ready = this._mixer.get_state() === Gvc.MixerControlState.READY;
        this._level.setStream(ready ? this._getStream() : null);
        this._level.update();
    }

    destroy() {
        this._level.destroy();
        super.destroy();
    }

    // --- private ---

    _getStream() { return null; }

    _apply(value) { return this._level.write(value); }
}

function volumeIcon(level, muted) {
    if (muted || level <= 0) return 'audio-volume-muted-symbolic';
    if (level < 0.33) return 'audio-volume-low-symbolic';
    if (level < 0.66) return 'audio-volume-medium-symbolic';
    return 'audio-volume-high-symbolic';
}

export class VolumeWidget extends DefaultStreamWidget {
    static get section() { return 'Audio & Display'; }

    constructor(deps) {
        super(deps, {
            icon:          'audio-volume-medium-symbolic',
            label:         'Volume',
            changedSignal: 'default-sink-changed',
            iconFor:       volumeIcon,
        });
    }

    _getStream() { return this._mixer.get_default_sink(); }
}

export class MicWidget extends DefaultStreamWidget {
    constructor(deps) {
        super(deps, {
            icon:          'audio-input-microphone-symbolic',
            label:         'Microphone',
            changedSignal: 'default-source-changed',
        });
    }

    _getStream() { return this._mixer.get_default_source(); }
}
