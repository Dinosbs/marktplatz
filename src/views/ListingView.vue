<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { api } from '@/api'
import AppAvatar from '@/components/base/AppAvatar.vue'
import AppButton from '@/components/base/AppButton.vue'
import AppIcon from '@/components/base/AppIcon.vue'
import AppPopover from '@/components/base/AppPopover.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import ListingGallery from '@/components/listing/ListingGallery.vue'
import ListingGrid from '@/components/listing/ListingGrid.vue'
import ReportDialog from '@/components/listing/ReportDialog.vue'
import StoreShelf from '@/components/store/StoreShelf.vue'
import { useQuery } from '@/composables/useQuery'
import { categoryLabel } from '@/config/categories'
import { formatAttribute, typeDef, visibleFields, WEEKDAYS } from '@/config/listing-types'
import { formatPrice, fullName, listingTitle, longDate, plural, timeAgo } from '@/lib/format'
import { useSession } from '@/stores/session'
import { useUi } from '@/stores/ui'
import type { User } from '@/types'

const props = defineProps<{ id: string }>()
const session = useSession()
const ui = useUi()
const router = useRouter()

const { data: listing, error } = useQuery(() => `listing:${props.id}`, () => api.getListing(props.id))
const { data: similar } = useQuery(() => `similar:${props.id}`, () => api.getSimilar(props.id))

const owner = ref<User>()
const people = ref<User[]>([])
const reporting = ref(false)
const joining = ref(false)
watch(
  listing,
  async (l) => {
    if (!l) return
    owner.value = await session.getUser(l.ownerId)
    people.value = await Promise.all((l.participantIds ?? []).map((id) => session.getUser(id)))
  },
  { immediate: true },
)
const { data: others } = useQuery(
  () => `others:${props.id}:${listing.value?.ownerId ?? ''}`,
  async () => (listing.value ? (await api.searchListings({ ownerId: listing.value.ownerId, pageSize: 5 })).total : 0),
)

const def = computed(() => typeDef(listing.value!.type))
const mine = computed(() => listing.value?.ownerId === session.me.id)
const title = computed(() => (listing.value ? listingTitle(listing.value) : ''))
const price = computed(() => (listing.value ? formatPrice(listing.value.price) : ''))
const fav = computed(() => session.favorites.has(props.id))
const isRide = computed(() => listing.value?.type === 'ride')
const isMeetup = computed(() => listing.value?.type === 'meetup')
const joined = computed(() => listing.value?.participantIds?.includes(session.me.id) ?? false)
const canOffer = computed(() => session.tenant.features.priceOffers && listing.value?.price.mode === 'negotiable' && listing.value.price.amount)
const cta = computed(() => def.value.cta[listing.value!.intent])

const facts = computed(() => {
  const l = listing.value
  if (!l) return []
  const rows = visibleFields(l.type, l.attributes, l.intent)
    .filter((f) => !(l.type === 'ride' && ['from', 'to', 'time', 'timeBack', 'days', 'date', 'schedule', 'seats'].includes(f.key)))
    .map((f) => ({ label: f.label.replace(' (optional)', '').replace('?', ''), value: formatAttribute(f, l.attributes[f.key]) }))
    .filter((r) => r.value)
  if (l.category) rows.unshift({ label: 'Kategorie', value: categoryLabel(l.category) })
  return rows
})
const onceDate = computed(() => {
  const a = listing.value?.attributes
  return a?.schedule === 'once' && a.date ? new Date(String(a.date)).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }) : ''
})
const hasDay = (d: string) => Array.isArray(listing.value?.attributes.days) && listing.value.attributes.days.includes(d)

