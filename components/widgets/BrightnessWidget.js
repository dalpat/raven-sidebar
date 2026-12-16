import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import { SliderWidget } from './SliderWidget.js';

// Screen brightness. Main.brightnessManager needs GNOME 49 or newer; its
// globalScale is null when no monitor has a backlight.
export class BrightnessWidget extends SliderWidget {
    static isAvailable(_deps) {
        return !!Main.brightnessManager;
    }

    constructor(deps) {
        super(deps, { icon: 'display-brightness-symbolic', label: 'Brightness' });
        const scale = Main.brightnessManager.globalScale;
        if (scale) this._connect(scale, 'notify::value', () => this.refresh());
        this.refresh();
    }

    refresh() {
        const scale = Main.brightnessManager.globalScale;
        if (scale) this._row.setLevel(scale.value);
        else this._row.setStatus('N/A');
    }

    // --- private ---

    _apply(value) {
        const scale = Main.brightnessManager.globalScale;
        if (!scale) return false;
        scale.value = value;
        return true;
    }
}
