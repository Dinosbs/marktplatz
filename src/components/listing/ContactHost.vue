<script setup lang="ts">
/** Nachricht schreiben oder Preis vorschlagen. Global, damit Karte, Tafel und Detailseite es nutzen. */
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import AppButton from '@/components/base/AppButton.vue'
import AppChip from '@/components/base/AppChip.vue'
import AppIcon from '@/components/base/AppIcon.vue'
import AppOverlay from '@/components/base/AppOverlay.vue'
import { typeDef } from '@/config/listing-types'
import { formatEuro, formatPrice, listingTitle } from '@/lib/format'
import { imageUrl } from '@/lib/images'
import { useSession } from '@/stores/session'
import { useUi } from '@/stores/ui'
import type { Listing, User } from '@/types'

const ui = useUi()
const session = useSession()
const router = useRouter()

const listing = ref<Listing>()
const mode = ref<'message' | 'offer'>('message')
const owner = ref<User>()
const text = ref('')
const amount = ref(0)
const sending = ref(false)
const sent = ref('')
const area = ref<HTMLTextAreaElement>()

watch(
  () => ui.contact,
  async (c) => {
    if (!c) return
    listing.value = c.listing
    mode.value = c.mode
    text.value = c.mode === 'offer' ? 'Was hältst du von diesem Preis?' : ''
    amount.value = steps.value[1]!
    sent.value = ''
    owner.value = await session.getUser(c.listing.ownerId)
    await nextTick()
    setTimeout(() => area.value?.focus({ preventScroll: true }), 120)
  },
)

const def = computed(() => (listing.value ? typeDef(listing.value.type) : null))
const base = computed(() => listing.value?.price.amount ?? 0)
const steps = computed(() => [0.95, 0.9, 0.8].map((f) => Math.round((base.value * f) / 5) * 5 || 1))

async function send() {
  if (!listing.value || (!text.value.trim() && mode.value === 'message')) return
  sending.value = true
  try {
    const c = await api.startConversation(listing.value.id, text.value.trim(), mode.value === 'offer' ? amount.value : undefined)
    sent.value = c.id
  } catch {
    ui.toast('Nachricht konnte nicht gesendet werden. Bitte noch einmal versuchen.', { tone: 'danger' })
  } finally {
    sending.value = false
  }
}
function openChat() {
  const id = sent.value
  ui.contact = null
  void router.push(`/nachrichten/${id}`)
}
</script>

<template>
  <AppOverlay :open="!!ui.contact" kind="drawer" :width="480" :title="mode === 'offer' ? 'Preis vorschlagen' : 'Nachricht schreiben'" @close="ui.contact = null">
    <Transition name="fade" mode="out-in">
      <div v-if="sent" key="ok" class="contact-ok">
        <span class="contact-ok__mark"><svg viewBox="0 0 52 52" aria-hidden="true"><path d="M14 27l9 9 16-19" /></svg></span>
        <h3>Gesendet</h3>
        <p>{{ owner?.firstName }} {{ owner?.responseHint }}. Du findest die Unterhaltung unter Nachrichten.</p>
        <AppButton block icon="chat-dots" @click="openChat">Zur Unterhaltung</AppButton>
        <AppButton block variant="ghost" @click="ui.contact = null">Weiter stöbern</AppButton>
      </div>
      <form v-else-if="listing" id="contact-form" key="form" class="contact" @submit.prevent="send">
        <div class="contact__ref">
          <img v-if="listing.images[0]" :src="imageUrl(listing.images[0], 320)" alt="" />
          <span v-else class="contact__icon"><AppIcon :name="def!.icon" /></span>
          <div><strong>{{ listingTitle(listing) }}</strong><span>{{ formatPrice(listing.price) || def!.label }}</span></div>
        </div>

        <div v-if="mode === 'offer'" class="contact__offer">
          <label class="contact__amount display">
            <span class="sr">Dein Angebot in Euro</span>
            <input v-model.number="amount" type="number" inputmode="numeric" min="1" :max="base * 2" />€
          </label>
          <p class="muted">statt {{ formatPrice(listing.price) }}</p>
          <div class="contact__chips"><AppChip v-for="s in steps" :key="s" :active="amount === s" @click="amount = s">{{ formatEuro(s) }}</AppChip></div>
        </div>

        <label class="field">
          <span class="field__label">An {{ owner?.firstName }} {{ owner?.lastName }}</span>
          <textarea ref="area" v-model="text" class="input" rows="4" maxlength="1000" placeholder="Schreib eine kurze Nachricht" />
        </label>
        <div v-if="mode === 'message'" class="contact__chips">
          <AppChip v-for="q in def!.quickReplies" :key="q" @click="text = q">{{ q }}</AppChip>
        </div>
      </form>
    </Transition>
    <template v-if="!sent" #footer>
      <AppButton block icon="send" :loading="sending" :disabled="mode === 'message' && !text.trim()" @click="send">{{ mode === 'offer' ? `${formatEuro(amount || 0)} vorschlagen` : 'Senden' }}</AppButton>
    </template>
  </AppOverlay>
</template>

<style>
.contact { display: grid; gap: var(--s-5); }
.contact__ref { display: flex; align-items: center; gap: 14px; padding: 12px; border-radius: var(--r-m); background: var(--surface-2); }
.contact__ref img,
.contact__icon { width: 64px; height: 52px; border-radius: var(--r-s); object-fit: cover; flex: none; }
.contact__icon { display: grid; place-items: center; background: var(--brand-soft); color: var(--brand-text); }
.contact__ref div { display: grid; line-height: 1.35; min-width: 0; }
.contact__ref strong { font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.contact__ref span { color: var(--ink-3); font-size: 15px; }
.contact__offer { display: grid; justify-items: center; gap: 6px; text-align: center; }
.contact__amount { display: inline-flex; align-items: baseline; font-size: 58px; font-weight: 700; color: var(--brand-text); }
.contact__amount input { width: 3.2ch; border: 0; background: none; padding: 0; text-align: right; font: inherit; color: inherit; appearance: textfield; border-radius: var(--r-s); margin-right: 8px; field-sizing: content; min-width: 1ch; }
.contact__amount input::-webkit-inner-spin-button { appearance: none; }
.contact__chips { display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-start; }
.contact__offer .contact__chips { justify-content: center; margin-top: 10px; }
.contact-ok { display: grid; justify-items: center; gap: var(--s-3); padding-block: 12vh 0; text-align: center; }
.contact-ok h3 { font-size: 30px; }
.contact-ok p { color: var(--ink-2); max-width: 34ch; margin-bottom: var(--s-4); }
.contact-ok__mark { display: grid; place-items: center; width: 92px; height: 92px; border-radius: 50%; background: var(--success); animation: fav-pop 620ms var(--ease-bounce); }
.contact-ok__mark svg { width: 52px; fill: none; stroke: #fff; stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 40; animation: draw 520ms 220ms var(--ease-out) backwards; }
@keyframes draw { from { stroke-dashoffset: 40; } }
</style>
