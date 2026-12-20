import { vi, describe, test, expect } from 'vitest';
import { Component } from '../Component.js';

function fakeActor() {
    return { destroy: vi.fn() };
}

describe('Component', () => {
    test('destroy() runs clean-up steps newest first, then destroys the actor', () => {
        const order = [];
        const thing = new Component();
        thing.actor = fakeActor();
        const actor = thing.actor;
        thing._addCleanup(() => order.push('first'));
        thing._addCleanup(() => order.push('second'));

        thing.destroy();

        expect(order).toEqual(['second', 'first']);
        expect(actor.destroy).toHaveBeenCalledTimes(1);
        expect(thing.actor).toBeNull();
    });

    test('destroy() twice runs each step once', () => {
        const step = vi.fn();
        const thing = new Component();
        thing._addCleanup(step);

        thing.destroy();
        thing.destroy();

        expect(step).toHaveBeenCalledTimes(1);
    });

    test('_connect() signals are disconnected on destroy', () => {
        const obj = { connect: vi.fn(() => 42), disconnect: vi.fn() };
        const thing = new Component();
        thing._connect(obj, 'changed', () => {});

        thing.destroy();

        expect(obj.disconnect).toHaveBeenCalledWith(42);
    });
});
