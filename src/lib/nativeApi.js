import { Capacitor } from '@capacitor/core';

// BUG-010: the Capacitor app serves the bundled site from its own origin (https://localhost on
// Android, capacitor://localhost on iOS), where no server runs, so every relative /api/... request
// failed. In native builds, send /api/... to the deployed server instead. The server already
// allows cross-origin requests (cors()) and authenticates with the Bearer token, not cookies.
export const NATIVE_API_ORIGIN = import.meta.env.VITE_NATIVE_API_ORIGIN || 'https://al-mahfath.vercel.app';

export function apiUrl(path) {
  return Capacitor.isNativePlatform() && typeof path === 'string' && path.startsWith('/api/')
    ? `${NATIVE_API_ORIGIN}${path}`
    : path;
}

export function installNativeApiBase() {
  if (typeof window === 'undefined' || !Capacitor.isNativePlatform() || window.__ma7fathNativeApi) return;
  window.__ma7fathNativeApi = true;
  const originalFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    if (typeof input === 'string') return originalFetch(apiUrl(input), init);
    if (input instanceof URL && input.origin === window.location.origin && input.pathname.startsWith('/api/')) {
      return originalFetch(`${NATIVE_API_ORIGIN}${input.pathname}${input.search}`, init);
    }
    if (input instanceof Request) {
      const url = new URL(input.url);
      if (url.origin === window.location.origin && url.pathname.startsWith('/api/')) {
        return originalFetch(new Request(`${NATIVE_API_ORIGIN}${url.pathname}${url.search}`, input), init);
      }
    }
    return originalFetch(input, init);
  };
}
