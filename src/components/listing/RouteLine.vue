<script setup lang="ts">
/** Strecke einer Mitfahrt: Start und Ziel als Linie mit zwei Halten. */
import type { Attributes } from '@/types'
defineProps<{ attributes: Attributes; large?: boolean }>()
</script>

<template>
  <div :class="['route', { 'route--l': large }]">
    <div class="route__stop"><span>{{ attributes.from || 'Start' }}</span></div>
    <div class="route__stop"><span class="sr">nach</span><span>{{ attributes.to || 'Ziel' }}</span></div>
  </div>
</template>

<style>
.route { position: relative; display: grid; gap: 14px; padding-left: 28px; font: 600 20px/1.15 var(--font-display); }
.route::before { content: ''; position: absolute; left: 7px; top: 14px; bottom: 14px; width: 2px; background: repeating-linear-gradient(to bottom, currentColor 0 4px, transparent 4px 8px); opacity: 0.5; }
.route__stop { position: relative; min-width: 0; overflow-wrap: anywhere; }
.route__stop::before { content: ''; position: absolute; left: -27px; top: 4px; width: 14px; height: 14px; border-radius: 50%; border: 3px solid var(--route-dot, var(--brand-solid)); background: var(--route-bg, var(--surface)); }
.route__stop:last-child::before { background: var(--route-dot, var(--brand-solid)); }
.route--l { font-size: clamp(26px, 3.4vw, 40px); gap: 26px; padding-left: 42px; }
.route--l::before { left: 11px; top: 22px; bottom: 22px; }
.route--l .route__stop::before { left: -42px; top: 8px; width: 22px; height: 22px; border-width: 4px; }
</style>
