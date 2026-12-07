/**
 * Echte Backend-Anbindung. Pfade und Formate entsprechen docs/openapi.yaml.
 * Aktivieren: VITE_API_MODE=http, VITE_API_BASE auf euren Dienst zeigen lassen.
 * Anmeldung: Session-Cookie des Vorteilsportals (credentials: 'include').
 */
import { downscale } from '@/lib/images'
import type { MarketplaceApi, PushEvent } from './contract'

const BASE = import.meta.env.VITE_API_BASE ?? '/api/v1'

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const isForm = body instanceof FormData
  const res = await fetch(BASE + path, {
    method,
    credentials: 'include',
    headers: { Accept: 'application/json', ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}) },
    body: isForm ? body : body === undefined ? undefined : JSON.stringify(body),
  })
  if (!res.ok) throw new ApiError(res.status, (await res.text().catch(() => '')) || res.statusText)
  return (res.status === 204 ? undefined : await res.json()) as T
}

function qs(params: object): string {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === '' || v === false) continue
    p.set(k, Array.isArray(v) ? v.join(',') : String(v))
  }
  const s = p.toString()
  return s ? `?${s}` : ''
}

export const backend: MarketplaceApi = {
  bootstrap: () => request('GET', '/bootstrap'),

  searchListings: (q) => request('GET', `/listings${qs(q)}`),
  getListing: (id) => request('GET', `/listings/${id}`),
  getSimilar: (id) => request('GET', `/listings/${id}/similar`),
  getMyListings: () => request('GET', '/me/listings'),
  createListing: (input) => request('POST', '/listings', input),
  updateListing: (id, patch) => request('PATCH', `/listings/${id}`, patch),
  deleteListing: (id) => request('DELETE', `/listings/${id}`),
  reportListing: (id, reason, text) => request('POST', `/listings/${id}/reports`, { reason, text }),
  toggleParticipation: (id) => request('POST', `/listings/${id}/participation`),
  uploadImage: async (file) => {
    const form = new FormData()
    // Handyfotos haben oft 5 MB und mehr. Verkleinert sind sie in Sekunden oben, auch im Mobilfunk.
    form.append('file', await downscale(file, 1600), 'foto.jpg')
    return (await request<{ url: string }>('POST', '/images', form)).url
  },
  suggest: (text) => request('POST', '/listings/suggest', { text }),
  countByType: (intent) => request('GET', `/listings/counts${qs({ intent })}`),

  getStoreItems: (q) => request('GET', `/store/items${qs(q)}`),
  getBanners: () => request('GET', '/store/banners'),

  getUsers: (ids) => request('GET', `/users${qs({ ids })}`),
  updateMe: (patch) => request('PATCH', '/me', patch),
  setFollow: (id, on) => request(on ? 'PUT' : 'DELETE', `/me/follows/${id}`),

  setFavorite: (id, on) => request(on ? 'PUT' : 'DELETE', `/me/favorites/${id}`),
  getSavedSearches: () => request('GET', '/me/searches'),
  saveSearch: (label, query) => request('POST', '/me/searches', { label, query }),
  updateSavedSearch: (id, patch) => request('PATCH', `/me/searches/${id}`, patch),
  deleteSavedSearch: (id) => request('DELETE', `/me/searches/${id}`),

  getConversations: () => request('GET', '/conversations'),
  startConversation: (listingId, text, offer) => request('POST', '/conversations', { listingId, text, offer }),
  sendMessage: (id, text) => request('POST', `/conversations/${id}/messages`, { text }),
  respondToOffer: (id, messageId, accept) => request('POST', `/conversations/${id}/messages/${messageId}/offer`, { accept }),
  markRead: (id) => request('POST', `/conversations/${id}/read`),

  getNotifications: () => request('GET', '/me/notifications'),
  markNotificationsRead: () => request('POST', '/me/notifications/read'),

  subscribe(listener) {
    const source = new EventSource(`${BASE}/events`, { withCredentials: true })
    source.onmessage = (e) => listener(JSON.parse(e.data as string) as PushEvent)
    return () => source.close()
  },
}
