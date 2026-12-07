<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import AppButton from '@/components/base/AppButton.vue'
import AppChip from '@/components/base/AppChip.vue'
import AppIcon from '@/components/base/AppIcon.vue'
import AppOverlay from '@/components/base/AppOverlay.vue'
import AppSelect from '@/components/base/AppSelect.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import FilterPanel from '@/components/listing/FilterPanel.vue'
import ListingGrid from '@/components/listing/ListingGrid.vue'
import StoreShelf from '@/components/store/StoreShelf.vue'
import { usePagedQuery } from '@/composables/usePagedQuery'
import { useQuery } from '@/composables/useQuery'
import { categoryLabel } from '@/config/categories'
import { typeDef, WEEKDAYS } from '@/config/listing-types'
import { plural } from '@/lib/format'
import { useSession } from '@/stores/session'
import { useUi } from '@/stores/ui'
import type { Intent, ListingQuery, ListingTypeId, StoreQuery } from '@/types'

const route = useRoute()
const router = useRouter()
const session = useSession()
const ui = useUi()

/** Die URL ist der Zustand: Filter sind teilbar, Zurück-Taste funktioniert. */
const params = ref<Record<string, string>>({})
watch(
  () => route.query,
  (q) => {
    if (route.name !== 'browse') return
    params.value = Object.fromEntries(Object.entries(q).filter(([, v]) => typeof v === 'string' && v)) as Record<string, string>
  },
)
params.value = Object.fromEntries(Object.entries(route.query).filter(([, v]) => typeof v === 'string' && v)) as Record<string, string>

const split = (v?: string) => (v ? v.split(',') : undefined)
const query = computed<ListingQuery>(() => {
  const p = params.value
  return {
    q: p.q,
    types: split(p.typ) as ListingTypeId[] | undefined,
    intent: p.art as Intent | undefined,
    category: p.kat,
    priceMin: p.von ? Number(p.von) : undefined,
    priceMax: p.bis ? Number(p.bis) : undefined,
    freeOnly: p.gratis === '1',
    withImage: p.bild === '1',
    locationIds: split(p.ort),
    condition: split(p.zustand),
    days: split(p.tage),
    sort: p.sort as ListingQuery['sort'],
  }
})
const { data, loading, done, more } = usePagedQuery(() => JSON.stringify(query.value), (page, pageSize) => api.searchListings({ ...query.value, page, pageSize }))

function patch(p: Record<string, string | undefined>) {
  const next: Record<string, string | undefined> = { ...params.value, ...p }
  for (const k of Object.keys(next)) if (!next[k]) delete next[k]
  void router.replace({ name: 'browse', query: next as Record<string, string> })
  if (window.scrollY > 240) window.scrollTo({ top: 0, behavior: 'smooth' })
}

const def = computed(() => (params.value.typ && !params.value.typ.includes(',') ? typeDef(params.value.typ as ListingTypeId) : null))
const heading = computed(() => (params.value.q ? `„${params.value.q}“` : params.value.kat ? categoryLabel(params.value.kat) : (def.value?.label ?? (params.value.art === 'search' ? 'Gesuche' : params.value.art === 'offer' ? 'Angebote' : 'Alle Anzeigen'))))

/** Vorschläge aus dem Online-Shop, passend zur Suche. */
const storeQuery = computed<StoreQuery>(() => ({ type: def.value?.id, category: params.value.kat, q: params.value.q, limit: 6 }))
const { data: storeItems } = useQuery(() => `store:${JSON.stringify(storeQuery.value)}`, () => api.getStoreItems(storeQuery.value))
const storeCards = computed(() => (session.tenant.features.store && !params.value.gratis && params.value.art !== 'search' ? storeItems.value : undefined))

