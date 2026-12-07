<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { api } from '@/api'
import AppAvatar from '@/components/base/AppAvatar.vue'
import AppButton from '@/components/base/AppButton.vue'
import AppChip from '@/components/base/AppChip.vue'
import AppIcon from '@/components/base/AppIcon.vue'
import EmptyState from '@/components/base/EmptyState.vue'
import IconButton from '@/components/base/IconButton.vue'
import { typeDef } from '@/config/listing-types'
import { clock, dayLabel, formatEuro, formatPrice, fullName, listingTitle, timeAgo } from '@/lib/format'
import { imageUrl } from '@/lib/images'
import { useSession } from '@/stores/session'
import { useUi } from '@/stores/ui'
import type { Conversation, Listing, Message, User } from '@/types'

const props = defineProps<{ id?: string }>()
const session = useSession()
const ui = useUi()
const router = useRouter()

const list = ref<Conversation[]>()
const people = ref<Record<string, User>>({})
const listings = ref<Record<string, Listing | null>>({})
const typing = ref(false)
const text = ref('')
const log = ref<HTMLElement>()
const area = ref<HTMLTextAreaElement>()
const query = ref('')

const active = computed(() => list.value?.find((c) => c.id === props.id))
const partner = computed(() => (active.value ? people.value[active.value.partnerId] : undefined))
const listing = computed(() => (active.value ? listings.value[active.value.listingId] : undefined))
const isOwn = computed(() => listing.value?.ownerId === session.me.id)
const last = (c: Conversation) => c.messages.at(-1)
const shown = computed(() => {
  const q = query.value.trim().toLowerCase()
  const all = list.value ?? []
  if (!q) return all
  return all.filter((c) => [people.value[c.partnerId]?.firstName, people.value[c.partnerId]?.lastName, listings.value[c.listingId]?.title].join(' ').toLowerCase().includes(q))
})
const days = computed(() => {
  const groups: { day: string; messages: Message[] }[] = []
  for (const m of active.value?.messages ?? []) {
    const day = dayLabel(m.sentAt)
    if (groups.at(-1)?.day === day) groups.at(-1)!.messages.push(m)
    else groups.push({ day, messages: [m] })
  }
  return groups
})
/** Schnellantworten nur, solange man selbst noch nichts geschrieben hat. */
const quick = computed(() => (active.value && listing.value && !active.value.messages.some((m) => m.senderId === session.me.id) ? (isOwn.value ? ['Ja, ist noch da.', 'Morgen im Büro?', 'Leider schon weg.'] : typeDef(listing.value.type).quickReplies) : []))

async function hydrate(c: Conversation) {
  if (!people.value[c.partnerId]) people.value[c.partnerId] = await session.getUser(c.partnerId)
  if (listings.value[c.listingId] === undefined) listings.value[c.listingId] = await api.getListing(c.listingId).catch(() => null)
}
async function load() {
  const data = await api.getConversations()
  await Promise.all(data.map(hydrate))
  list.value = data
}
void load()

function put(c: Conversation) {
  list.value = [c, ...(list.value ?? []).filter((x) => x.id !== c.id)]
}
async function scrollDown(smooth = true) {
  await nextTick()
  log.value?.scrollTo({ top: log.value.scrollHeight, behavior: smooth ? 'smooth' : 'instant' })
}
async function read() {
  const c = active.value
  if (!c?.unread) return
  session.unread = Math.max(0, session.unread - c.unread)
  c.unread = 0
  await api.markRead(c.id)
}
watch(
  () => active.value?.id,
  async (id) => {
    if (!id) return
    typing.value = false
    text.value = ''
    void read()
    await scrollDown(false)
    if (matchMedia('(hover: hover)').matches) area.value?.focus({ preventScroll: true })
  },
  { immediate: true },
)
/* Auf großen Bildschirmen gleich die neueste Unterhaltung zeigen */
watch(list, (l) => {
  if (l?.length && !props.id && matchMedia('(min-width: 861px)').matches) void router.replace(`/nachrichten/${l[0]!.id}`)
})

