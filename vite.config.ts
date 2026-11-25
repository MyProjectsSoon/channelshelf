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
        name: 'ChannelShelf',
        short_name: 'ChannelShelf',
        description: 'Sort your YouTube subscriptions into categories.',
        theme_color: '#111214',
        background_color: '#111214',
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
      },
    }),
  ],
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: { output: { manualChunks: { firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'] } } },
  },
  test: { environment: 'node' },
} as never);
