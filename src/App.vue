<script setup lang="ts">
import { defineAsyncComponent, onBeforeUnmount } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { api } from '@/api'
import ConfirmHost from '@/components/base/ConfirmHost.vue'
import ToastHost from '@/components/base/ToastHost.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import MobileTabBar from '@/components/layout/MobileTabBar.vue'
import SearchOverlay from '@/components/layout/SearchOverlay.vue'
import ContactHost from '@/components/listing/ContactHost.vue'
import BannerRails from '@/components/store/BannerRails.vue'
import { useSession } from '@/stores/session'
import { useUi } from '@/stores/ui'

const route = useRoute()
const session = useSession()
const ui = useUi()
// Die Abfrage steht bewusst hier: Ohne Studio fallen auch die Demodaten aus dem Build.
const BrandingStudio = import.meta.env.VITE_SHOW_STUDIO === 'true' ? defineAsyncComponent(() => import('@/components/layout/BrandingStudio.vue')) : null

// Neue Nachrichten: in der Demo simuliert, im Echtbetrieb Server-Sent Events (api/http.ts).
const stop = api.subscribe(async ({ kind, conversation }) => {
  if (kind !== 'message' || route.params.id === conversation.id) return
  session.unread += 1
  const u = await session.getUser(conversation.partnerId)
  ui.toast(`${u.firstName} hat geantwortet`, { icon: 'chat-dots-fill', action: { label: 'Lesen', to: `/nachrichten/${conversation.id}` } })
})
onBeforeUnmount(stop)
</script>

<template>
  <a href="#inhalt" class="skip" @click.prevent="($refs.main as HTMLElement).focus()">Zum Inhalt springen</a>
  <AppHeader />
  <main id="inhalt" ref="main" tabindex="-1">
    <BannerRails />
    <RouterView v-slot="{ Component }">
      <component :is="Component" :key="route.name === 'listing' || route.name === 'profile' ? route.path : String(route.name)" />
    </RouterView>
  </main>
  <AppFooter v-if="!route.meta.fullHeight" />
  <MobileTabBar />
  <SearchOverlay />
  <ContactHost />
  <ConfirmHost />
  <component :is="BrandingStudio" v-if="BrandingStudio" />
  <ToastHost />
</template>

<style>
main { position: relative; min-height: 60vh; outline: none; }
.skip { position: fixed; z-index: 100; left: 16px; top: -80px; padding: 12px 20px; border-radius: var(--r-s); background: var(--brand-deep); color: #fff; transition: top var(--t-base); }
.skip:focus { top: 16px; }
</style>
