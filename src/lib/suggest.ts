/**
 * "Ein Satz genügt": erkennt aus freiem Text Bereich, Angebot/Gesuch, Preis, Strecke und Zeit.
 * Läuft komplett im Browser. Wer später ein Sprachmodell anbinden will, ersetzt nur den
 * Aufruf api.suggest(), die Oberfläche bleibt gleich.
 */
import { categories, categoryLabel } from '@/config/categories'
import { typeDef, WEEKDAYS } from '@/config/listing-types'
import { formatPrice } from '@/lib/format'
import type { Attributes, Intent, ListingTypeId, Price, Suggestion } from '@/types'

const TYPE_PATTERNS: [ListingTypeId, RegExp][] = [
  ['lostfound', /\b(verloren|gefunden|vermisse|liegen gelassen|liegengelassen|fundsache)\b/i],
  ['ride', /(mitfahr|fahrgemeinschaft|pendel|mitnehmen|fahre\b|fährt\b|mitfahrt|plätze? frei im auto)/i],
  ['housing', /(wohnung|zimmer\b|\bwg\b|wg-|stellplatz|garage\b|untermiete|nachmieter|apartment|ferienhaus)/i],
  ['help', /(nachhilfe|babysit|umzugshilfe|beim umzug|helfe\b|hilfe\b|hilft\b|streichen|aufbauen|reparier|gassi|hundesitt|katzensitt|blumen gießen)/i],
  ['meetup', /(wer (kommt|spielt|läuft|hat lust)|mitspieler|lauftreff|laufgruppe|stammtisch|wander|fußball|padel|badminton|volleyball|doppelkopf|kochabend|spieleabend|gemeinsam)/i],
]

const SEARCH_RE = /\b(suche|suchen|sucht|gesucht|brauche|brauchen|benötige|wer hat|wer fährt|wer kann|verloren|vermisse)\b/i
const FREE_RE = /\b(verschenke|verschenken|zu verschenken|gratis|kostenlos|umsonst|geschenkt)\b/i
const ITEM_RE = /\b(verkaufe|verkaufen|verschenke|tausche|zu verkaufen|abzugeben)\b/i

const place = "([A-ZÄÖÜ][\\wäöüßÄÖÜ.-]*(?:\\s(?:[A-ZÄÖÜ][\\wäöüßÄÖÜ.-]*|am|an der|im|bei))*)"
const FROM_RE = new RegExp(`\\b(?:von|ab)\\s${place}`)
const TO_RE = new RegExp(`\\b(?:nach|bis)\\s${place}`)

const DAY_WORDS: Record<string, string> = { montag: 'mo', dienstag: 'di', mittwoch: 'mi', donnerstag: 'do', freitag: 'fr', samstag: 'sa', sonntag: 'so' }

function detectPrice(text: string): Price | null {
  if (FREE_RE.test(text)) return { mode: 'free' }
  if (/\btausche?\b/i.test(text)) return { mode: 'swap' }
  const m = text.match(/(\d{1,5})(?:[.,]\d{1,2})?\s?(?:€|euro|eur)/i)
  if (!m) return null
  return { mode: /\b(vb|verhandel)/i.test(text) ? 'negotiable' : 'fixed', amount: Number(m[1]) }
}

function detectDays(text: string): string[] {
  const lower = text.toLowerCase()
  if (/(mo\s?[-–]\s?fr|täglich|jeden (arbeits|werk)tag|werktags)/.test(lower)) return ['mo', 'di', 'mi', 'do', 'fr']
  return Object.entries(DAY_WORDS).filter(([word]) => lower.includes(word)).map(([, v]) => v)
}

function detectTime(text: string): string | undefined {
  const m = text.match(/\b(\d{1,2})(?:[:.](\d{2}))?\s?uhr\b/i) ?? text.match(/\b(\d{1,2}):(\d{2})\b/)
  if (!m || Number(m[1]) > 23) return undefined
  return `${m[1]!.padStart(2, '0')}:${m[2] ?? '00'}`
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function suggestFromText(input: string): Suggestion {
  const text = input.trim()
  const lower = text.toLowerCase()
  const intent: Intent = SEARCH_RE.test(text) ? 'search' : 'offer'
  const hasRoute = TO_RE.test(text)

  const category = categories.find((c) => c.keywords.some((k) => new RegExp(`(^|[^a-zäöüß])${k}`, 'i').test(lower)))?.id
  let type: ListingTypeId | undefined = TYPE_PATTERNS.find(([, re]) => re.test(text))?.[0]
  if (ITEM_RE.test(text) && type !== 'lostfound') type = 'item'
  if (!type && hasRoute) type = 'ride'
  if (!type && category) type = 'item'
  const confident = Boolean(type)
  const finalType: ListingTypeId = type ?? 'note'
  const def = typeDef(finalType)

  const attributes: Attributes = { ...def.defaults }
  const chips: Suggestion['chips'] = []
  const days = detectDays(text)
  const time = detectTime(text)

  if (finalType === 'ride') {
    const from = text.match(FROM_RE)?.[1]
    const to = text.match(TO_RE)?.[1]
    if (from) attributes.from = from
    if (to) attributes.to = to
    if (days.length) attributes.days = days
    if (from || to) chips.push({ icon: 'geo-alt', label: [from, to].filter(Boolean).join(' → ') })
    if (days.length) chips.push({ icon: 'calendar3', label: days.map((d) => WEEKDAYS.find((w) => w.value === d)?.label).join(', ') })
  }
  if (time && (finalType === 'ride' || finalType === 'meetup')) {
    attributes.time = time
    chips.push({ icon: 'clock', label: `${time} Uhr` })
  }

  const detected = detectPrice(text)
  const price: Price = detected ? { ...detected, unit: def.priceUnit } : { mode: def.priceModes[0]!, unit: def.priceUnit }
  if (detected) chips.push({ icon: detected.mode === 'free' ? 'gift' : 'cash-coin', label: formatPrice(price) })
  if (finalType === 'item' && category) chips.push({ icon: categories.find((c) => c.id === category)!.icon, label: categoryLabel(category) })

  const title = capitalize(
    text
      .replace(/[.!]+$/, '')
      .replace(/^(ich\s)?(verkaufe|verschenke|biete|vermiete|tausche)\s+(ein(e|en|em|er)?\s+|mein(e|en|em|er)?\s+)?/i, '')
      .replace(/[,\s]*(für\s)?\d{1,5}\s?(€|euro|eur)(\s?vb)?/i, '')
      .trim(),
  )

  return {
    intent,
    type: finalType,
    category: finalType === 'item' ? category : undefined,
    title,
    price,
    attributes,
    confident,
    chips: [{ icon: def.icon, label: def.label }, { icon: intent === 'search' ? 'search' : 'megaphone', label: def.intents[intent].badge }, ...chips],
  }
}
