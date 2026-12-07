<script setup lang="ts">
/** Dieselben Werbebanner als Querformat, für Fenster ohne Platz an den Seiten (Laptop, Tablet). Auf dem Handy keine Banner. */
import AppIcon from '@/components/base/AppIcon.vue'
import { useBanners } from '@/composables/useBanners'
import { imageUrl } from '@/lib/images'

const banners = useBanners()
</script>

<template>
  <aside v-if="banners.length" class="bpair" aria-label="Werbung">
    <p class="bpair__label">Werbung</p>
    <div class="bpair__row">
      <a v-for="b in banners" :key="b.id" :href="b.url" target="_blank" rel="noopener" class="bcard" :style="{ background: b.background }">
        <span class="bcard__img"><img :src="imageUrl(b.image)" alt="" loading="lazy" :style="{ objectPosition: b.focus }" /></span>
        <span class="bcard__text"><strong>{{ b.title }}</strong><span>{{ b.text }}</span><span class="bcard__cta">{{ b.cta }}<AppIcon name="arrow-up-right" /></span></span>
      </a>
    </div>
  </aside>
</template>

<style>
.bpair__label { margin-bottom: 8px; font-size: 13px; color: var(--ink-3); }
.bpair__row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--s-5); }
.bcard { display: grid; grid-template-columns: minmax(120px, 40%) 1fr; min-height: 200px; border-radius: var(--r-l); overflow: hidden; color: #fff; transition: transform 420ms var(--ease-spring), box-shadow var(--t-base); }
.bcard:hover { transform: translateY(-4px); box-shadow: var(--shadow-3); }
.bcard:active { transform: scale(0.99); }
.bcard__img { position: relative; }
.bcard__img img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; mask-image: linear-gradient(to right, #000 72%, transparent); transition: transform 900ms var(--ease-out); }
.bcard:hover .bcard__img img { transform: scale(1.05); }
.bcard__text { display: grid; align-content: center; justify-items: start; gap: 6px; padding: 22px 24px 22px 14px; line-height: 1.4; font-size: 15px; }
.bcard__text strong { font: 700 27px/1.1 var(--font-display); text-wrap: balance; }
.bcard__cta { display: inline-flex; align-items: center; gap: 8px; margin-top: 8px; padding: 8px 16px; border-radius: var(--r-pill); background: #fff; color: #10233a; font-weight: 600; }
.bcard__cta .icon { font-size: 13px; transition: transform 320ms var(--ease-spring); }
.bcard:hover .bcard__cta .icon { transform: translate(2px, -2px); }
@media (min-width: 1400px), (max-width: 760px) {
  .bpair { display: none; }
}
@media (max-width: 860px) {
  .bpair__row { grid-template-columns: minmax(0, 1fr); gap: var(--s-3); }
  .bcard { min-height: 164px; }
  .bcard__text { padding-block: 18px; font-size: 14px; }
  .bcard__text strong { font-size: 23px; }
}
</style>