function contact(mode: 'message' | 'offer' = 'message') {
  if (listing.value) ui.contact = { listing: listing.value, mode }
}
async function join() {
  joining.value = true
  const was = joined.value
  listing.value = await api.toggleParticipation(props.id)
  joining.value = false
  ui.toast(was ? 'Schade, du bist abgemeldet.' : 'Du bist dabei!', { icon: was ? undefined : 'check-circle-fill' })
}
const shareUrl = () => location.href
async function copyLink(close: () => void) {
  try {
    await navigator.clipboard.writeText(shareUrl())
    ui.toast('Link kopiert', { icon: 'link-45deg' })
  } catch {
    ui.toast('Kopieren ist hier nicht erlaubt. Bitte den Link aus der Adresszeile nehmen.')
  }
  close()
}
function back() {
  if (window.history.state?.back) router.back()
  else void router.push({ name: 'browse' })
}
</script>

<template>
  <div class="wrap">
    <EmptyState v-if="error && !listing" icon="pin-angle" title="Diese Anzeige hängt nicht mehr" text="Sie wurde beendet oder gelöscht. Vielleicht findest du etwas Ähnliches."><AppButton :to="{ name: 'browse' }">Alle Anzeigen</AppButton></EmptyState>

    <template v-else-if="listing">
      <nav class="crumbs" aria-label="Brotkrumen">
        <button type="button" class="crumbs__back" @click="back"><AppIcon name="arrow-left" />Zurück</button>
        <RouterLink :to="{ name: 'browse', query: { typ: listing.type } }">{{ def.label }}</RouterLink>
        <RouterLink v-if="listing.category" :to="{ name: 'browse', query: { typ: 'item', kat: listing.category } }">{{ categoryLabel(listing.category) }}</RouterLink>
      </nav>

      <div :class="['detail', { 'detail--plain': !listing.images.length && !isRide }]">
        <div class="detail__media">
          <ListingGallery v-if="listing.images.length" :id="listing.id" :images="listing.images" :title="title" :flag="listing.status === 'reserved' ? 'Reserviert' : undefined" />
          <section v-else-if="isRide" class="ridestage">
            <div class="ridestage__times">
              <div><span>Abfahrt</span><b class="num">{{ listing.attributes.time || 'flexibel' }}</b></div>
              <div v-if="listing.attributes.timeBack"><span>Rückfahrt</span><b class="num">{{ listing.attributes.timeBack }}</b></div>
            </div>
            <div class="trip">
              <strong>{{ listing.attributes.from }}</strong>
              <span class="trip__road" aria-label="nach"><AppIcon name="car-front" /></span>
              <strong>{{ listing.attributes.to }}</strong>
            </div>
            <div class="ridestage__foot">
              <p v-if="onceDate" class="ridestage__once"><AppIcon name="calendar-event" />{{ onceDate }}</p>
              <ul v-else class="ride__days"><li v-for="d in WEEKDAYS" :key="d.value" :class="{ on: hasDay(d.value) }">{{ d.label }}</li></ul>
              <p v-if="listing.intent === 'offer' && listing.attributes.seats" class="ridestage__seats"><AppIcon v-for="n in Number(listing.attributes.seats)" :key="n" name="person-fill" />{{ plural(Number(listing.attributes.seats), 'Platz', 'Plätze') }} frei</p>
            </div>
          </section>
        </div>

        <aside class="detail__side">
          <div class="panel buy">
            <div class="buy__meta">
              <span :class="['tag', { 'tag--search': listing.intent === 'search' }]"><AppIcon :name="def.icon" />{{ def.intents[listing.intent].badge }}</span>
              <span v-if="listing.status === 'reserved'" class="tag tag--deep">Reserviert</span>
            </div>
            <h1>{{ isRide ? `Mitfahrt ${title}` : title }}</h1>
            <p v-if="price" class="buy__price num">{{ price }}</p>
            <p class="buy__where"><span><AppIcon name="geo-alt" />{{ session.locationName(listing.locationId) }}</span><span><AppIcon name="clock" />{{ timeAgo(listing.createdAt) }}</span><span><AppIcon name="eye" />{{ listing.views }}</span></p>

            <div v-if="isMeetup" class="buy__people">
              <span class="stack"><AppAvatar v-for="p in people.slice(0, 6)" :key="p.id" :user="p" :size="36" /></span>
              <span>{{ people.length }} von {{ listing.attributes.maxPeople }} dabei</span>
            </div>

            <div class="buy__cta">
              <template v-if="mine">
                <AppButton block size="l" icon="pencil" :to="`/inserieren/${listing.id}`">Bearbeiten</AppButton>
                <AppButton block variant="secondary" to="/meine-anzeigen">Alle meine Anzeigen</AppButton>
              </template>
              <template v-else>
                <AppButton v-if="isMeetup" block size="l" :variant="joined ? 'soft' : 'primary'" :icon="joined ? 'check-lg' : 'people'" :loading="joining" @click="join">{{ joined ? 'Du bist dabei' : cta }}</AppButton>
                <AppButton v-else block size="l" icon="chat-dots" @click="contact()">{{ cta }}</AppButton>
                <AppButton v-if="isMeetup" block variant="secondary" icon="chat-dots" @click="contact()">Frage stellen</AppButton>
                <AppButton v-if="canOffer" block variant="secondary" icon="cash-coin" @click="contact('offer')">Preis vorschlagen</AppButton>
              </template>
            </div>
            <div class="buy__sec">
              <button v-if="!mine" type="button" :class="['buy__act', { on: fav }]" :aria-pressed="fav" @click="session.toggleFavorite(listing)"><AppIcon :name="fav ? 'heart-fill' : 'heart'" />{{ fav ? 'Gemerkt' : 'Merken' }}</button>
              <AppPopover align="start" :width="250">
                <template #trigger="{ toggle, open }"><button type="button" class="buy__act" :aria-expanded="open" @click="toggle"><AppIcon name="share" />Teilen</button></template>
                <template #default="{ close }">
                  <button type="button" class="menu-item" @click="copyLink(close)"><AppIcon name="link-45deg" />Link kopieren</button>
                  <a class="menu-item" :href="`https://teams.microsoft.com/share?href=${encodeURIComponent(shareUrl())}`" target="_blank" rel="noopener" @click="close"><AppIcon name="people" />In Teams teilen</a>
                  <a class="menu-item" :href="`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(shareUrl())}`" @click="close"><AppIcon name="envelope" />Per E-Mail</a>
                </template>
              </AppPopover>
              <button v-if="!mine" type="button" class="buy__act" @click="reporting = true"><AppIcon name="flag" />Melden</button>
            </div>
          </div>

          <div v-if="owner" class="panel seller">
            <RouterLink :to="`/profil/${owner.id}`" class="seller__top">
              <AppAvatar :user="owner" :size="56" />
              <span><strong>{{ fullName(owner) }}</strong><span class="muted">{{ owner.department }}, {{ session.locationName(owner.locationId) }}</span></span>
              <AppIcon name="chevron-right" class="seller__chev" />
            </RouterLink>
            <p v-if="owner.responseHint && !mine" class="seller__hint"><AppIcon name="lightning-charge" />{{ owner.firstName }} {{ owner.responseHint }}</p>
            <div v-if="!mine" class="seller__row">
              <RouterLink :to="`/profil/${owner.id}`" class="link">{{ plural(others ?? 1, 'Anzeige', 'Anzeigen') }} online</RouterLink>
              <AppButton v-if="session.tenant.features.follow" size="s" variant="secondary" :icon="session.follows.has(owner.id) ? 'person-check-fill' : 'person-plus'" @click="session.toggleFollow(owner)">{{ session.follows.has(owner.id) ? 'Folge ich' : 'Folgen' }}</AppButton>
            </div>
          </div>
        </aside>

        <section class="detail__text">
          <h2 v-if="listing.description && (listing.images.length || isRide)">Beschreibung</h2>
          <p v-if="listing.description" class="detail__desc">{{ listing.description }}</p>
          <dl v-if="facts.length" class="facts"><div v-for="f in facts" :key="f.label"><dt>{{ f.label }}</dt><dd>{{ f.value }}</dd></div></dl>
          <ul v-if="listing.tags.length" class="detail__tags"><li v-for="t in listing.tags" :key="t"><RouterLink :to="{ name: 'browse', query: { q: t } }">{{ t }}</RouterLink></li></ul>
          <p class="detail__id muted num">Anzeige {{ listing.id }}, eingestellt am {{ longDate(listing.createdAt) }}</p>
        </section>
      </div>

      <section v-if="similar?.length" class="detail__more">
        <div class="section-head"><h2>Hängt gleich daneben</h2></div>
        <ListingGrid :items="similar" />
      </section>

      <div v-if="session.tenant.features.store" class="detail__more"><StoreShelf title="Passend dazu aus der Vorteilswelt" text="Neu und mit Rabatt aus eurem Online-Shop, nicht von Kolleginnen und Kollegen." :query="{ type: listing.type, category: listing.category, q: title }" /></div>

      <div v-if="!mine" class="ctabar">
        <div><strong class="num">{{ price || def.label }}</strong><span>{{ session.locationName(listing.locationId) }}</span></div>
        <AppButton v-if="isMeetup" :variant="joined ? 'soft' : 'primary'" :icon="joined ? 'check-lg' : 'people'" @click="join">{{ joined ? 'Dabei' : cta }}</AppButton>
        <AppButton v-else icon="chat-dots" @click="contact()">{{ cta }}</AppButton>
      </div>
      <ReportDialog :open="reporting" :listing-id="listing.id" @close="reporting = false" />
    </template>

    <div v-else class="detail" style="padding-top: 72px"><div class="skeleton" style="aspect-ratio: 4/3; border-radius: var(--r-xl)" /><div class="skeleton" style="height: 420px; border-radius: var(--r-l)" /></div>
  </div>
