export class StreamLevel {
    constructor(mixer, row, { iconFor } = {}) {
        this._mixer = mixer;
        this._row = row;
        this._iconFor = iconFor;
        this._stream = null;
        this._streamSignalIds = [];
    }

    setStream(stream) {
        if (stream === this._stream)
            return;
        for (const id of this._streamSignalIds)
            this._stream.disconnect(id);
        this._streamSignalIds = [];
        this._stream = stream;
        if (!stream)
            return;
        this._streamSignalIds = [
            stream.connect('notify::volume', () => this.update()),
            stream.connect('notify::is-muted', () => this.update()),
        ];
        this.update();
    }

    update() {
        if (!this._stream)
            return;
        const muted = this._stream.is_muted;
        const level = muted ? 0 : Math.min(this._stream.volume / this._mixer.get_vol_max_norm(), 1);
        this._row.setLevel(level);
        if (this._iconFor)
            this._row.setIconName(this._iconFor(level, muted));
    }

    write(value) {
        const stream = this._stream;
        if (!stream)
            return false;
        const volume = value * this._mixer.get_vol_max_norm();
        if (volume < 1) {
            stream.set_volume(0);
            if (!stream.is_muted)
                stream.change_is_muted(true);
        } else {
            stream.set_volume(volume);
            if (stream.is_muted)
                stream.change_is_muted(false);
        }
        stream.push_volume();
        return true;
    }

    destroy() {
        this.setStream(null);
    }
}
