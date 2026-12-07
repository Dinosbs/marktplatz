<script setup lang="ts">
/**
 * Deal oder Produkt aus dem Online-Shop. Sieht absichtlich anders aus als eine Anzeige:
 * kein Gesicht, kein Herz, dafür Marke, Rabatt und ein Pfeil nach draußen.
 * `grid` = zwischen den Anzeigen, dann zusätzlich mit Fähnchen "Vorteilswelt".
 */
import { computed } from 'vue'
import AppIcon from '@/components/base/AppIcon.vue'
import { imageUrl } from '@/lib/images'
import type { StoreItem } from '@/types'

const props = defineProps<{ item: StoreItem; grid?: boolean; index?: number }>()
const euro = (n: number) => n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })
const cta = computed(() => (props.item.kind === 'deal' ? 'Zum Deal' : 'Zum Produkt'))
</script>

<template>
  <a :class="['scard', `scard--${item.kind}`, 'rise', { 'scard--grid': grid }]" :style="{ '--i': index ?? 0 }" :href="item.url" target="_blank" rel="noopener">
    <span class="scard__media">
      <img :src="imageUrl(item.image)" alt="" loading="lazy" />
      <span v-if="grid" class="flag scard__flag"><AppIcon name="bag" />Vorteilswelt</span>
      <span class="scard__tags">
        <span v-if="item.badge" class="scard__badge num"><small v-if="item.badgePrefix">{{ item.badgePrefix }}</small> {{ item.badge }}</span>
        <span v-if="item.logo" class="scard__logo"><img :src="imageUrl(item.logo)" alt="" loading="lazy" /></span>
      </span>
    </span>
    <span class="scard__body">
      <span class="scard__brand">{{ item.brand }}</span>
      <strong class="scard__title">{{ item.title }}</strong>
      <span class="scard__foot">
        <span v-if="item.price !== undefined" class="scard__price num">{{ item.priceFrom ? 'ab ' : '' }}{{ euro(item.price) }}<template v-if="item.oldPrice"> <span class="sr">statt</span><s>{{ euro(item.oldPrice) }}</s></template></span>
        <span class="scard__go"><span :class="{ sr: item.price !== undefined }">{{ cta }}<span class="sr"> im Online-Shop, neues Fenster</span></span><AppIcon name="arrow-up-right" /></span>
      </span>
    </span>
  </a>
</template>

<style>
.scard { position: relative; display: flex; flex-direction: column; min-width: 0; border-radius: var(--r-m); transition: transform 420ms var(--ease-spring), box-shadow var(--t-base), background var(--t-base); }
.scard:active { transform: scale(0.985); }
.scard__media { position: relative; display: block; height: 178px; border-radius: var(--r-m); overflow: hidden; background: var(--surface-2); }
.scard__media > img { width: 100%; height: 100%; object-fit: cover; transition: transform 900ms var(--ease-out); }
.scard--product .scard__media > img { object-fit: contain; padding: 10px; mix-blend-mode: multiply; }
.scard:hover .scard__media > img { transform: scale(1.06); }
.scard__tags { position: absolute; left: 0; bottom: 14px; display: flex; align-items: stretch; height: 34px; max-width: 100%; }
.scard__badge { display: flex; align-items: center; gap: 7px; padding: 0 12px; background: var(--accent); color: var(--on-accent); font: 700 18px/1 var(--font-display); white-space: nowrap; border-radius: 0 var(--r-xs) var(--r-xs) 0; }
/* "bis" über "zu", links neben dem Rabatt: wie die Fähnchen im Online-Shop */
.scard__badge small { width: min-content; font-size: 12px; line-height: 0.98; font-weight: 600; text-transform: uppercase; white-space: normal; }
.scard__badge:not(:last-child) { border-radius: 0; }
.scard__logo { display: grid; place-items: center; width: 92px; padding: 6px 10px; background: #fff; border-radius: 0 var(--r-xs) var(--r-xs) 0; }
.scard__logo img { width: 100%; height: 22px; object-fit: contain; }
.scard__body { display: flex; flex-direction: column; flex: 1; gap: 2px; padding: 12px 2px 4px; }
.scard__brand { font-size: 14px; color: var(--ink-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.scard__title { font: 500 16.5px/1.34 var(--font-body); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; text-wrap: pretty; transition: color var(--t-fast); }
.scard:hover .scard__title { color: var(--brand-text); }
.scard__foot { display: flex; align-items: flex-end; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 8px; }
.scard__price { font: 700 20px/1.2 var(--font-display); color: var(--ink); }
.scard__price s { font: 400 15px var(--font-body); color: var(--ink-3); margin-left: 3px; }
.scard__go { display: inline-flex; align-items: center; gap: 8px; font-weight: 600; font-size: 15px; color: var(--brand-text); }
.scard__go .icon { font-size: 14px; transition: transform 320ms var(--ease-spring); }
.scard:hover .scard__go .icon { transform: translate(3px, -3px); }

/* Zwischen Anzeigen */
.scard--grid { border-radius: var(--r-l); background: var(--surface-2); box-shadow: inset 0 0 0 1.5px var(--line); overflow: hidden; }
.scard--grid:hover { transform: translateY(-5px); box-shadow: var(--shadow-2); }
.scard--grid .scard__media { height: auto; aspect-ratio: 4 / 3; border-radius: 0; }
.scard--grid.scard--product .scard__media { background: #fff; }
.scard--grid .scard__body { padding: 13px 18px 16px; }
.scard__flag { display: inline-flex; align-items: center; gap: 8px; background: #fff; color: var(--ink); box-shadow: var(--shadow-1); }
.scard__flag .icon { font-size: 13px; }

@media (max-width: 760px) {
  .scard--grid { border-radius: var(--r-m); }
  .scard--grid .scard__body { padding: 10px 12px 12px; }
  .scard__media { height: 150px; }
  .scard__title { font-size: 15.5px; line-height: 1.3; }
  .scard--grid .scard__logo { display: none; }
  .scard--grid .scard__badge { border-radius: 0 var(--r-xs) var(--r-xs) 0; }
  .scard__badge { font-size: 15px; }
  .scard__tags { height: 30px; bottom: 10px; }
}
</style>
