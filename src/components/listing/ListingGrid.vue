<script setup lang="ts">
/**
 * Kartenraster mit weichem Umsortieren: Karten, die schon im Bild waren, gleiten an ihren neuen
 * Platz. Karten, die von weiter unten nachrücken, blenden ein, statt quer durchs Bild zu fliegen.
 * `store`: Vorschläge aus dem Online-Shop, die zwischen die Anzeigen gesetzt werden.
 * `eager`: Das Raster ist sofort zu sehen, die ersten Bilder werden ohne Warten geladen.
 */
import { computed, onBeforeUpdate, onUpdated, ref, watch } from 'vue'
import StoreCard from '@/components/store/StoreCard.vue'
import { reducedMotion } from '@/composables/useMedia'
import type { Listing, StoreItem } from '@/types'
import CardSkeleton from './CardSkeleton.vue'
import ListingCard from './ListingCard.vue'

const props = defineProps<{ items?: Listing[]; loading?: boolean; skeletons?: number; store?: StoreItem[]; eager?: boolean }>()

/** Erster Vorschlag nach fünf Anzeigen, danach nach jeweils elf weiteren. Nie als letzte Karte. */
const FIRST = 5
const EVERY = 11
const cells = computed(() => {
  const out: ({ key: string; listing: Listing } | { key: string; store: StoreItem })[] = []
  const queue = [...(props.store ?? [])]
  props.items?.forEach((listing, i) => {
    if (i >= FIRST && (i - FIRST) % EVERY === 0 && queue.length) {
      const s = queue.shift()!
      out.push({ key: `store:${s.id}`, store: s })
    }
    out.push({ key: listing.id, listing })
  })
  return out
})

/**
 * Lange Listen: Karten außerhalb des Bildes zeichnet der Browser nicht mit (content-visibility).
 * Erst einschalten, wenn alle Karten einmal standen: Dann kennt er ihre Höhe, und nichts springt.
 */
const long = ref(false)
watch(
  () => cells.value.length > 48,
  (on) => {
    if (on) requestAnimationFrame(() => requestAnimationFrame(() => (long.value = cells.value.length > 48)))
    else long.value = false
  },
  { immediate: true },
)

const grid = ref<HTMLElement>()
let before = new Map<Element, DOMRect>()

onBeforeUpdate(() => {
  before = new Map([...(grid.value?.children ?? [])].map((el) => [el, el.getBoundingClientRect()]))
})
onUpdated(() => {
  if (reducedMotion()) return
  const easing = getComputedStyle(document.documentElement).getPropertyValue('--ease-out').trim() || 'ease-out'
  let step = 0
  for (const el of grid.value?.children ?? []) {
    const old = before.get(el)
    if (!old) continue // neue Karten blendet .rise ein
    const now = el.getBoundingClientRect()
    const dx = old.left - now.left
    const dy = old.top - now.top
    if ((!dx && !dy) || now.top > innerHeight || now.bottom < 0) continue
    const wasVisible = old.bottom > 0 && old.top < innerHeight
    if (wasVisible) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 480, easing })
    else el.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing, delay: step++ * 38, fill: 'backwards' })
  }
})
</script>

<template>
  <div v-if="!items && loading" class="listing-grid"><CardSkeleton v-for="n in skeletons ?? 8" :key="n" /></div>
  <div v-else ref="grid" :class="['listing-grid', { 'listing-grid--long': long }]">
    <template v-for="(c, i) in cells" :key="c.key">
      <ListingCard v-if="'listing' in c" :listing="c.listing" :index="i" :eager="eager && i < 4" />
      <StoreCard v-else :item="c.store" grid :index="i" />
    </template>
  </div>
</template>

<style>
.listing-grid > * { contain-intrinsic-size: auto 400px; }
.listing-grid--long > * { content-visibility: auto; }
</style>