const stop = api.subscribe(({ kind, conversation }) => {
  if (kind === 'typing') {
    if (conversation.id === props.id) {
      typing.value = true
      void scrollDown()
    }
    return
  }
  put(conversation)
  if (conversation.id === props.id) {
    typing.value = false
    void api.markRead(conversation.id)
    const c = list.value?.find((x) => x.id === conversation.id)
    if (c) c.unread = 0
    void scrollDown()
  }
})
onBeforeUnmount(stop)

async function send(value = text.value) {
  const c = active.value
  const t = value.trim()
  if (!c || !t) return
  text.value = ''
  put({ ...c, messages: [...c.messages, { id: `lokal-${c.messages.length}`, senderId: session.me.id, text: t, sentAt: new Date().toISOString() }] })
  void scrollDown()
  try {
    put(await api.sendMessage(c.id, t))
  } catch {
    put(c)
    text.value = t
    ui.toast('Nicht gesendet. Bitte noch einmal versuchen.', { tone: 'danger' })
  }
}
async function respond(m: Message, accept: boolean) {
  put(await api.respondToOffer(active.value!.id, m.id, accept))
  if (accept && listing.value && isOwn.value) {
    listings.value[listing.value.id] = await api.updateListing(listing.value.id, { status: 'reserved' })
    ui.toast('Abgemacht. Die Anzeige ist jetzt reserviert.', { icon: 'check-circle-fill' })
  }
  void scrollDown()
}
function key(e: KeyboardEvent) {
  if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return
  e.preventDefault()
  void send()
}
const preview = (c: Conversation) => {
  const m = last(c)
  if (!m) return ''
  return (m.senderId === session.me.id ? 'Du: ' : '') + (m.offer ? `Preisvorschlag ${formatEuro(m.offer.amount)}` : m.text)
}
</script>

