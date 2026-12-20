import Gvc from 'gi://Gvc';
import { SliderWidget } from './SliderWidget.js';
import { StreamLevel } from '../StreamLevel.js';

class DefaultStreamWidget extends SliderWidget {
    constructor(deps, { icon, label, defaultChangedSignal, iconFor }) {
        super({ icon, label });
        this._mixer = deps.mixer;
        this._level = new StreamLevel(this._mixer, this._row, { iconFor });
        this._addCleanup(() => this._level.destroy());
        this._connect(this._mixer, 'state-changed', () => this.refresh());
        this._connect(this._mixer, defaultChangedSignal, () => this.refresh());
        this.refresh();
    }

    refresh() {
        const ready = this._mixer.get_state() === Gvc.MixerControlState.READY;
        this._level.setStream(ready ? this._defaultStream() : null);
        this._level.update();
    }

    _apply(value) {
        return this._level.write(value);
    }
}

function volumeIcon(level, muted) {
    if (muted || level <= 0)
        return 'audio-volume-muted-symbolic';
    if (level < 0.33)
        return 'audio-volume-low-symbolic';
    if (level < 0.66)
        return 'audio-volume-medium-symbolic';
    return 'audio-volume-high-symbolic';
}

export class VolumeWidget extends DefaultStreamWidget {
    static section = 'Audio & Display';

    constructor(deps) {
        super(deps, {
            icon: 'audio-volume-medium-symbolic',
            label: 'Volume',
            defaultChangedSignal: 'default-sink-changed',
            iconFor: volumeIcon,
        });
    }

    _defaultStream() {
        return this._mixer.get_default_sink();
    }
}

export class MicWidget extends DefaultStreamWidget {
    constructor(deps) {
        super(deps, {
            icon: 'audio-input-microphone-symbolic',
            label: 'Microphone',
            defaultChangedSignal: 'default-source-changed',
        });
    }

    _defaultStream() {
        return this._mixer.get_default_source();
    }
}
