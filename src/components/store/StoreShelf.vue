<script setup lang="ts">
/**
 * Regal mit Deals und Produkten aus dem Online-Shop. Weiße Fläche und eigene Überschrift, damit
 * klar ist: Das kommt aus dem Shop und nicht aus dem Kollegium.
 */
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { api } from '@/api'
import AppTabs from '@/components/base/AppTabs.vue'
import IconButton from '@/components/base/IconButton.vue'
import { useQuery } from '@/composables/useQuery'
import { useSession } from '@/stores/session'
import type { StoreQuery } from '@/types'
import PortalButton from './PortalButton.vue'
import StoreCard from './StoreCard.vue'

const props = defineProps<{ title: string; text: string; query?: StoreQuery; tabs?: boolean }>()
const session = useSession()
const { data } = useQuery(() => `store:${JSON.stringify(props.query ?? {})}`, () => api.getStoreItems({ limit: 12, ...props.query }))

const kind = ref<'all' | 'deal' | 'product'>('all')
const items = computed(() => (session.tenant.features.store ? (data.value ?? []).filter((i) => kind.value === 'all' || i.kind === kind.value) : []))

const rail = ref<HTMLElement>()
const atStart = ref(true)
const atEnd = ref(false)
function measure() {
  const el = rail.value
  if (!el) return
  atStart.value = el.scrollLeft < 8
  atEnd.value = el.scrollLeft + el.clientWidth > el.scrollWidth - 8
}
const ro = new ResizeObserver(measure)
watch(rail, (el) => {
  ro.disconnect()
  if (el) ro.observe(el)
})
watch(items, async () => {
  await nextTick()
  measure()
})
watch(kind, () => rail.value?.scrollTo({ left: 0 }))
onBeforeUnmount(() => ro.disconnect())
const move = (dir: 1 | -1) => rail.value?.scrollBy({ left: dir * rail.value.clientWidth * 0.8, behavior: 'smooth' })
</script>

<template>
  <section v-if="data?.length && session.tenant.features.store" class="shelf" :aria-label="title">
    <div class="shelf__head">
      <div>
        <h2>{{ title }}</h2>
        <p>{{ text }}</p>
      </div>
      <PortalButton arrow />
      <div v-if="!tabs" class="shelf__arrows">
        <IconButton icon="chevron-left" label="Zurückblättern" tone="line" :disabled="atStart" @click="move(-1)" />
        <IconButton icon="chevron-right" label="Weiterblättern" tone="line" :disabled="atEnd" @click="move(1)" />
      </div>
    </div>
    <div v-if="tabs" class="shelf__tools">
      <AppTabs v-model="kind" pill label="Deals oder Produkte" :tabs="[{ value: 'all', label: 'Alles' }, { value: 'deal', label: 'Deals' }, { value: 'product', label: 'Produkte' }]" />
      <div class="shelf__arrows">
        <IconButton icon="chevron-left" label="Zurückblättern" tone="line" :disabled="atStart" @click="move(-1)" />
        <IconButton icon="chevron-right" label="Weiterblättern" tone="line" :disabled="atEnd" @click="move(1)" />
      </div>
    </div>
    <ul ref="rail" :class="['shelf__rail', { 'is-start': atStart, 'is-end': atEnd }]" @scroll.passive="measure">
      <li v-for="(s, i) in items" :key="s.id" :class="`shelf__cell shelf__cell--${s.kind}`"><StoreCard :item="s" :index="i" /></li>
    </ul>
  </section>
</template>

<style>
.shelf { --pad: clamp(20px, 2.6vw, 36px); padding: var(--pad); border-radius: var(--r-xl); background: var(--surface); box-shadow: 0 0 0 1px var(--line), var(--shadow-1); min-width: 0; }
.shelf__head { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--s-4) var(--s-6); flex-wrap: wrap; margin-bottom: var(--s-4); }
.shelf__head h2 { font-size: var(--fs-2xl); }
.shelf__head p { margin-top: 4px; color: var(--ink-2); }
.shelf__head > div:first-child { flex: 1 1 320px; }
.shelf__tools { display: flex; align-items: center; gap: var(--s-4); margin-bottom: var(--s-5); }
.shelf__arrows { display: flex; gap: 6px; }
.shelf__tools .shelf__arrows { margin-left: auto; }
.shelf__arrows .icon-btn:disabled { opacity: 0.35; }
.shelf__rail { display: flex; gap: var(--s-5); overflow-x: auto; scroll-snap-type: x proximity; scrollbar-width: none; overscroll-behavior-x: contain; margin: -8px calc(var(--pad) * -1); padding: 8px var(--pad); scroll-padding-inline: var(--pad); --l: 36px; --r: 36px; mask-image: linear-gradient(to right, transparent, #000 var(--l), #000 calc(100% - var(--r)), transparent); }
.shelf__rail::-webkit-scrollbar { display: none; }
.shelf__rail.is-start { --l: 0px; }
.shelf__rail.is-end { --r: 0px; }
.shelf__cell { display: grid; flex: none; scroll-snap-align: start; }
.shelf__cell--deal { width: 272px; }
.shelf__cell--product { width: 204px; }
@media (max-width: 760px) {
  .shelf { margin-inline: calc(var(--gutter) * -1); border-radius: 0; --pad: var(--gutter); padding-block: var(--s-6); }
  .shelf__tools { width: 100%; }
  .shelf__arrows { display: none; }
  .shelf__rail { gap: var(--s-3); }
  .shelf__cell--deal { width: 226px; }
  .shelf__cell--product { width: 164px; }
}
</style>