</template>

<style>
/* Der Innenabstand hält Rahmen und Fokusring frei: overflow-x schneidet sonst links ab. */
.crumbs { display: flex; align-items: center; gap: 10px; min-height: 72px; margin-inline: -8px; padding-inline: 8px; color: var(--ink-3); font-size: 15px; overflow-x: auto; white-space: nowrap; scrollbar-width: none; }
.crumbs a { transition: color var(--t-fast); padding-block: 8px; }
.crumbs a:hover { color: var(--brand-text); }
.crumbs a + a::before { content: ''; display: inline-block; width: 6px; height: 6px; margin-right: 11px; border: solid currentColor; border-width: 1.5px 1.5px 0 0; rotate: 45deg; translate: 0 -1px; }
.crumbs__back { display: inline-flex; align-items: center; gap: 9px; min-height: 40px; padding: 6px 17px 6px 13px; margin-right: 8px; border-radius: var(--r-pill); background: var(--surface); box-shadow: 0 0 0 1px var(--line); font-weight: 500; color: var(--ink); transition: box-shadow var(--t-fast); }
.crumbs__back .icon { transition: transform 320ms var(--ease-spring); }
.crumbs__back:hover { box-shadow: 0 0 0 1.5px var(--ink-3); }
.crumbs__back:hover .icon { transform: translateX(-4px); }

