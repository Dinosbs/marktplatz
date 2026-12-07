<script setup lang="ts">
/** Suche als Schnellzugriff: "/" öffnet, Pfeiltasten wählen, Enter springt. */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter, type RouteLocationRaw } from 'vue-router'
import { api } from '@/api'
import AppIcon from '@/components/base/AppIcon.vue'
import AppOverlay from '@/components/base/AppOverlay.vue'
import IconButton from '@/components/base/IconButton.vue'
import type { IconName } from '@/components/base/icons'
import { primeCache } from '@/composables/useQuery'
import { typeDef } from '@/config/listing-types'
import { formatPrice, listingTitle, plural } from '@/lib/format'
import { imageUrl } from '@/lib/images'
import { useSession } from '@/stores/session'
import { useUi } from '@/stores/ui'
import type { Listing } from '@/types'

interface Row {
  id: string
  icon: IconName
  label: string
  sub?: string
  image?: string
  to: RouteLocationRaw
  listing?: Listing
  term?: string
}

const ui = useUi()
const session = useSession()
const router = useRouter()
const q = ref('')
const hits = ref<Listing[]>([])
const counts = ref<Record<string, number>>({})
const active = ref(0)
const input = ref<HTMLInputElement>()
const RECENT = 'marktplatz-recent'
const recent = ref<string[]>([])
try {
  recent.value = JSON.parse(localStorage.getItem(RECENT) ?? '[]') as string[]
} catch {
  /* kein Speicher: keine letzten Suchen */
}

function remember(term: string) {
  recent.value = [term, ...recent.value.filter((r) => r !== term)].slice(0, 4)
  try {
    localStorage.setItem(RECENT, JSON.stringify(recent.value))
  } catch {
    /* egal */
  }
}

let timer = 0
watch(q, (v) => {
  clearTimeout(timer)
  active.value = 0
  if (!v.trim()) {
    hits.value = []
    return
  }
  timer = window.setTimeout(async () => {
    const res = await api.searchListings({ q: v.trim(), pageSize: 50 })
    if (q.value === v) hits.value = res.items
  }, 120)
})

watch(
  () => ui.searchOpen,
  async (o) => {
    if (!o) return
    q.value = String(router.currentRoute.value.query.q ?? '')
    active.value = 0
    counts.value = await api.countByType()
    await nextTick()
    input.value?.focus()
    input.value?.select()
  },
)

type Group = { title: string; rows: Row[] }
const groups = computed<Group[]>(() => {
  const term = q.value.trim()
  const filled = (all: Group[]) => all.filter((g) => g.rows.length)
  if (!term) {
    return filled([
      { title: 'Zuletzt gesucht', rows: recent.value.map((r) => ({ id: `r-${r}`, icon: 'clock', label: r, to: { name: 'browse', query: { q: r } }, term: r })) },
      { title: 'Stöbern', rows: session.tenant.listingTypes.map((t) => ({ id: t, icon: typeDef(t).icon, label: typeDef(t).label, sub: plural(counts.value[t] ?? 0, 'Anzeige', 'Anzeigen'), to: { name: 'browse', query: { typ: t } } })) },
    ])
  }
  const byType = new Map<string, number>()
  hits.value.forEach((h) => byType.set(h.type, (byType.get(h.type) ?? 0) + 1))
  return filled([
    {
      title: '',
      rows: [
        { id: 'all', icon: 'search', label: `„${term}“ überall suchen`, sub: hits.value.length ? `${hits.value.length} Treffer` : undefined, to: { name: 'browse', query: { q: term } }, term },
        ...(byType.size > 1 ? [...byType].map(([t, n]) => ({ id: `t-${t}`, icon: typeDef(t as Listing['type']).icon, label: `„${term}“ in ${typeDef(t as Listing['type']).label}`, sub: String(n), to: { name: 'browse', query: { q: term, typ: t } }, term })) : []),
      ],
    },
    {
      title: 'Anzeigen',
      rows: hits.value.slice(0, 5).map((l) => ({ id: l.id, icon: typeDef(l.type).icon, label: listingTitle(l), sub: [formatPrice(l.price), session.locationName(l.locationId)].filter(Boolean).join(' · '), image: l.images[0], to: `/anzeige/${l.id}`, listing: l })),
    },
  ])
})
const flat = computed(() => groups.value.flatMap((g) => g.rows))

function go(r: Row) {
  if (r.term) remember(r.term)
  if (r.listing) primeCache(`listing:${r.listing.id}`, r.listing)
  ui.searchOpen = false
  void router.push(r.to)
}
function key(e: KeyboardEvent) {
  const n = flat.value.length
  if (e.key === 'ArrowDown') active.value = (active.value + 1) % n
  else if (e.key === 'ArrowUp') active.value = (active.value + n - 1) % n
  else if (e.key === 'Enter') {
    const r = flat.value[active.value]
    if (r) go(r)
  } else return
  e.preventDefault()
}

