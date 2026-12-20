export class Component {
    constructor() {
        this.actor = null;
        this._cleanups = [];
    }

    _connect(obj, signal, handler) {
        const id = obj.connect(signal, handler);
        this._addCleanup(() => obj.disconnect(id));
        return id;
    }

    _addCleanup(fn) {
        this._cleanups.push(fn);
    }

    destroy() {
        for (const cleanup of this._cleanups.reverse())
            cleanup();
        this._cleanups = [];

        this.actor?.destroy();
        this.actor = null;
    }
}
