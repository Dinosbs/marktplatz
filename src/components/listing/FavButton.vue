<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/base/AppIcon.vue'
import { useSession } from '@/stores/session'
import type { Listing } from '@/types'

const props = defineProps<{ listing: Listing }>()
const session = useSession()
const on = computed(() => session.favorites.has(props.listing.id))
/** Animation nur nach eigenem Klick, nicht beim Laden der Seite. */
const burst = ref(false)

function toggle() {
  burst.value = !on.value
  void session.toggleFavorite(props.listing)
}
</script>

<template>
  <button
    type="button"
    :class="['fav', { 'fav--on': on, 'fav--burst': burst && on }]"
    :aria-pressed="on"
    :aria-label="on ? 'Von der Merkliste entfernen' : 'Auf die Merkliste'"
    @click.prevent.stop="toggle"
  >
    <AppIcon :name="on ? 'heart-fill' : 'heart'" />
  </button>
</template>

<style>
.fav {
  position: relative;
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: rgb(255 255 255 / 0.9);
  color: var(--ink);
  font-size: 16px;
  box-shadow: var(--shadow-1);
  transition: transform 320ms var(--ease-spring), background var(--t-fast);
}
.fav .icon { translate: 0 1px; }
.fav:hover { background: #fff; transform: scale(1.1); }
.fav:active { transform: scale(0.86); }
.fav--on { color: var(--heart); }
.fav--burst .icon { animation: fav-pop 560ms var(--ease-bounce); }
.fav--burst::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 3px solid var(--heart);
  animation: fav-ring 480ms var(--ease-out) both;
}
.fav--burst::after {
  content: '';
  position: absolute;
  left: 50%;
  top: 50%;
  width: 5px;
  height: 5px;
  margin: -2.5px;
  border-radius: 50%;
  color: var(--heart);
  animation: fav-dots 560ms var(--ease-out) both;
}
@keyframes fav-pop { 0% { scale: 0.3; } 100% { scale: 1; } }
@keyframes fav-ring { from { scale: 0.4; opacity: 0.9; } to { scale: 1.5; opacity: 0; } }
@keyframes fav-dots {
  from { box-shadow: 0 0, 0 0, 0 0, 0 0, 0 0, 0 0; opacity: 1; }
  to { box-shadow: 0 -30px 0 -1px, 26px -15px 0 -1px, 26px 15px 0 -1px, 0 30px 0 -1px, -26px 15px 0 -1px, -26px -15px 0 -1px; opacity: 0; }
}
</style>
