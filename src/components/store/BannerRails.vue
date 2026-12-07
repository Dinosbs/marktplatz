<script setup lang="ts">
/**
 * Werbebanner links und rechts vom Inhalt, wie im Dashboard des Vorteilsportals (160 × 600 px).
 * Ab 1400 px Fensterbreite. Darunter übernimmt BannerPair auf der Startseite, auf dem Handy gibt es keine Banner.
 */
import { computed, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import { useBanners } from '@/composables/useBanners'
import { useMedia } from '@/composables/useMedia'
import { imageUrl } from '@/lib/images'
import { useSession } from '@/stores/session'

const route = useRoute()
const session = useSession()
const banners = useBanners()
// Nur einhängen, wenn Platz ist: Sonst lädt das Handy Bilder, die es nie zeigt.
const wide = useMedia('(min-width: 1400px)')
const show = computed(() => wide.value && Boolean(route.meta.banners))

// Macht den Inhalt auf mittelgroßen Schirmen etwas schmaler, damit die Banner daneben passen.
// Gilt auf allen Seiten, sonst springt die Breite beim Seitenwechsel.
watchEffect(() => document.documentElement.classList.toggle('with-banners', session.tenant.features.banners))
</script>

<template>
  <template v-if="show">
    <aside v-for="b in banners" :key="b.id" :class="['rail', `rail--${b.side}`]" aria-label="Werbung">
      <a :href="b.url" target="_blank" rel="noopener" class="rail__ad" :aria-label="`Werbung: ${b.title}. ${b.text} Öffnet ein neues Fenster.`">
        <span class="rail__img"><img :src="imageUrl(b.image)" alt="" width="160" height="600" decoding="async" fetchpriority="low" /></span>
        <span class="rail__label" aria-hidden="true">Werbung</span>
      </a>
    </aside>
  </template>
</template>

<style>
.rail { display: none; }

@media (min-width: 1400px) {
  /* 416 px = zwei Banner (160) mit Abstand zum Inhalt (28) und zum Rand (12), plus Bildlaufleiste */
  .with-banners { --content: min(1320px, 100vw - 416px); --page: var(--content); --ad-h: min(600px, 100dvh - var(--header-h) - var(--nav-h) - 76px); --ad-w: calc(var(--ad-h) * 160 / 600); }

  .rail { position: absolute; z-index: 1; top: 0; bottom: 0; display: block; width: var(--ad-w); padding-block: 24px; pointer-events: none; }
  .rail--left { right: calc(50% + var(--content) / 2 + 28px); view-transition-name: rail-left; }
  .rail--right { left: calc(50% + var(--content) / 2 + 28px); view-transition-name: rail-right; }
  .rail__ad { position: sticky; top: calc(var(--header-h) + var(--nav-h) + 24px); display: block; pointer-events: auto; border-radius: var(--r-m); animation: rail-in 700ms 200ms var(--ease-out) backwards; }
  .rail__img { position: relative; display: block; overflow: hidden; border-radius: var(--r-m); box-shadow: var(--shadow-2); transition: transform 520ms var(--ease-spring), box-shadow var(--t-base); }
  .rail__img img { width: 100%; height: var(--ad-h); object-fit: cover; }
  /* Lichtstreif beim Überfahren */
  .rail__img::after { content: ''; position: absolute; inset: -20% -60%; background: linear-gradient(105deg, transparent 42%, rgb(255 255 255 / 0.28) 50%, transparent 58%); transform: translateX(-60%); }
  .rail__ad:hover .rail__img { transform: translateY(-5px); box-shadow: var(--shadow-3); }
  .rail__ad:hover .rail__img::after { transform: translateX(60%); transition: transform 900ms var(--ease-out); }
  .rail__ad:active .rail__img { transform: scale(0.985); }
  .rail__label { display: block; margin-top: 8px; text-align: center; font-size: 13px; color: var(--ink-3); }
  @keyframes rail-in { from { opacity: 0; transform: translateY(24px); } }
}

/* Schmalerer Inhalt: Die Kopfzeile schließt mit den Banner-Außenkanten ab, die Raster rücken zusammen. */
@media (min-width: 1400px) and (max-width: 1735px) {
  .with-banners .hdr { --page: calc(var(--content) + 2 * (28px + var(--ad-w))); --gutter: 8px; }
}
@media (min-width: 1400px) and (max-width: 1640px) {
  .with-banners .listing-grid { grid-template-columns: repeat(auto-fill, minmax(min(100%, 226px), 1fr)); gap: var(--s-4); }
  .with-banners .browse { grid-template-columns: 256px minmax(0, 1fr); gap: 28px; }
  .with-banners .detail { grid-template-columns: minmax(0, 1fr) 350px; }
  .with-banners .hero__in { gap: 32px; }
  .with-banners .hero__in { min-height: 620px; }
  .with-banners .pin { width: min(232px, 51%); }
  .with-banners .pin--2 { top: 346px; }
}

::view-transition-group(rail-left),
::view-transition-group(rail-right) { z-index: 1; }
::view-transition-old(rail-left),
::view-transition-old(rail-right) { display: none; }
::view-transition-new(rail-left),
::view-transition-new(rail-right) { animation: none; }
</style>
