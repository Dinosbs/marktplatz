<script setup lang="ts">
/**
 * "Ein Satz genügt". Beim Tippen erscheinen die erkannten Angaben als Chips,
 * Enter öffnet das vorausgefüllte Formular.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import AppButton from '@/components/base/AppButton.vue'
import AppIcon from '@/components/base/AppIcon.vue'
import { reducedMotion } from '@/composables/useMedia'
import { suggestFromText } from '@/lib/suggest'

const emit = defineEmits<{ submit: [text: string] }>()
const text = ref('')
const focused = ref(false)
const field = ref<HTMLInputElement>()

const examples = ['Suche Mitfahrgelegenheit von Augsburg nach München, Mo-Fr', 'Verschenke Umzugskartons', 'Biete Nachhilfe in Englisch, 12 € die Stunde', 'Wer spielt Donnerstag um 18 Uhr Badminton?', 'Verkaufe Kinderfahrrad für 60 € VB']

const suggestion = computed(() => (text.value.trim().length > 5 ? suggestFromText(text.value) : null))

/* Platzhalter tippt Beispiele, solange niemand schreibt. Steht still, wenn ihn keiner sieht. */
const ghost = ref(examples[0]!)
let timer = 0
let ex = 0
let pos = examples[0]!.length
let dir = 0
let inView = true
let io: IntersectionObserver | undefined

function tick() {
  timer = 0
  if (text.value || focused.value || !inView || document.hidden) return
  let delay = 38
  if (dir === 0) {
    delay = 2600
    dir = -1
  } else if (dir < 0) {
    pos = Math.max(0, pos - 2)
    delay = 24
    if (pos === 0) {
      ex = (ex + 1) % examples.length
      dir = 1
    }
  } else {
    pos += 1
    if (pos >= examples[ex]!.length) dir = 0
  }
  ghost.value = examples[ex]!.slice(0, pos)
  timer = window.setTimeout(tick, delay)
}
function resume() {
  if (!timer && !reducedMotion()) timer = window.setTimeout(tick, 900)
}
watch([text, focused], resume)
onMounted(() => {
  resume()
  document.addEventListener('visibilitychange', resume)
  io = new IntersectionObserver(([e]) => {
    inView = Boolean(e?.isIntersecting)
    if (inView) resume()
  })
  if (field.value) io.observe(field.value)
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  document.removeEventListener('visibilitychange', resume)
  io?.disconnect()
})

function submit() {
  if (text.value.trim()) emit('submit', text.value.trim())
  else field.value?.focus()
}
function use(e: string) {
  text.value = e
  field.value?.focus()
}
</script>

<template>
  <div class="composer-box">
    <form :class="['composer', { 'composer--focus': focused }]" @submit.prevent="submit">
      <label for="composer-input" class="sr">Beschreibe in einem Satz, was du anbietest oder suchst</label>
      <span class="composer__icon"><AppIcon name="pencil" /></span>
      <input id="composer-input" ref="field" v-model="text" type="text" autocomplete="off" maxlength="160" :placeholder="focused ? 'Was bietest oder suchst du?' : ghost" @focus="focused = true" @blur="focused = false" />
      <AppButton type="submit" size="l" icon-end="arrow-right" class="composer__go">Weiter</AppButton>
    </form>
    <div class="composer__below" aria-live="polite">
      <TransitionGroup v-if="suggestion" name="detect" tag="ul" class="composer__chips">
        <li v-for="c in suggestion.chips" :key="c.label" class="detected"><AppIcon :name="c.icon" />{{ c.label }}</li>
      </TransitionGroup>
      <p v-else class="composer__hint">
        Zum Beispiel
        <button type="button" @click="use(examples[0]!)">Mitfahrt suchen</button>,
        <button type="button" @click="use(examples[4]!)">Kinderrad verkaufen</button> oder
        <button type="button" @click="use(examples[3]!)">Mitspieler finden</button>
      </p>
    </div>
  </div>
</template>

<style>
.composer { display: flex; align-items: center; gap: 6px; padding: 8px; border-radius: calc(var(--r-pill) * 1); background: var(--surface); box-shadow: var(--shadow-2); transition: box-shadow var(--t-base), transform 420ms var(--ease-spring); }
.composer--focus { box-shadow: 0 0 0 3px var(--brand), var(--shadow-3); transform: scale(1.008); }
.composer__icon { display: grid; place-items: center; width: 46px; height: 46px; margin-left: 4px; flex: none; color: var(--brand-text); font-size: 17px; }
.composer--focus .composer__icon { animation: wiggle 520ms var(--ease-out); }
@keyframes wiggle { 30% { rotate: -18deg; } 60% { rotate: 12deg; } }
.composer input { flex: 1; min-width: 0; height: 54px; border: 0; background: none; font-size: 19px; text-overflow: ellipsis; }
.composer input:focus { outline: none; }
.composer__below { min-height: 64px; padding: 14px 8px 0; }
.composer__hint { color: var(--ink-2); padding-left: 12px; }
.composer__hint button { color: var(--brand-text); font-weight: 500; text-decoration: underline; text-decoration-color: var(--brand-line); text-decoration-thickness: 2px; text-underline-offset: 4px; transition: text-decoration-color var(--t-fast); }
.composer__hint button:hover { text-decoration-color: currentColor; }
.composer__chips { display: flex; flex-wrap: wrap; gap: 8px; }
.detected { display: inline-flex; align-items: center; gap: 8px; padding: 7px 15px; border-radius: var(--r-pill); background: var(--brand-deep); color: #fff; font-weight: 500; font-size: 15px; }
.detected .icon { color: var(--brand-on-deep); }
.detect-enter-active { transition: transform 460ms var(--ease-bounce), opacity 160ms; }
.detect-leave-active { position: absolute; opacity: 0; }
.detect-move { transition: transform 320ms var(--ease-spring); }
.detect-enter-from { transform: scale(0.5) translateY(-14px); opacity: 0; }
@media (max-width: 760px) {
  .composer { border-radius: var(--r-l); }
  .composer__icon { display: none; }
  .composer input { font-size: 17px; padding-left: 12px; }
  .composer__go { width: 54px; padding: 0; }
  .composer__go .btn__label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .composer__hint { padding-left: 4px; font-size: 15px; }
}
</style>
