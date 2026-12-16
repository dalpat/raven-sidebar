import St from 'gi://St';
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import Pango from 'gi://Pango';
import { BaseWidget } from '../BaseWidget.js';
import { MediaPlayers } from '../MediaPlayers.js';

// Now playing: cover, title, artist and previous / play-pause / next for the
// active music or video player. Hidden when no player is running.
export class MediaWidget extends BaseWidget {
    static get section() { return 'Media'; }

    constructor(deps) {
        super(deps);
        this._players = new MediaPlayers();
        this.actor = this._build();
        const unsubscribe = this._players.onChange(this._guard(() => this._sync()));
        this._addCleanup(() => {
            unsubscribe();
            this._players.destroy();
            this._players = null;
        });
        this._sync();
    }

    // --- private ---

    _sync() {
        const p = this._players?.current;
        this.actor.visible = !!p;
        if (!p) return;

        this._title.text = p.title || 'Unknown title';
        this._artist.text = p.artist;
        this._artist.visible = !!p.artist;
        // Only local cover files: loading web images could stall the shell.
        if (p.artUrl.startsWith('file://')) {
            this._cover.gicon = new Gio.FileIcon({ file: Gio.File.new_for_uri(p.artUrl) });
        } else {
            this._cover.gicon = null;
            this._cover.icon_name = 'audio-x-generic-symbolic';
        }
        this._playButton.child.icon_name = p.playing
            ? 'media-playback-pause-symbolic' : 'media-playback-start-symbolic';
        this._playButton.accessible_name = p.playing ? 'Pause' : 'Play';
        this._prevButton.reactive = p.canGoPrevious;
        this._nextButton.reactive = p.canGoNext;
    }

    _build() {
        const card = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            x_expand:    true,
            visible:     false,
            style_class: 'raven-media-card',
        });

        const top = new St.BoxLayout({ style_class: 'raven-media-top' });
        this._cover = new St.Icon({ icon_size: 48, style_class: 'raven-media-cover' });
        const text = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            x_expand:    true,
            y_align:     Clutter.ActorAlign.CENTER,
        });
        this._title = new St.Label({ style_class: 'raven-media-title' });
        this._artist = new St.Label({ style_class: 'raven-media-artist' });
        for (const label of [this._title, this._artist]) {
            label.clutter_text.ellipsize = Pango.EllipsizeMode.END;
            text.add_child(label);
        }
        top.add_child(this._cover);
        top.add_child(text);

        const controls = new St.BoxLayout({
            x_align:     Clutter.ActorAlign.CENTER,
            style_class: 'raven-media-controls',
        });
        this._prevButton = this._button('media-skip-backward-symbolic', 'Previous',
            () => this._players?.previous());
        this._playButton = this._button('media-playback-start-symbolic', 'Play',
            () => this._players?.playPause());
        this._nextButton = this._button('media-skip-forward-symbolic', 'Next',
            () => this._players?.next());
        controls.add_child(this._prevButton);
        controls.add_child(this._playButton);
        controls.add_child(this._nextButton);

        card.add_child(top);
        card.add_child(controls);
        return card;
    }

    _button(iconName, accessibleName, onClick) {
        const button = new St.Button({
            style_class:     'raven-media-button',
            can_focus:       true,
            accessible_name: accessibleName,
            child:           new St.Icon({ icon_name: iconName, icon_size: 18 }),
        });
        button.connect('clicked', onClick);
        return button;
    }
}
