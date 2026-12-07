<script setup lang="ts">
/** Preisspanne zum Eintippen. Leer heißt 0 bis unendlich. Meldet kurz nach der Eingabe, bei Enter und beim Verlassen. */
import { onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps<{ from?: number; to?: number }>()
const emit = defineEmits<{ change: [from: number | undefined, to: number | undefined] }>()

const text = (n?: number) => (n === undefined ? '' : n.toLocaleString('de-DE'))
const parse = (s: string) => {
  const digits = s.replace(/\D/g, '').slice(0, 7)
  return digits ? Number(digits) : undefined
}
const a = ref(text(props.from))
const b = ref(text(props.to))
watch(
  () => [props.from, props.to],
  () => {
    if (parse(a.value) !== props.from) a.value = text(props.from)
    if (parse(b.value) !== props.to) b.value = text(props.to)
  },
)

let timer = 0
onBeforeUnmount(() => clearTimeout(timer))
function type(which: 'a' | 'b', e: Event) {
  const el = e.target as HTMLInputElement
  el.value = text(parse(el.value))
  if (which === 'a') a.value = el.value
  else b.value = el.value
  clearTimeout(timer)
  timer = window.setTimeout(() => commit(false), 700)
}
/** Beim Verlassen: vertauschte Werte richtig herum drehen. Beim Tippen nicht, sonst springen die Zahlen. */
function commit(leaving: boolean) {
  clearTimeout(timer)
  let from = parse(a.value) || undefined
  let to = parse(b.value)
  if (from !== undefined && to !== undefined && from > to) {
    if (!leaving) return
    ;[from, to] = [to, from]
    a.value = text(from)
    b.value = text(to)
  }
  if (from !== props.from || to !== props.to) emit('change', from, to)
}
function leave(e: FocusEvent) {
  if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) commit(true)
}
</script>

<template>
  <div class="prange num" @focusout="leave">
    <label class="prange__f"><input :value="a" inputmode="numeric" autocomplete="off" placeholder="0" aria-label="Preis ab, in Euro" @input="type('a', $event)" @keydown.enter="commit(true)" /><span aria-hidden="true">€</span></label>
    <span class="prange__to">bis</span>
    <label class="prange__f prange__f--max"><input :value="b" inputmode="numeric" autocomplete="off" placeholder="∞" aria-label="Preis bis, in Euro. Leer heißt unbegrenzt." @input="type('b', $event)" @keydown.enter="commit(true)" /><span aria-hidden="true">€</span></label>
  </div>
</template>

<style>
.prange { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 10px; }
.prange__to { color: var(--ink-3); font-size: 15px; }
.prange__f { display: flex; align-items: center; gap: 6px; height: 46px; padding: 0 14px; border-radius: var(--r-s); background: var(--surface); box-shadow: inset 0 0 0 1.5px var(--line-strong); cursor: text; transition: box-shadow var(--t-fast); }
.prange__f:hover { box-shadow: inset 0 0 0 1.5px var(--ink-3); }
.prange__f:focus-within { box-shadow: inset 0 0 0 1.5px var(--brand), 0 0 0 4px color-mix(in oklab, var(--brand) 18%, transparent); }
.prange__f input { flex: 1; width: 100%; min-width: 0; padding: 0; border: 0; background: none; outline: none; font-weight: 500; }
.prange__f span { color: var(--ink-3); }
.prange__f input::placeholder { font-weight: 400; }
.prange__f--max input::placeholder { font-size: 24px; line-height: 1; }
</style>
