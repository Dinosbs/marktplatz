import type { Listing, Price, User } from '@/types'

const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const UNIT: Record<string, string> = { hour: ' / Std.', month: ' / Monat', trip: ' / Fahrt', total: '' }

export const formatEuro = (n: number) => euro.format(n)

export function formatPrice(p: Price): string {
  switch (p.mode) {
    case 'free':
      return p.unit === 'trip' || p.unit === 'hour' ? 'Kostenlos' : 'Zu verschenken'
    case 'swap':
      return 'Tausch'
    case 'none':
      return ''
    default:
      if (p.amount === undefined) return p.mode === 'negotiable' ? 'VB' : ''
      return euro.format(p.amount) + UNIT[p.unit ?? 'total'] + (p.mode === 'negotiable' ? ' VB' : '')
  }
}

const rtf = new Intl.RelativeTimeFormat('de', { numeric: 'auto', style: 'short' })

export function timeAgo(iso: string): string {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (min < 1) return 'gerade eben'
  if (min < 60) return rtf.format(-min, 'minute')
  const h = Math.round(min / 60)
  if (h < 24) return rtf.format(-h, 'hour')
  const d = Math.round(h / 24)
  if (d < 14) return rtf.format(-d, 'day')
  return new Date(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' })
}

export const clock = (iso: string) => new Date(iso).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })

export function dayLabel(iso: string): string {
  const d = new Date(iso)
  const diff = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 86400000)
  if (diff === 0) return 'Heute'
  if (diff === 1) return 'Gestern'
  return d.toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long' })
}

export const longDate = (iso: string) => new Date(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })

export const fullName = (u: User) => `${u.firstName} ${u.lastName}`
export const shortName = (u: User) => `${u.firstName} ${u.lastName.charAt(0)}.`
export const initials = (u: User) => u.firstName.charAt(0) + u.lastName.charAt(0)

export function greeting(d = new Date()): string {
  const h = d.getHours()
  return h < 11 ? 'Guten Morgen' : h < 17 ? 'Hallo' : 'Guten Abend'
}

/** Titel einer Mitfahrt entsteht aus Start und Ziel, damit niemand ihn doppelt tippen muss. */
export function listingTitle(l: Pick<Listing, 'type' | 'title' | 'attributes'>): string {
  if (l.type === 'ride' && l.attributes.from && l.attributes.to) return `${l.attributes.from} → ${l.attributes.to}`
  return l.title
}

export const plural = (n: number, one: string, many: string) => `${n.toLocaleString('de-DE')} ${n === 1 ? one : many}`
