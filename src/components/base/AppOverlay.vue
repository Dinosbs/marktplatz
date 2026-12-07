<script setup lang="ts">
/**
 * Basis für ALLE Overlays. Baut auf dem nativen <dialog> auf: Fokusfalle, ESC, Top-Layer
 * und inerter Hintergrund kommen vom Browser.
 *   modal = mittig   drawer = von rechts   top = Suche am oberen Rand   full = Vollbild (Galerie)
 * Mit `beside` bleibt die Seite daneben bedienbar (nicht modal, ohne Abdunkeln).
 * Auf dem Handy werden modal und drawer zum Bottom-Sheet, das man nach unten wegwischen kann.
 */
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useIsMobile } from '@/composables/useMedia'
import IconButton from './IconButton.vue'

const props = withDefaults(defineProps<{ open: boolean; title?: string; kind?: 'modal' | 'drawer' | 'top' | 'full'; width?: number; bare?: boolean; beside?: boolean }>(), {
  kind: 'modal',
  width: 520,
})
const emit = defineEmits<{ close: [] }>()

const dialog = ref<HTMLDialogElement>()
const panel = ref<HTMLElement>()
const isMobile = useIsMobile()
const visible = ref(false)

watch(
  () => props.open,
  async (open) => {
    visible.value = open
    if (!open) return
    await nextTick()
    if (props.beside) return dialog.value?.show()
    dialog.value?.showModal()
    document.documentElement.classList.add('is-locked')
  },
  { immediate: true },
)

function unlock() {
  if (!document.querySelector('dialog:modal')) document.documentElement.classList.remove('is-locked')
}
onBeforeUnmount(() => setTimeout(unlock, 300))

/* Wegwischen auf dem Handy */
let startY = 0
let dy = 0
let dragging = false
function dragStart(e: PointerEvent) {
  if (!isMobile.value || props.kind === 'full') return
  dragging = true
  startY = e.clientY
  dy = 0
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  panel.value!.style.transition = 'none'
}
function dragMove(e: PointerEvent) {
  if (!dragging) return
  dy = Math.max(-12, e.clientY - startY)
  panel.value!.style.transform = `translateY(${dy}px)`
}
function dragEnd() {
  if (!dragging) return
  dragging = false
  const el = panel.value!
  el.style.transition = ''
  if (dy > 110) emit('close')
  else el.style.transform = ''
}
</script>

<template>
  <Teleport to="body">
    <Transition name="ov" @after-leave="unlock">
      <dialog v-if="visible" ref="dialog" :class="['ov', `ov--${kind}`, { 'ov--beside': beside }]" :aria-label="title" @cancel.prevent="emit('close')" @keydown.esc="beside && emit('close')">
        <div v-if="!beside" class="ov__scrim" @click="emit('close')" />
        <div ref="panel" class="ov__panel" :style="{ '--w': `${width}px` }">
          <div
            v-if="kind !== 'full'"
            class="ov__grip"
            aria-hidden="true"
            @pointerdown="dragStart"
            @pointermove="dragMove"
            @pointerup="dragEnd"
            @pointercancel="dragEnd"
          />
          <header v-if="title && !bare" class="ov__head">
            <h2>{{ title }}</h2>
            <IconButton icon="x-lg" label="Schließen" @click="emit('close')" />
          </header>
          <div class="ov__body"><slot /></div>
          <footer v-if="$slots.footer" class="ov__foot"><slot name="footer" /></footer>
        </div>
      </dialog>
    </Transition>
  </Teleport>
</template>

<style>
/* Die Farbe füllt den reservierten Streifen der Bildlaufleiste, damit er nicht hell neben dem Overlay steht. */
.is-locked { overflow: hidden; background: color-mix(in oklab, var(--bg), rgb(var(--shadow-color)) 46%); }

