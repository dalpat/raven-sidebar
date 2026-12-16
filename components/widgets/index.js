import { ClockWidget } from './ClockWidget.js';
import { MediaWidget } from './MediaWidget.js';
import { VolumeWidget, MicWidget } from './AudioWidgets.js';
import { AppVolumeWidget } from './AppVolumeWidget.js';
import { BrightnessWidget } from './BrightnessWidget.js';
import { CalendarWidget } from './CalendarWidget.js';

// Render order. A widget may expose `static get section()` to start a labelled
// group before it (see WidgetsPage).
export const WIDGETS = [
    ClockWidget,
    MediaWidget,
    VolumeWidget,
    MicWidget,
    AppVolumeWidget,
    BrightnessWidget,
    CalendarWidget,
];