<template>
  <div :class="['inbox', { 'inbox--chat': active }]">
    <aside class="inbox__list" aria-label="Unterhaltungen">
      <header><h1>Nachrichten</h1><label v-if="(list?.length ?? 0) > 1" class="inbox__find"><AppIcon name="search" /><input v-model="query" type="search" placeholder="Name oder Anzeige" aria-label="Unterhaltungen durchsuchen" /></label></header>
      <div v-if="!list" class="inbox__load"><div v-for="n in 4" :key="n" class="skeleton" /></div>
      <EmptyState v-else-if="!list.length" icon="chat-dots" title="Noch keine Nachrichten" text="Sobald du jemandem schreibst, landet die Unterhaltung hier."><AppButton :to="{ name: 'browse' }">Anzeigen ansehen</AppButton></EmptyState>
      <TransitionGroup v-else name="flip" tag="ul">
        <li v-for="c in shown" :key="c.id">
          <RouterLink :to="`/nachrichten/${c.id}`" :class="['thread', { on: c.id === id, 'thread--new': c.unread }]">
            <span class="thread__pic">
              <AppAvatar :user="people[c.partnerId]" :size="50" />
              <img v-if="listings[c.listingId]?.images[0]" :src="imageUrl(listings[c.listingId]!.images[0]!, 320)" alt="" />
              <i v-else-if="listings[c.listingId]"><AppIcon :name="typeDef(listings[c.listingId]!.type).icon" /></i>
            </span>
            <span class="thread__text">
              <span class="thread__top"><strong>{{ people[c.partnerId] ? fullName(people[c.partnerId]!) : '' }}</strong><time>{{ last(c) ? timeAgo(last(c)!.sentAt) : '' }}</time></span>
              <span class="thread__sub">{{ listings[c.listingId] ? listingTitle(listings[c.listingId]!) : 'Anzeige beendet' }}</span>
              <span class="thread__msg"><span>{{ preview(c) }}</span><b v-if="c.unread" class="num">{{ c.unread }}</b></span>
            </span>
          </RouterLink>
        </li>
      </TransitionGroup>
    </aside>

    <section v-if="active" class="chat" aria-label="Unterhaltung">
      <header class="chat__head">
        <IconButton icon="arrow-left" label="Zur Übersicht" to="/nachrichten" class="chat__back" />
        <RouterLink v-if="partner" :to="`/profil/${partner.id}`" class="chat__who"><AppAvatar :user="partner" :size="42" /><span><strong>{{ fullName(partner) }}</strong><span>{{ partner.department }}</span></span></RouterLink>
        <RouterLink v-if="listing" :to="`/anzeige/${listing.id}`" class="chat__ref">
          <img v-if="listing.images[0]" :src="imageUrl(listing.images[0], 320)" alt="" />
          <span v-else class="chat__icon"><AppIcon :name="typeDef(listing.type).icon" /></span>
          <span><strong>{{ listingTitle(listing) }}</strong><span class="num">{{ listing.status === 'reserved' ? 'Reserviert' : formatPrice(listing.price) || typeDef(listing.type).label }}</span></span>
        </RouterLink>
      </header>

      <div ref="log" class="chat__log" role="log" aria-live="polite">
        <div v-for="g in days" :key="g.day" class="chat__day">
          <p>{{ g.day }}</p>
          <div v-for="(m, i) in g.messages" :key="m.id" :class="['msg', m.senderId === session.me.id ? 'msg--me' : 'msg--them', { 'msg--tail': g.messages[i + 1]?.senderId !== m.senderId }]">
            <div v-if="m.offer" :class="['offer', `offer--${m.offer.state}`]">
              <span>{{ m.senderId === session.me.id ? 'Dein Vorschlag' : `${partner?.firstName} schlägt vor` }}</span>
              <b class="num">{{ formatEuro(m.offer.amount) }}</b>
              <p v-if="m.text">{{ m.text }}</p>
              <div v-if="m.offer.state === 'open' && m.senderId !== session.me.id" class="offer__btns"><AppButton size="s" icon="check-lg" @click="respond(m, true)">Annehmen</AppButton><AppButton size="s" variant="secondary" @click="respond(m, false)">Ablehnen</AppButton></div>
              <em v-else><AppIcon :name="m.offer.state === 'accepted' ? 'check-circle-fill' : m.offer.state === 'declined' ? 'x-lg' : 'clock'" />{{ m.offer.state === 'accepted' ? 'Angenommen' : m.offer.state === 'declined' ? 'Abgelehnt' : 'Wartet auf Antwort' }}</em>
            </div>
            <p v-else class="bubble">{{ m.text }}<time class="num">{{ clock(m.sentAt) }}</time></p>
          </div>
        </div>
        <Transition name="pop"><div v-if="typing" class="msg msg--them msg--tail"><p class="bubble bubble--typing" :aria-label="`${partner?.firstName} schreibt`"><i /><i /><i /></p></div></Transition>
      </div>

      <footer class="chat__foot">
        <div v-if="quick.length && !text" class="chat__quick"><AppChip v-for="q in quick" :key="q" @click="send(q)">{{ q }}</AppChip></div>
        <form class="chat__form" @submit.prevent="send()">
          <textarea ref="area" v-model="text" rows="1" maxlength="1000" placeholder="Nachricht" aria-label="Nachricht" @keydown="key" />
          <button type="submit" class="chat__send" aria-label="Senden" :disabled="!text.trim()"><AppIcon name="send-fill" /></button>
        </form>
      </footer>
    </section>
    <section v-else class="chat chat--none"><EmptyState icon="chat-dots" title="Such dir eine Unterhaltung aus" text="Links findest du alle Nachrichten zu deinen und fremden Anzeigen." /></section>
  </div>
</template>

