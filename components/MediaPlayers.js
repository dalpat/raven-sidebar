import { MprisSource } from 'resource:///org/gnome/shell/ui/mpris.js';

export function pickPlayer(players, current) {
    const playing = players.filter(player => player.status === 'Playing');
    if (playing.length > 0)
        return playing.includes(current) ? current : playing[0];
    if (players.includes(current))
        return current;
    return players[0] ?? null;
}

export class MediaPlayers {
    constructor(onChange) {
        this._onChange = onChange;
        this._players = new Set();
        this.current = null;

        this._source = new MprisSource();
        this._source.connectObject(
            'player-added', (_source, player) => this._add(player),
            'player-removed', (_source, player) => this._remove(player),
            this);
    }

    destroy() {
        this._source.disconnectObject(this);
        for (const player of this._players)
            player.disconnectObject(this);
        this._players.clear();
        this.current = null;
    }

    _add(player) {
        this._players.add(player);
        player.connectObject('changed', () => this._update(), this);
        this._update();
    }

    _remove(player) {
        player.disconnectObject(this);
        this._players.delete(player);
        this._update();
    }

    _update() {
        this.current = pickPlayer([...this._players], this.current);
        this._onChange();
    }
}
