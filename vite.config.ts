/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// `base` must match the GitHub repository name.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
  },
  base: '/finance-tracker/',
  define: {
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
  build: {
    // SheetJS makes the main chunk large. It is downloaded once and precached.
    chunkSizeWarningLimit: 900,
  },
  plugins: [
    react(),
    VitePWA({
      // 'prompt': a new service worker waits until the user accepts the update.
      registerType: 'prompt',
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Mis Finanzas',
        short_name: 'Finanzas',
        description: 'Registro personal de gastos, ingresos, ahorro, suscripciones e inversiones',
        lang: 'es',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#f4f6f9',
        background_color: '#f4f6f9',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,woff2}'],
      },
    }),
  ],
})
