import { ClockWidget, CSS as ClockWidgetCSS } from './ClockWidget.js';
import { VolumeWidget, CSS as VolumeWidgetCSS } from './VolumeWidget.js';
import { MicWidget, CSS as MicWidgetCSS } from './MicWidget.js';
import { BrightnessWidget, CSS as BrightnessWidgetCSS } from './BrightnessWidget.js';
import { CalendarWidget, CSS as CalendarWidgetCSS } from './CalendarWidget.js';

// Render order. A widget may expose `static get section()` to start a labelled
// group before it (see WidgetsPage).
export const WIDGETS = [
    ClockWidget,
    VolumeWidget,
    MicWidget,
    BrightnessWidget,
    CalendarWidget,
];

export const WIDGET_CSS = [
    ClockWidgetCSS,
    VolumeWidgetCSS,
    MicWidgetCSS,
    BrightnessWidgetCSS,
    CalendarWidgetCSS,
].join('\n');
