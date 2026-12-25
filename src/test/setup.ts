import '@testing-library/jest-dom/vitest'

// Polyfill matchMedia for jsdom
Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => { },
        removeListener: () => { },
        addEventListener: () => { },
        removeEventListener: () => { },
        dispatchEvent: () => false,
    }),
})

// jsdom has no modal dialogs. This only opens and closes them; the browser also traps the focus.
HTMLDialogElement.prototype.showModal = function () {
    this.open = true
}
HTMLDialogElement.prototype.close = function () {
    this.open = false
    this.dispatchEvent(new Event('close'))
}
