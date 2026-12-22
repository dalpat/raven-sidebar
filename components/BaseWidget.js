import { Component } from './Component.js';

export class BaseWidget extends Component {
    static isAvailable(_deps) {
        return true;
    }

    onSidebarOpen() {}

    onSidebarClose() {}
}
