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

    test('with nothing playing, the first player is shown', () => {
        expect(pickPlayer([
            { name: 'a', status: 'Stopped' },
            { name: 'b', status: 'Paused' },
        ])).toBe('a');
    });
});
