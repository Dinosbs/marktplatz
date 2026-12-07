<script setup lang="ts">
/** Lebender Styleguide für Entwicklung und Abnahme. Nur sichtbar mit VITE_SHOW_STUDIO=true. */
import { computed, ref } from 'vue'
import { api } from '@/api'
import AppAvatar from '@/components/base/AppAvatar.vue'
import AppButton from '@/components/base/AppButton.vue'
import AppChip from '@/components/base/AppChip.vue'
import AppIcon from '@/components/base/AppIcon.vue'
import AppOverlay from '@/components/base/AppOverlay.vue'
import AppSelect from '@/components/base/AppSelect.vue'
import AppTabs from '@/components/base/AppTabs.vue'
import AppToggle from '@/components/base/AppToggle.vue'
import IconButton from '@/components/base/IconButton.vue'
import PriceRange from '@/components/base/PriceRange.vue'
import { icons, type IconName } from '@/components/base/icons'
import CardSkeleton from '@/components/listing/CardSkeleton.vue'
import ListingCard from '@/components/listing/ListingCard.vue'
import { useQuery } from '@/composables/useQuery'
import { deriveTheme } from '@/lib/theme'
import { useSession } from '@/stores/session'
import { useUi } from '@/stores/ui'
import type { Listing } from '@/types'

const session = useSession()
const ui = useUi()
const report = computed(() => deriveTheme(session.tenant.brand, session.tenant.shape).report)
const { data } = useQuery('styleguide', () => api.searchListings({ pageSize: 80 }))
const samples = computed(() => {
  const all = data.value?.items ?? []
  return [all.find((l) => l.images.length && l.price.mode === 'negotiable'), all.find((l) => l.price.mode === 'free' && l.images.length), all.find((l) => l.type === 'ride'), all.find((l) => l.intent === 'search' && !l.images.length && l.type !== 'ride'), all.find((l) => l.type === 'meetup'), all.find((l) => l.type === 'note')].filter(Boolean) as Listing[]
})
const colors = [
  ['--brand', 'CI-Farbe, unverändert'],
  ['--brand-solid', 'Flächen mit Text'],
  ['--brand-solid-hover', 'Hover'],
  ['--brand-text', 'Links, Preise'],
  ['--brand-deep', 'Abfahrtstafel'],
  ['--brand-soft', 'Bühne, Gesuche'],
  ['--brand-softer', 'Hover auf Weiß'],
  ['--accent', 'Nur kleine Signale'],
  ['--accent-soft', 'Aushang'],
  ['--bg', 'Seite'],
  ['--surface', 'Karten'],
  ['--surface-2', 'Felder'],
  ['--ink', 'Text'],
  ['--ink-2', 'Text, zweite Reihe'],
  ['--ink-3', 'Nebenangaben'],
  ['--success', 'Erfolg'],
  ['--danger', 'Löschen'],
  ['--heart', 'Merken'],
]
const curves = [
  ['--ease-out', 'Hereinkommen'],
  ['--ease-spring', 'Hover, Overlays'],
  ['--ease-bounce', 'Belohnung: Herz, Pin'],
  ['--ease-move', 'Umsortieren'],
  ['--ease-in', 'Verschwinden'],
]
const play = ref(false)
const overlay = ref<'' | 'modal' | 'drawer'>('')
const tab = ref<'a' | 'b' | 'c'>('a')
const sel = ref<string | undefined>('b')
const on = ref(true)
const chip = ref(true)
const names = Object.keys(icons) as IconName[]
</script>