const num = (v: string) => Number(v).toLocaleString('de-DE')
const chips = computed(() => {
  const p = params.value
  const out: { key: string; label: string; value?: string }[] = []
  if (p.q) out.push({ key: 'q', label: `„${p.q}“` })
  if (p.q && def.value) out.push({ key: 'typ', label: def.value.label })
  if (p.art) out.push({ key: 'art', label: p.art === 'search' ? 'Gesuche' : 'Angebote' })
  if (p.kat) out.push({ key: 'kat', label: categoryLabel(p.kat) })
  if (p.von || p.bis) out.push({ key: 'preis', label: p.von && p.bis ? `${num(p.von)} bis ${num(p.bis)} €` : p.von ? `ab ${num(p.von)} €` : `bis ${num(p.bis!)} €` })
  split(p.ort)?.forEach((v) => out.push({ key: 'ort', value: v, label: session.locationName(v) }))
  split(p.zustand)?.forEach((v) => out.push({ key: 'zustand', value: v, label: v }))
  split(p.tage)?.forEach((v) => out.push({ key: 'tage', value: v, label: WEEKDAYS.find((w) => w.value === v)?.label ?? v }))
  if (p.gratis) out.push({ key: 'gratis', label: 'Kostenlos' })
  if (p.bild) out.push({ key: 'bild', label: 'Mit Bild' })
  return out
})
function removeChip(c: { key: string; value?: string }) {
  if (c.key === 'preis') patch({ von: undefined, bis: undefined })
  else if (c.value) patch({ [c.key]: split(params.value[c.key])!.filter((v) => v !== c.value).join(',') })
  else patch({ [c.key]: undefined })
}
const clearAll = () => router.replace({ name: 'browse', query: params.value.typ ? { typ: params.value.typ } : {} })

const sort = computed({ get: () => (params.value.sort ?? 'new') as NonNullable<ListingQuery['sort']>, set: (v) => patch({ sort: v === 'new' ? undefined : v }) })
const sortOptions: { value: NonNullable<ListingQuery['sort']>; label: string }[] = [
  { value: 'new', label: 'Neueste zuerst' },
  { value: 'priceAsc', label: 'Günstigste zuerst' },
  { value: 'priceDesc', label: 'Teuerste zuerst' },
  { value: 'popular', label: 'Oft gemerkt' },
]

const filterOpen = ref(false)
const saved = ref(false)
watch(params, () => (saved.value = false))
async function saveSearch() {
  saved.value = true
  const label = [params.value.q, def.value?.label, ...chips.value.filter((c) => !['q', 'typ'].includes(c.key)).map((c) => c.label)].filter(Boolean).join(', ') || 'Alle Anzeigen'
  await api.saveSearch(label, { ...params.value })
  ui.toast('Suche gespeichert. Wir melden uns bei neuen Treffern.', { icon: 'bookmark-fill', action: { label: 'Ansehen', to: '/merkliste?tab=suchen' } })
}

/* Nachladen beim Scrollen */
const sentinel = ref<HTMLElement>()
let io: IntersectionObserver | undefined
onMounted(async () => {
  await nextTick()
  io = new IntersectionObserver(([e]) => void (e?.isIntersecting && more()), { rootMargin: '800px' })
  if (sentinel.value) io.observe(sentinel.value)
})
// Nach jeder Seite neu prüfen: Auf sehr hohen Bildschirmen ist das Ende sonst schon im Bild, und nichts passiert mehr.
watch(
  [data, loading],
  () => {
    if (!sentinel.value || loading.value) return
    io?.unobserve(sentinel.value)
    io?.observe(sentinel.value)
  },
  { flush: 'post' },
)
onBeforeUnmount(() => io?.disconnect())
</script>

