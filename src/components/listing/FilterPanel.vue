<script setup lang="ts">
/** Filter als reine Abbildung der URL-Parameter. Ändert nie selbst Daten, meldet nur `patch`. */
import { computed } from 'vue'
import AppChip from '@/components/base/AppChip.vue'
import AppIcon from '@/components/base/AppIcon.vue'
import AppTabs from '@/components/base/AppTabs.vue'
import AppToggle from '@/components/base/AppToggle.vue'
import PriceRange from '@/components/base/PriceRange.vue'
import { categories } from '@/config/categories'
import { CONDITIONS, WEEKDAYS } from '@/config/listing-types'
import { useSession } from '@/stores/session'

const props = defineProps<{ query: Record<string, string> }>()
const emit = defineEmits<{ patch: [p: Record<string, string | undefined>] }>()
const session = useSession()

const type = computed(() => props.query.typ ?? '')
const list = (key: string) => (props.query[key] ?? '').split(',').filter(Boolean)
function toggleIn(key: string, v: string) {
  const s = new Set(list(key))
  if (!s.delete(v)) s.add(v)
  emit('patch', { [key]: [...s].join(',') || undefined })
}
const intent = computed({ get: () => (props.query.art ?? 'all') as 'all' | 'offer' | 'search', set: (v) => emit('patch', { art: v === 'all' ? undefined : v }) })
const free = computed({ get: () => props.query.gratis === '1', set: (v) => emit('patch', { gratis: v ? '1' : undefined }) })
const withImage = computed({ get: () => props.query.bild === '1', set: (v) => emit('patch', { bild: v ? '1' : undefined }) })
const priceUseful = computed(() => ['', 'item', 'housing', 'help'].includes(type.value))
</script>

<template>
  <div class="filters">
    <AppTabs v-model="intent" pill block label="Angebot oder Gesuch" :tabs="[{ value: 'all', label: 'Alle' }, { value: 'offer', label: 'Angebote' }, { value: 'search', label: 'Gesuche' }]" />

    <fieldset v-if="type === 'item'">
      <legend>Kategorie</legend>
      <ul class="filters__cats">
        <li v-for="c in categories" :key="c.id">
          <button type="button" :class="{ on: query.kat === c.id }" :aria-pressed="query.kat === c.id" @click="emit('patch', { kat: query.kat === c.id ? undefined : c.id })"><AppIcon :name="c.icon" />{{ c.label }}<AppIcon v-if="query.kat === c.id" name="check-lg" class="tick" /></button>
        </li>
      </ul>
    </fieldset>

    <fieldset v-if="type === 'ride'">
      <legend>Wochentage</legend>
      <div class="filters__days"><AppChip v-for="d in WEEKDAYS.slice(0, 5)" :key="d.value" :active="list('tage').includes(d.value)" @click="toggleIn('tage', d.value)">{{ d.label }}</AppChip></div>
    </fieldset>

    <fieldset v-if="priceUseful && !free">
      <legend>Preis</legend>
      <PriceRange :from="query.von ? Number(query.von) : undefined" :to="query.bis ? Number(query.bis) : undefined" @change="(a, b) => emit('patch', { von: a === undefined ? undefined : String(a), bis: b === undefined ? undefined : String(b) })" />
    </fieldset>

    <fieldset>
      <legend>Standort</legend>
      <div class="filters__wrap"><AppChip v-for="l in session.tenant.locations" :key="l.id" :active="list('ort').includes(l.id)" @click="toggleIn('ort', l.id)">{{ l.name }}</AppChip></div>
    </fieldset>

    <fieldset v-if="type === 'item'">
      <legend>Zustand</legend>
      <div class="filters__wrap"><AppChip v-for="c in CONDITIONS" :key="c.value" :active="list('zustand').includes(c.value)" @click="toggleIn('zustand', c.value)">{{ c.label }}</AppChip></div>
    </fieldset>

    <div class="filters__toggles">
      <AppToggle v-if="type !== 'lostfound' && type !== 'meetup'" v-model="free" label="Nur kostenlos" />
      <AppToggle v-if="type !== 'ride'" v-model="withImage" label="Nur mit Bild" />
    </div>
  </div>
</template>

<style>
.filters { display: grid; gap: var(--s-6); }
.filters .tabs__tab { padding-inline: 12px; }
.filters legend { padding: 0; margin-bottom: 10px; font: 600 18px/1.3 var(--font-display); }
.filters__wrap { display: flex; flex-wrap: wrap; gap: 8px; }
.filters__days { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; }
.filters__days .chip { justify-content: center; padding-inline: 0; }
.filters__cats { margin-inline: -12px; }
.filters__cats button { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 42px; padding: 8px 12px; border-radius: var(--r-s); transition: background var(--t-fast), color var(--t-fast); }
.filters__cats .icon { color: var(--ink-3); }
.filters__cats button:hover { background: var(--brand-softer); }
.filters__cats .on { background: var(--brand-soft); color: var(--brand-text); font-weight: 600; }
.filters__cats .on .icon { color: inherit; }
.filters__cats .tick { margin-left: auto; }
.filters__toggles { display: grid; gap: 14px; padding-top: var(--s-5); border-top: 1px solid var(--line); }
</style>
