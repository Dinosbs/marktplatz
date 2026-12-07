<script setup lang="ts">
import { computed } from 'vue'
import AppChip from '@/components/base/AppChip.vue'
import type { ListingTypeDef } from '@/config/listing-types'
import type { Intent, Price, PriceMode } from '@/types'

const props = defineProps<{ def: ListingTypeDef; intent: Intent; error?: string }>()
const model = defineModel<Price>({ required: true })

const modes = computed<PriceMode[]>(() => (props.intent === 'search' ? [...new Set<PriceMode>(['none', ...props.def.priceModes.filter((m) => m !== 'free')])] : props.def.priceModes))
const label: Record<PriceMode, string> = { fixed: 'Festpreis', negotiable: 'Verhandlungsbasis', free: 'Kostenlos', swap: 'Tausch', none: 'Ohne Preis' }
const unit = computed(() => ({ total: '', hour: 'pro Stunde', month: 'pro Monat', trip: 'pro Fahrt' })[props.def.priceUnit])
const name = (m: PriceMode) => (m === 'free' && props.def.id === 'item' ? 'Zu verschenken' : m === 'none' && props.intent === 'search' ? 'Offen' : m === 'none' && props.def.id === 'ride' ? 'Nach Absprache' : label[m])
const withAmount = computed(() => model.value.mode === 'fixed' || model.value.mode === 'negotiable')

function setMode(mode: PriceMode) {
  model.value = { mode, unit: props.def.priceUnit, amount: mode === 'fixed' || mode === 'negotiable' ? model.value.amount : undefined }
}
const amount = computed({
  get: () => model.value.amount,
  set: (v) => (model.value = { ...model.value, unit: props.def.priceUnit, amount: typeof v === 'number' && !Number.isNaN(v) ? Math.max(0, Math.round(v)) : undefined }),
})
</script>

<template>
  <div class="pricef" :data-invalid="error ? '' : undefined">
    <div class="pricef__modes" role="group" aria-label="Preisart"><AppChip v-for="m in modes" :key="m" :active="model.mode === m" @click="setMode(m)">{{ name(m) }}</AppChip></div>
    <Transition name="fold">
      <div v-if="withAmount">
        <div class="pricef__row">
          <label class="pricef__amount"><span class="sr">Betrag in Euro</span><input v-model.number="amount" type="number" inputmode="numeric" min="0" placeholder="0" :aria-invalid="error ? 'true' : undefined" /><span aria-hidden="true">€</span></label>
          <span v-if="unit" class="muted">{{ unit }}</span>
        </div>
      </div>
    </Transition>
    <p v-if="error" class="field__error">{{ error }}</p>
  </div>
</template>

<style>
.pricef { display: grid; gap: 10px; }
.pricef__modes { display: flex; flex-wrap: wrap; gap: 8px; }
.pricef__row { display: flex; align-items: center; gap: 14px; padding: 4px; }
.pricef__amount { display: inline-flex; align-items: baseline; gap: 10px; padding: 4px 22px 6px; border-radius: var(--r-m); box-shadow: inset 0 0 0 1.5px var(--line-strong); background: var(--surface); font: 600 34px/1.2 var(--font-display); color: var(--brand-text); transition: box-shadow var(--t-fast); }
.pricef__amount:hover { box-shadow: inset 0 0 0 1.5px var(--ink-3); }
.pricef__amount:focus-within { box-shadow: inset 0 0 0 2px var(--brand), 0 0 0 4px color-mix(in oklab, var(--brand) 18%, transparent); }
.pricef__amount input { width: 110px; border: 0; padding: 0; background: none; font: inherit; color: inherit; appearance: textfield; text-align: right; }
.pricef__amount input:focus { outline: none; }
.pricef__amount input::-webkit-inner-spin-button { appearance: none; }
</style>
