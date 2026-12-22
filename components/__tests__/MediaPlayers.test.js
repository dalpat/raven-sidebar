import { vi, describe, test, expect } from 'vitest';

vi.mock('resource:///org/gnome/shell/ui/mpris.js', () => ({ MprisSource: class {} }));

const { pickPlayer } = await import('../MediaPlayers.js');

const player = status => ({ status });

describe('pickPlayer', () => {
    test('no players gives null', () => {
        expect(pickPlayer([], null)).toBeNull();
    });

    test('a playing player wins over paused ones', () => {
        const paused = player('Paused');
        const playing = player('Playing');
        expect(pickPlayer([paused, playing], null)).toBe(playing);
    });

    test('the current player stays while it plays, even if another plays too', () => {
        const a = player('Playing');
        const b = player('Playing');
        expect(pickPlayer([a, b], b)).toBe(b);
    });

    test('the current player stays when it is paused and nothing plays', () => {
        const firefox = player('Paused');
        const spotify = player('Paused');
        expect(pickPlayer([firefox, spotify], spotify)).toBe(spotify);
    });

    test('a playing player wins over the paused current one', () => {
        const current = player('Paused');
        const playing = player('Playing');
        expect(pickPlayer([current, playing], current)).toBe(playing);
    });

    test('when the current player is gone, the first one is shown', () => {
        const first = player('Paused');
        expect(pickPlayer([first], player('Paused'))).toBe(first);
    });
});
