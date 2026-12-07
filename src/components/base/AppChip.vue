<script setup lang="ts">
import AppIcon from './AppIcon.vue'
import type { IconName } from './icons'
defineProps<{ active?: boolean; icon?: IconName; removable?: boolean }>()
</script>

<template>
  <button type="button" :class="['chip', { 'chip--active': active }]" :aria-pressed="removable ? undefined : active">
    <AppIcon v-if="icon" :name="icon" />
    <slot />
    <AppIcon v-if="removable" name="x-lg" class="chip__x" />
  </button>
</template>

<style>
.chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 40px;
  padding: 7px 16px;
  border-radius: var(--r-pill);
  box-shadow: inset 0 0 0 1.5px var(--line-strong);
  background: var(--surface);
  font-weight: 500;
  font-size: 15px;
  white-space: nowrap;
  transition: background var(--t-fast), color var(--t-fast), box-shadow var(--t-fast), transform 320ms var(--ease-spring);
}
.chip:hover { box-shadow: inset 0 0 0 1.5px var(--brand); color: var(--brand-text); }
.chip:active { transform: scale(0.95); }
.chip--active,
.chip--active:hover { background: var(--brand-solid); color: var(--on-brand); box-shadow: none; }
.chip__x { font-size: 0.8em; opacity: 0.75; }
</style>
