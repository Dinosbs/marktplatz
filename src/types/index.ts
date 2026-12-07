/**
 * Datenmodell des Marktplatzes.
 * Diese Typen sind der Vertrag zwischen Frontend und Backend (siehe docs/openapi.yaml).
 */
import type { IconName } from '@/components/base/icons'

export type Intent = 'offer' | 'search'
export type ListingTypeId = 'item' | 'ride' | 'housing' | 'help' | 'meetup' | 'lostfound' | 'note'
export type PriceMode = 'fixed' | 'negotiable' | 'free' | 'swap' | 'none'
export type PriceUnit = 'total' | 'hour' | 'month' | 'trip'
export type ListingStatus = 'draft' | 'active' | 'reserved' | 'paused' | 'closed'

export interface Price {
  mode: PriceMode
  /** Euro, ganze Zahl. Nur bei fixed und negotiable gesetzt. */
  amount?: number
  unit?: PriceUnit
}

/** Bereichsspezifische Angaben. Welche Schlüssel erlaubt sind, regelt config/listing-types.ts. */
export type AttributeValue = string | number | boolean | string[] | undefined
export type Attributes = Record<string, AttributeValue>

export interface Listing {
  id: string
  type: ListingTypeId
  intent: Intent
  title: string
  description: string
  /** Nur im Bereich "item" relevant, darf leer bleiben. */
  category?: string
  /** Freie Schlagworte der Person, die inseriert. */
  tags: string[]
  price: Price
  /** URLs. In der Demo auch "demo:<name>" oder data:-URLs. */
  images: string[]
  attributes: Attributes
  locationId: string
  ownerId: string
  status: ListingStatus
  createdAt: string
  expiresAt: string
  views: number
  favoriteCount: number
  messageCount: number
  /** Nur "meetup": wer schon zugesagt hat. */
  participantIds?: string[]
}

export type ListingInput = Pick<
  Listing,
  'type' | 'intent' | 'title' | 'description' | 'category' | 'tags' | 'price' | 'images' | 'attributes' | 'locationId' | 'status'
>

export interface User {
  id: string
  firstName: string
  lastName: string
  department: string
  locationId: string
  memberSince: string
  /** z. B. "antwortet meist innerhalb einer Stunde" */
  responseHint?: string
  about?: string
  phone?: string
  email?: string
  /** Nur für die eigene Person: Benachrichtigungen per E-Mail. */
  preferences?: { mailMessages: boolean; mailSearches: boolean; mailDigest: boolean }
}

export interface CompanyLocation {
  id: string
  name: string
  area: string
}

export interface Tenant {
  id: string
  company: string
  portalName: string
  logo: { src: string; alt: string; height: number }
  brand: {
    primary: string
    accent: string
    /** tinted = Flächen im Farbton der Hauptfarbe (Standard). neutral = graue Flächen, für Marken mit Rot oder viel Grau. */
    tone?: 'tinted' | 'neutral'
    /** true = CI-Farbe exakt verwenden, auch wenn der Kontrast unter WCAG AA liegt. */
    strictColors?: boolean
  }
  shape: 'sharp' | 'soft' | 'round'
  header: 'light' | 'brand'
  copy: { heroTitle: string; heroText: string }
  locations: CompanyLocation[]
  listingTypes: ListingTypeId[]
  /** store = Deals und Produkte aus dem Online-Shop, banners = Werbebanner links und rechts */
  features: { priceOffers: boolean; rideBoard: boolean; follow: boolean; store: boolean; banners: boolean }
  links: { portal?: string; imprint?: string; privacy?: string; terms?: string; accessibility?: string }
}

export interface ListingQuery {
  q?: string
  types?: ListingTypeId[]
  intent?: Intent
  category?: string
  priceMin?: number
  priceMax?: number
  freeOnly?: boolean
  withImage?: boolean
  locationIds?: string[]
  condition?: string[]
  /** Nur "ride": Kürzel der Wochentage (mo..so) */
  days?: string[]
  ownerId?: string
  ids?: string[]
  sort?: 'new' | 'priceAsc' | 'priceDesc' | 'popular'
  page?: number
  pageSize?: number
}

export interface Page<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

/** Deal oder Produkt aus dem Online-Shop ("Vorteilswelt"). Kommt vom Shop, nicht vom Kollegium. */
export interface StoreItem {
  id: string
  kind: 'deal' | 'product'
  brand: string
  title: string
  image: string
  /** Logo des Partners, nur bei Deals */
  logo?: string
  /** Text im Fähnchen, z. B. "20 %" */
  badge?: string
  /** Kleiner Zusatz davor, Wort für Wort übereinander wie im Shop: "bis zu" */
  badgePrefix?: string
  /** Euro, mit Cent */
  price?: number
  oldPrice?: number
  /** true = "ab" vor dem Preis */
  priceFrom?: boolean
  /** Ziel im Online-Shop */
  url: string
}

export interface StoreQuery {
  kind?: StoreItem['kind']
  type?: ListingTypeId
  category?: string
  q?: string
  limit?: number
}

/** Werbebanner neben dem Inhalt. Bild im Format 160 × 600, besser doppelt so groß. */
export interface Banner {
  id: string
  side: 'left' | 'right'
  image: string
  /** Querformat auf kleinen Schirmen: Bildausschnitt als CSS object-position, dazu Hintergrundfarbe und Text */
  focus?: string
  background?: string
  title: string
  text: string
  cta: string
  url: string
}

export interface Message {
  id: string
  senderId: string
  text: string
  sentAt: string
  offer?: { amount: number; state: 'open' | 'accepted' | 'declined' }
}

export interface Conversation {
  id: string
  listingId: string
  partnerId: string
  messages: Message[]
  unread: number
}

export interface SavedSearch {
  id: string
  label: string
  query: Record<string, string>
  notify: boolean
  createdAt: string
  newHits: number
}

export interface AppNotification {
  id: string
  icon: IconName
  text: string
  link: string
  at: string
  read: boolean
}

export interface Suggestion {
  intent: Intent
  type: ListingTypeId
  category?: string
  title: string
  price: Price
  attributes: Attributes
  /** true, sobald ein Bereich sicher erkannt wurde (nicht nur der Rückfall "note"). */
  confident: boolean
  /** Lesbare Häppchen für die Vorschau-Chips im Composer. */
  chips: { icon: IconName; label: string }[]
}
