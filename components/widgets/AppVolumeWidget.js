import St from 'gi://St';
import Clutter from 'gi://Clutter';
import Gvc from 'gi://Gvc';
import { BaseWidget } from '../BaseWidget.js';
import { LevelRow } from '../LevelRow.js';
import { StreamLevel } from '../StreamLevel.js';

export class AppVolumeWidget extends BaseWidget {
    constructor(deps) {
        super();
        this._mixer = deps.mixer;
        this._rows = new Map();

        this.actor = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            x_expand: true,
            visible: false,
            style_class: 'raven-card',
        });

        this._addCleanup(() => this._removeAll());
        this._connect(this._mixer, 'state-changed', () => this._addAll());
        this._connect(this._mixer, 'stream-added', (_mixer, id) => this._add(id));
        this._connect(this._mixer, 'stream-removed', (_mixer, id) => this._remove(id));
        this._addAll();
    }

    _addAll() {
        if (this._mixer.get_state() !== Gvc.MixerControlState.READY)
            return;
        for (const stream of this._mixer.get_sink_inputs())
            this._add(stream.id);
    }

    _add(id) {
        if (this._rows.has(id))
            return;
        const stream = this._mixer.lookup_stream_id(id);
        if (!(stream instanceof Gvc.MixerSinkInput) || stream.is_event_stream)
            return;

        const row = new LevelRow({
            gicon: stream.get_gicon(),
            iconName: 'audio-x-generic-symbolic',
            label: stream.name || stream.description || '',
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
        if (!entry)
            return;
        entry.level.destroy();
        entry.row.destroy();
        this._rows.delete(id);
        this.actor.visible = this._rows.size > 0;
    }

    _removeAll() {
        for (const id of [...this._rows.keys()])
            this._remove(id);
    }
}
