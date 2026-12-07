<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import AppIcon from '@/components/base/AppIcon.vue'
import type { IconName } from '@/components/base/icons'
import { useSession } from '@/stores/session'

const session = useSession()
const route = useRoute()
const tabs = computed<{ to: string; name: string[]; icon: IconName; on: IconName; label: string; badge?: number }[]>(() => [
  { to: '/', name: ['home'], icon: 'house-door', on: 'house-door-fill', label: 'Start' },
  { to: '/anzeigen', name: ['browse', 'listing'], icon: 'grid', on: 'grid-fill', label: 'Stöbern' },
  { to: '/inserieren', name: ['create'], icon: 'plus-lg', on: 'plus-lg', label: 'Inserieren' },
  { to: '/nachrichten', name: ['messages'], icon: 'chat-dots', on: 'chat-dots-fill', label: 'Chats', badge: session.unread },
  // Mit Vorteilswelt rückt sie an diese Stelle. "Meins" steckt dann im Profilbild oben rechts.
  ...(session.tenant.links.portal ? [] : [{ to: '/meine-anzeigen', name: ['mine', 'settings'], icon: 'person' as const, on: 'person-fill' as const, label: 'Meins' }]),
])
</script>

<template>
  <nav class="tabbar" aria-label="Hauptnavigation">
    <RouterLink v-for="t in tabs" :key="t.to" :to="t.to" :class="['tabbar__tab', { on: t.name.includes(String(route.name)), 'tabbar__tab--plus': t.to === '/inserieren' }]">
      <span class="tabbar__icon"><AppIcon :name="t.name.includes(String(route.name)) ? t.on : t.icon" /><i v-if="t.badge" class="num">{{ t.badge }}</i></span>
      {{ t.label }}
    </RouterLink>
    <a v-if="session.tenant.links.portal" :href="session.tenant.links.portal" class="tabbar__tab tabbar__tab--portal"><span class="tabbar__icon"><AppIcon name="bag" /></span>Vorteilswelt</a>
  </nav>
</template>

<style>
.tabbar { display: none; }
@media (max-width: 760px) {
  .tabbar { position: fixed; inset: auto 0 0; z-index: 45; display: grid; grid-template-columns: repeat(5, 1fr); height: var(--tabbar-h); padding: 6px 6px env(safe-area-inset-bottom); background: rgb(255 255 255 / 0.94); backdrop-filter: blur(14px); box-shadow: 0 -1px 0 var(--line); view-transition-name: tab-bar; }
  .tabbar__tab { display: grid; justify-items: center; align-content: center; gap: 2px; font-size: 12px; font-weight: 500; color: var(--ink-3); transition: color var(--t-fast); }
  .tabbar__icon { position: relative; display: grid; place-items: center; width: 52px; height: 28px; font-size: 18px; border-radius: 14px; transition: background var(--t-base), transform 380ms var(--ease-spring); }
  .tabbar__tab:active .tabbar__icon { transform: scale(0.86); }
  .tabbar__tab.on { color: var(--brand-text); }
  .tabbar__tab--plus .tabbar__icon { background: var(--brand-solid); color: var(--on-brand); }
  .tabbar__tab--portal { color: var(--ink); font-weight: 600; }
  .tabbar__tab--portal .tabbar__icon { background: var(--accent); color: var(--on-accent); }
  .tabbar__icon i { position: absolute; top: -3px; right: 6px; min-width: 18px; height: 18px; padding-inline: 4px; border-radius: 9px; background: var(--heart); color: #fff; font: 600 11.5px/18px var(--font-body); text-align: center; box-shadow: 0 0 0 2px #fff; }
}
</style>