.detail { display: grid; grid-template-columns: minmax(0, 1fr) 400px; grid-template-areas: 'media side' 'text side'; gap: var(--s-8) clamp(28px, 3.6vw, 56px); align-items: start; grid-template-rows: auto 1fr; }
.detail--plain { grid-template-areas: 'text side'; grid-template-rows: auto; }
.detail--plain .detail__media { display: none; }
.detail__media { grid-area: media; min-width: 0; }
.detail__side { grid-area: side; display: grid; gap: var(--s-4); position: sticky; top: calc(var(--header-h) + 24px); }
.detail__text { grid-area: text; min-width: 0; }
.detail__text h2 { font-size: 26px; margin-bottom: 12px; }
.detail__desc { white-space: pre-line; font-size: 18px; line-height: 1.6; max-width: 66ch; text-wrap: pretty; }
.detail--plain .detail__text { padding: clamp(24px, 4vw, 56px); border-radius: var(--r-xl); background: var(--brand-soft); }
.detail--plain .detail__desc { font: 500 clamp(22px, 2.4vw, 31px) / 1.36 var(--font-display); max-width: 32em; }

.facts { margin-top: var(--s-6); max-width: 66ch; }
.facts div { display: grid; grid-template-columns: 170px 1fr; gap: 16px; padding: 13px 0; border-top: 1px solid color-mix(in oklab, var(--ink) 12%, transparent); }
.facts dt { color: var(--ink-3); }
.facts dd { font-weight: 500; }
.detail__tags { display: flex; flex-wrap: wrap; gap: 8px; margin-top: var(--s-5); }
.detail__tags a { display: block; padding: 6px 15px; border-radius: var(--r-pill); background: var(--surface); box-shadow: 0 0 0 1px var(--line); font-size: 15px; font-weight: 500; transition: box-shadow var(--t-fast), color var(--t-fast); }
.detail__tags a:hover { box-shadow: 0 0 0 1.5px var(--brand); color: var(--brand-text); }
.detail__id { margin-top: var(--s-6); font-size: 15px; }
.detail__more { margin-top: var(--s-16); }

