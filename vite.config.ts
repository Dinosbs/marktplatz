import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

/** Meldet die Schriften gleich im HTML an. Sonst entdeckt der Browser sie erst, wenn das CSS da ist. */
function preloadFonts(): Plugin {
  const wanted = /barlow-latin-(400|600)-normal.*woff2$|barlow-semi-condensed-latin-(600|700)-normal.*woff2$/
  let base = '/'
  return {
    name: 'marktplatz-preload-fonts',
    configResolved: (c) => void (base = c.base),
    transformIndexHtml: {
      order: 'post',
      handler: (_html, { bundle }) =>
        Object.keys(bundle ?? {})
          .filter((f) => wanted.test(f))
          .map((f) => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: true, href: base + f }, injectTo: 'head' as const })),
    },
  }
}

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url))

// `vite build --mode demo` erzeugt EINE HTML-Datei ohne Server-Abhängigkeit
// (Doppelklick genügt). Der normale Build ist eine gewöhnliche SPA.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const demo = mode === 'demo'
  return {
    plugins: [vue(), demo ? viteSingleFile() : preloadFonts()],
    resolve: {
      alias: {
        '#backend': path(env.VITE_API_MODE === 'http' ? './src/api/http.ts' : './src/api/mock/index.ts'),
        '@': path('./src'),
      },
    },
    build: {
      target: 'es2022',
      outDir: demo ? 'dist-demo' : 'dist',
      // Eine CSS-Datei statt vieler kleiner: weniger Anfragen vor dem ersten Bild.
      cssCodeSplit: false,
      assetsInlineLimit: demo ? 100_000_000 : 0,
      ...(demo
        ? {}
        : {
            rolldownOptions: {
              output: {
                codeSplitting: {
                  groups: [
                    // Ändert sich selten und bleibt deshalb lange im Browser-Cache
                    { name: 'vendor', test: /node_modules[\\/](@vue|vue|vue-router|pinia)[\\/]/, priority: 2 },
                    // Von mehreren Seiten genutzte Bausteine in einer Datei
                    { name: 'common', test: /src[\\/](components|composables|config|lib|stores)[\\/]|bootstrap-icons/, minShareCount: 2, priority: 1 },
                  ],
                },
              },
            },
          }),
    },
    server: {
      port: 5199,
      // Echtes Backend beim Entwickeln: DEV_API_TARGET=https://… in .env.local eintragen
      ...(env.DEV_API_TARGET ? { proxy: { '/api': { target: env.DEV_API_TARGET, changeOrigin: true } } } : {}),
    },
  }
})
