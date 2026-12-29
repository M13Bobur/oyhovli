import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { uz } from './src/texts/uz.ts'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Yangi versiya o'yin o'rtasida sahifani yangilab yubormaydi: ilova yopilib ochilganda almashadi.
      registerType: 'prompt',
      injectRegister: 'script-defer',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: uz.appName,
        short_name: uz.appName,
        description: uz.auth.tagline,
        lang: 'uz',
        display: 'standalone',
        orientation: 'any',
        theme_color: '#cfe8f2',
        background_color: '#cfe8f2',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      // Faqat o'yin fayllari saqlanadi. Supabase javoblari hech qachon keshlanmaydi.
      workbox: { globPatterns: ['**/*.{js,css,html}'], cleanupOutdatedCaches: true },
    }),
  ],
  // Wi-Fi'dagi telefon ham ochadi. Port doimiy: 5173 atrofidagilar boshqa loyihalar bilan to'qnashadi.
  server: { host: true, port: 5190 },
  // three.js bitta katta bo'lak, faqat o'yin ekranida yuklanadi.
  build: { target: 'es2022', chunkSizeWarningLimit: 1000 },
})
