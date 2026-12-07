<script setup lang="ts">
/** Anzeige aufgeben und bearbeiten: 1 Auswählen  2 Details  3 Prüfen. Entwurf wird laufend gesichert. */
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave, RouterLink, useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import AppButton from '@/components/base/AppButton.vue'
import AppIcon from '@/components/base/AppIcon.vue'
import AppSelect from '@/components/base/AppSelect.vue'
import FormField from '@/components/create/FormField.vue'
import PhotoUpload from '@/components/create/PhotoUpload.vue'
import PriceField from '@/components/create/PriceField.vue'
import TagInput from '@/components/create/TagInput.vue'
import ListingCard from '@/components/listing/ListingCard.vue'
import PortalButton from '@/components/store/PortalButton.vue'
import { primeCache } from '@/composables/useQuery'
import { categories } from '@/config/categories'
import { typeDef, visibleFields } from '@/config/listing-types'
import { suggestFromText } from '@/lib/suggest'
import { useSession } from '@/stores/session'
import { useUi } from '@/stores/ui'
import type { Intent, Listing, ListingInput, ListingStatus, ListingTypeId } from '@/types'

const props = defineProps<{ id?: string }>()
const route = useRoute()
const router = useRouter()
const session = useSession()
const ui = useUi()

const DRAFT = 'marktplatz-draft'
const types = session.tenant.listingTypes.map(typeDef)
type Form = Omit<ListingInput, 'status'>
const plain = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T

function blank(): Form {
  const d = types[0]!
  return { type: d.id, intent: 'offer', title: '', description: '', category: undefined, tags: [], price: { mode: d.priceModes[0]!, unit: d.priceUnit }, images: [], attributes: { ...d.defaults }, locationId: session.me.locationId }
}
const form = reactive<Form>(blank())
const picked = ref(false)
const original = ref<Listing>()
const published = ref<Listing>()
const restored = ref(false)
const tried = ref(false)
const busy = ref<'' | 'publish' | 'draft'>('')
const pristine = ref('')

const editing = computed(() => Boolean(props.id))
const def = computed(() => typeDef(form.type))
const fields = computed(() => visibleFields(form.type, form.attributes, form.intent))
const step = computed(() => Math.min(3, Math.max(1, Number(route.query.schritt) || (editing.value ? 2 : 1))))
const dirty = computed(() => picked.value && JSON.stringify(form) !== pristine.value)

