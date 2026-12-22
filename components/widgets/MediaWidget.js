import St from 'gi://St';
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import Pango from 'gi://Pango';
import { BaseWidget } from '../BaseWidget.js';
import { MediaPlayers } from '../MediaPlayers.js';

export class MediaWidget extends BaseWidget {
    static section = 'Media';

    constructor() {
        super();
        this.actor = this._build();
        this._players = new MediaPlayers(() => this._sync());
        this._addCleanup(() => this._players.destroy());
    }

    _sync() {
        const player = this._players.current;
        this.actor.visible = !!player;
        if (!player)
            return;

        this._title.text = player.trackTitle;
        this._artist.text = player.trackArtists.join(', ');
        if (player.trackCoverUrl.startsWith('file://'))
            this._cover.gicon = new Gio.FileIcon({ file: Gio.File.new_for_uri(player.trackCoverUrl) });
        else
            this._cover.icon_name = 'audio-x-generic-symbolic';

        const playing = player.status === 'Playing';
        this._playButton.child.icon_name = playing
            ? 'media-playback-pause-symbolic'
            : 'media-playback-start-symbolic';
        this._playButton.accessible_name = playing ? 'Pause' : 'Play';
        this._previousButton.reactive = player.canGoPrevious;
        this._nextButton.reactive = player.canGoNext;
    }

    _build() {
        const card = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            x_expand: true,
            visible: false,
            style_class: 'raven-card',
        });

        this._cover = new St.Icon({ icon_size: 48, style_class: 'raven-media-cover' });
        this._title = new St.Label({ style_class: 'raven-media-title' });
        this._artist = new St.Label({ style_class: 'raven-media-artist' });
        const text = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            x_expand: true,
            y_align: Clutter.ActorAlign.CENTER,
        });
        for (const label of [this._title, this._artist]) {
            label.clutter_text.ellipsize = Pango.EllipsizeMode.END;
            text.add_child(label);
        }
        const top = new St.BoxLayout({ style_class: 'raven-media-top' });
        top.add_child(this._cover);
        top.add_child(text);

        this._previousButton = this._button('media-skip-backward-symbolic', 'Previous',
            () => this._players.current?.previous());
        this._playButton = this._button('media-playback-start-symbolic', 'Play',
            () => this._players.current?.playPause());
        this._nextButton = this._button('media-skip-forward-symbolic', 'Next',
            () => this._players.current?.next());
        const controls = new St.BoxLayout({
            x_align: Clutter.ActorAlign.CENTER,
            style_class: 'raven-media-controls',
        });
        controls.add_child(this._previousButton);
        controls.add_child(this._playButton);
        controls.add_child(this._nextButton);

        card.add_child(top);
        card.add_child(controls);
        return card;
    }

    _button(iconName, accessibleName, onClicked) {
        const button = new St.Button({
            can_focus: true,
            accessible_name: accessibleName,
            style_class: 'raven-media-button',
            child: new St.Icon({ icon_name: iconName, icon_size: 18 }),
        });
        button.connect('clicked', onClicked);
        return button;
    }
}
