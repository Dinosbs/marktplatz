<script setup lang="ts">
/**
 * Der Weg zurück in die Vorteilswelt. Überall derselbe Knopf in der Akzentfarbe des Arbeitgebers, damit man ihn sofort wiedererkennt.
 * Ziel ist `links.portal` des Mandanten. Ohne Ziel erscheint er nicht.
 */
import AppButton from '@/components/base/AppButton.vue'
import { useSession } from '@/stores/session'

defineProps<{ size?: 's' | 'm' | 'l'; arrow?: boolean }>()
const session = useSession()
</script>

<template>
  <AppButton v-if="session.tenant.links.portal" variant="accent" :size="size" :href="session.tenant.links.portal" icon="bag" :icon-end="arrow ? 'arrow-right' : undefined" class="portal-btn">Zur Vorteilswelt</AppButton>
</template>

<style>
.portal-btn { overflow: hidden; }
.portal-btn .btn__inner > .icon:first-child { transition: transform 420ms var(--ease-bounce); }
.portal-btn:hover .btn__inner > .icon:first-child { transform: translateY(-2px) rotate(-8deg); }
/* Lichtkante, die beim Überfahren einmal durchläuft */
.portal-btn::after { content: ''; position: absolute; inset: 0; background: linear-gradient(105deg, transparent 35%, rgb(255 255 255 / 0.55) 50%, transparent 65%); transform: translateX(-110%); pointer-events: none; }
.portal-btn:hover::after { transform: translateX(110%); transition: transform 800ms var(--ease-out); }
</style>
