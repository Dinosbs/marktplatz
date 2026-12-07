<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { api } from '@/api'
import AppAvatar from '@/components/base/AppAvatar.vue'
import AppButton from '@/components/base/AppButton.vue'
import AppIcon from '@/components/base/AppIcon.vue'
import AppPopover from '@/components/base/AppPopover.vue'
import IconButton from '@/components/base/IconButton.vue'
import PortalButton from '@/components/store/PortalButton.vue'
import { useIsMobile } from '@/composables/useMedia'
import { useScrollDirection } from '@/composables/useScrollDirection'
import { categories } from '@/config/categories'
import { typeDef } from '@/config/listing-types'
import { fullName, timeAgo } from '@/lib/format'
import { useSession } from '@/stores/session'
import { useUi } from '@/stores/ui'
import type { AppNotification } from '@/types'

const session = useSession()
const ui = useUi()
const route = useRoute()
const { scrolled, hidden } = useScrollDirection()
const studio = import.meta.env.VITE_SHOW_STUDIO === 'true'

const types = computed(() => session.tenant.listingTypes.map(typeDef))
const activeType = computed(() => (route.name === 'browse' ? String(route.query.typ ?? 'all') : ''))
const isMobile = useIsMobile()
/** Ohne Bereichsleiste: im Assistenten immer, auf dem Handy auf allen persönlichen Seiten. */
const focusMode = computed(() => Boolean(route.meta.focus) || (isMobile.value && !['home', 'browse', 'listing'].includes(String(route.name))))

const notes = ref<AppNotification[]>([])
const fresh = computed(() => notes.value.filter((n) => !n.read).length)
void api.getNotifications().then((n) => (notes.value = n))
async function readAll() {
  await api.markNotificationsRead()
  notes.value = notes.value.map((n) => ({ ...n, read: true }))
}
</script>

<template>
  <header :class="['hdr', `hdr--${session.tenant.header}`, { 'hdr--scrolled': scrolled, 'hdr--hide-nav': hidden, 'hdr--focus': focusMode }]">
    <div class="hdr__top">
      <div class="wrap hdr__row">
        <div class="hdr__left">
          <RouterLink to="/" class="hdr__brand" :aria-label="`${session.tenant.company} ${session.tenant.portalName}, Startseite`">
            <img :src="session.tenant.logo.src" :alt="session.tenant.logo.alt" :style="{ '--logo-h': `${session.tenant.logo.height}px` }" />
            <span class="hdr__portal">{{ session.tenant.portalName }}</span>
          </RouterLink>
          <PortalButton size="s" class="only-desktop hdr__back" />
        </div>

        <button type="button" class="hdr__search" aria-haspopup="dialog" @click="ui.searchOpen = true">
          <AppIcon name="search" /><span>{{ route.name === 'browse' && route.query.q ? route.query.q : 'Suchen' }}</span>
        </button>

        <nav class="hdr__actions" aria-label="Persönlich">
          <IconButton icon="search" label="Suchen" class="hdr__searchicon" @click="ui.searchOpen = true" />
          <IconButton icon="heart" label="Merkliste" to="/merkliste" />
          <IconButton icon="chat-dots" label="Nachrichten" to="/nachrichten" :badge="session.unread" class="only-desktop" />
          <AppPopover :width="360">
            <template #trigger="{ toggle, open }"><IconButton icon="bell" label="Mitteilungen" :badge="fresh" :aria-expanded="open" @click="toggle" /></template>
            <template #default="{ close }">
              <div class="notes__head"><strong>Mitteilungen</strong><button v-if="fresh" type="button" class="link" @click="readAll">Alle gelesen</button></div>
              <RouterLink v-for="n in notes" :key="n.id" :to="n.link" :class="['note', { 'note--new': !n.read }]" @click="close">
                <span class="note__icon"><AppIcon :name="n.icon" /></span><span>{{ n.text }}<small>{{ timeAgo(n.at) }}</small></span>
              </RouterLink>
            </template>
          </AppPopover>
          <AppPopover :width="270">
            <template #trigger="{ toggle, open }">
              <button type="button" class="hdr__me" :aria-expanded="open" aria-label="Mein Bereich" @click="toggle"><AppAvatar :user="session.me" :size="38" /></button>
            </template>
            <template #default="{ close }">
              <div class="hdr__who"><strong>{{ fullName(session.me) }}</strong><span class="muted">{{ session.me.department }}, {{ session.locationName(session.me.locationId) }}</span></div>
              <div class="menu-sep" />
              <RouterLink to="/meine-anzeigen" class="menu-item" @click="close"><AppIcon name="grid" />Meine Anzeigen</RouterLink>
              <RouterLink to="/merkliste" class="menu-item" @click="close"><AppIcon name="heart" />Merkliste</RouterLink>
              <RouterLink to="/einstellungen" class="menu-item" @click="close"><AppIcon name="gear" />Einstellungen</RouterLink>
              <RouterLink to="/hilfe" class="menu-item" @click="close"><AppIcon name="question-circle" />Hilfe & Spielregeln</RouterLink>
              <template v-if="studio">
                <div class="menu-sep" />
                <button type="button" class="menu-item" @click="((ui.studioOpen = true), close())"><AppIcon name="palette" />Branding-Studio</button>
                <RouterLink to="/styleguide" class="menu-item" @click="close"><AppIcon name="code-slash" />Styleguide</RouterLink>
              </template>
              <template v-if="session.tenant.links.portal">
                <div class="menu-sep" />
                <a :href="session.tenant.links.portal" class="menu-item menu-item--accent"><AppIcon name="bag" />Zur Vorteilswelt</a>
              </template>
            </template>
          </AppPopover>
          <AppButton to="/inserieren" icon="plus-lg" class="only-desktop hdr__create">Inserieren</AppButton>
        </nav>
      </div>
    </div>

    <div v-if="!focusMode" class="hdr__nav">
      <div class="wrap hdr__navrow">
        <nav class="hdr__chips" aria-label="Bereiche">
          <RouterLink :to="{ name: 'browse' }" :class="['navchip', { on: activeType === 'all' }]">Alle Anzeigen</RouterLink>
          <RouterLink v-for="t in types" :key="t.id" :to="{ name: 'browse', query: { typ: t.id } }" :class="['navchip', { on: activeType === t.id }]"><AppIcon :name="t.icon" />{{ t.label }}</RouterLink>
        </nav>
        <AppPopover :width="520" class="only-desktop">
          <template #trigger="{ toggle, open }">
            <button type="button" :class="['navchip', 'navchip--more', { open }]" :aria-expanded="open" @click="toggle">Kategorien<AppIcon name="chevron-down" /></button>
          </template>
          <template #default="{ close }">
            <div class="mega">
              <RouterLink v-for="c in categories" :key="c.id" :to="{ name: 'browse', query: { typ: 'item', kat: c.id } }" class="menu-item" @click="close"><AppIcon :name="c.icon" />{{ c.label }}</RouterLink>
            </div>
          </template>
        </AppPopover>
      </div>
    </div>
  </header>
