<script setup lang="ts" generic="T extends string">
/** Auswahlliste mit Tastaturbedienung (Pfeile, Enter, ESC, Anfangsbuchstabe). */
import { computed, nextTick, ref } from 'vue'
import AppIcon from './AppIcon.vue'

const props = defineProps<{ options: { value: T; label: string }[]; label: string; placeholder?: string; compact?: boolean; align?: 'start' | 'end' }>()
const model = defineModel<T | undefined>()
const open = ref(false)
const active = ref(0)
const root = ref<HTMLElement>()
const current = computed(() => props.options.find((o) => o.value === model.value))

async function toggle(on = !open.value) {
  open.value = on
  if (!on) return
  active.value = Math.max(0, props.options.findIndex((o) => o.value === model.value))
  await nextTick()
  root.value?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' })
}
function pick(v: T) {
  model.value = v
  open.value = false
}
function key(e: KeyboardEvent) {
  const n = props.options.length
  if (!open.value) {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault()
      void toggle(true)
    }
    return
  }
  if (e.key === 'ArrowDown') active.value = (active.value + 1) % n
  else if (e.key === 'ArrowUp') active.value = (active.value + n - 1) % n
  else if (e.key === 'Enter' || e.key === ' ') pick(props.options[active.value]!.value)
  else if (e.key === 'Escape') open.value = false
  else if (e.key === 'Tab') {
    open.value = false
    return
  } else {
    const i = props.options.findIndex((o) => o.label.toLowerCase().startsWith(e.key.toLowerCase()))
    if (i >= 0) active.value = i
    return
  }
  e.preventDefault()
  e.stopPropagation()
}
function blur(e: FocusEvent) {
  if (!root.value?.contains(e.relatedTarget as Node)) open.value = false
}
</script>

<template>
  <div ref="root" :class="['select', { 'select--compact': compact, 'select--open': open }]" @focusout="blur">
    <button type="button" class="select__btn" role="combobox" :aria-label="label" :aria-expanded="open" aria-haspopup="listbox" @click="toggle()" @keydown="key">
      <span :class="{ muted: !current }">{{ current?.label ?? placeholder ?? 'Bitte wählen' }}</span>
      <AppIcon name="chevron-down" class="select__chev" />
    </button>
    <Transition name="pop">
      <ul v-if="open" class="select__list" :class="`select__list--${align ?? 'start'}`" role="listbox" :aria-label="label">
        <li
          v-for="(o, i) in options"
          :key="o.value"
          role="option"
          :aria-selected="o.value === model"
          :data-active="i === active || undefined"
          @mousedown.prevent="pick(o.value)"
          @mousemove="active = i"
        >
          {{ o.label }}
          <AppIcon v-if="o.value === model" name="check-lg" />
        </li>
      </ul>
    </Transition>
  </div>
</template>

<style>
.select { position: relative; min-width: 0; }
.select__btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  min-height: 50px;
  padding: 10px 16px;
  border-radius: var(--r-s);
  border: 1.5px solid var(--line-strong);
  background: var(--surface);
  transition: border-color var(--t-fast), box-shadow var(--t-fast);
}
.select__btn:hover { border-color: var(--ink-3); }
.select--open .select__btn { border-color: var(--brand); box-shadow: 0 0 0 4px color-mix(in oklab, var(--brand) 18%, transparent); }
.select__chev { font-size: 14px; color: var(--ink-3); transition: transform 320ms var(--ease-spring); }
.select--open .select__chev { transform: rotate(180deg); }
.select--compact .select__btn { min-height: 42px; padding: 8px 16px; border-radius: var(--r-pill); font-weight: 500; white-space: nowrap; }
.select__list {
  position: absolute;
  top: calc(100% + 6px);
  z-index: 40;
  min-width: 100%;
  max-height: 290px;
  overflow: auto;
  padding: 6px;
  background: var(--surface);
  border-radius: var(--r-m);
  box-shadow: var(--shadow-3), 0 0 0 1px rgb(var(--shadow-color) / 0.05);
}
.select__list--start { left: 0; transform-origin: 20px 0; }
.select__list--end { right: 0; transform-origin: calc(100% - 20px) 0; }
.select__list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 12px;
  border-radius: var(--r-xs);
  cursor: pointer;
  white-space: nowrap;
}
.select__list li[data-active] { background: var(--brand-softer); }
.select__list li[aria-selected='true'] { font-weight: 600; color: var(--brand-text); }
</style>
