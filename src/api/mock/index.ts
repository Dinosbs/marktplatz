/**
 * Demo-Backend im Browser. Änderungen landen im localStorage, "Demo zurücksetzen" im
 * Branding-Studio stellt den Ausgangszustand her. Wird mit VITE_API_MODE=http nicht benutzt.
 */
import { listingTitle } from '@/lib/format'
import { downscale, registerDemoImages } from '@/lib/images'
import { suggestFromText } from '@/lib/suggest'
import type { Conversation, Listing, ListingQuery, Tenant } from '@/types'
import type { MarketplaceApi, PushEvent } from '../contract'
import * as seed from './seed'
import { banners, storeItems } from './store'

registerDemoImages(import.meta.glob<string>('@/assets/demo/*.webp', { eager: true, query: '?url', import: 'default' }))

const KEY = 'marktplatz-demo-v1'
const TENANT_KEY = 'marktplatz-tenant'

const tenantFiles = import.meta.glob<Tenant>('../../../tenants/*.json', { eager: true, import: 'default' })
const rank = (t: Tenant) => ['incent', 'rewe'].indexOf(t.id) + 1 || 9
export const demoTenants: Tenant[] = Object.values(tenantFiles).sort((a, b) => rank(a) - rank(b))

type Db = { -readonly [K in 'users' | 'listings' | 'favorites' | 'follows' | 'conversations' | 'savedSearches' | 'notifications']: (typeof seed)[K] }

function load(): Db {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as Db
  } catch {
    /* defekter oder gesperrter Speicher: frische Demodaten */
  }
  const { users, listings, favorites, follows, conversations, savedSearches, notifications } = seed
  return structuredClone({ users, listings, favorites, follows, conversations, savedSearches, notifications })
}

const db = load()

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db))
  } catch {
    /* Speicher voll (viele Fotos): Demo läuft im Arbeitsspeicher weiter */
  }
}

export function resetDemo() {
  localStorage.removeItem(KEY)
  localStorage.removeItem(TENANT_KEY)
  localStorage.removeItem('marktplatz-draft')
  location.reload()
}

export const storeDemoTenant = (t: Tenant) => {
  try {
    localStorage.setItem(TENANT_KEY, JSON.stringify(t))
  } catch {
    /* ohne Speicher gilt die Auswahl bis zum Neuladen */
  }
}

const wait = (ms = 180 + Math.random() * 160) => new Promise<void>((r) => setTimeout(r, ms))
const uid = (p: string) => p + Math.random().toString(36).slice(2, 9)
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T

/** Simuliert Server-Push (in echt: SSE oder WebSocket). */
const listeners = new Set<(e: PushEvent) => void>()

const find = (id: string) => {
  const l = db.listings.find((x) => x.id === id)
  if (!l) throw new Error('Anzeige nicht gefunden')
  return l
}

const effectivePrice = (l: Listing) => (l.price.mode === 'free' ? 0 : l.price.amount)
const haystack = (l: Listing) => [l.title, listingTitle(l), l.description, ...l.tags, ...Object.values(l.attributes)].join(' ').toLowerCase()

function matches(l: Listing, q: ListingQuery): boolean {
  if (q.ids) return q.ids.includes(l.id)
  if (l.status !== 'active' && l.status !== 'reserved') return false
  if (q.types?.length && !q.types.includes(l.type)) return false
  if (q.intent && l.intent !== q.intent) return false
  if (q.category && l.category !== q.category) return false
  if (q.ownerId && l.ownerId !== q.ownerId) return false
  if (q.locationIds?.length && !q.locationIds.includes(l.locationId)) return false
  if (q.freeOnly && l.price.mode !== 'free') return false
  if (q.withImage && !l.images.length) return false
  if (q.condition?.length && !q.condition.includes(String(l.attributes.condition))) return false
  if (q.days?.length && !(Array.isArray(l.attributes.days) && q.days.some((d) => (l.attributes.days as string[]).includes(d)))) return false
  const price = effectivePrice(l)
  if (q.priceMin !== undefined && (price === undefined || price < q.priceMin)) return false
  if (q.priceMax !== undefined && (price === undefined || price > q.priceMax)) return false
  if (q.q) {
    const h = haystack(l)
    if (!q.q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => h.includes(w))) return false
  }
  return true
}

