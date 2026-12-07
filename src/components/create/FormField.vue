<script setup lang="ts">
/** Ein Formularfeld nach Bauplan aus config/listing-types.ts. */
import { computed } from 'vue'
import AppChip from '@/components/base/AppChip.vue'
import AppIcon from '@/components/base/AppIcon.vue'
import AppSelect from '@/components/base/AppSelect.vue'
import AppTabs from '@/components/base/AppTabs.vue'
import AppToggle from '@/components/base/AppToggle.vue'
import { WEEKDAYS, type FieldDef } from '@/config/listing-types'
import type { AttributeValue } from '@/types'

const props = defineProps<{ field: FieldDef; error?: string }>()
const model = defineModel<AttributeValue>()

const id = computed(() => `feld-${props.field.key}`)
const options = computed(() => (props.field.kind === 'weekdays' ? WEEKDAYS : (props.field.options ?? [])))
const asText = computed({ get: () => (model.value === undefined ? '' : String(model.value)), set: (v) => (model.value = v === '' ? undefined : props.field.kind === 'number' ? Number(v) : v) })
const asList = computed(() => (Array.isArray(model.value) ? model.value : []))
const asBool = computed({ get: () => Boolean(model.value), set: (v) => (model.value = v) })
const asNumber = computed(() => Number(model.value ?? props.field.min ?? 1))

function toggle(v: string) {
  const has = asList.value.includes(v)
  const next = has ? asList.value.filter((x) => x !== v) : [...asList.value, v]
  model.value = options.value.map((o) => o.value).filter((x) => next.includes(x))
}
const step = (d: number) => (model.value = Math.min(props.field.max ?? 99, Math.max(props.field.min ?? 0, asNumber.value + d)))
const single = computed(() => ['text', 'number', 'date', 'time'].includes(props.field.kind))
</script>

<template>
  <div :class="['ff', `ff--${field.kind}`, { 'ff--half': field.half }]" :data-invalid="error ? '' : undefined">
    <AppToggle v-if="field.kind === 'toggle'" v-model="asBool" :label="field.label" />
    <div v-else class="field">
      <label v-if="single" :for="id" class="field__label">{{ field.label }}</label>
      <span v-else class="field__label">{{ field.label }}</span>

      <span v-if="single" class="ff__wrap">
        <input :id="id" v-model="asText" class="input" :type="field.kind" :placeholder="field.placeholder" :min="field.min" :max="field.max" :aria-invalid="error ? 'true' : undefined" :aria-describedby="error ? `${id}-fehler` : undefined" />
        <span v-if="field.suffix" class="ff__suffix">{{ field.suffix }}</span>
      </span>
      <AppSelect v-else-if="field.kind === 'select'" v-model="asText" :label="field.label" :options="options" />
      <AppTabs v-else-if="field.kind === 'segmented'" v-model="asText" pill :label="field.label" :tabs="options" />
      <div v-else-if="field.kind === 'multi' || field.kind === 'weekdays'" class="ff__chips" role="group" :aria-label="field.label">
        <AppChip v-for="o in options" :key="o.value" :active="asList.includes(o.value)" @click="toggle(o.value)">{{ o.label }}</AppChip>
      </div>
      <div v-else-if="field.kind === 'stepper'" class="ff__stepper">
        <button type="button" :disabled="asNumber <= (field.min ?? 0)" :aria-label="`${field.label} verringern`" @click="step(-1)"><AppIcon name="dash-lg" /></button>
        <output class="num" aria-live="polite">{{ asNumber }}</output>
        <button type="button" :disabled="asNumber >= (field.max ?? 99)" :aria-label="`${field.label} erhöhen`" @click="step(1)"><AppIcon name="plus-lg" /></button>
      </div>
      <p v-if="error" :id="`${id}-fehler`" class="field__error">{{ error }}</p>
    </div>
  </div>
</template>

<style>
.ff { grid-column: 1 / -1; min-width: 0; }
.ff--half { grid-column: auto; }
.ff__wrap { position: relative; display: block; }
.ff__suffix { position: absolute; right: 18px; top: 50%; translate: 0 -50%; color: var(--ink-3); pointer-events: none; }
.ff__chips { display: flex; flex-wrap: wrap; gap: 8px; }
.ff--weekdays .chip { width: 52px; justify-content: center; padding-inline: 0; }
.ff__stepper { display: inline-flex; align-items: center; justify-self: start; height: 50px; border-radius: var(--r-pill); box-shadow: inset 0 0 0 1.5px var(--line-strong); background: var(--surface); }
.ff__stepper button { display: grid; place-items: center; width: 50px; height: 50px; border-radius: 50%; color: var(--brand-text); transition: background var(--t-fast), transform 320ms var(--ease-spring); }
.ff__stepper button:hover:not(:disabled) { background: var(--brand-soft); }
.ff__stepper button:active:not(:disabled) { transform: scale(0.88); }
.ff__stepper button:disabled { color: var(--line-strong); }
.ff__stepper output { min-width: 44px; text-align: center; font: 600 22px/1 var(--font-display); }
@media (max-width: 520px) {
  .ff--half { grid-column: 1 / -1; }
  .ff--time.ff--half,
  .ff--date.ff--half { grid-column: auto; }
  .ff--weekdays .ff__chips { display: grid; grid-template-columns: repeat(7, 1fr); gap: 5px; }
  .ff--weekdays .chip { width: auto; }
}
</style>