</template>

<style>
.only-mobile,
.hdr__searchicon { display: none !important; }

.hdr { position: sticky; top: 0; z-index: 50; height: calc(var(--header-h) + var(--nav-h)); margin-bottom: 0; pointer-events: none; view-transition-name: site-header; --hdr-bg: var(--surface); --hdr-fg: var(--ink); --hdr-search: var(--brand-soft); --hdr-search-fg: var(--brand-text); }
.hdr--focus { height: var(--header-h); }
.hdr > * { pointer-events: auto; }
.hdr--brand { --hdr-bg: var(--brand-solid); --hdr-fg: var(--on-brand); --hdr-search: rgb(255 255 255 / 0.5); --hdr-search-fg: var(--on-brand); }
.hdr__top { position: relative; z-index: 2; background: var(--hdr-bg); color: var(--hdr-fg); transition: box-shadow var(--t-base); }
/* Logo und Aktionen behalten immer ihre Breite, nur die Suche gibt nach. */
.hdr__row { display: grid; grid-template-columns: minmax(max-content, 1fr) minmax(0, 460px) minmax(max-content, 1fr); align-items: center; gap: var(--s-6); height: var(--header-h); }
.hdr__left { display: flex; align-items: center; gap: 18px; min-width: 0; }
.hdr__back { flex: none; min-height: 40px; }
/* Einmal kurz aufleuchten, wenn die Seite geladen ist */
.hdr__back::after { animation: portal-glint 1100ms 1400ms var(--ease-out); }
@keyframes portal-glint { to { transform: translateX(110%); } }
.menu-item--accent { background: var(--accent); color: var(--on-accent); font-weight: 600; }
.menu-item--accent .icon { color: inherit; }
.menu-item--accent:hover { background: color-mix(in oklab, var(--accent), #fff 22%); }
.hdr__brand { display: flex; align-items: center; gap: 16px; min-width: 0; border-radius: var(--r-xs); }
.hdr__brand img { height: var(--logo-h); width: auto; max-width: 190px; object-fit: contain; transition: transform 420ms var(--ease-spring); }
.hdr__brand:hover img { transform: scale(1.03); }
.hdr__portal { padding-left: 16px; border-left: 1.5px solid color-mix(in oklab, currentColor 22%, transparent); font: 600 20px/1.3 var(--font-display); white-space: nowrap; max-width: 260px; overflow: hidden; text-overflow: ellipsis; }
.hdr__search { display: flex; align-items: center; gap: 12px; height: 46px; padding: 0 18px; border-radius: var(--r-pill); background: var(--hdr-search); color: var(--hdr-search-fg); transition: box-shadow var(--t-base), transform 420ms var(--ease-spring); }
.hdr__search > span:not(.icon) { flex: 1; text-align: left; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hdr__search:hover { box-shadow: inset 0 0 0 1.5px var(--brand); transform: scale(1.012); }
.hdr__actions { display: flex; align-items: center; justify-content: flex-end; gap: 4px; }
.hdr__create { margin-left: 12px; }
.hdr--brand .hdr__create { background: var(--on-brand); color: var(--brand-solid); }
.hdr__me { padding: 3px; border-radius: 50%; transition: box-shadow var(--t-fast); }
.hdr__me:hover { box-shadow: 0 0 0 2px var(--brand-line); }
.hdr__who { display: grid; padding: 8px 12px 6px; line-height: 1.35; }

.hdr__nav { position: relative; z-index: 1; background: var(--surface); box-shadow: 0 1px 0 var(--line); transition: transform 380ms var(--ease-move), opacity 240ms; }
.hdr--hide-nav .hdr__nav:not(:focus-within) { transform: translateY(-100%); opacity: 0; pointer-events: none; }
.hdr--hide-nav .hdr__top,
.hdr--focus .hdr__top { box-shadow: 0 1px 0 var(--line), 0 6px 24px rgb(var(--shadow-color) / 0.07); }
.hdr__navrow { display: flex; align-items: center; gap: 8px; height: var(--nav-h); }
.hdr__chips { display: flex; gap: 8px; min-width: 0; overflow-x: auto; scrollbar-width: none; padding-block: 8px; margin-right: auto; }
.hdr__chips::-webkit-scrollbar { display: none; }
/* Passt nicht alles rein, läuft die Leiste weich aus, statt mitten im Wort zu enden. */
.hdr__chips { padding-right: 28px; mask-image: linear-gradient(to right, #000 calc(100% - 28px), transparent); }
.navchip { display: inline-flex; align-items: center; gap: 8px; min-height: 38px; padding: 6px 15px; border-radius: var(--r-pill); font-weight: 500; font-size: 15px; white-space: nowrap; box-shadow: inset 0 0 0 1.5px transparent; color: var(--ink-2); transition: background var(--t-fast), color var(--t-fast), box-shadow var(--t-fast), transform 320ms var(--ease-spring); }
.navchip .icon { color: var(--brand-text); transition: color var(--t-fast), transform 420ms var(--ease-bounce); }
.navchip:hover { color: var(--ink); box-shadow: inset 0 0 0 1.5px var(--brand-line); }
.navchip:hover .icon { transform: translateY(-2px) rotate(-6deg); }
.navchip:active { transform: scale(0.95); }
.navchip.on { background: var(--brand-solid); color: var(--on-brand); box-shadow: none; }
.navchip.on .icon { color: inherit; }
.navchip--more { background: var(--brand-soft); color: var(--brand-text); }
.navchip--more .icon { font-size: 13px; transition: transform 420ms var(--ease-spring); }
.navchip--more:hover .icon { transform: none; }
.navchip--more.open .icon { transform: rotate(180deg); }
.mega { display: grid; grid-template-columns: 1fr 1fr; gap: 2px; }

.notes__head { display: flex; justify-content: space-between; padding: 8px 12px 10px; }
.notes__head strong { font: 600 19px/1.3 var(--font-display); }
.note { display: flex; gap: 12px; padding: 11px 12px; border-radius: var(--r-s); line-height: 1.4; transition: background var(--t-fast); }
.note:hover { background: var(--brand-softer); }
.note small { display: block; margin-top: 2px; color: var(--ink-3); font-size: 14px; }
.note__icon { display: grid; place-items: center; flex: none; width: 38px; height: 38px; border-radius: 50%; background: var(--surface-2); color: var(--ink-3); }
.note--new .note__icon { background: var(--brand-soft); color: var(--brand-text); }
.note--new { font-weight: 500; }

@media (max-width: 1180px) {
  .hdr__row { grid-template-columns: minmax(0, 1fr) auto; }
  .hdr__search { display: none; }
  .hdr__searchicon { display: inline-grid !important; }
}
@media (min-width: 761px) and (max-width: 900px) {
  .hdr__brand:has(+ .hdr__back) .hdr__portal { display: none; }
}
@media (max-width: 760px) {
  .only-mobile { display: inline-grid !important; }
  .only-desktop { display: none !important; }
  .hdr__row { gap: 8px; padding-right: 8px; }
  .hdr__brand { gap: 12px; }
  .hdr__brand img { height: calc(var(--logo-h) * 0.82); max-width: 120px; }
  .hdr__portal { padding-left: 12px; font-size: 17px; overflow: hidden; text-overflow: ellipsis; }
  .hdr__navrow { padding-inline: 0; }
  .hdr__chips { padding-inline: var(--gutter); }
  .hdr__actions { gap: 0; }
  .hdr__actions .popover { position: static; }
  .hdr__actions .popover__panel { top: calc(var(--header-h) - 2px); right: 12px; }
}
@media (max-width: 420px) {
  .hdr__portal { display: none; }
}
</style>