function shortcut(e: KeyboardEvent) {
  const t = e.target as HTMLElement
  if (e.key !== '/' || t.matches('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]')) return
  e.preventDefault()
  ui.searchOpen = true
}
onMounted(() => window.addEventListener('keydown', shortcut))
onBeforeUnmount(() => window.removeEventListener('keydown', shortcut))
</script>

<template>
  <AppOverlay :open="ui.searchOpen" title="Suche" kind="top" :width="720" bare @close="ui.searchOpen = false">
    <div class="so" @keydown="key">
      <div class="so__bar">
        <AppIcon name="search" />
        <input ref="input" v-model="q" type="text" placeholder="Was suchst du?" aria-label="Suchbegriff" autocomplete="off" enterkeyhint="search" role="combobox" aria-expanded="true" aria-controls="so-list" />
        <IconButton icon="x-lg" label="Suche schließen" @click="ui.searchOpen = false" />
      </div>
      <div id="so-list" class="so__list" role="listbox" aria-label="Vorschläge">
        <template v-for="g in groups" :key="g.title">
          <h3 v-if="g.title" class="so__title">{{ g.title }}</h3>
          <button
            v-for="r in g.rows"
            :key="r.id"
            type="button"
            role="option"
            :aria-selected="flat[active]?.id === r.id"
            :class="['so__row', { on: flat[active]?.id === r.id }]"
            tabindex="-1"
            @mousemove="active = flat.indexOf(r)"
            @click="go(r)"
          >
            <img v-if="r.image" :src="imageUrl(r.image, 320)" alt="" />
            <span v-else class="so__icon"><AppIcon :name="r.icon" /></span>
            <span class="so__label">{{ r.label }}</span>
            <span v-if="r.sub" class="so__sub num">{{ r.sub }}</span>
            <AppIcon name="arrow-right" class="so__go" />
          </button>
        </template>
      </div>
    </div>
  </AppOverlay>
</template>

<style>
.ov--top { place-items: start center; padding: 10px 16px; }
.ov--top .ov__panel { width: min(var(--w), 100%); max-height: calc(100dvh - 20px); border-radius: var(--r-xl); overflow: hidden; transform-origin: 50% 30px; }
.ov--top .ov__body { padding: 0; }
.ov--top .ov__grip { display: none; }
.ov-enter-from.ov--top .ov__panel { transform: scale(0.8, 0.86) translateY(-6px); opacity: 0; }
.ov-leave-to.ov--top .ov__panel { transform: scale(0.94) translateY(-6px); opacity: 0; }

.so__bar { display: flex; align-items: center; gap: 14px; padding: 12px 14px 12px 24px; border-bottom: 1px solid var(--line); font-size: 19px; color: var(--brand-text); position: sticky; top: 0; background: var(--surface); z-index: 1; }
.so__bar input { flex: 1; min-width: 0; height: 48px; border: 0; background: none; color: var(--ink); font-size: 20px; }
.so__bar input:focus { outline: none; }
.so__bar .icon-btn { color: var(--ink-3); }
.so__list { padding: 8px 10px 14px; }
.so__title { margin: 14px 14px 6px; font: 500 15px/1.3 var(--font-body); color: var(--ink-3); }
.so__row { display: flex; align-items: center; gap: 14px; width: 100%; min-height: 54px; padding: 7px 14px; border-radius: var(--r-m); transition: background 90ms; }
.so__row.on { background: var(--brand-softer); }
.so__row img,
.so__icon { flex: none; width: 46px; height: 40px; border-radius: var(--r-xs); object-fit: cover; }
.so__icon { display: grid; place-items: center; color: var(--ink-3); transition: color var(--t-fast); }
.so__row.on .so__icon { color: var(--brand-text); }
.so__label { font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.so__sub { margin-left: auto; color: var(--ink-3); white-space: nowrap; font-size: 15px; }
.so__go { opacity: 0; transform: translateX(-8px); color: var(--brand-text); transition: opacity var(--t-fast), transform 320ms var(--ease-spring); }
.so__sub + .so__go { margin-left: -2px; }
.so__label + .so__go { margin-left: auto; }
.so__row.on .so__go { opacity: 1; transform: none; }
@media (max-width: 760px) {
  .ov--top { padding: 0; }
  .ov--top .ov__panel { height: 100dvh; max-height: none; border-radius: 0; }
  .so__go { display: none; }
}
</style>
