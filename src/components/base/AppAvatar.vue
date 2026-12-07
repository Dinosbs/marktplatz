<script setup lang="ts">
import { computed } from 'vue'
import { initials } from '@/lib/format'
import type { User } from '@/types'

const props = defineProps<{ user?: User; size?: number }>()
/** Vier abgestimmte Töne aus der Mandantenfarbe, stabil pro Person. */
const tone = computed(() => (props.user ? [...props.user.id].reduce((n, c) => n + c.charCodeAt(0), 0) % 4 : 0))
</script>

<template>
  <span :class="['avatar', `avatar--${tone}`]" :style="{ '--size': `${size ?? 28}px` }" aria-hidden="true">{{ user ? initials(user) : '' }}</span>
</template>

<style>
.avatar {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: var(--size);
  height: var(--size);
  border-radius: 50%;
  font: 600 calc(var(--size) * 0.39) / 1 var(--font-display);
  letter-spacing: 0.01em;
}
.avatar--0 { background: var(--brand-line); color: var(--brand-deep); }
.avatar--1 { background: var(--brand-deep-2); color: #fff; }
.avatar--2 { background: var(--accent); color: var(--on-accent); }
.avatar--3 { background: var(--brand-solid); color: var(--on-brand); }
</style>