<template>
  <div class="wrap sg">
    <div class="page-head"><div><h1>Styleguide</h1><p>Alles hier ist live: Im Branding-Studio eine Farbe ändern und zusehen, wie sich die Seite anpasst.</p></div><AppButton icon="palette" variant="secondary" @click="ui.studioOpen = true">Branding-Studio</AppButton></div>

    <section><h2>Farben</h2>
      <p class="muted">Kontrast der CI-Farbe auf Weiß: {{ report.primaryOnWhite.toFixed(2) }} zu 1. {{ report.adjusted ? 'Für Text und Knöpfe automatisch abgedunkelt, damit WCAG AA (4,5 zu 1) erfüllt ist.' : 'Erfüllt WCAG AA ohne Anpassung.' }}</p>
      <ul class="sg__colors"><li v-for="[v, use] in colors" :key="v"><i :style="{ background: `var(${v})` }" /><code>{{ v }}</code><span>{{ use }}</span></li></ul>
    </section>

    <section><h2>Schrift</h2>
      <div class="sg__type">
        <p style="font: 700 var(--fs-3xl) / 1 var(--font-display)">Was geht, Kollegium?</p><code>--fs-3xl, Barlow Semi Condensed 700</code>
        <p style="font: 600 var(--fs-2xl) / 1.12 var(--font-display)">Neu am Brett</p><code>--fs-2xl, Barlow Semi Condensed 600</code>
        <p style="font: 600 24px / 1.2 var(--font-display)">Suche Mitfahrt nach Ulm</p><code>24px, Kartentitel ohne Bild</code>
        <p>Fließtext in Barlow 400, gut lesbar und freundlich.</p><code>--fs-m, Barlow 400</code>
      </div>
    </section>

    <section><h2>Knöpfe</h2>
      <div class="sg__row"><AppButton icon="plus-lg">Primär</AppButton><AppButton variant="secondary">Sekundär</AppButton><AppButton variant="soft">Sanft</AppButton><AppButton variant="accent" icon="bag">Vorteilswelt</AppButton><AppButton variant="ghost">Geist</AppButton><AppButton variant="danger" icon="trash3">Löschen</AppButton><AppButton loading>Lädt</AppButton><AppButton disabled>Gesperrt</AppButton></div>
      <div class="sg__row"><AppButton size="l">Groß</AppButton><AppButton>Mittel</AppButton><AppButton size="s">Klein</AppButton><IconButton icon="heart" label="Merken" /><IconButton icon="bell" label="Mit Zähler" :badge="3" /><IconButton icon="share" label="Linie" tone="line" /></div>
    </section>

    <section><h2>Eingaben</h2>
      <div class="sg__form">
        <label class="field"><span class="field__label">Textfeld</span><input class="input" placeholder="Platzhalter" /></label>
        <label class="field"><span class="field__label">Mit Fehler</span><input class="input" aria-invalid="true" /><span class="field__error">Ein kurzer Titel fehlt noch.</span></label>
        <div class="field"><span class="field__label">Auswahl</span><AppSelect v-model="sel" label="Auswahl" :options="[{ value: 'a', label: 'Wie neu' }, { value: 'b', label: 'Gut' }, { value: 'c', label: 'Gebraucht' }]" /></div>
        <div class="field"><span class="field__label">Preisspanne</span><PriceRange :from="50" /></div>
        <AppToggle v-model="on" label="Schalter" hint="Wirkt sofort" />
        <div class="sg__row"><AppChip :active="chip" @click="chip = !chip">Auswählbar</AppChip><AppChip icon="geo-alt">Mit Symbol</AppChip><AppChip removable active>Filter</AppChip></div>
        <AppTabs v-model="tab" pill label="Segment" :tabs="[{ value: 'a', label: 'Alles' }, { value: 'b', label: 'Angebote' }, { value: 'c', label: 'Gesuche' }]" />
        <AppTabs v-model="tab" label="Reiter" :tabs="[{ value: 'a', label: 'Online', count: 4 }, { value: 'b', label: 'Entwürfe', count: 1 }, { value: 'c', label: 'Beendet', count: 2 }]" />
      </div>
    </section>

    <section><h2>Karten</h2><p class="muted">Die Karte richtet sich nach dem Inhalt: Bild, Abfahrtstafel oder Zettel. Einen leeren Bildplatz gibt es nicht.</p>
      <div class="listing-grid"><ListingCard v-for="(l, i) in samples" :key="l.id" :listing="l" :index="i" /><CardSkeleton /></div>
    </section>

    <section><h2>Overlays und Rückmeldung</h2>
      <div class="sg__row">
        <AppButton variant="secondary" @click="overlay = 'modal'">Dialog</AppButton><AppButton variant="secondary" @click="overlay = 'drawer'">Schublade</AppButton><AppButton variant="secondary" @click="ui.searchOpen = true">Suche</AppButton>
        <AppButton variant="secondary" @click="ui.confirm({ title: 'Anzeige löschen?', text: 'Das lässt sich nicht rückgängig machen.', confirmLabel: 'Löschen', danger: true })">Rückfrage</AppButton>
        <AppButton variant="secondary" @click="ui.toast('Auf deiner Merkliste', { icon: 'heart-fill', action: { label: 'Ansehen' } })">Toast</AppButton><AppButton variant="secondary" @click="ui.toast('Das hat nicht geklappt. Bitte noch einmal versuchen.', { tone: 'danger' })">Fehler</AppButton>
      </div>
      <AppOverlay :open="!!overlay" :kind="overlay || 'modal'" title="Beispiel" @close="overlay = ''"><p>ESC, Klick daneben oder auf dem Handy nach unten wischen schließt. Der Fokus springt zurück auf den Auslöser.</p><template #footer><AppButton @click="overlay = ''">Verstanden</AppButton></template></AppOverlay>
    </section>

    <section><h2>Bewegung</h2>
      <AppButton size="s" variant="soft" icon="play" @click="play = !play">Abspielen</AppButton>
      <ul class="sg__curves"><li v-for="[v, use] in curves" :key="v"><code>{{ v }}</code><span>{{ use }}</span><div><i :style="{ transitionTimingFunction: `var(${v})`, transform: play ? 'translateX(calc(var(--track) - 100%))' : 'none' }" /></div></li></ul>
    </section>

    <section><h2>Menschen</h2><div class="sg__row"><AppAvatar :user="session.me" :size="26" /><AppAvatar :user="session.me" :size="44" /><AppAvatar :user="session.me" :size="72" /></div></section>
    <section><h2>Symbole</h2><ul class="sg__icons"><li v-for="n in names" :key="n" :title="n"><AppIcon :name="n" /><code>{{ n }}</code></li></ul></section>
  </div>
