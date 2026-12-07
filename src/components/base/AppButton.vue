<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'
import AppIcon from './AppIcon.vue'
import type { IconName } from './icons'

const props = withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger' | 'inverse' | 'accent'
    size?: 's' | 'm' | 'l'
    icon?: IconName
    iconEnd?: IconName
    to?: RouteLocationRaw
    /** Ziel außerhalb des Marktplatzes */
    href?: string
    loading?: boolean
    disabled?: boolean
    block?: boolean
    type?: 'button' | 'submit'
  }>(),
  { variant: 'primary', size: 'm', type: 'button' },
)
const tag = computed(() => (props.to ? RouterLink : props.href ? 'a' : 'button'))
/** Nur die Attribute, die zum Element gehören: Ein leeres href würde sonst das Ziel von RouterLink überschreiben. */
const attrs = computed(() => (props.to ? { to: props.to } : props.href ? { href: props.href } : { type: props.type, disabled: props.disabled || props.loading }))
</script>

<template>
  <component
    :is="tag"
    v-bind="attrs"
    :class="['btn', `btn--${variant}`, `btn--${size}`, { 'btn--block': block, 'btn--loading': loading }]"
  >
    <span v-if="loading" class="btn__spinner" aria-hidden="true" />
    <span class="btn__inner">
      <AppIcon v-if="icon" :name="icon" />
      <span v-if="$slots.default" class="btn__label"><slot /></span>
      <AppIcon v-if="iconEnd" :name="iconEnd" class="btn__end" />
    </span>
  </component>
</template>

<style>
.btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--r-pill);
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
  text-align: center;
  user-select: none;
  transition: background var(--t-fast), color var(--t-fast), box-shadow var(--t-fast), transform 320ms var(--ease-spring);
}
.btn:active:not(:disabled) {
  transform: scale(0.965);
}
.btn:disabled:not(.btn--loading) {
  opacity: 0.45;
}
.btn__inner {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  transition: opacity var(--t-fast);
}
.btn__end {
  transition: transform 300ms var(--ease-spring);
}
.btn:hover .btn__end {
  transform: translateX(3px);
}
.btn--s { min-height: 38px; padding: 7px 15px; font-size: 15px; }
.btn--m { min-height: 46px; padding: 10px 20px; font-size: 16px; }
.btn--l { min-height: 54px; padding: 14px 26px; font-size: 17px; }
.btn--block { width: 100%; }

.btn--primary { background: var(--brand-solid); color: var(--on-brand); }
.btn--primary:hover { background: var(--brand-solid-hover); }
.btn--primary:active { background: var(--brand-solid-press); }

.btn--secondary { box-shadow: inset 0 0 0 1.5px var(--line-strong); background: var(--surface); }
.btn--secondary:hover { box-shadow: inset 0 0 0 1.5px var(--ink); }

.btn--soft { background: var(--brand-soft); color: var(--brand-text); }
.btn--soft:hover { background: color-mix(in oklab, var(--brand-soft), var(--brand-line) 60%); }

.btn--ghost { color: var(--ink-2); }
.btn--ghost:hover { background: var(--surface-2); color: var(--ink); }

.btn--danger { background: var(--danger); color: #fff; }
.btn--danger:hover { background: color-mix(in oklab, var(--danger), #000 14%); }

.btn--inverse { background: #fff; color: var(--brand-deep); }
.btn--inverse:hover { background: var(--brand-soft); }

.btn--accent { background: var(--accent); color: var(--on-accent); }
.btn--accent:hover { box-shadow: 0 0 0 4px color-mix(in oklab, var(--accent) 38%, transparent); }

.btn--loading .btn__inner { opacity: 0; }
.btn__spinner {
  position: absolute;
  width: 20px;
  height: 20px;
  border: 2.5px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: spin 700ms linear infinite;
}
</style>
