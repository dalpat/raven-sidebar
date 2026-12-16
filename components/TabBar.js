import St from 'gi://St';
import { Component } from './Component.js';

export const TAB = Object.freeze({
    WIDGETS:       'widgets',
    NOTIFICATIONS: 'notifications',
});

// Tab bar component. Props: { onSwitch(tab: TAB) }
// Manages active-tab styling internally.
export class TabBar extends Component {
    constructor({ onSwitch }) {
        super();
        this._onSwitch   = onSwitch;
        this._activeTab  = TAB.WIDGETS;
        this.actor       = this._build();
    }

    // --- private ---

    _build() {
        const bar = new St.BoxLayout({ style_class: 'raven-tabbar' });

        this._btnWidgets = new St.Button({
            label:       'Widgets',
            x_expand:    true,
            can_focus:   true,
            style_class: 'raven-tab raven-tab-active',
        });
        this._btnNotifs = new St.Button({
            label:       'Notifications',
            x_expand:    true,
            can_focus:   true,
            style_class: 'raven-tab',
        });

        this._btnWidgets.connect('clicked', () => this._switch(TAB.WIDGETS));
        this._btnNotifs.connect('clicked',  () => this._switch(TAB.NOTIFICATIONS));

        bar.add_child(this._btnWidgets);
        bar.add_child(this._btnNotifs);
        return bar;
    }

    _switch(tab) {
        if (this._activeTab === tab) return;
        this._activeTab = tab;

        this._btnWidgets.style_class = tab === TAB.WIDGETS
            ? 'raven-tab raven-tab-active' : 'raven-tab';
        this._btnNotifs.style_class = tab === TAB.NOTIFICATIONS
            ? 'raven-tab raven-tab-active' : 'raven-tab';

        this._onSwitch(tab);
    }
}
