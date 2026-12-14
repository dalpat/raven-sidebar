import { ClockWidget } from './ClockWidget.js';
import { VolumeWidget } from './VolumeWidget.js';
import { MicWidget } from './MicWidget.js';
import { BrightnessWidget } from './BrightnessWidget.js';
import { CalendarWidget } from './CalendarWidget.js';

// Render order. A widget may expose `static get section()` to start a labelled
// group before it (see WidgetsPage).
export const WIDGETS = [
    ClockWidget,
    VolumeWidget,
    MicWidget,
    BrightnessWidget,
    CalendarWidget,
];