.ov {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  overflow: hidden;
  display: grid;
}
.ov::backdrop { background: none; }
.ov:focus-visible { outline: none; }
.ov__scrim {
  position: absolute;
  inset: 0;
  background: rgb(var(--shadow-color) / 0.46);
  backdrop-filter: blur(3px);
}
.ov__panel {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: var(--surface);
  box-shadow: var(--shadow-3);
  transition: transform 420ms var(--ease-spring), opacity 180ms;
}
.ov__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--s-4);
  padding: 18px 16px 10px 28px;
}
.ov__head h2 { font-size: 24px; }
.ov__body { overflow: auto; overscroll-behavior: contain; padding: 8px 28px 28px; min-height: 0; flex: 1; }
.ov__foot { display: flex; gap: var(--s-3); justify-content: flex-end; padding: 16px 28px; border-top: 1px solid var(--line); background: var(--surface); }
.ov__grip { display: none; }

/* Mittig */
.ov--modal { place-items: center; padding: 24px; }
.ov--modal .ov__panel { width: min(var(--w), 100%); max-height: min(780px, calc(100dvh - 48px)); border-radius: var(--r-xl); overflow: hidden; }
.ov-enter-from.ov--modal .ov__panel { transform: translateY(26px) scale(0.95); opacity: 0; }
.ov-leave-to.ov--modal .ov__panel { transform: translateY(8px) scale(0.98); opacity: 0; }

/* Von rechts */
.ov--drawer { justify-items: end; padding: 12px; }
.ov--drawer .ov__panel { width: min(var(--w), 100%); height: 100%; border-radius: var(--r-xl); overflow: hidden; }
.ov-enter-from.ov--drawer .ov__panel,
.ov-leave-to.ov--drawer .ov__panel { transform: translateX(calc(100% + 24px)); }

.ov--beside { z-index: 70; pointer-events: none; }
.ov--beside .ov__panel { pointer-events: auto; box-shadow: var(--shadow-3), 0 0 0 1px var(--line); }

/* Vollbild */
.ov--full .ov__scrim { background: rgb(10 14 17 / 0.95); }
.ov--full .ov__panel { background: none; box-shadow: none; color: #fff; }
.ov--full .ov__body { padding: 0; overflow: hidden; }
.ov-enter-from.ov--full .ov__panel,
.ov-leave-to.ov--full .ov__panel { transform: scale(0.96); opacity: 0; }

.ov-enter-active { transition: opacity 420ms; }
.ov-leave-active { transition: opacity 240ms; }
.ov-enter-active .ov__scrim { transition: opacity 260ms; }
.ov-leave-active .ov__scrim { transition: opacity 220ms; }
.ov-enter-from .ov__scrim,
.ov-leave-to .ov__scrim { opacity: 0; }
.ov-leave-active .ov__panel { transition: transform 230ms var(--ease-in), opacity 160ms; }

@media (max-width: 760px) {
  .ov--modal,
  .ov--drawer { place-items: end stretch; padding: 0; }
  .ov--modal .ov__panel,
  .ov--drawer .ov__panel { width: 100%; height: auto; max-height: calc(100dvh - 40px); border-radius: var(--r-xl) var(--r-xl) 0 0; align-self: end; padding-bottom: env(safe-area-inset-bottom); }
  .ov-enter-from.ov--modal .ov__panel,
  .ov-leave-to.ov--modal .ov__panel,
  .ov-enter-from.ov--drawer .ov__panel,
  .ov-leave-to.ov--drawer .ov__panel { transform: translateY(100%) !important; opacity: 1; }
  .ov--beside .ov__panel { max-height: 58dvh; }
  .ov__grip { display: block; flex: none; height: 28px; margin-bottom: -12px; touch-action: none; cursor: grab; }
  .ov__grip::before { content: ''; display: block; width: 40px; height: 5px; margin: 10px auto 0; border-radius: 3px; background: var(--line-strong); }
  .ov__head { padding: 10px 10px 8px 20px; }
  .ov__body { padding: 8px 20px 24px; }
  .ov__foot { padding: 12px 20px 16px; }
  .ov__foot .btn { flex: 1; }
}
</style>
