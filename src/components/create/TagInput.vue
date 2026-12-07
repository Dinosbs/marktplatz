<script setup lang="ts">
import { ref } from 'vue'
import AppIcon from '@/components/base/AppIcon.vue'

const model = defineModel<string[]>({ required: true })
const text = ref('')
function add() {
  const t = text.value.replace(/[,#]/g, '').trim()
  if (t && model.value.length < 8 && !model.value.some((x) => x.toLowerCase() === t.toLowerCase())) model.value = [...model.value, t]
  text.value = ''
}
function key(e: KeyboardEvent) {
  if (e.key === 'Enter' || e.key === ',') {
    e.preventDefault()
    add()
  } else if (e.key === 'Backspace' && !text.value) model.value = model.value.slice(0, -1)
}
</script>

<template>
  <div class="input taginput" @click="($refs.box as HTMLInputElement).focus()">
    <TransitionGroup name="detect"><span v-for="t in model" :key="t" class="taginput__tag">{{ t }}<button type="button" :aria-label="`${t} entfernen`" @click.stop="model = model.filter((x) => x !== t)"><AppIcon name="x-lg" /></button></span></TransitionGroup>
    <input id="feld-tags" ref="box" v-model="text" maxlength="24" :placeholder="model.length ? '' : 'z. B. Vintage, Werk Nord, dringend'" @keydown="key" @blur="add" />
  </div>
</template>

<style>
.taginput { position: relative; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; padding-block: 7px; cursor: text; }
.taginput:focus-within { border-color: var(--brand); box-shadow: 0 0 0 4px color-mix(in oklab, var(--brand) 18%, transparent); }
.taginput input { flex: 1; min-width: 120px; height: 34px; border: 0; background: none; }
.taginput input:focus { outline: none; }
.taginput__tag { display: inline-flex; align-items: center; gap: 4px; padding: 4px 4px 4px 13px; border-radius: var(--r-pill); background: var(--brand-soft); color: var(--brand-text); font-weight: 500; font-size: 15px; }
.taginput__tag button { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; font-size: 10px; }
.taginput__tag button:hover { background: var(--brand-line); }
</style>
