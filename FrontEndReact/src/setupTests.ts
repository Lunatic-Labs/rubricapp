// jest-dom adds custom matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
// The tests ran on this XHR-based fetch polyfill under Jest. Under Vitest the
// global already has Node's fetch, so the polyfill would skip installing itself;
// install it explicitly. Node's fetch also rejects jsdom's AbortSignal, which
// Logout.tsx passes it.
// @ts-expect-error whatwg-fetch ships no type declarations
import { fetch as fetchPolyfill, Headers, Request, Response } from 'whatwg-fetch';
import dotenv from 'dotenv';
import path from 'node:path';
import ResizeObserver from 'resize-observer-polyfill';

// Polyfill TextEncoder/TextDecoder for jsPDF in jsdom test environment
import { TextEncoder, TextDecoder } from 'util';
Object.assign(global, { TextEncoder, TextDecoder });

Object.assign(globalThis, { fetch: fetchPolyfill, Headers, Request, Response });

// jsdom doesn't implement ResizeObserver; MUI components (date pickers, x-data-grid) need it.
global.ResizeObserver = ResizeObserver;

// jsdom doesn't implement matchMedia; MUI's useMediaQuery needs it.
Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
    })),
});

// jsdom doesn't implement navigation, so location.reload/assign/replace and
// href changes only log "Not implemented". Swap in a Location whose reads come
// from jsdom's own (which history.pushState/replaceState still update), whose
// href/assign/replace move the URL with history.replaceState instead of
// navigating, and whose reload/assign/replace are spies tests can assert on.
const jsdomLocation = window.location;
const navigateTo = (url: string | URL) => {
    window.history.replaceState(window.history.state, '', new URL(url, jsdomLocation.href).href);
};
const locationStub = {
    get href() { return jsdomLocation.href; },
    set href(url: string) { navigateTo(url); },
    assign: vi.fn(navigateTo),
    replace: vi.fn(navigateTo),
    reload: vi.fn(),
    toString: () => jsdomLocation.href,
};
for (const key of ['origin', 'protocol', 'host', 'hostname', 'port', 'pathname', 'search', 'hash'] as const) {
    Object.defineProperty(locationStub, key, { get: () => jsdomLocation[key], enumerable: true });
}
Object.defineProperty(window, 'location', { get: () => locationStub, configurable: true });

// Each test starts on the app's root URL.
beforeEach(() => {
    window.history.pushState(null, '', '/');
});

// Testing Library only unmounts rendered components after each test on its own
// when the runner provides global hooks, which Vitest does not by default.
afterEach(() => {
    cleanup();
});

dotenv.config({ path: path.resolve(__dirname, '../.env') });

globalThis.SUPER_ADMIN_PASSWORD = String(process.env.VITE_SUPER_ADMIN_PASSWORD);
globalThis.DEMO_ADMIN_PASSWORD = String(process.env.VITE_DEMO_ADMIN_PASSWORD);
globalThis.DEMO_TA_INSTRUCTOR_PASSWORD = String(process.env.VITE_DEMO_TA_INSTRUCTOR_PASSWORD);
globalThis.DEMO_STUDENT_PASSWORD = String(process.env.VITE_DEMO_STUDENT_PASSWORD);

export {};
