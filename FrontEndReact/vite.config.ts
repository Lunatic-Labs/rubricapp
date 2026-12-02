/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['sbLogo.png', 'favicon.ico', 'apple-touch-icon-180x180.png', 'robots.txt'],
      manifest: {
        name: 'SkillBuilder',
        short_name: 'SkillBuilder',
        description:
          'SkillBuilder is a platform for creating and managing skills, rubrics, assessments, and learning activities.',
        theme_color: '#2E8BEF',
        background_color: '#ffffff',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api/],
        // Main bundle is ~2.7 MB; Workbox's 2 MiB default would skip precaching it.
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        // Loads push-sw.js (push/notificationclick handlers) into the
        // generated service worker without replacing any of the above --
        // the precache/routing logic Workbox generates is untouched, this
        // just adds two more event listeners alongside it.
        importScripts: ['push-sw.js'],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],

  resolve: {
    alias: {
      '@mui/icons-material': '@mui/icons-material/esm',
    },
  },

  //legacy: {
  //  inconsistentCjsInterop: true,
  //},

  server: {
    port: 3000,
    host: '0.0.0.0',
  },

  preview: {
    port: 4173,
    host: '0.0.0.0',
    // Lets `vite preview` be reached through a tunnel for real-device PWA
    // testing. Wildcarded so anyone on the team can use whichever free
    // tunnel they prefer — their own Cloudflare quick tunnel (a new random
    // *.trycloudflare.com subdomain every run) or their own free ngrok
    // static domain (*.ngrok-free.app / *.ngrok-free.dev) — without editing
    // this file for each person's specific domain.
    allowedHosts: ['.trycloudflare.com', '.ngrok-free.app', '.ngrok-free.dev'],
    // Proxies /api straight to the local backend, so the app and its API
    // calls share one origin — matching what the service worker's own
    // config already assumes (navigateFallbackDenylist is a path pattern,
    // not a full URL). Means only ONE tunnel is ever needed for real-device
    // testing, and the build no longer needs VITE_API_URL pointed at a
    // separate backend tunnel URL at all.
    proxy: {
      '/api': {
        target: 'http://localhost:5050',
        changeOrigin: true,
      },
    },
  },

  test: {
    environment: 'jsdom',
    // Jest's jsdom default; Vitest's would be http://localhost:3000/.
    environmentOptions: { jsdom: { url: 'http://localhost/' } },
    setupFiles: ['./src/setupTests.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    // One test file at a time (Jest's --runInBand): most suites log in to the
    // real backend, and running them in parallel overloads it.
    fileParallelism: false,
  },
});
