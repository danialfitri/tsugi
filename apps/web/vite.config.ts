import react from '@vitejs/plugin-react';
import { type Plugin, defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * Strict Content Security Policy: only files from this app may load or run, and nothing may be
 * fetched from anywhere else. Added to built pages only, because the Vite dev server injects
 * inline scripts and styles for hot reload.
 */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

function contentSecurityPolicy(): Plugin {
  return {
    name: 'tsugi-content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY },
        injectTo: 'head-prepend',
      },
    ],
  };
}

const pwa = VitePWA({
  registerType: 'autoUpdate',
  injectRegister: 'script-defer',
  includeAssets: ['icon.svg', 'icons/apple-touch-icon.png'],
  manifest: {
    name: 'Tsugi',
    short_name: 'Tsugi',
    description: 'Private, offline maintenance tracker. See what is due next.',
    theme_color: '#0a0c10',
    background_color: '#0a0c10',
    display: 'standalone',
    // Relative, so the app also works under a sub-path such as GitHub Pages' /<repo>/.
    start_url: './',
    scope: './',
    icons: [
      { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
      { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      {
        src: 'icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  },
  workbox: {
    globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
    // A new version takes over at once instead of waiting for every tab and installed window
    // to close (on a phone that can be weeks). The error screen offers a reload if a screen
    // from the old version can no longer load.
    skipWaiting: true,
    clientsClaim: true,
    cleanupOutdatedCaches: true,
  },
});

/** Libraries every screen needs, split so a change to app code does not invalidate them. */
const VENDOR_CHUNKS: Record<string, RegExp> = {
  react: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
  zod: /node_modules[\\/]zod[\\/]/,
  dexie: /node_modules[\\/]dexie/,
  i18n: /node_modules[\\/](i18next|react-i18next)[\\/]/,
};

function vendorChunk(id: string): string | undefined {
  return Object.entries(VENDOR_CHUNKS).find(([, pattern]) => pattern.test(id))?.[0];
}

export default defineConfig({
  plugins: [react(), contentSecurityPolicy(), pwa],
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  build: { rollupOptions: { output: { manualChunks: vendorChunk } } },
});
