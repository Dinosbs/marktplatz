<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import AppButton from '@/components/base/AppButton.vue'
import AppIcon from '@/components/base/AppIcon.vue'
import AppPopover from '@/components/base/AppPopover.vue'
import AppTabs from '@/components/base/AppTabs.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import IconButton from '@/components/base/IconButton.vue'
import { useQuery } from '@/composables/useQuery'
import { typeDef } from '@/config/listing-types'
import { formatPrice, listingTitle, plural } from '@/lib/format'
import { imageUrl } from '@/lib/images'
import { useUi } from '@/stores/ui'
import type { Listing, ListingStatus } from '@/types'

type Tab = 'active' | 'draft' | 'closed'
const ui = useUi()
const route = useRoute()
const router = useRouter()
const { data } = useQuery('mine', () => api.getMyListings())

const tab = computed<Tab>({ get: () => (['draft', 'closed'].includes(String(route.query.tab)) ? (route.query.tab as Tab) : 'active'), set: (v) => void router.replace({ query: v === 'active' ? {} : { tab: v } }) })
const groups = computed(() => {
  const all = data.value ?? []
  return { active: all.filter((l) => ['active', 'reserved', 'paused'].includes(l.status)), draft: all.filter((l) => l.status === 'draft'), closed: all.filter((l) => l.status === 'closed') }
})
const tabs = computed(() => [
  { value: 'active' as Tab, label: 'Online', count: groups.value.active.length },
  { value: 'draft' as Tab, label: 'Entwürfe', count: groups.value.draft.length },
  { value: 'closed' as Tab, label: 'Beendet', count: groups.value.closed.length },
])
const busy = ref('')

const STATUS: Record<ListingStatus, string> = { active: 'Online', reserved: 'Reserviert', paused: 'Pausiert', draft: 'Entwurf', closed: 'Beendet' }
const DONE: Record<ListingStatus, string> = { active: 'Die Anzeige ist online', reserved: 'Als reserviert markiert', paused: 'Pausiert. Niemand sieht die Anzeige gerade.', draft: 'Als Entwurf gespeichert', closed: 'Anzeige beendet' }
const daysLeft = (l: Listing) => Math.max(0, Math.ceil((new Date(l.expiresAt).getTime() - Date.now()) / 86400_000))

async function setStatus(l: Listing, status: ListingStatus, undo = true) {
  const before = l.status
  busy.value = l.id
  const next = await api.updateListing(l.id, status === 'active' && before === 'closed' ? { status, createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 60 * 86400_000).toISOString() } : { status })
  data.value = data.value!.map((x) => (x.id === l.id ? next : x))
  busy.value = ''
  ui.toast(DONE[status], { icon: status === 'paused' ? 'pause' : 'check-circle-fill', action: undo ? { label: 'Rückgängig', run: () => void setStatus(next, before, false) } : undefined })
}
async function remove(l: Listing) {
  if (!(await ui.confirm({ title: 'Anzeige löschen?', text: `„${listingTitle(l)}“ wird mit allen Fotos entfernt. Das lässt sich nicht rückgängig machen.`, confirmLabel: 'Löschen', danger: true }))) return
  await api.deleteListing(l.id)
  data.value = data.value!.filter((x) => x.id !== l.id)
  ui.toast('Anzeige gelöscht', { icon: 'trash3' })
}
</script>

