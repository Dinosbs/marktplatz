<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { api } from '@/api'
import AppAvatar from '@/components/base/AppAvatar.vue'
import AppButton from '@/components/base/AppButton.vue'
import AppIcon from '@/components/base/AppIcon.vue'
import AppTabs from '@/components/base/AppTabs.vue'
import SentenceComposer from '@/components/create/SentenceComposer.vue'
import ListingCard from '@/components/listing/ListingCard.vue'
import ListingGrid from '@/components/listing/ListingGrid.vue'
import RideBoard from '@/components/listing/RideBoard.vue'
import BannerPair from '@/components/store/BannerPair.vue'
import StoreShelf from '@/components/store/StoreShelf.vue'
import { useQuery } from '@/composables/useQuery'
import { typeDef } from '@/config/listing-types'
import { greeting, timeAgo } from '@/lib/format'
import { useSession } from '@/stores/session'
import type { Listing, User } from '@/types'

const session = useSession()
const router = useRouter()
const { data, loading } = useQuery('home', () => api.searchListings({ pageSize: 80 }))

const all = computed(() => data.value?.items.filter((l) => l.ownerId !== session.me.id) ?? [])
const filter = ref<'all' | 'offer' | 'search' | 'free'>('all')

/** Drei echte Anzeigen als Aufmacher: ein Bild, eine Fahrt, ein Gesuch. */
const pinned = computed(() => {
  const pick = [
    [...all.value].filter((l) => l.images.length && l.type === 'item').sort((a, b) => b.favoriteCount - a.favoriteCount)[0],
    all.value.find((l) => l.type === 'ride' && l.intent === 'offer'),
    all.value.find((l) => l.intent === 'search' && !l.images.length && l.type !== 'ride'),
  ]
  return pick.filter(Boolean) as Listing[]
})
const feed = computed(() => {
  const skip = new Set(filter.value === 'all' ? pinned.value.map((p) => p.id) : [])
  return all.value
    .filter((l) => !skip.has(l.id))
    .filter((l) => filter.value === 'all' || (filter.value === 'free' ? l.price.mode === 'free' : l.intent === filter.value))
    .slice(0, 12)
})
const rides = computed(() => data.value?.items.filter((l) => l.type === 'ride') ?? [])
const asks = computed(() => all.value.filter((l) => l.intent === 'search').slice(0, 5))
const popular = computed(() => [...all.value].filter((l) => l.images.length && !pinned.value.includes(l) && !feed.value.includes(l)).sort((a, b) => b.favoriteCount - a.favoriteCount).slice(0, 4))

const people = ref<Record<string, User>>({})
const person = (id: string) => {
  if (!people.value[id]) void session.getUser(id).then((u) => (people.value[id] = u))
  return people.value[id]
}
</script>

<template>
  <div>
    <section class="hero">
      <div class="wrap hero__in">
        <div class="hero__text">
          <p class="hero__hi">{{ greeting() }}, {{ session.me.firstName }}</p>
          <h1>{{ session.tenant.copy.heroTitle }}</h1>
          <p class="hero__sub">{{ session.tenant.copy.heroText }}</p>
          <SentenceComposer @submit="router.push({ name: 'create', query: { text: $event } })" />
        </div>
        <div v-if="pinned.length" class="hero__board" aria-label="Aktuelle Beispiele">
          <div v-for="(l, i) in pinned" :key="l.id" :class="['pin', `pin--${i}`]"><ListingCard :listing="l" /></div>
        </div>
      </div>
    </section>

    <section class="wrap home-sec">
      <div class="section-head">
        <h2>Neu am Brett</h2>
        <AppTabs v-model="filter" pill label="Anzeigen filtern" :tabs="[{ value: 'all', label: 'Alles' }, { value: 'offer', label: 'Angebote' }, { value: 'search', label: 'Gesuche' }, { value: 'free', label: 'Geschenkt' }]" />
      </div>
      <ListingGrid :items="data ? feed : undefined" :loading="loading" :skeletons="8" eager />
      <div class="home-more"><AppButton variant="secondary" :to="{ name: 'browse' }" icon-end="arrow-right">Alle Anzeigen</AppButton></div>
    </section>

    <div v-if="session.tenant.features.store" class="wrap home-sec"><StoreShelf title="Interessantes aus der Vorteilswelt" text="Deals und Produkte aus eurem Online-Shop, mit Rabatt für Mitarbeitende." tabs /></div>

    <div v-if="session.tenant.features.rideBoard && rides.length" class="wrap home-sec"><RideBoard :rides="rides" /></div>

    <section v-if="asks.length" class="wrap home-sec asks">
      <div class="asks__head">
        <h2>Kannst du helfen?</h2>
        <p>Das suchen Leute aus deinem Kollegium gerade.</p>
        <AppButton variant="soft" :to="{ name: 'browse', query: { art: 'search' } }" icon-end="arrow-right">Alle Gesuche</AppButton>
      </div>
      <ul class="asks__list">
        <li v-for="l in asks" :key="l.id">
          <RouterLink :to="`/anzeige/${l.id}`" class="ask">
            <AppAvatar :user="person(l.ownerId)" :size="44" />
            <span class="ask__text"><strong>{{ l.type === 'ride' ? `Mitfahrt ${l.attributes.from} → ${l.attributes.to}` : l.title }}</strong><span>{{ person(l.ownerId)?.firstName }} aus {{ session.locationName(l.locationId) }}, {{ timeAgo(l.createdAt) }}</span></span>
            <AppIcon :name="typeDef(l.type).icon" class="ask__type" />
            <AppIcon name="arrow-right" class="ask__go" />
          </RouterLink>
        </li>
      </ul>
    </section>

    <div class="wrap home-sec home-sec--ads"><BannerPair /></div>

    <section v-if="popular.length" class="wrap home-sec">
      <div class="section-head"><h2>Oft gemerkt</h2><RouterLink :to="{ name: 'browse', query: { sort: 'popular' } }" class="link">Mehr davon</RouterLink></div>
      <ListingGrid :items="popular" />
    </section>
  </div>
