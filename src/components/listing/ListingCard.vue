<script setup lang="ts">
/**
 * Anzeigenkarte. Wählt ihr Gesicht nach Inhalt, nicht nach Vorlage:
 *   media = mit Bild   ride = Abfahrtstafel   text = Zettel am Brett (Gesuch, Aushang, Hilfe …)
 * So entsteht auch ohne Foto nie ein grauer Platzhalter.
 */
import { computed, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import AppAvatar from '@/components/base/AppAvatar.vue'
import AppIcon from '@/components/base/AppIcon.vue'
import { primeCache } from '@/composables/useQuery'
import { typeDef, WEEKDAYS } from '@/config/listing-types'
import { formatPrice, listingTitle, timeAgo } from '@/lib/format'
import { imageUrl } from '@/lib/images'
import { useSession } from '@/stores/session'
import { useUi } from '@/stores/ui'
import type { Listing, User } from '@/types'
import FavButton from './FavButton.vue'
import RouteLine from './RouteLine.vue'

const props = defineProps<{ listing: Listing; index?: number; preview?: boolean; eager?: boolean }>()
const session = useSession()
const ui = useUi()
const router = useRouter()

const def = computed(() => typeDef(props.listing.type))
const variant = computed(() => (props.listing.type === 'ride' ? 'ride' : props.listing.images.length ? 'media' : 'text'))
const title = computed(() => listingTitle(props.listing))
const price = computed(() => formatPrice(props.listing.price))
const mine = computed(() => props.listing.ownerId === session.me.id)
const badge = computed(() => def.value.intents[props.listing.intent].badge)

const owner = ref<User>()
if (props.listing.ownerId) void session.getUser(props.listing.ownerId).then((u) => (owner.value = u))

const flag = computed(() => {
  const l = props.listing
  if (l.status === 'reserved') return { text: 'Reserviert', tone: 'deep' }
  if (l.price.mode === 'free') return { text: formatPrice(l.price), tone: 'accent' }
  if (l.intent === 'search' || l.type !== 'item') return { text: badge.value, tone: 'brand' }
  return null
})

const tone = computed(() => {
  if (variant.value !== 'text') return ''
  if (props.listing.intent === 'search') return 'card--soft'
  return props.listing.type === 'note' ? 'card--accent' : ''
})

const eventDate = computed(() => {
  const d = props.listing.type === 'meetup' && props.listing.attributes.date
  if (!d) return null
  const date = new Date(String(d))
  return { day: date.getDate(), month: date.toLocaleDateString('de-DE', { month: 'short' }).replace('.', '') }
})

const when = computed(() => {
  const a = props.listing.attributes
  if (a.schedule === 'once' && a.date) return new Date(String(a.date)).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })
  return ''
})
const hasDay = (d: string) => Array.isArray(props.listing.attributes.days) && props.listing.attributes.days.includes(d)

/* Bilder durchblättern: Maus über die Karte bewegen zeigt die weiteren Fotos */
const shown = ref(0)
const hovered = ref(false)
const media = ref<HTMLElement>()
function scrub(e: PointerEvent) {
  if (e.pointerType !== 'mouse' || !media.value || props.listing.images.length < 2) return
  hovered.value = true
  const r = media.value.getBoundingClientRect()
  if (e.clientY > r.bottom) {
    shown.value = 0
    return
  }
  shown.value = Math.min(props.listing.images.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * props.listing.images.length)))
}
function leave() {
  hovered.value = false
  shown.value = 0
}

function open() {
  primeCache(`listing:${props.listing.id}`, props.listing)
  document.querySelectorAll('[data-shared-clicked]').forEach((el) => el.removeAttribute('data-shared-clicked'))
  media.value?.setAttribute('data-shared-clicked', '')
}
function contact() {
  if (mine.value) void router.push('/meine-anzeigen')
  else ui.contact = { listing: props.listing, mode: 'message' }
}
</script>

