import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { defineConfig } from 'vite'
import svgLoader from 'vite-svg-loader'
import vuetify from 'vite-plugin-vuetify'

/**
 * SathiConnect admin SPA (same flow as consultancy-admin):
 *  - `npm run dev`   → http://portal.sathiconnect.local:5180 (Vite, HMR).
 *    /api is proxied to Apache on the same host, so the session cookie and
 *    XSRF cookie stay host-only on portal.sathiconnect.local.
 *  - `npm run build` → dist/, served by Apache at http://portal.sathiconnect.local
 *    through Laravel (public/admin-spa → dist/), so assets live under /admin-spa/.
 * The SPA talks ONLY to same-origin /api/v1/admin: no tokens in the browser.
 */
const ADMIN_HOST = 'portal.sathiconnect.local'

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/admin-spa/' : '/',
  plugins: [
    vue(),
    vueJsx(),
    vuetify({ styles: { configFile: 'src/assets/styles/variables/_vuetify.scss' } }),
    svgLoader(),
    Components({
      dirs: ['src/components', 'src/core/components', 'src/layouts/components'],
      dts: true,
    }),
    AutoImport({
      imports: ['vue', 'vue-router', '@vueuse/core', 'pinia'],
      dirs: ['./src/composable/**', './src/utils/**'],
      dts: true,
      vueTemplate: true,
      ignore: ['useCookie', 'useStorage'],
    }),
  ],
  define: { 'process.env': {} },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@core': fileURLToPath(new URL('./src/core', import.meta.url)),
      '@assets': fileURLToPath(new URL('./src/assets', import.meta.url)),
      '@styles': fileURLToPath(new URL('./src/assets/styles', import.meta.url)),
      '@themeConfig': fileURLToPath(new URL('./themeConfig.ts', import.meta.url)),
      '@theme-variables': fileURLToPath(new URL('./src/assets/styles/variables/_template.scss', import.meta.url)),
    },
  },
  server: {
    host: ADMIN_HOST, // resolves to 127.0.0.1 via /etc/hosts; never exposed publicly
    port: 5180,
    strictPort: true,
    allowedHosts: [ADMIN_HOST],
    proxy: {
      // Same-origin for the browser; changeOrigin sets Host so Laravel binds the admin portal.
      '/api': { target: `http://${ADMIN_HOST}`, changeOrigin: true },
      // Uploaded photos (member and staff avatars) live in Laravel's public storage.
      '/storage': { target: `http://${ADMIN_HOST}`, changeOrigin: true },
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 900,
  },
}))
