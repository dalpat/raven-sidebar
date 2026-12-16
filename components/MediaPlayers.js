import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

// Watches music and video players on the session bus (the MPRIS standard) and
// exposes the one to show. Fully asynchronous: it never blocks the shell, and
// it does no polling. It has no UI; MediaWidget draws it.

const PREFIX = 'org.mpris.MediaPlayer2.';
const PATH = '/org/mpris/MediaPlayer2';
const PLAYER = 'org.mpris.MediaPlayer2.Player';
const RESCAN_DELAY_MS = 250; // players often appear and change in bursts
const STATUS_TIMEOUT_MS = 2000; // a frozen player must not hold up the rest

// Which player to show, from [{ name, status }] and the one shown now:
// a playing one (the current one first), else the current one if it is
// still there, else the first one. Returns a bus name or null.
export function pickPlayer(players, current = null) {
    const has = name => players.some(p => p.name === name);
    const playing = players.filter(p => p.status === 'Playing');
    if (playing.length) return playing.some(p => p.name === current) ? current : playing[0].name;
    if (current && has(current)) return current;
    return players[0]?.name ?? null;
}

export class MediaPlayers {
    constructor() {
        this._listeners = new Set();
        this._name = null;      // bus name of the shown player
        this._player = null;    // its Gio.DBusProxy
        this._playerId = 0;
        this._bus = null;       // proxy for org.freedesktop.DBus
        this._busId = 0;
        this._rescanId = 0;
        this._rescanSerial = 0; // only the newest rescan may choose
        this._destroyed = false;

        // Any player that starts or stops playing may change which one to
        // show, so listen to play state changes of all players (one cheap
        // D-Bus match, no polling).
        this._statusSub = Gio.DBus.session.signal_subscribe(
            null, 'org.freedesktop.DBus.Properties', 'PropertiesChanged', PATH, PLAYER,
            Gio.DBusSignalFlags.NONE,
            (_conn, _sender, _path, _iface, _signal, params) => {
                const [, changed] = params.deepUnpack();
                if ('PlaybackStatus' in changed) this._scheduleRescan();
            });

        Gio.DBusProxy.new_for_bus(
            Gio.BusType.SESSION, Gio.DBusProxyFlags.DO_NOT_LOAD_PROPERTIES, null,
            'org.freedesktop.DBus', '/org/freedesktop/DBus', 'org.freedesktop.DBus', null,
            (_src, res) => {
                if (this._destroyed) return;
                try {
                    this._bus = Gio.DBusProxy.new_for_bus_finish(res);
                } catch (e) {
                    console.error('[Raven] MediaPlayers: session bus:', e);
                    return;
                }
                this._busId = this._bus.connect('g-signal', (_p, _sender, signal, params) => {
                    if (signal !== 'NameOwnerChanged') return;
                    const [name] = params.deepUnpack();
                    if (name.startsWith(PREFIX)) this._scheduleRescan();
                });
                this._rescan();
            });
    }

    // Call cb() whenever the shown player or its state changes.
    // Returns a function that unsubscribes.
    onChange(cb) {
        this._listeners.add(cb);
        return () => this._listeners.delete(cb);
    }

    // The shown player, or null: { title, artist, artUrl, playing, canGoNext, canGoPrevious }
    get current() {
        if (!this._player) return null;
        const prop = key => this._player.get_cached_property(key)?.deepUnpack();
        const meta = prop('Metadata') ?? {};
        const text = key => {
            const v = meta[key]?.deepUnpack();
            return Array.isArray(v) ? v.join(', ') : (v ?? '');
        };
        return {
            title:         text('xesam:title'),
            artist:        text('xesam:artist'),
            artUrl:        text('mpris:artUrl'),
            playing:       prop('PlaybackStatus') === 'Playing',
            canGoNext:     prop('CanGoNext') ?? false,
            canGoPrevious: prop('CanGoPrevious') ?? false,
        };
    }

    playPause() { this._call('PlayPause'); }
    next()      { this._call('Next'); }
    previous()  { this._call('Previous'); }

    destroy() {
        this._destroyed = true;
        if (this._rescanId) GLib.source_remove(this._rescanId);
        this._rescanId = 0;
        this._setPlayer(null, null);
        Gio.DBus.session.signal_unsubscribe(this._statusSub);
        if (this._busId) this._bus.disconnect(this._busId);
        this._bus = null;
        this._listeners.clear();
    }

    // --- private ---

    _emit() {
        for (const cb of this._listeners) {
            try {
                cb();
            } catch (e) {
                console.error('[Raven] MediaPlayers listener:', e);
            }
        }
    }

    _call(method) {
        this._player?.call(method, null, Gio.DBusCallFlags.NONE, -1, null, null);
    }

    _scheduleRescan() {
        if (this._rescanId) return;
        this._rescanId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, RESCAN_DELAY_MS, () => {
            this._rescanId = 0;
            this._rescan();
            return GLib.SOURCE_REMOVE;
        });
    }

    // List the players, ask each for its status, then show the best one.
    _rescan() {
        if (!this._bus) return; // bus proxy not ready (or failed); it rescans when ready
        const serial = ++this._rescanSerial;
        this._bus.call('ListNames', null, Gio.DBusCallFlags.NONE, -1, null, (bus, res) => {
            if (this._destroyed || serial !== this._rescanSerial) return;
            let names;
            try {
                [names] = bus.call_finish(res).deepUnpack();
            } catch (e) {
                console.error('[Raven] MediaPlayers: ListNames:', e);
                return;
            }
            names = names.filter(n => n.startsWith(PREFIX));
            Promise.all(names.map(name => this._status(name)))
                .then(statuses => {
                    if (this._destroyed || serial !== this._rescanSerial) return;
                    const players = names.map((name, i) => ({ name, status: statuses[i] }));
                    this._choose(pickPlayer(players, this._name));
                });
        });
    }

    _status(name) {
        return new Promise(resolve => {
            Gio.DBus.session.call(
                name, PATH, 'org.freedesktop.DBus.Properties', 'Get',
                new GLib.Variant('(ss)', [PLAYER, 'PlaybackStatus']),
                new GLib.VariantType('(v)'), Gio.DBusCallFlags.NONE, STATUS_TIMEOUT_MS, null,
                (conn, res) => {
                    try {
                        resolve(conn.call_finish(res).deepUnpack()[0].deepUnpack());
                    } catch {
                        resolve('Stopped'); // player went away or is broken
                    }
                });
        });
    }

    _choose(name) {
        if (name === this._name) {
            this._emit();
            return;
        }
        if (!name) {
            this._setPlayer(null, null);
            this._emit();
            return;
        }
        this._name = name;
        Gio.DBusProxy.new_for_bus(
            Gio.BusType.SESSION, Gio.DBusProxyFlags.NONE, null,
            name, PATH, PLAYER, null,
            (_src, res) => {
                if (this._destroyed || this._name !== name) return; // replaced meanwhile
                try {
                    this._setPlayer(name, Gio.DBusProxy.new_for_bus_finish(res));
                } catch (e) {
                    console.error('[Raven] MediaPlayers: player:', e);
                    this._setPlayer(null, null);
                }
                this._emit();
            });
    }

    _setPlayer(name, proxy) {
        if (this._playerId) this._player.disconnect(this._playerId);
        this._playerId = 0;
        this._name = name;
        this._player = proxy;
        if (!proxy) return;
        this._playerId = proxy.connect('g-properties-changed', () => this._emit());
    }
}
