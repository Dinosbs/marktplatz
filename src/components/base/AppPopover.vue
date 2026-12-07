<script setup lang="ts">
/** Kleines Menü, das aus seinem Auslöser herauswächst. Schließt bei Klick außerhalb und ESC. */
import { onBeforeUnmount, ref, watch } from 'vue'

defineProps<{ align?: 'start' | 'end'; width?: number; up?: boolean }>()
const open = ref(false)
const root = ref<HTMLElement>()

function outside(e: Event) {
  if (!root.value?.contains(e.target as Node)) open.value = false
}
function key(e: KeyboardEvent) {
  if (e.key !== 'Escape') return
  e.stopPropagation()
  e.preventDefault()
  open.value = false
  root.value?.querySelector<HTMLElement>('button, a')?.focus()
}
function bind(on: boolean) {
  if (on) {
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', key, true)
  } else {
    document.removeEventListener('pointerdown', outside)
    document.removeEventListener('keydown', key, true)
  }
}
watch(open, bind)
onBeforeUnmount(() => bind(false))
</script>

<template>
  <div ref="root" class="popover">
    <slot name="trigger" :toggle="() => (open = !open)" :open="open" />
    <Transition name="pop">
      <div v-if="open" :class="['popover__panel', `popover__panel--${align ?? 'end'}`, { 'popover__panel--up': up }]" :style="{ width: `${width ?? 260}px` }">
        <slot :close="() => (open = false)" />
      </div>
    </Transition>
  </div>
</template>

<style>
.popover { position: relative; display: inline-flex; }
.popover__panel {
  position: absolute;
  top: calc(100% + 10px);
  z-index: 60;
  max-width: calc(100vw - 24px);
  padding: 8px;
  background: var(--surface);
  color: var(--ink);
  border-radius: var(--r-l);
  box-shadow: var(--shadow-3), 0 0 0 1px rgb(var(--shadow-color) / 0.05);
}
.popover__panel--end { right: 0; transform-origin: calc(100% - 22px) 0; }
.popover__panel--start { left: 0; transform-origin: 22px 0; }
.popover__panel--up { top: auto; bottom: calc(100% + 10px); transform-origin: 100% 100%; }

.menu-item {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 44px;
  padding: 9px 12px;
  border-radius: var(--r-s);
  font-weight: 500;
  transition: background var(--t-fast);
}
.menu-item .icon { color: var(--ink-3); transition: color var(--t-fast); }
.menu-item:hover,
.menu-item:focus-visible { background: var(--brand-softer); }
.menu-item:hover .icon { color: var(--brand-text); }
.menu-item--danger,
.menu-item--danger .icon { color: var(--danger); }
.menu-sep { height: 1px; margin: 6px 12px; background: var(--line); }
</style>
