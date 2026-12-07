/**
 * Unterkategorien für "Kaufen & Verschenken". Angelehnt an Kleinanzeigen, aber auf das
 * reduziert, was unter Kolleginnen und Kollegen wirklich vorkommt. Kategorie ist beim
 * Inserieren optional, freie Schlagworte gehen immer.
 * `keywords` speist die automatische Erkennung (lib/suggest.ts).
 */
import type { IconName } from '@/components/base/icons'

export interface Category {
  id: string
  label: string
  icon: IconName
  keywords: string[]
}

export const categories: Category[] = [
  { id: 'home', label: 'Haus & Garten', icon: 'lamp', keywords: ['sofa', 'couch', 'sessel', 'tisch', 'stuhl', 'lampe', 'regal', 'schrank', 'bett', 'pflanze', 'monstera', 'grill', 'teppich', 'küche', 'kaffee', 'espresso', 'mixer', 'schreibtisch', 'karton', 'rasenmäher'] },
  { id: 'tech', label: 'Elektronik', icon: 'laptop', keywords: ['monitor', 'laptop', 'notebook', 'handy', 'iphone', 'tablet', 'kopfhörer', 'kamera', 'fernseher', 'drucker', 'tastatur', 'ladekabel', 'lautsprecher'] },
  { id: 'mobility', label: 'Auto, Rad & Co.', icon: 'bicycle', keywords: ['fahrrad', 'rad', 'e-bike', 'ebike', 'reifen', 'winterreifen', 'felgen', 'roller', 'motorrad', 'dachbox', 'anhänger', 'auto'] },
  { id: 'kids', label: 'Familie & Kind', icon: 'balloon', keywords: ['kinder', 'kind', 'baby', 'laufrad', 'kindersitz', 'kinderwagen', 'spielzeug', 'bausteine', 'lego', 'buggy', 'wickel'] },
  { id: 'fashion', label: 'Mode & Reise', icon: 'handbag', keywords: ['jacke', 'kleid', 'schuhe', 'koffer', 'tasche', 'rucksack', 'hose', 'mantel', 'anzug', 'dirndl'] },
  { id: 'sport', label: 'Sport & Outdoor', icon: 'backpack', keywords: ['zelt', 'ski', 'snowboard', 'schlitten', 'hantel', 'longboard', 'skateboard', 'yoga', 'camping', 'schlafsack', 'helm', 'tennis'] },
  { id: 'media', label: 'Bücher & Musik', icon: 'music-note-beamed', keywords: ['buch', 'bücher', 'gitarre', 'klavier', 'plattenspieler', 'vinyl', 'schallplatte', 'roman', 'noten'] },
  { id: 'games', label: 'Spiele & Hobby', icon: 'controller', keywords: ['spiel', 'konsole', 'playstation', 'switch', 'puzzle', 'brettspiel', 'nähmaschine', 'modellbau'] },
  { id: 'tickets', label: 'Tickets & Gutscheine', icon: 'ticket-perforated', keywords: ['ticket', 'karte', 'karten', 'konzert', 'gutschein', 'dauerkarte'] },
  { id: 'other', label: 'Sonstiges', icon: 'box-seam', keywords: [] },
]

export const categoryLabel = (id?: string) => categories.find((c) => c.id === id)?.label ?? ''
