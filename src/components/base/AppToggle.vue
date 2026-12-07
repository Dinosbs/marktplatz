<script setup lang="ts">
const model = defineModel<boolean>({ required: true })
defineProps<{ label: string; hint?: string }>()
</script>

<template>
  <label class="toggle">
    <span class="toggle__text"><span>{{ label }}</span><small v-if="hint">{{ hint }}</small></span>
    <input v-model="model" type="checkbox" role="switch" />
    <span class="toggle__track" aria-hidden="true"><i /></span>
  </label>
</template>

<style>
.toggle { position: relative; display: flex; align-items: center; justify-content: space-between; gap: var(--s-4); cursor: pointer; }
.toggle__text { display: grid; font-weight: 500; }
.toggle__text small { font-size: var(--fs-s); font-weight: 400; color: var(--ink-3); }
.toggle input { position: absolute; opacity: 0; pointer-events: none; }
.toggle__track { flex: none; width: 50px; height: 30px; padding: 3px; border-radius: 15px; background: var(--line-strong); transition: background var(--t-base); }
.toggle__track i { display: block; width: 24px; height: 24px; border-radius: 12px; background: #fff; box-shadow: 0 1px 4px rgb(0 0 0 / 0.22); transition: transform 380ms var(--ease-spring), width 160ms; }
.toggle:active .toggle__track i { width: 29px; }
.toggle input:checked + .toggle__track { background: var(--brand-solid); }
.toggle input:checked + .toggle__track i { transform: translateX(20px); }
.toggle:active input:checked + .toggle__track i { transform: translateX(15px); }
.toggle input:focus-visible + .toggle__track { outline: 3px solid var(--brand); outline-offset: 2px; }
</style>
