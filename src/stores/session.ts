/** Angemeldete Person, Mandant, Merkliste, Zähler. */
import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { api } from '@/api'
import { applyTheme, deriveTheme } from '@/lib/theme'
import type { Listing, Tenant, User } from '@/types'
import { useUi } from './ui'

/** Pinnnadel in den Farben des Mandanten. Eigenes Icon: hier durch tenant.favicon ersetzen. */
function setFavicon(primary: string, accent: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="9" fill="${primary}"/><path d="M16 18v9" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="12" r="7" fill="${accent}"/></svg>`
  document.querySelector<HTMLLinkElement>('link[rel="icon"]')?.setAttribute('href', `data:image/svg+xml,${encodeURIComponent(svg)}`)
}

export const useSession = defineStore('session', () => {
  const me = ref<User>({} as User)
  const tenant = shallowRef<Tenant>({} as Tenant)
  const favorites = ref(new Set<string>())
  const follows = ref(new Set<string>())
  const unread = ref(0)
  /** Promises statt Ergebnisse: gleichzeitige Anfragen nach derselben Person laufen nur einmal. */
  const users = new Map<string, Promise<User>>()

  function setTenant(t: Tenant) {
    tenant.value = t
    applyTheme(deriveTheme(t.brand, t.shape))
    document.title = `${t.portalName} · ${t.company}`
    setFavicon(t.brand.primary, t.brand.accent)
  }

  async function boot() {
    const data = await api.bootstrap()
    me.value = data.me
    favorites.value = new Set(data.favorites)
    follows.value = new Set(data.follows)
    unread.value = data.unread
    setTenant(data.tenant)
  }

  const locationName = (id: string) => tenant.value.locations.find((l) => l.id === id)?.name ?? ''
  const isFavorite = computed(() => (id: string) => favorites.value.has(id))

  /** Sofort umschalten (optimistisch), bei Fehler zurückrollen. */
  async function toggleFavorite(l: Pick<Listing, 'id' | 'title'>) {
    const on = !favorites.value.has(l.id)
    favorites.value[on ? 'add' : 'delete'](l.id)
    try {
      await api.setFavorite(l.id, on)
    } catch {
      favorites.value[on ? 'delete' : 'add'](l.id)
      useUi().toast('Merken hat nicht geklappt. Bitte noch einmal versuchen.', { tone: 'danger' })
      return
    }
    if (on) useUi().toast('Auf deiner Merkliste', { icon: 'heart-fill', action: { label: 'Ansehen', to: '/merkliste' } })
    else useUi().toast('Von der Merkliste entfernt', { action: { label: 'Rückgängig', run: () => void toggleFavorite(l) } })
  }

  async function toggleFollow(u: User) {
    const on = !follows.value.has(u.id)
    follows.value[on ? 'add' : 'delete'](u.id)
    await api.setFollow(u.id, on)
    if (on) useUi().toast(`Du folgst jetzt ${u.firstName}`, { icon: 'person-check-fill' })
  }

  /** Sammelt alle Personen, die im selben Moment gebraucht werden, in einer Anfrage (statt einer pro Karte). */
  const waiting = new Map<string, { resolve: (u: User) => void; reject: (e: unknown) => void }>()
  async function loadWaiting() {
    const batch = new Map(waiting)
    waiting.clear()
    try {
      const found = new Map((await api.getUsers([...batch.keys()])).map((u) => [u.id, u]))
      for (const [id, p] of batch) {
        const u = found.get(id)
        if (u) p.resolve(u)
        else p.reject(new Error('Person nicht gefunden'))
      }
    } catch (e) {
      for (const p of batch.values()) p.reject(e)
    }
  }

  async function getUser(id: string): Promise<User> {
    if (id === me.value.id) return me.value
    let p = users.get(id)
    if (!p) {
      p = new Promise<User>((resolve, reject) => {
        if (!waiting.size) queueMicrotask(() => void loadWaiting())
        waiting.set(id, { resolve, reject })
      })
      users.set(id, p)
      p.catch(() => users.delete(id))
    }
    return p
  }

  return { me, tenant, favorites, follows, unread, boot, setTenant, locationName, isFavorite, toggleFavorite, toggleFollow, getUser }
})