</template>

<style>
.sg > section { padding-block: var(--s-8); border-top: 1px solid var(--line); display: grid; gap: var(--s-4); }
.sg > section > h2 { font-size: var(--fs-2xl); }
.sg code { font: 13px/1.4 ui-monospace, Consolas, monospace; color: var(--ink-3); }
.sg__row { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
.sg__colors { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 16px; }
.sg__colors li { display: grid; font-size: 14px; }
.sg__colors i { height: 76px; margin-bottom: 8px; border-radius: var(--r-m); box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.08); transition: background 300ms; }
.sg__type { display: grid; gap: 4px; }
.sg__type code { margin-bottom: 16px; }
.sg__form { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 28px; align-items: start; }
.sg__curves { display: grid; gap: 14px; }
.sg__curves li { display: grid; grid-template-columns: 140px 170px 1fr; align-items: center; gap: 12px; }
.sg__curves div { container-type: inline-size; height: 34px; border-radius: var(--r-pill); background: var(--surface-2); }
.sg__curves i { --track: 100cqw; display: block; width: 34px; height: 34px; border-radius: 50%; background: var(--brand-solid); transition: transform 900ms; }
.sg__icons { display: grid; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: 8px; }
.sg__icons li { display: grid; justify-items: center; gap: 10px; padding: 16px 6px 12px; border-radius: var(--r-s); font-size: 20px; transition: background var(--t-fast), transform 320ms var(--ease-spring); }
.sg__icons li:hover { background: var(--brand-soft); transform: scale(1.06); }
.sg__icons code { font-size: 11px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
@media (max-width: 760px) {
  .sg__curves li { grid-template-columns: 1fr 1fr; }
  .sg__curves div { grid-column: 1 / -1; }
}
</style>
