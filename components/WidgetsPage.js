import St from 'gi://St';
import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import { getMixerControl } from 'resource:///org/gnome/shell/ui/status/volume.js';
import { Component } from './Component.js';
import { WIDGETS } from './widgets/index.js';

export class WidgetsPage extends Component {
    constructor() {
        super();
        const deps = { mixer: getMixerControl() };
        this._widgets = WIDGETS
            .filter(Widget => Widget.isAvailable(deps))
            .map(Widget => new Widget(deps));
        this.actor = this._build();
    }

    onSidebarOpen() {
        for (const widget of this._widgets)
            widget.onSidebarOpen();
    }

    onSidebarClose() {
        for (const widget of this._widgets)
            widget.onSidebarClose();
    }

    destroy() {
        for (const widget of this._widgets)
            widget.destroy();
        super.destroy();
    }

    _build() {
        const scroll = new St.ScrollView({
            hscrollbar_policy: St.PolicyType.NEVER,
            vscrollbar_policy: St.PolicyType.AUTOMATIC,
            overlay_scrollbars: true,
            x_expand: true,
            y_expand: true,
        });

        const content = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            x_expand: true,
            style_class: 'raven-widgets-content',
        });

        for (const widget of this._widgets) {
            const section = widget.constructor.section;
            if (section) {
                const label = new St.Label({
                    text: section.toUpperCase(),
                    style_class: 'raven-section-label',
                });
                widget.actor.bind_property('visible', label, 'visible',
                    GObject.BindingFlags.SYNC_CREATE);
                content.add_child(label);
            }
            content.add_child(widget.actor);
        }

        scroll.add_child(content);
        return scroll;
    }
}
