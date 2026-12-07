<script setup lang="ts">
import { nextTick, ref } from 'vue'
import AppIcon from '@/components/base/AppIcon.vue'
import AppOverlay from '@/components/base/AppOverlay.vue'
import IconButton from '@/components/base/IconButton.vue'
import { imageUrl } from '@/lib/images'

const props = defineProps<{ images: string[]; title: string; id: string; flag?: string }>()

/** Bis das große Foto da ist, steht die Vorschau von der Karte dahinter (sie liegt meist schon im Browser-Cache). */
const backdrop = (src: string) => (imageUrl(src, 640) === imageUrl(src) ? undefined : { background: `center / cover url("${imageUrl(src, 640)}")` })

const current = ref(0)
const rail = ref<HTMLElement>()
const boxRail = ref<HTMLElement>()
const lightbox = ref(false)
const zoomed = ref(false)
const origin = ref('50% 50%')

function onScroll(e: Event) {
  const el = e.target as HTMLElement
  current.value = Math.round(el.scrollLeft / el.clientWidth)
}
function go(i: number, el = lightbox.value ? boxRail.value : rail.value) {
  const n = (i + props.images.length) % props.images.length
  zoomed.value = false
  el?.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' })
}
async function openBox() {
  lightbox.value = true
  await nextTick()
  boxRail.value?.scrollTo({ left: current.value * boxRail.value.clientWidth })
  boxRail.value?.focus()
}
function closeBox() {
  lightbox.value = false
  zoomed.value = false
  rail.value?.scrollTo({ left: current.value * rail.value.clientWidth })
}
function zoom(e: MouseEvent) {
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  origin.value = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`
  zoomed.value = !zoomed.value
}
function key(e: KeyboardEvent) {
  if (e.key === 'ArrowRight') go(current.value + 1)
  else if (e.key === 'ArrowLeft') go(current.value - 1)
  else return
  e.preventDefault()
}
</script>

<template>
  <div class="gal">
    <div class="gal__stage" :data-shared="id" data-shared-hero>
      <div ref="rail" class="gal__rail" tabindex="0" role="group" :aria-label="`Bilder zu ${title}`" @scroll.passive="onScroll" @keydown="key">
        <button v-for="(src, i) in images" :key="src" type="button" class="gal__slide" :aria-label="`Bild ${i + 1} vergrößern`" tabindex="-1" @click="openBox"><img :src="imageUrl(src)" :alt="`${title}, Bild ${i + 1}`" :loading="i ? 'lazy' : 'eager'" :fetchpriority="i ? 'low' : 'high'" :style="i ? undefined : backdrop(src)" width="960" height="720" /></button>
      </div>
      <span v-if="flag" class="flag flag--deep">{{ flag }}</span>
      <template v-if="images.length > 1">
        <IconButton icon="chevron-left" label="Vorheriges Bild" tone="glass" class="gal__nav gal__nav--l" @click="go(current - 1)" />
        <IconButton icon="chevron-right" label="Nächstes Bild" tone="glass" class="gal__nav gal__nav--r" @click="go(current + 1)" />
      </template>
      <button type="button" class="gal__count num" @click="openBox"><AppIcon name="arrows-fullscreen" />{{ current + 1 }}/{{ images.length }}</button>
    </div>
    <div v-if="images.length > 1" class="gal__thumbs">
      <button v-for="(src, i) in images" :key="src" type="button" :class="{ on: i === current }" :aria-label="`Bild ${i + 1}`" @click="go(i)"><img :src="imageUrl(src, 320)" alt="" /></button>
    </div>

    <AppOverlay :open="lightbox" kind="full" :title="`Bilder zu ${title}`" bare @close="closeBox">
      <div class="lb" @keydown="key">
        <header><span class="num">{{ current + 1 }} von {{ images.length }}</span><IconButton icon="x-lg" label="Schließen" @click="closeBox" /></header>
        <div ref="boxRail" class="lb__rail" tabindex="0" @scroll.passive="onScroll">
          <div v-for="(src, i) in images" :key="src" class="lb__slide" @click.self="closeBox"><img :src="imageUrl(src)" :alt="`${title}, Bild ${i + 1}`" :class="{ zoom: zoomed && i === current }" :style="{ transformOrigin: origin }" @click="zoom" /></div>
        </div>
        <template v-if="images.length > 1">
          <IconButton icon="chevron-left" label="Vorheriges Bild" class="lb__nav lb__nav--l" @click="go(current - 1)" />
          <IconButton icon="chevron-right" label="Nächstes Bild" class="lb__nav lb__nav--r" @click="go(current + 1)" />
        </template>
      </div>
    </AppOverlay>
  </div>
</template>

<style>
[data-shared-hero] { view-transition-name: listing-image; }
.gal__stage { position: relative; aspect-ratio: 4 / 3; max-height: 640px; width: 100%; overflow: hidden; border-radius: var(--r-xl); background: var(--surface-2); }
.gal__rail { display: flex; height: 100%; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; overscroll-behavior-x: contain; }
.gal__rail::-webkit-scrollbar,
.lb__rail::-webkit-scrollbar { display: none; }
.gal__slide { flex: 0 0 100%; height: 100%; scroll-snap-align: center; scroll-snap-stop: always; cursor: zoom-in; }
.gal__slide img { width: 100%; height: 100%; object-fit: cover; }
.gal__nav { position: absolute; top: calc(50% - 22px); opacity: 0; transition: opacity var(--t-base), transform 320ms var(--ease-spring), background var(--t-fast); }
.gal__nav--l { left: 16px; }
.gal__nav--r { right: 16px; }
.gal__stage:hover .gal__nav,
.gal__nav:focus-visible { opacity: 1; }
.gal__count { position: absolute; right: 16px; bottom: 16px; display: flex; align-items: center; gap: 9px; padding: 8px 15px; border-radius: var(--r-pill); background: rgb(12 18 22 / 0.7); color: #fff; font-weight: 500; font-size: 15px; backdrop-filter: blur(6px); transition: background var(--t-fast); }
.gal__count:hover { background: rgb(12 18 22 / 0.88); }
.gal__count .icon { font-size: 13px; }
.gal__thumbs { display: flex; gap: 10px; margin-top: 12px; overflow-x: auto; padding: 3px; margin-inline: -3px; }
.gal__thumbs button { flex: 0 0 100px; aspect-ratio: 4/3; border-radius: var(--r-s); overflow: hidden; opacity: 0.7; transition: opacity var(--t-fast), box-shadow var(--t-fast), transform 320ms var(--ease-spring); }
.gal__thumbs button:hover { opacity: 1; transform: translateY(-2px); }
.gal__thumbs .on { opacity: 1; box-shadow: 0 0 0 3px var(--brand-solid); }
.gal__thumbs img { width: 100%; height: 100%; object-fit: cover; }

.lb { position: relative; height: 100dvh; display: grid; grid-template-rows: auto 1fr; }
.lb header { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px 12px 28px; }
.lb__rail { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; min-height: 0; outline: none; }
.lb__slide { flex: 0 0 100%; display: grid; place-items: center; padding: 0 clamp(0px, 7vw, 110px) 40px; scroll-snap-align: center; scroll-snap-stop: always; overflow: hidden; min-height: 0; }
.lb__slide img { max-height: calc(100dvh - 130px); border-radius: var(--r-m); cursor: zoom-in; transition: transform 460ms var(--ease-out); }
.lb__slide img.zoom { transform: scale(2.1); cursor: zoom-out; }
.lb__nav { position: absolute !important; top: 50%; background: rgb(255 255 255 / 0.12); width: 54px !important; height: 54px !important; }
.lb__nav--l { left: 24px; }
.lb__nav--r { right: 24px; }
@media (max-width: 760px) {
  .gal__stage { border-radius: 0; margin-inline: calc(var(--gutter) * -1); width: auto; }
  .gal__thumbs,
  .gal__nav,
  .lb__nav { display: none; }
}
</style>
