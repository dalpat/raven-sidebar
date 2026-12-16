// Base class for all Raven components.
//
// Provides:
//  - _connect(obj, signal, handler): a signal that is disconnected on clean-up
//  - _guard(fn): wrap any other callback (service, timer) the same way
//  - _addCleanup(fn): any other clean-up step (timer, service, binding)
//  - destroy(): runs the clean-up steps and destroys this.actor
// If GNOME destroys this.actor first (at logout), _connect() handlers and
// _guard() callbacks stop doing anything, so nothing touches dead actors.
//
// Usage:
//   class MyWidget extends Component {
//       constructor() {
//           super();
//           this.actor = this._build();
//       }
//   }

// Disconnect a signal handler. The object may already be destroyed (for
// example a notification that GNOME removed first). Then disconnect() throws,
// and there is nothing left to clean up, so that error is ignored on purpose.
export function disconnectSafely(obj, id) {
    try {
        obj.disconnect(id);
    } catch {
        // already destroyed: nothing to do
    }
}

export class Component {
    static _collectors = [];

    // Run fn(). Every Component created meanwhile is added to `created`, so a
    // caller can destroy them if fn() throws half-way (see WidgetsPage).
    static collect(created, fn) {
        Component._collectors.push(created);
        try {
            return fn();
        } finally {
            Component._collectors.pop();
        }
    }

    constructor() {
        Component._collectors.at(-1)?.push(this);
        this._cleanups = [];     // run once, on destroy()
        this._actor = null;
        this._actorDestroyId = 0;
        this._actorGone = false; // GNOME destroyed this.actor before destroy()
    }

    get actor() {
        return this._actor;
    }

    // GNOME can destroy our actor without calling destroy(), at logout. Then
    // the rest of the shell is going away too, so we do not clean up (that
    // would touch dead objects); _connect() handlers just stop doing anything.
    set actor(actor) {
        this._actor = actor;
        if (actor?.connect) {
            this._actorDestroyId = actor.connect('destroy', () => {
                this._actor = null;
                this._actorGone = true;
            });
        }
    }

    // Wrap a callback so it does nothing once GNOME has destroyed our actor.
    _guard(fn) {
        return (...args) => (this._actorGone ? undefined : fn(...args));
    }

    // Track a signal on an external GObject. It is disconnected on clean-up.
    // Do NOT use this for signals on actors you own; Clutter cleans those up
    // when the actor is destroyed.
    _connect(obj, signal, handler) {
        const id = obj.connect(signal, this._guard(handler));
        this._addCleanup(() => disconnectSafely(obj, id));
        return id;
    }

    // Register a clean-up step (stop a timer, free a service, ...).
    // Steps run once, newest first.
    _addCleanup(fn) {
        this._cleanups.push(fn);
    }

    _runCleanups() {
        const steps = this._cleanups.reverse();
        this._cleanups = [];
        for (const step of steps) {
            try {
                step();
            } catch (e) {
                console.error('[Raven] clean-up step failed:', e);
            }
        }
    }

    // Kept for Sidebar, which owns two actors instead of one.
    _disconnectAll() {
        this._runCleanups();
    }

    // Safe to call more than once.
    destroy() {
        this._runCleanups();
        const actor = this._actor;
        this._actor = null;
        if (actor) {
            if (this._actorDestroyId) actor.disconnect(this._actorDestroyId);
            actor.destroy();
        }
    }
}
