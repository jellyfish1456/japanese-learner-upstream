import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  define: {
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
  base: '/japanese-learner-upstream/',
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id: string) => (id.includes('@mlc-ai/web-llm') ? 'web-llm' : undefined),
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'favicon.svg',
        'apple-touch-icon-180.png',
      ],
      manifest: {
        name: 'Chris 每日日文學習',
        short_name: 'Chris日文',
        description: '針對中文使用者的日語單字與文法翻卡學習 App',
        lang: 'zh-Hant',
        start_url: '/japanese-learner-upstream/',
        scope: '/japanese-learner-upstream/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#ffffff',
        theme_color: '#2563eb',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,json,woff2}'],
        // web-llm (AI 聊天, ~6 MB) is lazy-loaded only on the chat page — don't precache it.
        globIgnores: ['**/web-llm-*.js'],
        navigateFallback: '/japanese-learner-upstream/index.html',
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024, // 4 MiB
        // German + Japanese neural-voice recordings: cache each one after first play (works offline later).
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/audio/de/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'de-audio-v3',
              expiration: { maxEntries: 6000 },
              rangeRequests: true,
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // 中文 meanings for 🏋️ /gym
            urlPattern: ({ url }) => /\/audio\/zh(-de)?\//.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'zh-audio',
              expiration: { maxEntries: 6000 },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            urlPattern: ({ url }) => url.pathname.includes('/audio/ja/'),
            handler: 'CacheFirst',
            options: {
              // bump the name (and delete the old one in main.tsx) when clips are re-recorded under the same file name
              cacheName: 'ja-audio-v4',
              expiration: { maxEntries: 4000 },
              rangeRequests: true,
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
})
