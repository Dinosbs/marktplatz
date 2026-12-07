<script setup lang="ts">
/** Kurze Rückmeldungen. Liegt als popover im Top-Layer, also auch über offenen Dialogen. */
import { ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useUi, type Toast } from '@/stores/ui'
import AppIcon from './AppIcon.vue'

const ui = useUi()
const host = ref<HTMLElement>()
watch(
  () => ui.toasts.at(-1)?.id,
  (id) => {
    const el = host.value
    if (!id || !el?.showPopover) return
    if (el.matches(':popover-open')) el.hidePopover()
    el.showPopover()
  },
)
function act(t: Toast) {
  t.action?.run?.()
  ui.dismiss(t.id)
}
</script>

<template>
  <div ref="host" class="toasts" popover="manual" role="status" aria-live="polite">
    <TransitionGroup name="toast">
      <div v-for="t in ui.toasts" :key="t.id" :class="['toast', `toast--${t.tone ?? 'neutral'}`]">
        <AppIcon v-if="t.icon" :name="t.icon" class="toast__icon" />
        <span>{{ t.text }}</span>
        <RouterLink v-if="t.action?.to" :to="t.action.to" class="toast__action" @click="ui.dismiss(t.id)">{{ t.action.label }}</RouterLink>
        <button v-else-if="t.action" type="button" class="toast__action" @click="act(t)">{{ t.action.label }}</button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style>
.toasts { position: fixed; inset: auto 0 calc(24px + var(--tabbar-h)) 0; margin: 0 auto; padding: 0; border: 0; width: fit-content; max-width: calc(100vw - 32px); background: none; overflow: visible; pointer-events: none; }
.toasts:popover-open { display: grid; gap: 10px; justify-items: center; }
.toast { display: flex; align-items: center; gap: 12px; min-height: 50px; padding: 10px 20px; border-radius: var(--r-pill); background: var(--brand-deep); color: #fff; font-weight: 500; box-shadow: var(--shadow-3); pointer-events: auto; }
.toast--danger { background: var(--danger); }
.toast__icon { color: var(--brand-on-deep); }
.toast__action { margin: -6px -10px -6px 4px; padding: 7px 14px; border-radius: var(--r-pill); font-weight: 600; color: var(--brand-on-deep); transition: background var(--t-fast); white-space: nowrap; }
.toast__action:hover { background: rgb(255 255 255 / 0.12); }
.toast-move { transition: transform 360ms var(--ease-spring); }
.toast-enter-active { transition: transform 460ms var(--ease-spring), opacity 200ms; }
.toast-leave-active { position: absolute; bottom: 0; transition: opacity 180ms, transform 180ms; }
.toast-enter-from { transform: translateY(40px) scale(0.92); opacity: 0; }
.toast-leave-to { opacity: 0; transform: scale(0.95); }
</style>