.buy { padding: 26px; }
.buy__meta { display: flex; gap: 8px; margin-bottom: 14px; }
.tag { display: inline-flex; align-items: center; gap: 8px; padding: 5px 13px; border-radius: var(--r-pill); background: var(--brand-soft); color: var(--brand-text); font-weight: 500; font-size: 15px; }
.tag--search { background: var(--brand-solid); color: var(--on-brand); }
.tag--deep { background: var(--brand-deep); color: #fff; }
.buy h1 { font-size: 30px; line-height: 1.12; overflow-wrap: anywhere; }
.buy__price { margin-top: 10px; font: 700 34px/1.1 var(--font-display); color: var(--brand-text); }
.buy__where { display: flex; flex-wrap: wrap; gap: 4px 18px; margin-top: 14px; color: var(--ink-3); font-size: 15px; }
.buy__where span { display: inline-flex; align-items: center; gap: 7px; }
.buy__people { display: flex; align-items: center; gap: 14px; margin-top: 20px; font-weight: 500; }
.stack { display: flex; }
.stack .avatar { box-shadow: 0 0 0 2.5px var(--surface); }
.stack .avatar + .avatar { margin-left: -9px; }
.buy__cta { display: grid; gap: 10px; margin-top: 24px; }
.buy__sec { display: flex; gap: 4px; margin: 14px -10px -12px; }
.buy__sec .popover { flex: 1; }
.buy__act { display: flex; flex: 1; align-items: center; justify-content: center; gap: 9px; min-height: 44px; padding: 8px 10px; border-radius: var(--r-s); font-weight: 500; font-size: 15px; color: var(--ink-2); transition: background var(--t-fast), color var(--t-fast); }
.buy__act:hover { background: var(--surface-2); color: var(--ink); }
.buy__act.on .icon { color: var(--heart); animation: fav-pop 520ms var(--ease-bounce); }

.seller { padding: 20px 22px; }
.seller__top { display: flex; align-items: center; gap: 16px; border-radius: var(--r-s); }
.seller__top > span:nth-child(2) { display: grid; line-height: 1.35; }
.seller__top strong { font: 600 20px/1.25 var(--font-display); }
.seller__chev { margin-left: auto; color: var(--ink-3); transition: transform 320ms var(--ease-spring); }
.seller__top:hover .seller__chev { transform: translateX(5px); }
.seller__hint { display: flex; gap: 10px; margin-top: 14px; font-size: 15px; color: var(--ink-2); }
.seller__hint .icon { margin-top: 2px; color: var(--brand-text); }
.seller__row { display: flex; align-items: center; justify-content: space-between; margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--line); }

