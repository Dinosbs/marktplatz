<script setup lang="ts">
/** Abfahrtstafel auf der Startseite: die nächsten Mitfahrten nach Uhrzeit. */
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppButton from '@/components/base/AppButton.vue'
import { primeCache } from '@/composables/useQuery'
import { WEEKDAYS } from '@/config/listing-types'
import { fullName, plural } from '@/lib/format'
import { useSession } from '@/stores/session'
import { useUi } from '@/stores/ui'
import type { Listing, User } from '@/types'

const props = defineProps<{ rides: Listing[] }>()
const session = useSession()
const ui = useUi()
const names = ref<Record<string, User>>({})

const sorted = computed(() => [...props.rides].filter((r) => r.intent === 'offer').sort((a, b) => String(a.attributes.time).localeCompare(String(b.attributes.time))).slice(0, 5))
for (const r of props.rides) void session.getUser(r.ownerId).then((u) => (names.value[r.ownerId] = u))

function dayText(l: Listing): string {
  const a = l.attributes
  if (a.schedule === 'once' && a.date) return new Date(String(a.date)).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })
  const days = (a.days as string[] | undefined) ?? []
  if (days.length === 5) return 'Mo bis Fr'
  return days.map((d) => WEEKDAYS.find((w) => w.value === d)?.label).join(', ')
}
</script>

<template>
  <section class="board">
    <div class="board__head">
      <div>
        <h2>Nächste Abfahrten</h2>
        <p>Fahr mit, spar Sprit, lern Leute aus anderen Abteilungen kennen.</p>
      </div>
      <AppButton variant="inverse" :to="{ name: 'create', query: { typ: 'ride' } }" icon="plus-lg">Fahrt anbieten</AppButton>
    </div>
    <ol class="board__rows">
      <li v-for="(r, i) in sorted" :key="r.id" class="board__row rise" :style="{ '--i': i }">
        <span class="board__time num">{{ r.attributes.time }}</span>
        <RouterLink :to="`/anzeige/${r.id}`" class="board__route" @click="primeCache(`listing:${r.id}`, r)">
          <span>{{ r.attributes.from }}</span><i aria-hidden="true" /><span class="sr">nach</span><span>{{ r.attributes.to }}</span>
        </RouterLink>
        <span class="board__days">{{ dayText(r) }}</span>
        <span class="board__who">{{ names[r.ownerId] ? fullName(names[r.ownerId]!) : '' }}</span>
        <span class="board__seats num">{{ plural(Number(r.attributes.seats ?? 1), 'Platz', 'Plätze') }}</span>
        <button v-if="r.ownerId !== session.me.id" type="button" class="board__ask" @click="ui.contact = { listing: r, mode: 'message' }">Anfragen</button>
        <span v-else class="board__ask board__ask--mine">Deine Fahrt</span>
      </li>
    </ol>
    <RouterLink :to="{ name: 'browse', query: { typ: 'ride' } }" class="board__all">Alle Mitfahrten ansehen</RouterLink>
  </section>
</template>

<style>
.board { padding: clamp(24px, 3.4vw, 44px); border-radius: var(--r-xl); background: var(--brand-deep); color: #fff; }
.board__head { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--s-4); flex-wrap: wrap; margin-bottom: var(--s-6); }
.board__head h2 { font-size: clamp(28px, 3vw, 38px); }
.board__head p { margin-top: 6px; color: rgb(255 255 255 / 0.74); }
.board__row { position: relative; display: grid; grid-template-columns: 108px minmax(0, 1.9fr) minmax(90px, 0.8fr) minmax(110px, 1fr) 84px 116px; align-items: center; gap: var(--s-4); min-height: 72px; padding-inline: 16px; margin-inline: -16px; border-radius: var(--r-m); transition: background var(--t-base); }
.board__row + .board__row::before { content: ''; position: absolute; inset: 0 16px auto; height: 1px; background: rgb(255 255 255 / 0.13); }
.board__row:hover { background: var(--brand-deep-2); }
.board__time { font: 600 34px/1 var(--font-display); color: var(--brand-on-deep); }
.board__route { display: flex; align-items: center; gap: 14px; font: 600 21px/1.2 var(--font-display); }
.board__route::after { content: ''; position: absolute; inset: 0; }
.board__route:focus-visible { outline: none; }
.board__row:has(.board__route:focus-visible) { outline: 3px solid var(--brand-on-deep); }
.board__route i { flex: 0 1 46px; min-width: 22px; height: 2px; background: currentColor; opacity: 0.45; position: relative; transition: flex-basis 420ms var(--ease-spring), opacity var(--t-base); }
.board__route i::after { content: ''; position: absolute; right: 0; top: -3px; width: 8px; height: 8px; border: solid currentColor; border-width: 2px 2px 0 0; rotate: 45deg; }
.board__row:hover .board__route i { flex-basis: 76px; opacity: 1; }
.board__days,
.board__who,
.board__seats { color: rgb(255 255 255 / 0.8); }
.board__ask { position: relative; z-index: 1; justify-self: end; min-height: 40px; padding: 7px 18px; border-radius: var(--r-pill); font-weight: 600; box-shadow: inset 0 0 0 1.5px rgb(255 255 255 / 0.4); transition: background var(--t-fast), color var(--t-fast), box-shadow var(--t-fast), transform 320ms var(--ease-spring); }
.board__ask:hover { background: #fff; color: var(--brand-deep); box-shadow: none; }
.board__ask:active { transform: scale(0.95); }
.board__ask--mine { box-shadow: none; padding-inline: 0; font-weight: 400; pointer-events: none; line-height: 26px; color: rgb(255 255 255 / 0.6); }
.board__all { display: inline-block; margin-top: var(--s-5); font-weight: 600; color: var(--brand-on-deep); text-underline-offset: 4px; }
.board__all:hover { text-decoration: underline; }

@media (max-width: 980px) {
  .board__row { grid-template-columns: 84px 1fr auto; grid-template-areas: 'time route route' 'time days ask'; gap: 4px 12px; padding-block: 14px; }
  .board__time { grid-area: time; font-size: 29px; align-self: start; }
  .board__route { grid-area: route; font-size: 19px; gap: 10px; flex-wrap: wrap; }
  .board__route i { flex-basis: 22px; }
  .board__row:hover .board__route i { flex-basis: 22px; }
  .board__days { grid-area: days; }
  .board__who,
  .board__seats { display: none; }
  .board__ask { grid-area: ask; }
}
</style>
