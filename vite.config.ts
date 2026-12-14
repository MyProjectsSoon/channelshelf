import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'YouTube Shelf',
        short_name: 'YouTube Shelf',
        description: 'Sort your YouTube subscriptions into categories.',
        theme_color: '#7b4a29',
        background_color: '#4a2b17',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Opens the app when the user taps a "new subscription" notification.
        importScripts: ['sw-notify.js'],
        navigateFallbackDenylist: [/^\/__\//],
        // Keep the handwriting fonts after the first visit so the notepad look also works offline.
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\//,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-css' },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  // Always localhost:5173: the Firebase API key's site restrictions and the OAuth client only allow this port,
  // so fail loudly if it's taken instead of quietly moving to 5174.
  server: { port: 5173, strictPort: true },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: { output: { manualChunks: { firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'] } } },
  },
  test: { environment: 'node' },
} as never);