</template>

<style>
.hero { background: var(--brand-soft); overflow: clip; }
.hero__in { display: grid; grid-template-columns: minmax(0, 1.22fr) minmax(0, 1fr); gap: clamp(32px, 5vw, 88px); min-height: 580px; }
.hero__text { align-self: center; padding-block: var(--s-12); }
.hero__hi { font-weight: 500; font-size: 18px; color: var(--brand-text); margin-bottom: 10px; }
.hero h1 { font-size: var(--fs-3xl); font-weight: 700; line-height: 0.98; letter-spacing: -0.015em; }
.hero__sub { margin: 18px 0 30px; max-width: 46ch; font-size: 19px; color: var(--ink-2); text-wrap: pretty; }

.hero__board { position: relative; }
.pin { position: absolute; width: min(268px, 58%); transition: transform 620ms var(--ease-spring); animation: pin-in 900ms var(--ease-spring) backwards; }
.pin::before { content: ''; position: absolute; z-index: 6; left: 50%; top: -7px; width: 20px; height: 20px; margin-left: -10px; border-radius: 50%; background: radial-gradient(circle at 34% 30%, rgb(255 255 255 / 0.85) 0 12%, transparent 30%), var(--accent); box-shadow: 0 4px 6px rgb(var(--shadow-color) / 0.28); }
.pin .card { box-shadow: var(--shadow-2); animation: none; }
.pin .card--soft { background: var(--surface); }
.pin .card--text .card__text,
.pin .card--text .card__price { display: none; }
.pin .card:hover { transform: none; box-shadow: var(--shadow-3); }
.pin--0 { left: 0; top: 84px; transform: rotate(-4deg); z-index: 1; animation-delay: 80ms; }
.pin--1 { right: 0; top: 34px; transform: rotate(3deg); animation-delay: 190ms; }
.pin--2 { right: 5%; top: 338px; transform: rotate(-2deg); z-index: 2; animation-delay: 300ms; }
.pin:hover,
.pin:focus-within { transform: rotate(0) scale(1.03); z-index: 5; }
@keyframes pin-in { from { transform: translateY(-60px) rotate(9deg); opacity: 0; } }

.home-sec { margin-top: clamp(44px, 5.4vw, 76px); }
@media (min-width: 1400px), (max-width: 760px) {
  .home-sec--ads { display: none; }
}
.home-more { display: grid; justify-items: center; margin-top: var(--s-8); }

.asks { display: grid; grid-template-columns: minmax(240px, 1fr) minmax(0, 2.4fr); gap: var(--s-10); align-items: start; }
.asks__head { display: grid; justify-items: start; gap: 8px; position: sticky; top: calc(var(--header-h) + 40px); }
.asks__head h2 { font-size: var(--fs-2xl); }
.asks__head p { color: var(--ink-2); margin-bottom: 10px; }
.asks__list li + li { border-top: 1px solid var(--line); }
.ask { display: flex; align-items: center; gap: 18px; padding: 17px 16px; margin-inline: -16px; border-radius: var(--r-m); transition: background var(--t-base), padding 380ms var(--ease-spring); }
.ask:hover { background: var(--surface); padding-left: 24px; }
.ask__text { display: grid; gap: 2px; min-width: 0; flex: 1; }
.ask__text strong { font: 600 21px/1.22 var(--font-display); text-wrap: pretty; }
.ask__text span { color: var(--ink-3); font-size: 15px; }
.ask__type { color: var(--line-strong); font-size: 20px; transition: opacity var(--t-fast); }
.ask__go { margin-left: -38px; width: 20px; color: var(--brand-text); opacity: 0; transform: translateX(-10px); transition: opacity var(--t-fast), transform 380ms var(--ease-spring); }
.ask:hover .ask__type { opacity: 0; }
.ask:hover .ask__go { opacity: 1; transform: none; }

@media (max-width: 1180px) {
  .pin { width: 214px; }
  .pin--2 { top: 352px; }
}
@media (max-width: 980px) {
  .hero__in { grid-template-columns: minmax(0, 1fr); min-height: 0; }
  .hero__board { display: none; }
  .asks { grid-template-columns: minmax(0, 1fr); gap: var(--s-4); }
  .asks__head { position: static; }
}
@media (max-width: 760px) {
  .hero__text { padding-block: var(--s-8) var(--s-5); }
  .hero__sub { font-size: 17px; margin: 12px 0 20px; }
  .hero__hi { font-size: 16px; margin-bottom: 6px; }
  .ask__type,
  .ask__go { display: none; }
  .ask { gap: 14px; padding-block: 14px; }
  .ask__text strong { font-size: 19px; }
}
</style>