.ridestage { display: grid; gap: 34px; padding: clamp(26px, 4.5vw, 60px); border-radius: var(--r-xl); background: var(--brand-deep); color: #fff; overflow: hidden; }
.ridestage__times { display: flex; gap: clamp(28px, 5vw, 72px); }
.ridestage__times span { display: block; color: rgb(255 255 255 / 0.74); }
.ridestage__times b { font: 600 clamp(52px, 7vw, 92px) / 1 var(--font-display); letter-spacing: -0.02em; color: var(--brand-on-deep); }
.trip { display: grid; grid-template-columns: auto minmax(80px, 1fr) auto; align-items: center; gap: clamp(16px, 2.4vw, 32px); font: 600 clamp(28px, 3.4vw, 46px) / 1.05 var(--font-display); }
.trip strong { font-weight: inherit; text-wrap: balance; max-width: 8em; }
.trip__road { position: relative; container-type: inline-size; height: 44px; }
.trip__road::before { content: ''; position: absolute; left: 0; right: 0; top: 34px; height: 3px; border-radius: 2px; background: repeating-linear-gradient(to right, var(--brand-on-deep) 0 14px, transparent 14px 24px); opacity: 0.6; }
.trip__road .icon { position: absolute; left: 0; top: 0; font-size: 30px; color: var(--brand-on-deep); animation: drive 1700ms 300ms var(--ease-out) both; }
@keyframes drive { from { transform: translateX(-10px); opacity: 0; } 20% { opacity: 1; } to { transform: translateX(calc(100cqw - 30px)); } }
.ridestage__foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px 32px; }
.ridestage__seats { display: flex; align-items: center; gap: 4px; font: 500 20px/1.2 var(--font-display); }
.ridestage__seats .icon { color: var(--brand-on-deep); font-size: 22px; }
.ridestage__seats .icon:last-of-type { margin-right: 8px; }
.ridestage .ride__days { gap: 8px; margin: 0; }
.ridestage .ride__days li { width: 46px; height: 40px; font-size: 17px; }
.ridestage__once { display: flex; align-items: center; gap: 12px; font: 500 22px/1.2 var(--font-display); }

.ctabar { display: none; }
@media (max-width: 1060px) {
  .detail { grid-template-columns: minmax(0, 1fr) 340px; }
}
@media (max-width: 860px) {
  .detail,
  .detail--plain { grid-template-columns: minmax(0, 1fr); grid-template-areas: 'media' 'side' 'text'; gap: var(--s-6); grid-template-rows: none; }
  .detail__side { position: static; }
  .buy { padding: 20px; }
  .buy h1 { font-size: 26px; }
}
@media (max-width: 760px) {
  .crumbs { min-height: 60px; }
  .buy { background: none; box-shadow: none; padding: 0; }
  .buy__cta { display: none; }
  .buy__sec { margin: 14px 0 0; border-block: 1px solid var(--line); }
  .facts div { grid-template-columns: 116px 1fr; }
  .ridestage__times span { font-size: 15px; }
  .ridestage { gap: 24px; margin-inline: calc(var(--gutter) * -1 + 8px); border-radius: var(--r-l); }
  .trip { grid-template-columns: 1fr; gap: 10px; font-size: 32px; }
  .trip__road { height: 40px; }
  .trip__road::before { top: 32px; }
  .ridestage .ride__days { gap: 5px; }
  .ridestage .ride__days li { width: 38px; height: 34px; font-size: 15px; }
  .ctabar { position: fixed; z-index: 44; inset: auto 0 var(--tabbar-h); display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 10px 16px; background: rgb(255 255 255 / 0.95); backdrop-filter: blur(12px); box-shadow: 0 -1px 0 var(--line), 0 -10px 30px rgb(var(--shadow-color) / 0.08); animation: rise 420ms var(--ease-out); }
  .ctabar div { display: grid; line-height: 1.25; min-width: 0; }
  .ctabar strong { font: 700 21px/1.15 var(--font-display); color: var(--brand-text); }
  .ctabar span { font-size: 14px; color: var(--ink-3); }
  .ctabar .btn span { font-size: inherit; color: inherit; }
}
</style>
