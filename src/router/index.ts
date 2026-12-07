import { nextTick } from 'vue'
import { createRouter, createWebHashHistory, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { reducedMotion } from '@/composables/useMedia'
import HomeView from '@/views/HomeView.vue'
import ListingView from '@/views/ListingView.vue'
import BrowseView from '@/views/BrowseView.vue'

const studio = import.meta.env.VITE_SHOW_STUDIO === 'true'

const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: HomeView, meta: { banners: true } },
  { path: '/anzeigen', name: 'browse', component: BrowseView, meta: { title: 'Anzeigen', banners: true } },
  { path: '/anzeige/:id', name: 'listing', component: ListingView, props: true, meta: { banners: true } },
  { path: '/inserieren/:id?', name: 'create', component: () => import('@/views/CreateView.vue'), props: true, meta: { title: 'Anzeige aufgeben', focus: true } },
  { path: '/nachrichten/:id?', name: 'messages', component: () => import('@/views/MessagesView.vue'), props: true, meta: { title: 'Nachrichten', fullHeight: true } },
  { path: '/meine-anzeigen', name: 'mine', component: () => import('@/views/MyListingsView.vue'), meta: { title: 'Meine Anzeigen', banners: true } },
  { path: '/merkliste', name: 'favorites', component: () => import('@/views/FavoritesView.vue'), meta: { title: 'Merkliste', banners: true } },
  { path: '/profil/:id', name: 'profile', component: () => import('@/views/ProfileView.vue'), props: true, meta: { title: 'Profil', banners: true } },
  { path: '/einstellungen', name: 'settings', component: () => import('@/views/SettingsView.vue'), meta: { title: 'Einstellungen' } },
  { path: '/hilfe', name: 'help', component: () => import('@/views/HelpView.vue'), meta: { title: 'Hilfe & Spielregeln' } },
  ...(studio ? [{ path: '/styleguide', name: 'styleguide', component: () => import('@/views/StyleguideView.vue'), meta: { title: 'Styleguide' } }] : []),
  { path: '/:rest(.*)*', name: 'notfound', component: () => import('@/views/NotFoundView.vue'), meta: { title: 'Nicht gefunden' } },
]

export const router = createRouter({
  history: import.meta.env.VITE_HASH_ROUTER === 'true' ? createWebHashHistory() : createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, saved) {
    if (saved) return saved
    if (to.path === from.path) return undefined
    return { top: 0 }
  },
})

/** Lädt die häufigsten weiteren Seiten im Leerlauf vor, damit der erste Klick sofort reagiert. */
export function preloadViews() {
  const idle = window.requestIdleCallback ?? ((run: () => void) => setTimeout(run, 2000))
  idle(() => {
    for (const r of routes) if (['create', 'messages', 'mine', 'favorites'].includes(String(r.name)) && typeof r.component === 'function') void (r.component as () => Promise<unknown>)().catch(() => undefined)
  })
}

/* ---------- Seitenübergänge über die View Transitions API ----------
   Das Kartenbild "fliegt" in die Detailseite und zurück. Browser ohne Unterstützung
   wechseln einfach ohne Animation. */
let finishRender: (() => void) | null = null
const SHARED = 'listing-image'

function tagSharedImage(id: string, scope: ParentNode = document): HTMLElement | null {
  const all = [...scope.querySelectorAll<HTMLElement>(`[data-shared="${CSS.escape(id)}"]`)]
  const visible = all.find((el) => {
    const r = el.getBoundingClientRect()
    return r.bottom > 0 && r.top < innerHeight && r.width > 0
  })
  if (visible) visible.style.viewTransitionName = SHARED
  return visible ?? null
}

router.beforeResolve((to, from) => {
  if (!from.matched.length || to.path === from.path || !document.startViewTransition || reducedMotion()) return
  const listingId = to.name === 'listing' ? String(to.params.id) : from.name === 'listing' ? String(from.params.id) : ''
  const outgoing = listingId && to.name === 'listing' && !document.querySelector(`[data-shared-clicked]`) ? tagSharedImage(listingId) : document.querySelector<HTMLElement>('[data-shared-clicked]')
  if (outgoing) {
    // Von Anzeige zu Anzeige: Der Name darf nur einmal vergeben sein.
    document.querySelectorAll<HTMLElement>('[data-shared-hero]').forEach((el) => (el.style.viewTransitionName = 'none'))
    outgoing.style.viewTransitionName = SHARED
  }

  return new Promise<void>((resolve) => {
    const vt = document.startViewTransition(async () => {
      resolve()
      await new Promise<void>((r) => {
        finishRender = r
        setTimeout(r, 600)
      })
      if (listingId && to.name !== 'listing') tagSharedImage(listingId)
    })
    vt.finished.finally(() => {
      document.querySelectorAll<HTMLElement>('[data-shared]').forEach((el) => {
        if (!el.hasAttribute('data-shared-hero')) el.style.viewTransitionName = ''
        el.removeAttribute('data-shared-clicked')
      })
    })
    vt.ready.catch(() => undefined)
  })
})

router.afterEach(async (to) => {
  await nextTick()
  await nextTick()
  finishRender?.()
  finishRender = null
  const title = to.meta.title as string | undefined
  const base = document.title.split(' | ').pop()!
  document.title = title ? `${title} | ${base}` : base
})