<template>
  <div class="wrap mine">
    <div class="page-head"><h1>Meine Anzeigen</h1><AppButton icon="plus-lg" to="/inserieren">Anzeige aufgeben</AppButton></div>
    <AppTabs v-model="tab" :tabs="tabs" label="Status" class="page-tabs" />

    <div v-if="!data" class="stack-list"><div v-for="n in 3" :key="n" class="skeleton" style="height: 132px; border-radius: var(--r-l)" /></div>
    <EmptyState v-else-if="!groups[tab].length" :icon="tab === 'draft' ? 'pencil' : 'pin-angle'" :title="tab === 'active' ? 'Gerade hängt nichts von dir' : tab === 'draft' ? 'Keine Entwürfe' : 'Noch nichts beendet'" :text="tab === 'active' ? 'Was steht bei dir im Keller? Fährst du morgen nach Hause? Ein Satz genügt.' : tab === 'draft' ? 'Angefangene Anzeigen kannst du hier weiterschreiben.' : 'Verkauft, verschenkt, erledigt: Beendete Anzeigen findest du hier wieder.'"><AppButton v-if="tab === 'active'" icon="plus-lg" to="/inserieren">Anzeige aufgeben</AppButton></EmptyState>

    <TransitionGroup v-else name="flip" tag="ul" class="stack-list">
      <li v-for="l in groups[tab]" :key="l.id" :class="['row panel', `row--${l.status}`]">
        <RouterLink :to="l.status === 'draft' ? `/inserieren/${l.id}` : `/anzeige/${l.id}`" class="row__pic" tabindex="-1" aria-hidden="true"><img v-if="l.images[0]" :src="imageUrl(l.images[0], 320)" alt="" loading="lazy" /><AppIcon v-else :name="typeDef(l.type).icon" /></RouterLink>
        <div class="row__main">
          <p class="row__meta"><span :class="['dot', `dot--${l.status}`]">{{ STATUS[l.status] }}</span><span v-if="l.status === 'active' || l.status === 'reserved'">noch {{ plural(daysLeft(l), 'Tag', 'Tage') }}</span></p>
          <h2><RouterLink :to="l.status === 'draft' ? `/inserieren/${l.id}` : `/anzeige/${l.id}`">{{ listingTitle(l) }}</RouterLink></h2>
          <p class="row__price num">{{ formatPrice(l.price) || typeDef(l.type).label }}</p>
        </div>
        <dl v-if="l.status !== 'draft'" class="row__stats num">
          <div><dt><AppIcon name="eye" /><span class="sr">Aufrufe</span></dt><dd>{{ l.views }}</dd></div>
          <div><dt><AppIcon name="heart" /><span class="sr">Gemerkt</span></dt><dd>{{ l.favoriteCount }}</dd></div>
          <div><dt><AppIcon name="chat-dots" /><span class="sr">Nachrichten</span></dt><dd>{{ l.messageCount }}</dd></div>
        </dl>
        <div class="row__act">
          <AppButton v-if="l.status === 'draft'" size="s" icon="pencil" :to="`/inserieren/${l.id}`">Weiterschreiben</AppButton>
          <AppButton v-else-if="l.status === 'closed'" size="s" variant="soft" icon="arrow-repeat" :loading="busy === l.id" @click="setStatus(l, 'active')">Wieder online</AppButton>
          <AppButton v-else-if="l.status === 'paused'" size="s" variant="soft" icon="play" :loading="busy === l.id" @click="setStatus(l, 'active')">Fortsetzen</AppButton>
          <AppButton v-else-if="l.status === 'reserved'" size="s" variant="soft" :loading="busy === l.id" @click="setStatus(l, 'closed')">Erledigt</AppButton>
          <AppButton v-else size="s" variant="soft" :loading="busy === l.id" @click="setStatus(l, 'reserved')">Reservieren</AppButton>
          <AppPopover align="end" :width="220">
            <template #trigger="{ toggle, open }"><IconButton icon="three-dots" :label="`Mehr zu ${listingTitle(l)}`" :aria-expanded="open" @click="toggle" /></template>
            <template #default="{ close }">
              <RouterLink :to="`/inserieren/${l.id}`" class="menu-item"><AppIcon name="pencil" />Bearbeiten</RouterLink>
              <button v-if="l.status === 'reserved'" type="button" class="menu-item" @click="(close(), setStatus(l, 'active'))"><AppIcon name="arrow-counterclockwise" />Freigeben</button>
              <button v-if="l.status === 'active'" type="button" class="menu-item" @click="(close(), setStatus(l, 'paused'))"><AppIcon name="pause" />Pausieren</button>
              <button v-if="l.status !== 'closed' && l.status !== 'draft'" type="button" class="menu-item" @click="(close(), setStatus(l, 'closed'))"><AppIcon name="check2-circle" />Beenden</button>
              <div class="menu-sep" />
              <button type="button" class="menu-item menu-item--danger" @click="(close(), remove(l))"><AppIcon name="trash3" />Löschen</button>
            </template>
          </AppPopover>
        </div>
      </li>
    </TransitionGroup>
  </div>
</template>

<style>
.row { display: grid; grid-template-columns: 148px minmax(0, 1fr) auto auto; align-items: center; gap: 22px; padding: 12px 18px 12px 12px; transition: box-shadow var(--t-base); }
.row:hover { box-shadow: var(--shadow-2), 0 0 0 1px transparent; }
.row:has([aria-expanded='true']) { z-index: 5; }
.row__pic { display: grid; place-items: center; aspect-ratio: 4 / 3; border-radius: var(--r-m); overflow: hidden; background: var(--brand-soft); color: var(--brand-text); font-size: 30px; }
.row__pic img { width: 100%; height: 100%; object-fit: cover; transition: transform 700ms var(--ease-out), filter var(--t-base); }
.row:hover .row__pic img { transform: scale(1.05); }
.row--closed .row__pic img,
.row--paused .row__pic img { filter: grayscale(0.9); opacity: 0.75; }
.row__meta { display: flex; gap: 14px; font-size: 15px; color: var(--ink-3); }
.row h2 { font-size: 21px; margin-block: 3px 4px; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.row h2 a:hover { color: var(--brand-text); }
.row__price { font-weight: 500; color: var(--ink-2); }
.dot { display: inline-flex; align-items: center; gap: 8px; font-weight: 500; color: var(--ink-2); }
.dot::before { content: ''; width: 9px; height: 9px; border-radius: 50%; background: var(--ink-3); }
.dot--active::before { background: var(--success); }
.dot--reserved::before { background: var(--brand-solid); }
.dot--paused::before { background: none; box-shadow: inset 0 0 0 2px var(--ink-3); }
.row__stats { display: flex; gap: 24px; color: var(--ink-2); }
.row__stats div { display: flex; align-items: center; gap: 9px; min-width: 46px; }
.row__stats dt { display: grid; color: var(--ink-3); }
.row__act { display: flex; align-items: center; gap: 4px; padding-left: 8px; }
.menu-item--danger { color: var(--danger); }
@media (max-width: 860px) {
  .row { grid-template: 'pic main' auto 'foot foot' auto / 104px minmax(0, 1fr); gap: 8px 16px; padding: 12px; }
  .row__stats { grid-area: foot; gap: 6px; padding-left: 4px; font-size: 15px; pointer-events: none; }
  .row__stats div { min-width: 38px; gap: 6px; }
  .row__act { grid-area: foot; justify-self: end; padding: 0; }
  .row h2 { font-size: 18px; }
}
</style>
