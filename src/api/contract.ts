/**
 * Vertrag zwischen Oberfläche und Backend. Die Oberfläche kennt NUR dieses Interface.
 * mock/ erfüllt es mit Demodaten, http.ts mit echten REST-Aufrufen (docs/openapi.yaml).
 */
import type { AppNotification, Banner, Conversation, Intent, Listing, ListingInput, ListingQuery, Page, SavedSearch, StoreItem, StoreQuery, Suggestion, Tenant, User } from '@/types'

export interface Bootstrap {
  tenant: Tenant
  me: User
  favorites: string[]
  follows: string[]
  unread: number
}

/** Vom Server angestoßen: Gegenüber tippt, oder eine Nachricht ist eingetroffen. */
export interface PushEvent {
  kind: 'typing' | 'message'
  conversation: Conversation
}

export interface MarketplaceApi {
  /** Alles, was vor dem ersten Rendern gebraucht wird. */
  bootstrap(): Promise<Bootstrap>

  searchListings(query: ListingQuery): Promise<Page<Listing>>
  getListing(id: string): Promise<Listing>
  getSimilar(id: string): Promise<Listing[]>
  getMyListings(): Promise<Listing[]>
  createListing(input: ListingInput): Promise<Listing>
  updateListing(id: string, patch: Partial<Listing>): Promise<Listing>
  deleteListing(id: string): Promise<void>
  reportListing(id: string, reason: string, text: string): Promise<void>
  toggleParticipation(id: string): Promise<Listing>
  uploadImage(file: File): Promise<string>
  suggest(text: string): Promise<Suggestion>
  countByType(intent?: Intent): Promise<Record<string, number>>

  /** Inhalte aus dem Online-Shop des Vorteilsportals, passend zu Bereich, Kategorie und Suchwort. */
  getStoreItems(query: StoreQuery): Promise<StoreItem[]>
  getBanners(): Promise<Banner[]>

  /** Mehrere Profile auf einmal. Unbekannte IDs fehlen einfach in der Antwort. */
  getUsers(ids: string[]): Promise<User[]>
  updateMe(patch: Partial<User>): Promise<User>
  setFollow(userId: string, on: boolean): Promise<void>

  setFavorite(listingId: string, on: boolean): Promise<void>
  getSavedSearches(): Promise<SavedSearch[]>
  saveSearch(label: string, query: Record<string, string>): Promise<SavedSearch>
  updateSavedSearch(id: string, patch: Partial<SavedSearch>): Promise<void>
  deleteSavedSearch(id: string): Promise<void>

  getConversations(): Promise<Conversation[]>
  startConversation(listingId: string, text: string, offer?: number): Promise<Conversation>
  sendMessage(conversationId: string, text: string): Promise<Conversation>
  respondToOffer(conversationId: string, messageId: string, accept: boolean): Promise<Conversation>
  markRead(conversationId: string): Promise<void>

  getNotifications(): Promise<AppNotification[]>
  markNotificationsRead(): Promise<void>

  /** Abonniert Server-Ereignisse. Gibt die Abmelde-Funktion zurück. */
  subscribe(listener: (e: PushEvent) => void): () => void
}
