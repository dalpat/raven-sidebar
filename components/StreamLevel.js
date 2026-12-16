import { disconnectSafely } from './Component.js';

// Connects one sound stream of GNOME Shell's mixer to a LevelRow: shows the
// stream's volume and mute (also when they change elsewhere) and writes the
// row's value back to the stream. Used for the default speaker and microphone
// and for each app.
// iconFor(level, muted) may return an icon name for the row.
export class StreamLevel {
    constructor(mixer, row, { iconFor } = {}) {
        this._mixer = mixer;
        this._row = row;
        this._iconFor = iconFor ?? null;
        this._stream = null;
        this._ids = [];
    }

    get stream() { return this._stream; }

    // Follow `stream` (or nothing, if null) instead of the current one.
    setStream(stream) {
        if (stream === this._stream) return;
        for (const id of this._ids) disconnectSafely(this._stream, id);
        this._ids = [];
        this._stream = stream;
        if (!stream) return;
        for (const signal of ['notify::volume', 'notify::is-muted'])
            this._ids.push(stream.connect(signal, () => this.update()));
        this.update();
    }

    // A muted stream shows 0, like GNOME's own sliders.
    update() {
        if (!this._stream || !this._row.actor) return; // row already gone (logout)
        const muted = this._stream.is_muted;
        const level = muted ? 0 : Math.min(this._stream.volume / this._mixer.get_vol_max_norm(), 1.0);
        this._row.setLevel(level);
        if (this._iconFor) this._row.setIconName(this._iconFor(level, muted));
    }

    // Write a level (0–1) to the stream. Returns false if there is none.
    // Like GNOME: dragging to 0 mutes, dragging up from 0 unmutes.
    write(value) {
        const stream = this._stream;
        if (!stream) return false;
        const volume = value * this._mixer.get_vol_max_norm();
        if (volume < 1) {
            stream.set_volume(0);
            if (!stream.is_muted) stream.change_is_muted(true);
        } else {
            stream.set_volume(volume);
            if (stream.is_muted) stream.change_is_muted(false);
        }
        stream.push_volume();
        return true;
    }

    destroy() {
        this.setStream(null);
    }
}