<template>
  <article :class="['card', `card--${variant}`, tone, 'rise', { 'card--preview': preview }]" :style="{ '--i': index ?? 0 }" @pointermove="scrub" @pointerleave="leave">
    <div v-if="variant === 'media'" ref="media" class="card__media" :data-shared="listing.id">
      <template v-for="(src, i) in hovered ? listing.images : listing.images.slice(0, 1)" :key="src">
        <img :src="imageUrl(src, 640)" alt="" :loading="eager ? 'eager' : 'lazy'" decoding="async" width="480" height="360" :class="{ 'is-shown': i === shown }" />
      </template>
      <span v-if="flag" :class="['flag', `flag--${flag.tone}`]">{{ flag.text }}</span>
      <div v-if="hovered && listing.images.length > 1" class="card__dots" aria-hidden="true">
        <i v-for="(_, i) in listing.images" :key="i" :class="{ on: i === shown }" />
      </div>
    </div>

    <FavButton v-if="!preview && !mine" :listing="listing" class="card__fav" />

    <div class="card__body">
      <!-- Mitfahrt -->
      <template v-if="variant === 'ride'">
        <div class="card__eyebrow"><AppIcon :name="def.icon" />{{ badge }}</div>
        <div class="ride__time num">{{ listing.attributes.time || '--:--' }}<small>{{ when || 'Uhr' }}</small></div>
        <h3 class="card__title">
          <RouterLink :to="`/anzeige/${listing.id}`" class="card__link" :aria-label="`Mitfahrt ${title}`" @click="open"><RouteLine :attributes="listing.attributes" /></RouterLink>
        </h3>
        <ul v-if="listing.attributes.schedule !== 'once'" class="ride__days" aria-label="Wochentage">
          <li v-for="d in WEEKDAYS.slice(0, 5)" :key="d.value" :class="{ on: hasDay(d.value) }">{{ d.label }}</li>
        </ul>
      </template>

      <!-- Zettel -->
      <template v-else-if="variant === 'text'">
        <div v-if="eventDate" class="card__date"><b>{{ eventDate.day }}</b>{{ eventDate.month }}</div>
        <div v-else class="card__eyebrow"><AppIcon :name="def.icon" />{{ badge }}</div>
        <h3 class="card__title card__title--big"><RouterLink :to="`/anzeige/${listing.id}`" class="card__link" @click="open">{{ title }}</RouterLink></h3>
        <p class="card__text">{{ listing.description }}</p>
        <p v-if="price && listing.price.mode !== 'free'" class="card__price num">{{ price }}</p>
        <ul v-if="listing.type === 'meetup'" class="card__facts">
          <li v-if="listing.attributes.time"><AppIcon name="clock" />{{ listing.attributes.time }} Uhr</li>
          <li v-if="listing.attributes.place"><AppIcon name="geo-alt" />{{ listing.attributes.place }}</li>
          <li><AppIcon name="people" />{{ listing.participantIds?.length ?? 0 }} von {{ listing.attributes.maxPeople }} dabei</li>
        </ul>
      </template>

      <!-- Mit Bild -->
      <template v-else>
        <p v-if="price && listing.price.mode !== 'free'" class="card__price num">{{ price }}</p>
        <p v-else-if="eventDate" class="card__price">{{ eventDate.day }}. {{ eventDate.month }}</p>
        <h3 class="card__title"><RouterLink :to="`/anzeige/${listing.id}`" class="card__link" @click="open">{{ title }}</RouterLink></h3>
        <p v-if="listing.price.mode === 'free' || (!price && !eventDate)" class="card__text card__text--one">{{ listing.description }}</p>
      </template>

      <footer class="card__foot">
        <AppAvatar :user="owner" :size="26" />
        <span class="card__who">{{ owner?.firstName }}<span class="card__loc"> · {{ session.locationName(listing.locationId) }}</span></span>
        <time :datetime="listing.createdAt" class="card__ago">{{ timeAgo(listing.createdAt) }}</time>
        <button v-if="!preview && !mine" type="button" class="card__quick" aria-label="Nachricht schreiben" title="Nachricht schreiben" @click.prevent.stop="contact"><AppIcon name="chat-dots" /></button>
      </footer>
    </div>
  </article>
