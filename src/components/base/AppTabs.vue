<script setup lang="ts" generic="T extends string">
/** Umschalter mit gleitender Markierung. `pill` als Segment, sonst Unterstrich. */
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'
import type { IconName } from './icons'

const props = defineProps<{ tabs: { value: T; label: string; count?: number; icon?: IconName }[]; label: string; pill?: boolean; block?: boolean }>()
const model = defineModel<T>({ required: true })
const root = ref<HTMLElement>()
const mark = ref({ x: 0, w: 0 })
const ready = ref(false)

function place() {
  const el = root.value?.querySelector<HTMLElement>('[aria-selected="true"]')
  if (el) mark.value = { x: el.offsetLeft, w: el.offsetWidth }
}
const ro = new ResizeObserver(place)
onMounted(async () => {
  place()
  ro.observe(root.value!)
  await document.fonts?.ready
  place()
  requestAnimationFrame(() => (ready.value = true))
})
onBeforeUnmount(() => ro.disconnect())
watch([model, () => props.tabs], () => nextTick(place), { deep: true })

function key(e: KeyboardEvent) {
  const i = props.tabs.findIndex((t) => t.value === model.value)
  const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
  if (!d) return
  e.preventDefault()
  model.value = props.tabs[(i + d + props.tabs.length) % props.tabs.length]!.value
  void nextTick(() => root.value?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus())
}
</script>

<template>
  <div ref="root" :class="['tabs', pill ? 'tabs--pill' : 'tabs--line', { 'tabs--block': block }]" role="tablist" :aria-label="label" @keydown="key">
    <span :class="['tabs__mark', { 'tabs__mark--ready': ready }]" :style="{ transform: `translateX(${mark.x}px)`, width: `${mark.w}px` }" />
    <button
      v-for="t in tabs"
      :key="t.value"
      type="button"
      role="tab"
      class="tabs__tab"
      :aria-selected="t.value === model"
      :tabindex="t.value === model ? 0 : -1"
      @click="model = t.value"
    >
      <AppIcon v-if="t.icon" :name="t.icon" />
      {{ t.label }}
      <span v-if="t.count !== undefined" class="tabs__count num">{{ t.count }}</span>
    </button>
  </div>
</template>

<style>
.tabs { position: relative; display: inline-flex; max-width: 100%; overflow-x: auto; scrollbar-width: none; }
.tabs::-webkit-scrollbar { display: none; }
.tabs--block { display: flex; }
.tabs--block .tabs__tab { flex: 1; }
.tabs__tab { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 42px; padding: 8px 18px; font-weight: 500; white-space: nowrap; color: var(--ink-2); transition: color var(--t-base); border-radius: var(--r-pill); }
.tabs__tab:hover { color: var(--ink); }
.tabs__tab:focus-visible { outline-offset: -3px; }
.tabs__mark { position: absolute; left: 0; }
.tabs__mark--ready { transition: transform 420ms var(--ease-spring), width 420ms var(--ease-spring); }
.tabs__count { font-size: 13px; color: var(--ink-3); }

.tabs--pill { padding: 4px; background: var(--surface-2); border-radius: var(--r-pill); }
.tabs--pill .tabs__mark { top: 4px; bottom: 4px; border-radius: var(--r-pill); background: var(--surface); box-shadow: var(--shadow-1), 0 1px 5px rgb(var(--shadow-color) / 0.1); }
.tabs--pill .tabs__tab[aria-selected='true'] { color: var(--ink); font-weight: 600; }

@media (max-width: 520px) {
  .tabs--pill { display: flex; }
  .tabs--pill .tabs__tab { flex: 1; padding-inline: 10px; font-size: 15px; }
}
.tabs--line { border-bottom: 1px solid var(--line); gap: 4px; }
.tabs--line .tabs__tab { border-radius: 0; min-height: 50px; }
.tabs--line .tabs__mark { bottom: 0; height: 3px; border-radius: 3px 3px 0 0; background: var(--brand-solid); }
.tabs--line .tabs__tab[aria-selected='true'] { color: var(--ink); font-weight: 600; }
</style>
