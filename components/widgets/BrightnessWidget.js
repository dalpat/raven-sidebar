import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import { SliderWidget } from './SliderWidget.js';

export class BrightnessWidget extends SliderWidget {
    static isAvailable() {
        return !!Main.brightnessManager;
    }

    constructor() {
        super({ icon: 'display-brightness-symbolic', label: 'Brightness' });
        this._scale = null;
        this._scaleChangedId = 0;
        this._connect(Main.brightnessManager, 'changed', () => this._followScale());
        this._addCleanup(() => this._unfollowScale());
        this._followScale();
    }

    refresh() {
        const scale = Main.brightnessManager.globalScale;
        if (scale)
            this._row.setLevel(scale.value);
        else
            this._row.setStatus('N/A');
    }

    _followScale() {
        const scale = Main.brightnessManager.globalScale;
        if (scale !== this._scale) {
            this._unfollowScale();
            this._scale = scale;
            if (scale)
                this._scaleChangedId = scale.connect('notify::value', () => this.refresh());
        }
        this.refresh();
    }

    _unfollowScale() {
        if (this._scaleChangedId)
            this._scale.disconnect(this._scaleChangedId);
        this._scaleChangedId = 0;
        this._scale = null;
    }

    _apply(value) {
        const scale = Main.brightnessManager.globalScale;
        if (!scale)
            return false;
        scale.value = value;
        return true;
    }
}