</template>

<style>
.card {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  border-radius: var(--r-l);
  background: var(--surface);
  box-shadow: 0 0 0 1px var(--line), var(--shadow-1);
  transition: transform 420ms var(--ease-spring), box-shadow var(--t-base);
}
.card:hover { transform: translateY(-5px); box-shadow: 0 0 0 1px transparent, var(--shadow-2); }
.card:active { transform: translateY(-2px) scale(0.99); }
.card:has(.card__link:focus-visible) { outline: 3px solid var(--brand); outline-offset: 3px; }
.card__link:focus-visible { outline: none; }
.card__link::after { content: ''; position: absolute; inset: 0; border-radius: inherit; z-index: 1; }

.card__media { position: relative; aspect-ratio: 4 / 3; overflow: hidden; border-radius: var(--r-l) var(--r-l) 0 0; background: var(--surface-2); }
.card__media img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; transition: transform 900ms var(--ease-out); }
.card__media img:first-child { opacity: 1; }
.card__media img.is-shown { opacity: 1; z-index: 1; }
.card:hover .card__media img { transform: scale(1.045); }
.card__dots { position: absolute; z-index: 2; left: 12px; right: 12px; bottom: 10px; display: flex; gap: 4px; }
.card__dots i { flex: 1; height: 3px; border-radius: 2px; background: rgb(255 255 255 / 0.5); transition: background var(--t-fast); }
.card__dots i.on { background: #fff; }

.flag { position: absolute; z-index: 3; left: 0; top: 16px; padding: 5px 13px 5px 12px; border-radius: 0 var(--r-xs) var(--r-xs) 0; font: 600 15px/1.3 var(--font-display); }
.flag--accent { background: var(--accent); color: var(--on-accent); }
.flag--brand { background: var(--brand-solid); color: var(--on-brand); }
.flag--deep { background: var(--brand-deep); color: #fff; }

.card__fav { position: absolute; z-index: 4; top: 11px; right: 11px; }
.card__body { display: flex; flex-direction: column; gap: 6px; flex: 1; padding: 15px 18px 14px; min-width: 0; }
.card__price { font: 700 21px/1.2 var(--font-display); color: var(--brand-text); }
.card__title { font: 500 16.5px/1.36 var(--font-body); letter-spacing: 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; text-wrap: pretty; }
.card__foot { display: flex; align-items: center; gap: 9px; margin-top: auto; padding-top: 10px; font-size: 14px; color: var(--ink-3); position: relative; min-height: 40px; }
.card__who { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--ink-2); }
.card__ago { margin-left: auto; white-space: nowrap; transition: opacity var(--t-fast); }
.card__quick { position: absolute; z-index: 3; right: -6px; bottom: -4px; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: var(--brand-solid); color: var(--on-brand); font-size: 16px; opacity: 0; transform: scale(0.5) rotate(-30deg); transition: opacity var(--t-fast), transform 380ms var(--ease-spring), background var(--t-fast); }
.card__quick:hover { background: var(--brand-solid-hover); }

@media (hover: hover) {
  .card:hover .card__quick,
  .card__quick:focus-visible { opacity: 1; transform: none; }
  .card:hover .card__quick:hover { transform: scale(1.1); }
  .card:hover .card__ago:not(:last-child) { opacity: 0; }
}
@media (hover: none) {
  .card__quick { display: none; }
}

/* Zettel */
.card__eyebrow { display: flex; align-items: center; gap: 8px; min-height: 42px; margin-top: -4px; padding-right: 44px; font-weight: 500; font-size: 15px; color: var(--brand-text); }
.card--text .card__body,
.card--ride .card__body { padding-top: 15px; }

.card__title--big { font: 600 25px/1.14 var(--font-display); -webkit-line-clamp: 4; text-wrap: balance; }
.card__text { color: var(--ink-2); display: -webkit-box; -webkit-line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.45; }
.card__text--one { -webkit-line-clamp: 1; font-size: 15px; color: var(--ink-3); }
.card__facts { display: grid; gap: 4px; margin-top: 8px; font-size: 15px; font-weight: 500; }
.card__facts li { display: flex; align-items: center; gap: 10px; }
.card__facts .icon { color: var(--brand-text); }
.card--text .card__text:last-of-type { margin-bottom: 4px; }
.card--text .card__price { margin-top: 4px; }
.card--soft { background: var(--brand-soft); box-shadow: none; }
.card--accent { background: var(--accent-soft); box-shadow: none; }
.card--accent .card__eyebrow { color: var(--ink-2); }
.card__date { display: grid; justify-items: center; width: 60px; padding: 7px 0 8px; margin-bottom: 4px; border-radius: var(--r-s); background: var(--brand-solid); color: var(--on-brand); font: 600 14px/1 var(--font-display); }
.card__date b { font-size: 27px; font-weight: 700; line-height: 1; }

/* Mitfahrt als Abfahrtstafel */
.card--ride { background: var(--brand-deep); color: #fff; box-shadow: none; --route-dot: var(--brand-on-deep); --route-bg: var(--brand-deep); }
.card--ride .card__eyebrow { color: var(--brand-on-deep); }
.card--ride .card__title { font: inherit; display: grid; flex: 1; margin-top: 8px; }
.card--ride .card__link { display: grid; }
.card--ride .route { align-content: space-between; max-height: 124px; }
.card--ride .card__foot,
.card--ride .card__who { color: rgb(255 255 255 / 0.74); }
.card--ride .fav { background: rgb(255 255 255 / 0.1); color: #fff; box-shadow: none; }
.card--ride .fav--on { color: #ff8ba3; }
.ride__time { font: 600 46px/1 var(--font-display); letter-spacing: -0.01em; }
.ride__time small { margin-left: 8px; font-size: 17px; font-weight: 500; letter-spacing: 0; color: rgb(255 255 255 / 0.74); }
.ride__days { display: flex; gap: 5px; margin-top: 12px; }
.ride__days li { display: grid; place-items: center; width: 32px; height: 28px; border-radius: var(--r-xs); font: 500 14px/1 var(--font-display); background: rgb(255 255 255 / 0.06); color: rgb(255 255 255 / 0.62); }
.ride__days li.on { background: var(--brand-on-deep); color: var(--brand-deep); font-weight: 600; }

.card--preview { pointer-events: none; }
.card--preview:hover { transform: none; }

@media (max-width: 760px) {
  .card { border-radius: var(--r-m); }
  .card__media { border-radius: var(--r-m) var(--r-m) 0 0; }
  .card__body { padding: 10px 12px 10px; gap: 3px; }
  .card__price { font-size: 19px; }
  .card__title { font-size: 15.5px; line-height: 1.3; }
  .card__title--big { font-size: 20px; -webkit-line-clamp: 5; }
  .card__text { font-size: 15px; -webkit-line-clamp: 3; }
  .card__text--one { -webkit-line-clamp: 1; font-size: 14px; }
  .card__facts { font-size: 14px; gap: 2px; }
  .card__facts li { gap: 7px; }
  .card__foot { font-size: 13px; padding-top: 6px; gap: 7px; }
  .card__loc { display: none; }
  .card__fav { top: 7px; right: 7px; width: 40px; height: 40px; }
  .flag { top: 11px; font-size: 14px; padding: 4px 10px; max-width: calc(100% - 56px); }
  .listing-grid > .card--ride { grid-column: span 2; }
  .listing-grid > .card--ride .card__loc { display: inline; }
}
</style>
