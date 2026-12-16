// @ts-nocheck
import { vi, describe, test, expect } from 'vitest';

vi.mock('gi://Gio', () => ({ default: {} }));
vi.mock('gi://GLib', () => ({ default: {} }));

const { pickPlayer } = await import('../MediaPlayers.js');

describe('pickPlayer', () => {
    test('no players gives null', () => {
        expect(pickPlayer([])).toBeNull();
    });

    test('a playing player wins over earlier paused ones', () => {
        expect(pickPlayer([
            { name: 'a', status: 'Paused' },
            { name: 'b', status: 'Playing' },
        ])).toBe('b');
    });

    test('the current player stays when it is paused and nothing plays', () => {
        expect(pickPlayer([
            { name: 'firefox', status: 'Paused' },
            { name: 'spotify', status: 'Paused' },
        ], 'spotify')).toBe('spotify');
    });

    test('the current player stays when it plays, even if another plays too', () => {
        expect(pickPlayer([
            { name: 'a', status: 'Playing' },
            { name: 'b', status: 'Playing' },
        ], 'b')).toBe('b');
    });

    test('a playing player wins over the paused current one', () => {
        expect(pickPlayer([
            { name: 'a', status: 'Paused' },
            { name: 'b', status: 'Playing' },
        ], 'a')).toBe('b');
    });

    test('when the current player is gone, the first one is shown', () => {
        expect(pickPlayer([{ name: 'a', status: 'Paused' }], 'gone')).toBe('a');
    });

    test('with nothing playing, the first player is shown', () => {
        expect(pickPlayer([
            { name: 'a', status: 'Stopped' },
            { name: 'b', status: 'Paused' },
        ])).toBe('a');
    });
});
