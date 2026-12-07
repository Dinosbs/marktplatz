<script setup lang="ts">
import AppIcon from './AppIcon.vue'
import type { IconName } from './icons'
defineProps<{ icon: IconName; title: string; text: string }>()
</script>

<template>
  <div class="empty rise">
    <span class="empty__pin"><AppIcon :name="icon" /></span>
    <h3>{{ title }}</h3>
    <p>{{ text }}</p>
    <div class="empty__actions"><slot /></div>
  </div>
</template>

<style>
.empty { display: grid; justify-items: center; gap: var(--s-2); padding: clamp(40px, 8vw, 88px) var(--s-5); text-align: center; }
.empty__pin { display: grid; place-items: center; width: 76px; height: 76px; margin-bottom: var(--s-3); border-radius: var(--r-l); background: var(--brand-soft); color: var(--brand-text); font-size: 26px; transform: rotate(-5deg); transition: transform 500ms var(--ease-bounce); }
.empty:hover .empty__pin { transform: rotate(4deg); }
.empty h3 { font-size: 24px; }
.empty p { max-width: 46ch; color: var(--ink-2); }
.empty__actions { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--s-3); margin-top: var(--s-4); }
</style>
