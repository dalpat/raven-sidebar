// @ts-nocheck
import { vi, describe, test, expect } from 'vitest';
import { Component } from '../Component.js';

// A tiny stand-in for a Clutter actor: connect / disconnect / destroy.
function fakeActor() {
    const handlers = new Map();
    let next = 1;
    return {
        connect: vi.fn((signal, fn) => { handlers.set(next, { signal, fn }); return next++; }),
        disconnect: vi.fn(id => handlers.delete(id)),
        destroy: vi.fn(function () {
            for (const { signal, fn } of [...handlers.values()])
                if (signal === 'destroy') fn();
        }),
    };
}

class Thing extends Component {
    constructor(step) {
        super();
        this.actor = fakeActor();
        this._addCleanup(step);
    }
}

describe('Component clean-up', () => {
    test('destroy() runs each clean-up step once and destroys the actor', () => {
        const step = vi.fn();
        const thing = new Thing(step);
        const actor = thing.actor;

        thing.destroy();
        thing.destroy(); // safe to call again

        expect(step).toHaveBeenCalledTimes(1);
        expect(actor.destroy).toHaveBeenCalledTimes(1);
        expect(thing.actor).toBeNull();
    });

    test('after GNOME destroys the actor, _connect handlers do nothing', () => {
        const step = vi.fn();
        const handler = vi.fn();
        let emit;
        const obj = { connect: vi.fn((_s, fn) => { emit = fn; return 7; }), disconnect: vi.fn() };
        const thing = new Thing(step);
        thing._connect(obj, 'changed', handler);

        emit();
        expect(handler).toHaveBeenCalledTimes(1);

        thing.actor.destroy(); // e.g. GNOME tearing down at logout
        emit();
        expect(handler).toHaveBeenCalledTimes(1); // went quiet
        expect(step).not.toHaveBeenCalled();      // no clean-up on dead objects
        expect(thing.actor).toBeNull();
    });

    test('_connect() signals are disconnected on clean-up', () => {
        const obj = { connect: vi.fn(() => 42), disconnect: vi.fn() };
        const thing = new Thing(() => {});
        thing._connect(obj, 'changed', () => {});

        thing.destroy();
        expect(obj.disconnect).toHaveBeenCalledWith(42);
    });

    test('steps run newest first, and one failing step does not stop the rest', () => {
        const order = [];
        const thing = new Thing(() => order.push('first'));
        thing._addCleanup(() => { throw new Error('boom'); });
        thing._addCleanup(() => order.push('third'));
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

        thing.destroy();
        expect(order).toEqual(['third', 'first']);
        expect(spy).toHaveBeenCalled();
        spy.mockRestore();
    });
});