/* ---------- Schritte ---------- */
const dir = ref('next')
watch(step, (now, before) => (dir.value = now > before ? 'next' : 'prev'), { flush: 'sync' })
function goto(n: number, replace = false) {
  void router[replace ? 'replace' : 'push']({ name: 'create', params: { id: props.id || null }, query: { schritt: String(n) } })
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

/* ---------- Bereich wählen ---------- */
function pickType(id: ListingTypeId) {
  if (form.type !== id || !picked.value) {
    const d = typeDef(id)
    form.type = id
    form.attributes = { ...d.defaults }
    if (!d.priceModes.includes(form.price.mode)) form.price = { mode: d.priceModes[0]!, unit: d.priceUnit }
    form.price = { ...form.price, unit: d.priceUnit }
    if (id !== 'item') form.category = undefined
    if (d.media === 'none') form.images = []
  }
  picked.value = true
}
const intentsEl = ref<HTMLElement>()
function chooseTile(id: ListingTypeId) {
  pickType(id)
  // Nach dem Aufklappen die Biete/Suche-Wahl ins Bild holen
  setTimeout(() => intentsEl.value?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 320)
}
function pickIntent(i: Intent) {
  form.intent = i
  if (i === 'search' && !form.price.amount) form.price = { mode: 'none', unit: def.value.priceUnit }
  goto(2)
}
/** Satz von der Startseite oder aus der Suche: füllt das Formular vor. */
function applySentence(text: string) {
  const s = suggestFromText(text)
  const type = session.tenant.listingTypes.includes(s.type) ? s.type : session.tenant.listingTypes.includes('note') ? 'note' : types[0]!.id
  pickType(type)
  Object.assign(form, { intent: s.intent, title: s.title, category: s.category, attributes: { ...typeDef(type).defaults, ...s.attributes } })
  form.price = s.intent === 'search' && !s.price.amount ? { mode: 'none', unit: s.price.unit } : s.price
}
/* ---------- Prüfen ---------- */
const errors = computed(() => {
  const e: Record<string, string> = {}
  if (form.type !== 'ride' && form.title.trim().length < 3) e.title = 'Ein kurzer Titel fehlt noch.'
  for (const f of fields.value) if (f.required && !form.attributes[f.key]) e[f.key] = `${f.label.replace('?', '')} fehlt noch.`
  if (form.price.mode === 'fixed' && !form.price.amount) e.price = 'Welcher Betrag soll es sein?'
  return e
})
const err = (k: string) => (tried.value ? errors.value[k] : undefined)
async function toReview() {
  tried.value = true
  if (!Object.keys(errors.value).length) return goto(3)
  await nextTick()
  const bad = document.querySelector<HTMLElement>('[data-invalid]')
  bad?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  bad?.querySelector<HTMLElement>('input, textarea, button')?.focus({ preventScroll: true })
}
const preview = computed<Listing>(() => ({
  ...form,
  title: form.title || (form.intent === 'search' ? 'Was suchst du?' : 'Dein Titel'),
  attributes: form.type === 'ride' ? { ...form.attributes, from: form.attributes.from || 'Start', to: form.attributes.to || 'Ziel' } : form.attributes,
  id: 'vorschau',
  ownerId: session.me.id,
  status: 'active',
  createdAt: new Date().toISOString(),
  expiresAt: '',
  views: 0,
  favoriteCount: 0,
  messageCount: 0,
}))

/* ---------- Speichern ---------- */
function toInput(status: ListingStatus): ListingInput {
  const keys = new Set(fields.value.map((f) => f.key))
  const attributes = Object.fromEntries(Object.entries(form.attributes).filter(([k]) => keys.has(k)))
  const title = form.type === 'ride' ? `${form.attributes.from ?? ''} nach ${form.attributes.to ?? ''}` : form.title.trim()
  return plain({ ...form, title: title || 'Ohne Titel', description: form.description.trim(), attributes, status })
}
async function save(status: ListingStatus) {
  busy.value = status === 'draft' ? 'draft' : 'publish'
  try {
    const l = original.value ? await api.updateListing(original.value.id, toInput(status)) : await api.createListing(toInput(status))
    pristine.value = JSON.stringify(form)
    localStorage.removeItem(DRAFT)
    primeCache(`listing:${l.id}`, l)
    if (status === 'draft') {
      ui.toast('Als Entwurf gespeichert', { icon: 'check-circle-fill' })
      void router.push('/meine-anzeigen?tab=draft')
    } else if (original.value && original.value.status !== 'draft') {
      ui.toast('Änderungen gespeichert', { icon: 'check-circle-fill' })
      void router.push(`/anzeige/${l.id}`)
    } else {
      published.value = l
      window.scrollTo({ top: 0 })
    }
  } catch {
    ui.toast('Das Speichern hat nicht geklappt. Deine Eingaben sind noch da, bitte noch einmal versuchen.', { tone: 'danger' })
  } finally {
    busy.value = ''
  }
}

let timer = 0
watch(
  form,
  () => {
    if (editing.value || !picked.value || published.value) return
    clearTimeout(timer)
    timer = window.setTimeout(() => {
      if (!dirty.value || published.value) return
      try {
        localStorage.setItem(DRAFT, JSON.stringify(form))
      } catch {
        localStorage.setItem(DRAFT, JSON.stringify({ ...form, images: [] }))
      }
    }, 400)
  },
  { deep: true },
)

/* ---------- Start ---------- */
function reset() {
  Object.assign(form, blank())
  picked.value = restored.value = tried.value = false
  original.value = published.value = undefined
  pristine.value = JSON.stringify(form)
}
function startOver() {
  localStorage.removeItem(DRAFT)
  reset()
  goto(1, true)
}
async function init() {
  reset()
  if (props.id) {
    try {
      const l = await api.getListing(props.id)
      if (l.ownerId !== session.me.id) return void router.replace(`/anzeige/${l.id}`)
      original.value = l
      const { type, intent, title, description, category, tags, price, images, attributes, locationId } = l
      Object.assign(form, plain({ type, intent, title, description, category, tags, price, images, attributes, locationId }))
      picked.value = true
      pristine.value = JSON.stringify(form)
    } catch {
      void router.replace('/meine-anzeigen')
    }
    return
  }
  const { text, typ, art } = route.query
  if (typeof text === 'string' && text) {
    applySentence(text)
    if (art === 'search') form.intent = 'search'
    return goto(2, true)
  }
  if (typeof typ === 'string' && session.tenant.listingTypes.includes(typ as ListingTypeId)) {
    pickType(typ as ListingTypeId)
    if (art === 'search' || art === 'offer') return pickIntent(art)
    return
  }
  try {
    const raw = localStorage.getItem(DRAFT)
    if (raw) {
      const d = JSON.parse(raw) as Form
      if (session.tenant.listingTypes.includes(d.type)) {
        Object.assign(form, d)
        picked.value = restored.value = true
        return goto(2, true)
      }
    }
  } catch {
    /* kein lesbarer Entwurf */
  }
  if (step.value > 1) goto(1, true)
}
watch(() => props.id, init, { immediate: true })

onBeforeRouteLeave(async () => {
  clearTimeout(timer)
  if (published.value || !dirty.value || busy.value) return true
  if (editing.value) return ui.confirm({ title: 'Änderungen verwerfen?', text: 'Du hast etwas geändert und noch nicht gespeichert.', confirmLabel: 'Verwerfen', danger: true })
  if (step.value > 1) ui.toast('Entwurf gespeichert', { icon: 'check-circle-fill', action: { label: 'Weiterschreiben', to: '/inserieren' } })
  return true
})

async function copyLink() {
  const href = new URL(router.resolve(`/anzeige/${published.value!.id}`).href, location.href).href
  try {
    await navigator.clipboard.writeText(href)
    ui.toast('Link kopiert', { icon: 'link-45deg' })
  } catch {
    ui.toast('Kopieren ist hier nicht erlaubt. Öffne die Anzeige und nimm den Link aus der Adresszeile.')
  }
}
</script>

<template>
  <div class="wrap create">
    <!-- Fertig -->
    <section v-if="published" class="done">
      <div class="done__board"><div class="done__card"><ListingCard :listing="published" preview /></div></div>
      <div class="done__text">
        <h1>Hängt am Brett!</h1>
        <p>Deine Anzeige ist jetzt für alle bei {{ session.tenant.company }} sichtbar und bleibt 60 Tage online.</p>
        <div class="done__btns">
          <AppButton size="l" :to="`/anzeige/${published.id}`" icon-end="arrow-right">Anzeige ansehen</AppButton>
          <AppButton size="l" variant="secondary" icon="link-45deg" @click="copyLink">Link kopieren</AppButton>
        </div>
        <div class="done__more"><button type="button" class="link" @click="startOver">Noch etwas inserieren</button><PortalButton arrow /></div>
      </div>
    </section>

    <div v-else-if="editing && !original" class="cols" style="padding-top: 120px"><div class="skeleton" style="height: 520px; border-radius: var(--r-l)" /></div>

    <template v-else>
      <nav class="steps" aria-label="Fortschritt">
        <ol>
          <li v-for="(s, i) in ['Auswählen', 'Details', 'Prüfen']" :key="s" :class="{ on: step === i + 1, past: step > i + 1 }">
            <button type="button" :disabled="step <= i + 1" :aria-current="step === i + 1 ? 'step' : undefined" @click="goto(i + 1)"><i><AppIcon v-if="step > i + 1" name="check-lg" /><template v-else>{{ i + 1 }}</template></i>{{ s }}</button>
          </li>
        </ol>
        <span class="steps__bar"><i :style="{ transform: `scaleX(${step / 3})` }" /></span>
      </nav>

      <Transition :name="`slide-${dir}`" mode="out-in">
        <!-- 1 Auswählen -->
        <section v-if="step === 1" key="1" class="pick">
          <h1 class="sr">Auswählen, was du inserieren möchtest</h1>
          <div class="tiles" role="radiogroup" aria-label="Bereich">
            <button v-for="(t, i) in types" :key="t.id" type="button" role="radio" :aria-checked="picked && form.type === t.id" :class="['tile rise', { on: picked && form.type === t.id }]" :style="{ '--i': i }" @click="chooseTile(t.id)">
              <span class="tile__icon"><AppIcon :name="t.icon" /></span>
              <strong>{{ t.label }}</strong><span>{{ t.hint }}</span>
            </button>
          </div>
          <Transition name="fold">
            <div v-if="picked">
              <div ref="intentsEl" class="intents">
                <button v-for="i in ['offer', 'search'] as const" :key="i" type="button" :class="['intent', { on: form.intent === i && editing }]" @click="pickIntent(i)">
                  <span><strong>{{ def.intents[i].label }}</strong><span>{{ def.intents[i].hint }}</span></span><AppIcon name="arrow-right" />
                </button>
              </div>
            </div>
          </Transition>
        </section>

        <!-- 2 Details -->
        <section v-else-if="step === 2" key="2" class="cols">
          <form class="cols__form" novalidate @submit.prevent="toReview">
            <div class="cols__head">
              <h1>{{ editing ? 'Anzeige bearbeiten' : def.intents[form.intent].label }}</h1>
              <button type="button" class="cols__type" @click="goto(1)"><AppIcon :name="def.icon" />{{ def.label }}<span class="link">Ändern</span></button>
            </div>
            <p v-if="restored" class="cols__draft"><AppIcon name="arrow-counterclockwise" /><span>Wir haben deinen letzten Entwurf geöffnet.</span><button type="button" class="link" @click="startOver">Neu anfangen</button></p>

            <div v-if="form.type !== 'ride'" class="field" :data-invalid="err('title') ? '' : undefined">
              <label for="titel" class="field__label">Titel</label>
              <input id="titel" v-model="form.title" class="input input--title" maxlength="70" :placeholder="def.titlePlaceholder[form.intent]" :aria-invalid="err('title') ? 'true' : undefined" />
              <p v-if="err('title')" class="field__error">{{ err('title') }}</p>
            </div>

            <PhotoUpload v-if="def.media !== 'none'" v-model="form.images" :recommended="def.media === 'recommended' && form.intent === 'offer'" />

            <div v-if="fields.length" class="fgrid"><FormField v-for="f in fields" :key="f.key" v-model="form.attributes[f.key]" :field="f" :error="err(f.key)" /></div>

            <div class="field">
              <label for="text" class="field__label">Beschreibung</label>
              <textarea id="text" v-model="form.description" class="input" maxlength="4000" rows="5" :placeholder="def.descriptionPlaceholder" />
              <span v-if="form.description.length > 3000" class="field__hint num">{{ form.description.length }} von 4000 Zeichen</span>
            </div>

            <div v-if="def.priceModes.length > 1" class="field"><span class="field__label">{{ form.intent === 'search' && form.type !== 'ride' ? 'Dein Budget' : 'Preis' }}</span><PriceField v-model="form.price" :def="def" :intent="form.intent" :error="err('price')" /></div>

            <div class="fgrid">
              <div class="field"><span class="field__label">Standort</span><AppSelect v-model="form.locationId" label="Standort" :options="session.tenant.locations.map((l) => ({ value: l.id, label: l.name }))" /></div>
              <div v-if="form.type === 'item'" class="field"><span class="field__label">Kategorie (freiwillig)</span><AppSelect v-model="form.category" label="Kategorie" placeholder="Passt schon so" :options="categories.map((c) => ({ value: c.id, label: c.label }))" /></div>
              <div class="field fgrid__full"><label for="feld-tags" class="field__label">Eigene Schlagworte (freiwillig)</label><TagInput v-model="form.tags" /></div>
            </div>

            <div class="cols__nav">
              <AppButton variant="ghost" icon="arrow-left" @click="goto(1)">Zurück</AppButton>
              <AppButton type="submit" size="l" icon-end="arrow-right">Weiter zur Vorschau</AppButton>
            </div>
          </form>
          <aside class="cols__side"><div class="cols__sticky"><p class="muted">So hängt es am Brett</p><ListingCard :listing="preview" preview /></div></aside>
        </section>

        <!-- 3 Prüfen -->
        <section v-else key="3" class="review">
          <div class="review__card"><ListingCard :listing="preview" preview /></div>
          <div class="review__text">
            <h1>Passt alles?</h1>
            <p v-if="form.description" class="review__desc">{{ form.description }}</p>
            <ul class="review__list">
              <li><AppIcon :name="def.icon" />{{ def.label }}, {{ def.intents[form.intent].badge }}</li>
              <li><AppIcon name="geo-alt" />{{ session.locationName(form.locationId) }}</li>
              <li v-if="def.media !== 'none'"><AppIcon name="images" />{{ form.images.length ? `${form.images.length} ${form.images.length === 1 ? 'Foto' : 'Fotos'}` : 'Ohne Foto' }}</li>
              <li v-if="form.tags.length"><AppIcon name="tag" />{{ form.tags.join(', ') }}</li>
            </ul>
            <div class="review__btns">
              <AppButton size="l" :icon="editing && original?.status !== 'draft' ? 'check-lg' : 'pin-angle'" :loading="busy === 'publish'" @click="save(original && original.status !== 'draft' ? original.status : 'active')">{{ editing && original?.status !== 'draft' ? 'Änderungen speichern' : 'Veröffentlichen' }}</AppButton>
              <AppButton v-if="!editing || original?.status === 'draft'" size="l" variant="secondary" :loading="busy === 'draft'" @click="save('draft')">Als Entwurf speichern</AppButton>
            </div>
            <p class="muted">Mit dem Veröffentlichen gelten die <RouterLink to="/hilfe" class="link">Spielregeln</RouterLink>. <button type="button" class="link" @click="goto(2)">Noch etwas ändern</button></p>
          </div>
        </section>
      </Transition>
    </template>
  </div>
</template>

<style>
.create { padding-bottom: var(--s-16); overflow-x: clip; }
.steps { max-width: 560px; margin: var(--s-8) auto var(--s-10); }
.steps ol { display: flex; justify-content: space-between; }
.steps button { display: inline-flex; align-items: center; gap: 12px; padding: 6px; font-weight: 500; color: var(--ink-3); border-radius: var(--r-s); transition: color var(--t-base); }
.steps button i { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; background: var(--surface-2); font: 600 16px/1 var(--font-display); transition: background var(--t-base), color var(--t-base), transform 460ms var(--ease-bounce); }
.steps .on button { color: var(--ink); font-weight: 600; cursor: default; }
.steps .on i { background: var(--brand-solid); color: var(--on-brand); transform: scale(1.1); }
.steps .past button { color: var(--brand-text); }
.steps .past i { background: var(--brand-soft); font-size: 13px; }
.steps__bar { display: block; height: 4px; margin-top: 10px; border-radius: 2px; background: var(--surface-2); overflow: hidden; }
.steps__bar i { display: block; height: 100%; border-radius: 2px; background: var(--brand-solid); transform-origin: 0 50%; transition: transform 620ms var(--ease-spring); }

.slide-next-enter-active,
.slide-prev-enter-active { transition: opacity 260ms var(--ease-out), transform 460ms var(--ease-spring); }
.slide-next-leave-active,
.slide-prev-leave-active { transition: opacity 130ms, transform 150ms var(--ease-in); }
.slide-next-enter-from,
.slide-prev-leave-to { opacity: 0; transform: translateX(52px); }
.slide-next-leave-to,
.slide-prev-enter-from { opacity: 0; transform: translateX(-52px); }

.pick { max-width: 1020px; margin-inline: auto; }
.tiles { display: flex; flex-wrap: wrap; justify-content: center; gap: 14px; }
.tile { display: grid; align-content: start; gap: 2px; width: 236px; padding: 22px; border-radius: var(--r-l); background: var(--surface); box-shadow: 0 0 0 1px var(--line); transition: box-shadow var(--t-base), transform 420ms var(--ease-spring), background var(--t-base); }
.tile strong { font: 600 21px/1.25 var(--font-display); }
.tile > span:last-child { color: var(--ink-3); font-size: 15px; }
.tile__icon { display: grid; place-items: center; width: 50px; height: 50px; margin-bottom: 14px; border-radius: var(--r-m); background: var(--brand-soft); color: var(--brand-text); font-size: 22px; transition: background var(--t-base), color var(--t-base), transform 520ms var(--ease-bounce); }
.tile:hover { transform: translateY(-4px); box-shadow: 0 0 0 1px transparent, var(--shadow-2); }
.tile:hover .tile__icon { transform: rotate(-8deg) scale(1.08); }
.tile.on { background: var(--brand-soft); box-shadow: 0 0 0 2.5px var(--brand-solid); }
.tile.on .tile__icon { background: var(--brand-solid); color: var(--on-brand); transform: scale(1.06); }
.intents { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; max-width: 736px; margin-inline: auto; padding: 26px 3px 6px; scroll-margin-bottom: calc(var(--tabbar-h) + 16px); }
.intent { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 22px 26px; border-radius: var(--r-l); background: var(--brand-deep); color: #fff; transition: background var(--t-base), transform 420ms var(--ease-spring); }
.intent > span { display: grid; gap: 2px; }
.intent strong { font: 600 23px/1.2 var(--font-display); }
.intent > span span { color: rgb(255 255 255 / 0.76); font-size: 15px; }
.intent .icon { font-size: 20px; color: var(--brand-on-deep); transition: transform 420ms var(--ease-spring); }
.intent:hover { transform: translateY(-3px); background: color-mix(in oklab, var(--brand-deep), #fff 8%); }
.intent:hover .icon { transform: translateX(7px); }
.intent.on { box-shadow: 0 0 0 3px var(--bg), 0 0 0 5.5px var(--brand-solid); }

.cols { display: grid; grid-template-columns: minmax(0, 680px) 312px; justify-content: center; gap: clamp(32px, 6vw, 96px); }
.cols__form { display: grid; gap: var(--s-6); align-content: start; }
.cols__head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 20px; }
.cols__head h1 { font-size: clamp(30px, 3.6vw, 42px); }
.cols__type { display: inline-flex; align-items: center; gap: 10px; padding: 8px 16px; border-radius: var(--r-pill); background: var(--surface-2); font-weight: 500; font-size: 15px; transition: background var(--t-fast); }
.cols__type:hover { background: var(--brand-soft); }
.cols__type > .icon { color: var(--brand-text); }
.cols__draft { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; padding: 12px 18px; border-radius: var(--r-m); background: var(--accent-soft); }
.cols__draft button { margin-left: auto; }
.input--title { font: 600 21px/1.3 var(--font-display); min-height: 58px; }
.input--title::placeholder { font-weight: 500; }
.cols__nav { display: flex; justify-content: space-between; align-items: center; padding-top: var(--s-4); }
.cols__sticky { position: sticky; top: calc(var(--header-h) + 32px); display: grid; gap: 14px; }

.review { display: grid; grid-template-columns: 340px minmax(0, 520px); justify-content: center; align-items: center; gap: clamp(32px, 6vw, 88px); min-height: 440px; }
.review h1 { font-size: clamp(36px, 4.4vw, 54px); font-weight: 700; margin-bottom: 14px; }
.review__desc { white-space: pre-line; max-height: 200px; overflow: auto; font-size: 18px; color: var(--ink-2); margin-bottom: 18px; }
.review__list { display: grid; gap: 10px; margin-bottom: 30px; }
.review__list li { display: flex; align-items: center; gap: 14px; }
.review__list .icon { color: var(--brand-text); }
.review__btns,
.done__more { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 24px; }
.done__btns { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 18px; }

.done { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center; gap: clamp(32px, 6vw, 96px); min-height: 620px; padding-block: var(--s-8); }
.done__board { display: grid; place-items: center; min-height: 480px; padding: 56px 32px; border-radius: var(--r-xl); background: var(--brand-soft); overflow: hidden; }
.done__card { position: relative; width: min(312px, 100%); rotate: -2.5deg; animation: stick 820ms var(--ease-bounce) backwards; }
.done__card .card { animation: none; box-shadow: var(--shadow-3); }
.done__card::before { content: ''; position: absolute; z-index: 6; left: 50%; top: -12px; width: 28px; height: 28px; margin-left: -14px; border-radius: 50%; background: radial-gradient(circle at 34% 30%, rgb(255 255 255 / 0.85) 0 12%, transparent 30%), var(--accent); box-shadow: 0 5px 9px rgb(var(--shadow-color) / 0.3); animation: pin-drop 420ms 520ms var(--ease-bounce) backwards; }
@keyframes stick { from { transform: translateY(-220px) rotate(14deg); opacity: 0; } }
@keyframes pin-drop { from { transform: translateY(-110px) scale(2); opacity: 0; } }
.done__text { justify-self: start; max-width: 460px; animation: rise 620ms 420ms var(--ease-out) backwards; }
.done h1 { font-size: var(--fs-3xl); font-weight: 700; line-height: 1; }
.done p { margin: 16px 0 28px; font-size: 19px; color: var(--ink-2); }

@media (max-width: 980px) {
  .cols { grid-template-columns: minmax(0, 680px); }
  .cols__side { display: none; }
  .review { grid-template-columns: minmax(0, 340px); gap: var(--s-6); }
  .review__card { width: 100%; }
  .done { grid-template-columns: minmax(0, 1fr); padding-top: var(--s-5); }
  .done__board { min-height: 0; padding: 44px 24px 36px; }
}
@media (max-width: 760px) {
  .steps { margin-block: var(--s-5) var(--s-6); }
  .tiles { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .tile { width: auto; padding: 16px; }
  .tile__icon { width: 42px; height: 42px; font-size: 19px; margin-bottom: 10px; }
  .tile strong { font-size: 18px; }
  .tile > span:last-child { font-size: 14px; line-height: 1.35; }
  .tile:last-child:nth-child(odd) { grid-column: 1 / -1; }
  .intents { grid-template-columns: 1fr; gap: 10px; padding-top: 16px; }
  .intent { padding: 16px 20px; }
  .review__btns .btn,
  .done__btns .btn { width: 100%; }
  .cols__nav .btn--primary { flex: 1; }
}
</style>
