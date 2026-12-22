import { vi, describe, test, expect, beforeEach } from 'vitest';

const { mockSt } = vi.hoisted(() => {
    function Container(props) {
        Object.assign(this, props);
        this.children = [];
        this.add_child = child => this.children.push(child);
        this.destroy = () => {};
    }
    return {
        mockSt: {
            Label: Container,
            ScrollView: Container,
            BoxLayout: Container,
            PolicyType: { NEVER: 0, AUTOMATIC: 1 },
        },
    };
});

vi.mock('gi://St', () => ({ default: mockSt }));
vi.mock('gi://Clutter', () => ({ default: { Orientation: { VERTICAL: 1 } } }));
vi.mock('gi://GObject', () => ({ default: { BindingFlags: { SYNC_CREATE: 2 } } }));
vi.mock('resource:///org/gnome/shell/ui/status/volume.js', () => ({ getMixerControl: () => 'mixer' }));

let WIDGETS = [];
vi.mock('../widgets/index.js', () => ({
    get WIDGETS() {
        return WIDGETS;
    },
}));

const { WidgetsPage } = await import('../WidgetsPage.js');
const { BaseWidget } = await import('../BaseWidget.js');

function widgetClass({ available = true, section } = {}) {
    class TestWidget extends BaseWidget {
        static section = section;

        static isAvailable() {
            return available;
        }

        constructor(deps) {
            super();
            this.deps = deps;
            this.actor = { destroy: vi.fn(), bind_property: vi.fn() };
            this.onSidebarOpen = vi.fn();
            this.onSidebarClose = vi.fn();
        }
    }
    return TestWidget;
}

const content = page => page.actor.children[0].children;

beforeEach(() => {
    WIDGETS = [];
});

describe('WidgetsPage', () => {
    test('builds available widgets, in order, with the shared mixer', () => {
        const First = widgetClass();
        const Skipped = widgetClass({ available: false });
        const Second = widgetClass();
        WIDGETS.push(First, Skipped, Second);

        const page = new WidgetsPage();

        expect(page._widgets.map(w => w.constructor)).toEqual([First, Second]);
        expect(page._widgets[0].deps).toEqual({ mixer: 'mixer' });
        expect(content(page)).toEqual(page._widgets.map(w => w.actor));
    });

    test('passes open and close on to every widget', () => {
        WIDGETS.push(widgetClass(), widgetClass());
        const page = new WidgetsPage();

        page.onSidebarOpen();
        page.onSidebarClose();

        for (const widget of page._widgets) {
            expect(widget.onSidebarOpen).toHaveBeenCalledTimes(1);
            expect(widget.onSidebarClose).toHaveBeenCalledTimes(1);
        }
    });

    test('destroys every widget', () => {
        WIDGETS.push(widgetClass(), widgetClass());
        const page = new WidgetsPage();
        const actors = page._widgets.map(w => w.actor);

        page.destroy();

        for (const actor of actors)
            expect(actor.destroy).toHaveBeenCalledTimes(1);
    });

    test('a section heading comes before its widget and follows its visibility', () => {
        WIDGETS.push(widgetClass({ section: 'Media' }));
        const page = new WidgetsPage();
        const [label, actor] = content(page);

        expect(label.text).toBe('MEDIA');
        expect(actor.bind_property).toHaveBeenCalledWith('visible', label, 'visible', 2);
    });
});
