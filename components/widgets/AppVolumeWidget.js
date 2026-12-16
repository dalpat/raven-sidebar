import St from 'gi://St';
import Clutter from 'gi://Clutter';
import Gvc from 'gi://Gvc';
import { BaseWidget } from '../BaseWidget.js';
import { LevelRow } from '../LevelRow.js';
import { StreamLevel } from '../StreamLevel.js';

// One volume row per app that is playing sound (PulseAudio/PipeWire "sink
// inputs"). Rows come and go with the apps; the card hides when there are none.
// Event sounds (notification beeps) are left out.
export class AppVolumeWidget extends BaseWidget {
    constructor(deps) {
        super(deps);
        this._mixer = deps.mixer;
        this._rows = new Map(); // stream id → { row: LevelRow, level: StreamLevel }

        this.actor = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            x_expand:    true,
            visible:     false,
            style_class: 'raven-slider-section',
        });

        this._addCleanup(() => this._removeAll());
        this._connect(this._mixer, 'state-changed',  () => this._sync());
        this._connect(this._mixer, 'stream-added',   (_m, id) => this._add(id));
        this._connect(this._mixer, 'stream-removed', (_m, id) => this._remove(id));
        this._sync();
    }

    // --- private ---

    _removeAll() {
        for (const { row, level } of this._rows.values()) {
            level.destroy();
            row.destroy();
        }
        this._rows.clear();
    }

    // Add rows for every app stream we do not show yet (after start or reconnect).
    _sync() {
        if (this._mixer.get_state() !== Gvc.MixerControlState.READY) return;
        for (const stream of this._mixer.get_sink_inputs())
            this._add(stream.id);
    }

    _add(id) {
        if (this._rows.has(id)) return;
        const stream = this._mixer.lookup_stream_id(id);
        if (!(stream instanceof Gvc.MixerSinkInput) || stream.is_event_stream) return;

        const row = new LevelRow({
            gicon:    stream.get_gicon(),
            iconName: stream.icon_name || 'audio-x-generic-symbolic',
            label:    stream.name || stream.description || 'App',
            onChange: value => level.write(value),
        });
        const level = new StreamLevel(this._mixer, row);
        level.setStream(stream);

        this._rows.set(id, { row, level });
        this.actor.add_child(row.actor);
        this.actor.visible = true;
    }

    _remove(id) {
        const entry = this._rows.get(id);
        if (!entry) return;
        entry.level.destroy();
        entry.row.destroy();
        this._rows.delete(id);
        this.actor.visible = this._rows.size > 0;
    }
}
