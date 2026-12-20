import { describe, test, expect } from 'vitest';
import { BaseWidget } from '../BaseWidget.js';

describe('BaseWidget', () => {
    test('is available by default', () => {
        expect(BaseWidget.isAvailable({})).toBe(true);
    });

    test('subclasses can say they are not available', () => {
        class Special extends BaseWidget {
            static isAvailable(deps) {
                return !!deps.special;
            }
        }
        expect(Special.isAvailable({})).toBe(false);
        expect(Special.isAvailable({ special: true })).toBe(true);
    });

    test('open and close hooks do nothing by default', () => {
        const widget = new BaseWidget();
        expect(() => widget.onSidebarOpen()).not.toThrow();
        expect(() => widget.onSidebarClose()).not.toThrow();
    });
});
