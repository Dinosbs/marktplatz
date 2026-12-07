<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import AppAvatar from '@/components/base/AppAvatar.vue'
import AppButton from '@/components/base/AppButton.vue'
import AppIcon from '@/components/base/AppIcon.vue'
import AppTabs from '@/components/base/AppTabs.vue'
import AppToggle from '@/components/base/AppToggle.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import IconButton from '@/components/base/IconButton.vue'
import ListingGrid from '@/components/listing/ListingGrid.vue'
import { useQuery } from '@/composables/useQuery'
import { fullName, plural } from '@/lib/format'
import { useSession } from '@/stores/session'
import { useUi } from '@/stores/ui'
import type { SavedSearch, User } from '@/types'

type Tab = 'anzeigen' | 'suchen' | 'personen'
const session = useSession()
const ui = useUi()
const route = useRoute()
const router = useRouter()
const tab = computed<Tab>({ get: () => (['suchen', 'personen'].includes(String(route.query.tab)) ? (route.query.tab as Tab) : 'anzeigen'), set: (v) => void router.replace({ query: v === 'anzeigen' ? {} : { tab: v } }) })

const { data, loading } = useQuery('favorites', () => api.searchListings({ ids: [...session.favorites], pageSize: 200 }))
const items = computed(() => data.value?.items.filter((l) => session.favorites.has(l.id)))
const { data: searches } = useQuery('searches', () => api.getSavedSearches())
/** Auch nach dem Entfolgen stehen lassen, damit man es sich anders überlegen kann. */
const people = ref<User[]>([])
void Promise.all([...session.follows].map((id) => session.getUser(id))).then((u) => (people.value = u))

const tabs = computed(() => [
  { value: 'anzeigen' as Tab, label: 'Anzeigen', count: session.favorites.size, icon: 'heart' as const },
  { value: 'suchen' as Tab, label: 'Gespeicherte Suchen', count: searches.value?.length ?? 0, icon: 'bookmark' as const },
  ...(session.tenant.features.follow ? [{ value: 'personen' as Tab, label: 'Personen', count: session.follows.size, icon: 'people' as const }] : []),
])
async function setNotify(s: SavedSearch, notify: boolean) {
  searches.value = searches.value!.map((x) => (x.id === s.id ? { ...x, notify } : x))
  await api.updateSavedSearch(s.id, { notify })
}
async function removeSearch(s: SavedSearch) {
  searches.value = searches.value!.filter((x) => x.id !== s.id)
  await api.deleteSavedSearch(s.id)
  ui.toast('Suche gelöscht', { action: { label: 'Rückgängig', run: async () => (searches.value = [await api.saveSearch(s.label, s.query), ...searches.value!]) } })
}
</script>

<template>
  <div class="wrap">
    <div class="page-head"><h1>Merkliste</h1></div>
    <AppTabs v-model="tab" :tabs="tabs" label="Merkliste" class="page-tabs" />

    <template v-if="tab === 'anzeigen'">
      <EmptyState v-if="items && !items.length" icon="heart" title="Noch nichts gemerkt" text="Tippe bei einer Anzeige auf das Herz, dann findest du sie hier wieder."><AppButton :to="{ name: 'browse' }">Anzeigen ansehen</AppButton></EmptyState>
      <ListingGrid v-else :items="items" :loading="loading" :skeletons="4" />
    </template>

    <template v-else-if="tab === 'suchen'">
      <EmptyState v-if="searches && !searches.length" icon="bookmark" title="Keine gespeicherten Suchen" text="Such nach etwas und speichere die Suche. Sobald es jemand einstellt, bekommst du Bescheid."><AppButton :to="{ name: 'browse' }">Suche starten</AppButton></EmptyState>
      <TransitionGroup v-else name="flip" tag="ul" class="stack-list">
        <li v-for="s in searches ?? []" :key="s.id" class="panel saved">
          <RouterLink :to="{ name: 'browse', query: s.query }" class="saved__link"><span class="saved__icon"><AppIcon name="search" /></span><span><strong>{{ s.label }}</strong><span :class="s.newHits ? 'saved__new' : 'muted'">{{ s.newHits ? plural(s.newHits, 'neuer Treffer', 'neue Treffer') : 'Nichts Neues' }}</span></span></RouterLink>
          <AppToggle :model-value="s.notify" label="Bescheid geben" @update:model-value="setNotify(s, $event)" />
          <IconButton icon="trash3" :label="`Suche ${s.label} löschen`" @click="removeSearch(s)" />
        </li>
      </TransitionGroup>
    </template>

    <template v-else>
      <EmptyState v-if="!people.length" icon="people" title="Du folgst noch niemandem" text="Wenn du jemandem folgst, siehst du neue Anzeigen dieser Person zuerst." />
      <ul v-else class="people">
        <li v-for="u in people" :key="u.id" class="panel person">
          <RouterLink :to="`/profil/${u.id}`"><AppAvatar :user="u" :size="72" /><strong>{{ fullName(u) }}</strong><span class="muted">{{ u.department }}, {{ session.locationName(u.locationId) }}</span></RouterLink>
          <AppButton size="s" :variant="session.follows.has(u.id) ? 'secondary' : 'primary'" :icon="session.follows.has(u.id) ? 'person-check-fill' : 'person-plus'" @click="session.toggleFollow(u)">{{ session.follows.has(u.id) ? 'Folge ich' : 'Folgen' }}</AppButton>
        </li>
      </ul>
    </template>
  </div>
</template>

<style>
.saved { display: flex; align-items: center; gap: 20px; padding: 12px 14px 12px 12px; }
.saved__link { display: flex; align-items: center; gap: 18px; flex: 1; min-width: 0; border-radius: var(--r-s); }
.saved__link > span:last-child { display: grid; min-width: 0; line-height: 1.4; }
.saved__link strong { font: 600 20px/1.25 var(--font-display); overflow: hidden; text-overflow: ellipsis; }
.saved__link:hover strong { color: var(--brand-text); }
.saved__icon { flex: none; display: grid; place-items: center; width: 56px; height: 56px; border-radius: var(--r-m); background: var(--brand-soft); color: var(--brand-text); font-size: 19px; transition: transform 420ms var(--ease-spring); }
.saved__link:hover .saved__icon { transform: scale(1.06) rotate(-5deg); }
.saved__new { color: var(--brand-text); font-weight: 500; }
.people { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: var(--s-5); }
.person { display: grid; justify-items: center; gap: 18px; padding: 28px 20px 24px; text-align: center; }
.person a { display: grid; justify-items: center; gap: 2px; border-radius: var(--r-s); }
.person strong { margin-top: 12px; font: 600 21px/1.25 var(--font-display); }
.person a:hover strong { color: var(--brand-text); }
.person .avatar { transition: transform 420ms var(--ease-spring); }
.person a:hover .avatar { transform: scale(1.06); }
@media (max-width: 760px) {
  .saved { display: grid; grid-template-columns: 1fr auto; gap: 8px 12px; }
  .saved__link { grid-column: 1 / -1; }
  .saved .toggle { justify-content: flex-end; flex-direction: row-reverse; padding-left: 4px; }
  .people { grid-template-columns: 1fr 1fr; gap: 12px; }
  .person { padding: 20px 12px; }
  .person strong { font-size: 18px; }
  .person .muted { font-size: 14px; }
}
</style>
