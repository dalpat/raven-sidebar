import St from 'gi://St';
import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import { getMixerControl } from 'resource:///org/gnome/shell/ui/status/volume.js';
import { Component } from './Component.js';
import { WIDGETS } from './widgets/index.js';

export class WidgetsPage extends Component {
    constructor() {
        super();
        // GNOME Shell's own mixer. It is shared, so never close it here.
        const deps = { mixer: getMixerControl() };

        this._widgets = [];
        this._errorActors = [];
        this._buildErrors = {};

        for (const WidgetClass of WIDGETS) {
            if (!WidgetClass.isAvailable(deps)) continue;
            const tag = WidgetClass.id;
            const widget = this._safeBuild(tag, () => new WidgetClass(deps));
            if (!widget) {
                this._errorActors.push(this._errorLabel(tag));
                continue;
            }
            if (!widget.actor) {
                widget.destroy();
                this._buildErrors[tag] = new Error('widget.actor is null');
                this._errorActors.push(this._errorLabel(tag));
                continue;
            }
            // Optional labelled group that starts before this widget.
            widget.__section = WidgetClass.section ?? null;
            this._widgets.push(widget);
        }

        this.actor = this._buildScroll();
    }

    onSidebarOpen() {
        for (const widget of this._widgets) {
            widget.onSidebarOpen();
        }
    }

    onSidebarClose() {
        for (const widget of this._widgets) {
            widget.onSidebarClose();
        }
    }

    destroy() {
        for (const widget of this._widgets) {
            widget.destroy();
        }
        super.destroy();
    }

    // --- private ---

    // Build one widget. If it throws half-way, destroy every component it had
    // already made, so none of their signals stay connected.
    _safeBuild(tag, fn) {
        const created = [];
        try {
            return Component.collect(created, fn);
        } catch (e) {
            for (const component of created.reverse()) component.destroy();
            this._buildErrors[tag] = e;
            console.error(`[Raven] ${tag}:`, e);
            return null;
        }
    }

    _errorLabel(tag) {
        const e = this._buildErrors[tag];
        return new St.Label({
            text:        `[${tag}] ${e?.message ?? 'init failed'}`,
            x_expand:    true,
            style_class: 'raven-error-label',
        });
    }

    _buildScroll() {
        const scroll = new St.ScrollView({
            hscrollbar_policy:  St.PolicyType.NEVER,
            vscrollbar_policy:  St.PolicyType.AUTOMATIC,
            overlay_scrollbars: true,
            x_expand:           true,
            y_expand:           true,
        });

        const content = new St.BoxLayout({
            orientation: Clutter.Orientation.VERTICAL,
            x_expand:    true,
            style_class: 'raven-widgets-content',
        });

        for (const widget of this._widgets) {
            if (widget.__section) {
                // A widget may hide itself (nothing to show); its heading follows.
                const label = this._sectionLabel(widget.__section);
                widget.actor.bind_property('visible', label, 'visible',
                    GObject.BindingFlags.SYNC_CREATE);
                content.add_child(label);
            }
            content.add_child(widget.actor);
        }
        for (const errorActor of this._errorActors) {
            content.add_child(errorActor);
        }

        scroll.add_child(content);
        return scroll;
    }

    _sectionLabel(text) {
        return new St.Label({
            text:        text.toUpperCase(),
            style_class: 'raven-section-label',
        });
    }
}