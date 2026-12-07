import '@fontsource/barlow/400.css'
import '@fontsource/barlow/500.css'
import '@fontsource/barlow/600.css'
import '@fontsource/barlow-semi-condensed/500.css'
import '@fontsource/barlow-semi-condensed/600.css'
import '@fontsource/barlow-semi-condensed/700.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/motion.css'

import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from './App.vue'
import { preloadViews, router } from './router'
import { useSession } from './stores/session'

async function start() {
  const app = createApp(App)
  app.use(createPinia())
  // Mandant und angemeldete Person müssen vor dem ersten Rendern feststehen (kein Farbflackern).
  await useSession().boot()
  app.use(router)
  await router.isReady()
  app.mount('#app')
  preloadViews()
}

start().catch((err: unknown) => {
  console.error(err)
  document.body.innerHTML = '<p style="font:16px/1.5 sans-serif;padding:48px;max-width:480px">Der Marktplatz ist gerade nicht erreichbar. Bitte lade die Seite neu oder versuch es in ein paar Minuten noch einmal.</p>'
})
