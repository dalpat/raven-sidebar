import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import { SliderWidget } from './SliderWidget.js';

// Screen brightness. Main.brightnessManager needs GNOME 49 or newer. Its
// globalScale is null when no monitor has a backlight, and GNOME can replace
// it when monitors change (it then emits 'changed'), so we follow that.
export class BrightnessWidget extends SliderWidget {
    static isAvailable(_deps) {
        return !!Main.brightnessManager;
    }

    constructor(deps) {
        super(deps, { icon: 'display-brightness-symbolic', label: 'Brightness' });
        this._scale = null;
        this._scaleId = 0;
        this._connect(Main.brightnessManager, 'changed', () => this._watchScale());
        this._addCleanup(() => this._unwatchScale());
        this._watchScale();
    }

    refresh() {
        const scale = Main.brightnessManager.globalScale;
        if (scale) this._row.setLevel(scale.value);
        else this._row.setStatus('N/A');
    }

    // --- private ---

    _watchScale() {
        const scale = Main.brightnessManager.globalScale;
        if (scale !== this._scale) {
            this._unwatchScale();
            this._scale = scale;
            if (scale)
                this._scaleId = scale.connect('notify::value', this._guard(() => this.refresh()));
        }
        this.refresh();
    }

    _unwatchScale() {
        if (this._scaleId) this._scale.disconnect(this._scaleId);
        this._scaleId = 0;
        this._scale = null;
    }

    _apply(value) {
        const scale = Main.brightnessManager.globalScale;
        if (!scale) return false;
        scale.value = value;
        return true;
    }
}
