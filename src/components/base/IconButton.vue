<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import AppIcon from './AppIcon.vue'
import type { IconName } from './icons'

const props = defineProps<{ icon: IconName; label: string; to?: RouteLocationRaw; badge?: number; tone?: 'plain' | 'glass' | 'line' }>()
const tag = computed(() => (props.to ? RouterLink : 'button'))
</script>

<template>
  <component
    :is="tag"
    :to="to"
    :type="to ? undefined : 'button'"
    :class="['icon-btn', `icon-btn--${tone ?? 'plain'}`]"
    :aria-label="badge ? `${label}, ${badge} neu` : label"
    :title="label"
  >
    <AppIcon :name="icon" />
    <Transition name="badge">
      <span v-if="badge" :key="badge" class="icon-btn__badge num" aria-hidden="true">{{ badge }}</span>
    </Transition>
  </component>
</template>

<style>
.icon-btn {
  position: relative;
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  font-size: 18px;
  transition: background var(--t-fast), color var(--t-fast), transform 320ms var(--ease-spring), box-shadow var(--t-fast);
}
.icon-btn:active { transform: scale(0.9); }
.icon-btn--plain:hover { background: color-mix(in oklab, currentColor 9%, transparent); }
.icon-btn--glass { background: rgb(255 255 255 / 0.92); box-shadow: var(--shadow-1); color: var(--ink); }
.icon-btn--glass:hover { background: #fff; transform: scale(1.06); }
.icon-btn--line { box-shadow: inset 0 0 0 1.5px var(--line-strong); background: var(--surface); }
.icon-btn--line:hover { box-shadow: inset 0 0 0 1.5px var(--ink); }
.icon-btn__badge {
  position: absolute;
  top: 2px;
  right: 1px;
  min-width: 19px;
  height: 19px;
  padding-inline: 5px;
  border-radius: 10px;
  background: var(--heart);
  color: #fff;
  font: 600 12px/19px var(--font-body);
  text-align: center;
  box-shadow: 0 0 0 2px var(--surface);
}
.badge-enter-active { transition: transform 420ms var(--ease-bounce); }
.badge-enter-from { transform: scale(0); }
.badge-leave-active { position: absolute; opacity: 0; }
</style>