<template>
  <div class="wrap browse">
    <aside class="browse__side" aria-label="Filter"><FilterPanel :query="params" @patch="patch" /></aside>

    <div class="browse__main">
      <div class="browse__head">
        <div>
          <h1>{{ heading }}</h1>
          <p class="muted num" aria-live="polite">{{ data ? plural(data.total, 'Anzeige', 'Anzeigen') : '\u00a0' }}</p>
        </div>
        <div class="browse__tools">
          <AppButton variant="secondary" size="s" icon="sliders2" class="browse__filterbtn" @click="filterOpen = true">Filter<template v-if="chips.length"> ({{ chips.length }})</template></AppButton>
          <AppButton variant="ghost" size="s" :icon="saved ? 'bookmark-fill' : 'bookmark'" :disabled="saved" @click="saveSearch">{{ saved ? 'Gespeichert' : 'Suche speichern' }}</AppButton>
          <AppSelect v-model="sort" compact align="end" label="Sortierung" :options="sortOptions" />
        </div>
      </div>

      <TransitionGroup v-if="chips.length" tag="div" name="flip" class="browse__chips">
        <AppChip v-for="c in chips" :key="c.key + (c.value ?? '')" removable active @click="removeChip(c)">{{ c.label }}</AppChip>
        <button key="clear" type="button" class="link" @click="clearAll">Alle Filter löschen</button>
      </TransitionGroup>

      <div :class="['browse__results', { 'is-loading': loading && data }]">
        <EmptyState v-if="data && !data.total" icon="search" title="Noch nichts dabei" text="Lockere die Filter, oder häng selbst ein Gesuch ans Brett. Oft meldet sich jemand noch am selben Tag.">
          <AppButton v-if="chips.length" variant="secondary" @click="clearAll">Filter löschen</AppButton>
          <AppButton icon="plus-lg" :to="{ name: 'create', query: { text: params.q ? `Suche ${params.q}` : undefined, typ: params.typ, art: 'search' } }">Gesuch aufgeben</AppButton>
        </EmptyState>
        <ListingGrid v-else :items="data?.items" :store="storeCards" :loading="loading" :skeletons="9" eager />
        <StoreShelf v-if="data && !data.total" title="Vielleicht gibt es das in der Vorteilswelt" text="Neu und mit Rabatt aus eurem Online-Shop." :query="{ ...storeQuery, limit: 10 }" />
      </div>
      <div ref="sentinel" />
      <p v-if="data && data.total > 6 && done" class="browse__end muted"><AppIcon name="check2-circle" />Das war alles. Morgen hängt bestimmt Neues da.</p>
    </div>

    <AppOverlay :open="filterOpen" title="Filter" kind="drawer" @close="filterOpen = false">
      <FilterPanel :query="params" @patch="patch" />
      <template #footer><AppButton block @click="filterOpen = false">{{ data ? plural(data.total, 'Anzeige', 'Anzeigen') : '' }} zeigen</AppButton></template>
    </AppOverlay>
  </div>
</template>

<style>
.browse { display: grid; grid-template-columns: 268px minmax(0, 1fr); gap: clamp(28px, 3.4vw, 52px); padding-top: var(--s-8); }
.browse__side { position: sticky; top: calc(var(--header-h) + var(--nav-h) + 24px); align-self: start; max-height: calc(100dvh - var(--header-h) - var(--nav-h) - 40px); overflow: auto; padding: 4px 14px 24px; margin-inline: -14px; scrollbar-width: thin; }
.browse__head { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--s-4); flex-wrap: wrap; margin-bottom: var(--s-5); }
.browse__head h1 { font-size: clamp(28px, 3vw, 38px); overflow-wrap: anywhere; }
.browse__tools { display: flex; align-items: center; gap: 8px; }
.browse__filterbtn { display: none; }
.browse__chips { position: relative; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; margin-bottom: var(--s-5); }
.browse__chips .chip { min-height: 36px; background: var(--brand-soft); color: var(--brand-text); }
.browse__chips .chip:hover { background: var(--brand-line); }
.browse__chips .link { padding: 6px; }
.browse__results { transition: opacity var(--t-base); min-height: 50vh; }
.browse__results.is-loading { opacity: 0.6; }
.browse__results .shelf { margin-top: var(--s-10); }
.browse__end { display: flex; justify-content: center; align-items: center; gap: 10px; padding-top: var(--s-10); }
@media (max-width: 980px) {
  .browse { grid-template-columns: minmax(0, 1fr); padding-top: var(--s-5); }
  .browse__side { display: none; }
  .browse__filterbtn { display: inline-flex; }
  .browse__tools { width: 100%; overflow: visible; }
  .browse__tools .select { margin-left: auto; }
  .browse__tools .btn--ghost { padding-inline: 10px; }
}
@media (max-width: 520px) {
  .browse__tools .btn--ghost .btn__label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
}
</style>