const SORT: Record<NonNullable<ListingQuery['sort']>, (a: Listing, b: Listing) => number> = {
  new: (a, b) => b.createdAt.localeCompare(a.createdAt),
  popular: (a, b) => b.favoriteCount - a.favoriteCount,
  priceAsc: (a, b) => (effectivePrice(a) ?? 1e9) - (effectivePrice(b) ?? 1e9),
  priceDesc: (a, b) => (effectivePrice(b) ?? -1) - (effectivePrice(a) ?? -1),
}

const conv = (id: string) => db.conversations.find((c) => c.id === id)!

function autoReply(c: Conversation) {
  const replies = ['Hey, danke für deine Nachricht! Klingt gut, ich schaue kurz nach.', 'Klar, das passt. Wann würde es dir denn am besten gehen?', 'Gern! Ich bin heute bis 16 Uhr im Büro, komm einfach vorbei.']
  setTimeout(() => listeners.forEach((f) => f({ kind: 'typing', conversation: clone(c) })), 900)
  setTimeout(() => {
    c.messages.push({ id: uid('m'), senderId: c.partnerId, text: replies[c.messages.length % replies.length]!, sentAt: new Date().toISOString() })
    c.unread += 1
    persist()
    listeners.forEach((f) => f({ kind: 'message', conversation: clone(c) }))
  }, 2900)
}