<style>
.inbox { display: grid; grid-template-columns: minmax(320px, 400px) minmax(0, 1fr); height: calc(100dvh - var(--header-h) - var(--nav-h)); min-height: 460px; max-width: calc(var(--page) + 2 * var(--gutter)); margin-inline: auto; padding: 20px var(--gutter) 24px; gap: 20px; }
.inbox__list { display: flex; flex-direction: column; min-height: 0; min-width: 0; }
.inbox__list header { display: grid; gap: 12px; padding: 4px 0 12px; }
.inbox__list h1 { font-size: 30px; }
.inbox__find { display: flex; align-items: center; gap: 10px; height: 44px; padding-inline: 16px; border-radius: var(--r-pill); background: var(--surface-2); color: var(--ink-3); }
.inbox__find:focus-within { box-shadow: 0 0 0 2.5px var(--brand); background: var(--surface); }
.inbox__find input { flex: 1; min-width: 0; border: 0; background: none; color: var(--ink); }
.inbox__find input:focus { outline: none; }
.inbox__list ul { position: relative; overflow: auto; margin-inline: -8px; padding: 0 8px 16px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; align-content: start; min-height: 0; flex: 1; scrollbar-width: thin; }
.inbox__load { display: grid; gap: 10px; }
.inbox__load .skeleton { height: 84px; border-radius: var(--r-m); }
.thread { display: flex; gap: 16px; padding: 14px; border-radius: var(--r-m); transition: background var(--t-base); }
.thread:hover { background: var(--surface-2); }
.thread.on { background: var(--brand-soft); }
.thread__pic { position: relative; flex: none; align-self: center; }
.thread__pic img,
.thread__pic i { position: absolute; right: -9px; bottom: -8px; display: grid; place-items: center; width: 26px; height: 26px; border-radius: var(--r-xs); object-fit: cover; background: var(--brand-deep); color: #fff; font-size: 13px; box-shadow: 0 0 0 2.5px var(--bg); }
.thread.on .thread__pic :is(img, i) { box-shadow: 0 0 0 2.5px var(--brand-soft); }
.thread__text { display: grid; grid-template-columns: minmax(0, 1fr); flex: 1; min-width: 0; line-height: 1.36; }
.thread__top { display: flex; justify-content: space-between; gap: 12px; }
.thread__top strong { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.thread__top time { font-size: 14px; color: var(--ink-3); white-space: nowrap; }
.thread__sub { font-size: 14px; color: var(--brand-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.thread__msg { display: flex; justify-content: space-between; gap: 12px; font-size: 15px; color: var(--ink-3); }
.thread__msg span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.thread__msg b { flex: none; display: grid; place-items: center; min-width: 22px; height: 22px; padding-inline: 6px; border-radius: 11px; background: var(--brand-solid); color: var(--on-brand); font-size: 13px; }
.thread--new .thread__msg { color: var(--ink); font-weight: 500; }

.chat { display: grid; grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr); min-height: 0; min-width: 0; border-radius: var(--r-xl); background: var(--surface); box-shadow: 0 0 0 1px var(--line), var(--shadow-1); overflow: hidden; }
.chat--none { place-content: center; grid-template-rows: auto; }
.chat__head { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 12px 14px 12px 20px; border-bottom: 1px solid var(--line); }
.chat__back { display: none; }
.chat__who { display: flex; align-items: center; gap: 13px; min-width: 0; }
.chat__who > span:last-child,
.chat__ref > span:last-child { display: grid; line-height: 1.3; min-width: 0; }
.chat__who strong { font: 600 19px/1.25 var(--font-display); }
.chat__who span span,
.chat__ref span span { font-size: 14px; color: var(--ink-3); }
.chat__ref { display: flex; align-items: center; gap: 12px; max-width: 320px; min-width: 0; padding: 6px 16px 6px 6px; border-radius: var(--r-m); background: var(--surface-2); transition: background var(--t-fast); }
.chat__ref:hover { background: var(--brand-soft); }
.chat__ref strong { font-weight: 500; font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.chat__ref img,
.chat__icon { flex: none; width: 54px; height: 44px; border-radius: var(--r-s); object-fit: cover; }
.chat__icon { display: grid; place-items: center; background: var(--brand-deep); color: #fff; }

.chat__log { overflow: auto; overscroll-behavior: contain; padding: 20px clamp(16px, 3vw, 36px); background: var(--bg); }
.chat__day { display: grid; gap: 4px; }
.chat__day > p { justify-self: center; margin-block: 14px 10px; font-size: 14px; font-weight: 500; color: var(--ink-3); }
.msg { display: flex; animation: msg-in 420ms var(--ease-spring) backwards; transform-origin: 0 100%; }
.msg--me { justify-content: flex-end; transform-origin: 100% 100%; }
.msg--tail { margin-bottom: 8px; }
@keyframes msg-in { from { transform: scale(0.8) translateY(14px); opacity: 0; } }
.bubble { display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: flex-end; gap: 0 12px; max-width: min(78%, 520px); padding: 10px 16px; border-radius: 20px; background: var(--surface); box-shadow: 0 0 0 1px var(--line); overflow-wrap: anywhere; white-space: pre-line; }
.bubble time { margin-left: auto; font-size: 12.5px; line-height: 1.7; color: var(--ink-3); }
.msg--them.msg--tail .bubble { border-bottom-left-radius: 5px; }
.msg--me .bubble { background: var(--brand-solid); color: var(--on-brand); box-shadow: none; }
.msg--me .bubble time { color: inherit; }
.msg--me.msg--tail .bubble { border-bottom-right-radius: 5px; }
.bubble--typing { gap: 5px; padding: 17px 18px; }
.bubble--typing i { width: 8px; height: 8px; border-radius: 50%; background: var(--ink-3); animation: hop 1.1s infinite var(--ease-move); }
.bubble--typing i:nth-child(2) { animation-delay: 130ms; }
.bubble--typing i:nth-child(3) { animation-delay: 260ms; }
@keyframes hop { 0%, 60%, 100% { transform: none; opacity: 0.45; } 30% { transform: translateY(-6px); opacity: 1; } }

.offer { display: grid; justify-items: start; gap: 2px; width: min(320px, 84%); padding: 18px 20px; border-radius: 20px; background: var(--surface); box-shadow: 0 0 0 1px var(--line); }
.offer > span { color: var(--ink-2); font-size: 15px; }
.offer b { font: 700 38px/1.1 var(--font-display); color: var(--brand-text); }
.offer p { color: var(--ink-2); }
.offer em { display: inline-flex; align-items: center; gap: 8px; margin-top: 10px; font-style: normal; font-weight: 500; font-size: 15px; color: var(--ink-3); }
.offer__btns { display: flex; gap: 8px; margin-top: 14px; }
.offer--accepted em { color: var(--success); }
.offer--declined b { color: var(--ink-3); text-decoration: line-through; text-decoration-thickness: 2px; }

.chat__foot { padding: 12px 16px 16px; border-top: 1px solid var(--line); }
.chat__quick { display: flex; gap: 8px; margin-bottom: 12px; overflow-x: auto; scrollbar-width: none; }
.chat__form { display: flex; align-items: flex-end; gap: 10px; }
.chat__form textarea { flex: 1; min-width: 0; min-height: 50px; max-height: 160px; padding: 12px 20px; border: 1.5px solid transparent; border-radius: 25px; background: var(--surface-2); resize: none; field-sizing: content; line-height: 1.45; transition: border-color var(--t-fast), background var(--t-fast); }
.chat__form textarea:focus { outline: none; border-color: var(--brand); background: var(--surface); }
.chat__send { flex: none; display: grid; place-items: center; width: 50px; height: 50px; border-radius: 50%; background: var(--brand-solid); color: var(--on-brand); font-size: 18px; transition: background var(--t-base), color var(--t-base), transform 380ms var(--ease-spring); }
.chat__send:disabled { background: var(--surface-2); color: var(--ink-3); }
.chat__send:not(:disabled):hover { background: var(--brand-solid-hover); transform: scale(1.06); }
.chat__send:not(:disabled):active { transform: scale(0.9); }

@media (max-width: 860px) {
  .inbox { grid-template-columns: minmax(0, 1fr); padding-block: 12px; height: calc(100dvh - var(--header-h) - var(--tabbar-h)); }
  .inbox--chat { padding: 0; }
  .bubble { max-width: 86%; }
  .inbox--chat .inbox__list,
  .inbox:not(.inbox--chat) .chat { display: none; }
  .chat { border-radius: 0; box-shadow: none; }
  .chat__back { display: grid; }
  .chat__head { display: grid; grid-template-columns: auto minmax(0, 1fr); padding: 8px 12px; gap: 6px 4px; }
  .chat__ref { grid-column: 1 / -1; max-width: none; }
  .chat__log { padding: 12px 16px; }
}
</style>