export const backend: MarketplaceApi = {
  async bootstrap() {
    let tenant = demoTenants[0]!
    try {
      const wanted = new URLSearchParams(location.search).get('tenant')
      const stored = localStorage.getItem(TENANT_KEY)
      const saved = stored ? (JSON.parse(stored) as Tenant) : undefined
      // Gespeicherte Anpassungen können älter sein als die Vorlage: fehlende Schalter ergänzen.
      const base = demoTenants.find((t) => t.id === (wanted ?? saved?.id)) ?? tenant
      tenant = saved && !wanted ? { ...base, ...saved, features: { ...base.features, ...saved.features } } : base
    } catch {
      /* Standardmandant */
    }
    return clone({ tenant, me: db.users.find((u) => u.id === seed.ME)!, favorites: db.favorites, follows: db.follows, unread: db.conversations.reduce((n, c) => n + c.unread, 0) })
  },

  async searchListings(q) {
    await wait()
    const page = q.page ?? 1
    const pageSize = q.pageSize ?? 24
    const all = db.listings.filter((l) => matches(l, q)).sort(SORT[q.sort ?? 'new'])
    return clone({ items: all.slice((page - 1) * pageSize, page * pageSize), total: all.length, page, pageSize })
  },
  async getListing(id) {
    await wait(120)
    return clone(find(id))
  },
  async getBanners() {
    return clone(banners)
  },
  async getStoreItems(q) {
    await wait()
    const text = (q.q ?? '').toLowerCase()
    const score = (s: (typeof storeItems)[number]) => (q.category && s.for.includes(q.category) ? 3 : 0) + (q.type && s.for.includes(q.type) ? 2 : 0) + (s.words?.some((w) => text.includes(w)) ? 4 : 0)
    // Array.sort ist stabil: Bei Gleichstand bleibt die redaktionelle Reihenfolge.
    const hits = storeItems.filter((s) => !q.kind || s.kind === q.kind).sort((a, b) => score(b) - score(a))
    return clone(hits.slice(0, q.limit ?? 12).map(({ for: _f, words: _w, ...s }) => s))
  },
  async getSimilar(id) {
    await wait()
    const l = find(id)
    const score = (x: Listing) => (x.type === l.type ? 2 : 0) + (x.category && x.category === l.category ? 3 : 0) + (x.locationId === l.locationId ? 1 : 0)
    return clone(db.listings.filter((x) => x.id !== id && x.ownerId !== seed.ME && matches(x, {})).sort((a, b) => score(b) - score(a)).slice(0, 4))
  },
  async getMyListings() {
    await wait()
    return clone(db.listings.filter((l) => l.ownerId === seed.ME).sort(SORT.new))
  },
  async createListing(input) {
    await wait(700)
    const l: Listing = { ...input, id: uid('n'), ownerId: seed.ME, createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 60 * 86400_000).toISOString(), views: 0, favoriteCount: 0, messageCount: 0, participantIds: input.type === 'meetup' ? [seed.ME] : undefined }
    db.listings.unshift(clone(l))
    persist()
    return clone(l)
  },
  async updateListing(id, patch) {
    await wait(220)
    const l = find(id)
    Object.assign(l, clone(patch))
    persist()
    return clone(l)
  },
  async deleteListing(id) {
    await wait(200)
    db.listings.splice(db.listings.findIndex((l) => l.id === id), 1)
    persist()
  },
  async reportListing() {
    await wait(500)
  },
  async toggleParticipation(id) {
    await wait(160)
    const l = find(id)
    const set = new Set(l.participantIds ?? [])
    if (!set.delete(seed.ME)) set.add(seed.ME)
    l.participantIds = [...set]
    persist()
    return clone(l)
  },
  async uploadImage(file) {
    const blob = await downscale(file)
    return new Promise((resolve) => {
      const r = new FileReader()
      r.onload = () => resolve(String(r.result))
      r.readAsDataURL(blob)
    })
  },
  async suggest(text) {
    return suggestFromText(text)
  },
  async countByType(intent) {
    const out: Record<string, number> = {}
    for (const l of db.listings) if (matches(l, { intent })) out[l.type] = (out[l.type] ?? 0) + 1
    return out
  },

  async getUsers(ids) {
    return clone(db.users.filter((u) => ids.includes(u.id)))
  },
  async updateMe(patch) {
    await wait(300)
    const me = db.users.find((u) => u.id === seed.ME)!
    Object.assign(me, patch)
    persist()
    return clone(me)
  },
  async setFollow(id, on) {
    db.follows = on ? [...new Set([...db.follows, id])] : db.follows.filter((x) => x !== id)
    persist()
  },

  async setFavorite(id, on) {
    db.favorites = on ? [...new Set([id, ...db.favorites])] : db.favorites.filter((x) => x !== id)
    find(id).favoriteCount += on ? 1 : -1
    persist()
  },
  async getSavedSearches() {
    await wait()
    return clone(db.savedSearches)
  },
  async saveSearch(label, query) {
    await wait(250)
    const s = { id: uid('s'), label, query, notify: true, createdAt: new Date().toISOString(), newHits: 0 }
    db.savedSearches.unshift(s)
    persist()
    return clone(s)
  },
  async updateSavedSearch(id, patch) {
    Object.assign(db.savedSearches.find((s) => s.id === id)!, patch)
    persist()
  },
  async deleteSavedSearch(id) {
    db.savedSearches = db.savedSearches.filter((s) => s.id !== id)
    persist()
  },

  async getConversations() {
    await wait()
    const last = (c: Conversation) => c.messages.at(-1)?.sentAt ?? ''
    return clone([...db.conversations].sort((a, b) => last(b).localeCompare(last(a))))
  },
  async startConversation(listingId, text, offer) {
    await wait(500)
    const l = find(listingId)
    let c = db.conversations.find((x) => x.listingId === listingId && x.partnerId === l.ownerId)
    if (!c) {
      c = { id: uid('c'), listingId, partnerId: l.ownerId, messages: [], unread: 0 }
      db.conversations.push(c)
      l.messageCount += 1
    }
    c.messages.push({ id: uid('m'), senderId: seed.ME, text, sentAt: new Date().toISOString(), ...(offer ? { offer: { amount: offer, state: 'open' as const } } : {}) })
    persist()
    autoReply(c)
    return clone(c)
  },
  async sendMessage(id, text) {
    const c = conv(id)
    c.messages.push({ id: uid('m'), senderId: seed.ME, text, sentAt: new Date().toISOString() })
    persist()
    autoReply(c)
    return clone(c)
  },
  async respondToOffer(id, messageId, accept) {
    await wait(200)
    const c = conv(id)
    const offer = c.messages.find((x) => x.id === messageId)?.offer
    if (offer) offer.state = accept ? 'accepted' : 'declined'
    c.messages.push({ id: uid('m'), senderId: seed.ME, text: accept ? `Abgemacht, ${offer?.amount} € passt für mich.` : 'Das ist mir leider zu wenig.', sentAt: new Date().toISOString() })
    persist()
    return clone(c)
  },
  async markRead(id) {
    conv(id).unread = 0
    persist()
  },

  subscribe(fn) {
    listeners.add(fn)
    return () => void listeners.delete(fn)
  },

  async getNotifications() {
    return clone(db.notifications)
  },
  async markNotificationsRead() {
    db.notifications.forEach((n) => (n.read = true))
    persist()
  },
}
