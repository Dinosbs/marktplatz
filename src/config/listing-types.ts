/**
 * Bereiche des Marktplatzes. DAS ist die zentrale Stellschraube für neue Anzeigenarten.
 *
 * Formular, Detailseite, Karten und Filter lesen alles aus dieser Konfiguration.
 * Ein neuer Bereich (z. B. "Ehrenamt") braucht nur einen weiteren Eintrag plus die ID in
 * types/index.ts, kein neues Formular und keine neue Seite.
 * Pro Mandant lassen sich Bereiche über tenant.listingTypes ein- und ausschalten.
 */
import type { IconName } from '@/components/base/icons'
import type { Attributes, Intent, ListingTypeId, PriceMode, PriceUnit } from '@/types'

export type FieldKind = 'text' | 'number' | 'select' | 'segmented' | 'multi' | 'weekdays' | 'date' | 'time' | 'stepper' | 'toggle'

export interface FieldDef {
  key: string
  label: string
  kind: FieldKind
  required?: boolean
  placeholder?: string
  options?: { value: string; label: string }[]
  min?: number
  max?: number
  suffix?: string
  /** Halbe Breite im Formularraster */
  half?: boolean
  /** Feld nur anzeigen, wenn diese Bedingung zutrifft */
  showIf?: (a: Attributes, intent: Intent) => boolean
}

export interface ListingTypeDef {
  id: ListingTypeId
  label: string
  /** Kurzform für enge Stellen */
  short: string
  icon: IconName
  hint: string
  intents: Record<Intent, { label: string; hint: string; badge: string }>
  priceModes: PriceMode[]
  priceUnit: PriceUnit
  media: 'recommended' | 'optional' | 'none'
  titlePlaceholder: Record<Intent, string>
  descriptionPlaceholder: string
  fields: FieldDef[]
  cta: Record<Intent, string>
  quickReplies: string[]
  defaults?: Attributes
}

const opts = (...labels: string[]) => labels.map((label) => ({ value: label, label }))

export const WEEKDAYS = [
  { value: 'mo', label: 'Mo' },
  { value: 'di', label: 'Di' },
  { value: 'mi', label: 'Mi' },
  { value: 'do', label: 'Do' },
  { value: 'fr', label: 'Fr' },
  { value: 'sa', label: 'Sa' },
  { value: 'so', label: 'So' },
]

export const CONDITIONS = opts('Neu', 'Wie neu', 'Gut', 'Gebraucht', 'Für Bastler')

export const listingTypes: ListingTypeDef[] = [
  {
    id: 'item',
    label: 'Kaufen & Verschenken',
    short: 'Kaufen',
    icon: 'bag',
    hint: 'Möbel, Technik, Kinderkram',
    intents: {
      offer: { label: 'Ich biete', hint: 'verkaufen, verschenken, tauschen', badge: 'Angebot' },
      search: { label: 'Ich suche', hint: 'jemand hat das bestimmt', badge: 'Gesuch' },
    },
    priceModes: ['negotiable', 'fixed', 'free', 'swap'],
    priceUnit: 'total',
    media: 'recommended',
    titlePlaceholder: { offer: 'z. B. Trekkingrad 28 Zoll, Rahmen 54', search: 'z. B. Suche Kindersitz ab 15 kg' },
    descriptionPlaceholder: 'Zustand, Maße, Alter, Grund für den Verkauf. Was würdest du selbst wissen wollen?',
    fields: [
      { key: 'condition', label: 'Zustand', kind: 'select', options: CONDITIONS, half: true, showIf: (_, i) => i === 'offer' },
      { key: 'handover', label: 'Übergabe', kind: 'multi', options: opts('Am Standort', 'Abholung', 'Versand') },
    ],
    cta: { offer: 'Nachricht schreiben', search: 'Ich hab so was' },
    quickReplies: ['Ist das noch da?', 'Kann ich es morgen im Büro abholen?', 'Geht beim Preis noch was?'],
    defaults: { handover: ['Am Standort'] },
  },
  {
    id: 'ride',
    label: 'Mitfahren',
    short: 'Mitfahren',
    icon: 'car-front',
    hint: 'Pendeln, Dienstreise, Wochenende',
    intents: {
      offer: { label: 'Ich fahre', hint: 'und habe Plätze frei', badge: 'Biete Platz' },
      search: { label: 'Ich suche eine Mitfahrt', hint: 'einmalig oder regelmäßig', badge: 'Suche Platz' },
    },
    priceModes: ['none', 'fixed', 'free'],
    priceUnit: 'trip',
    media: 'none',
    titlePlaceholder: { offer: 'Wird aus Start und Ziel gebildet', search: 'Wird aus Start und Ziel gebildet' },
    descriptionPlaceholder: 'Treffpunkt, Flexibilität, Musikgeschmack …',
    fields: [
      { key: 'from', label: 'Start', kind: 'text', required: true, placeholder: 'z. B. Augsburg Hbf', half: true },
      { key: 'to', label: 'Ziel', kind: 'text', required: true, placeholder: 'z. B. Standort München', half: true },
      { key: 'schedule', label: 'Wie oft?', kind: 'segmented', options: [{ value: 'regular', label: 'Regelmäßig' }, { value: 'once', label: 'Einmalig' }] },
      { key: 'days', label: 'Wochentage', kind: 'weekdays', showIf: (a) => a.schedule !== 'once' },
      { key: 'date', label: 'Datum', kind: 'date', half: true, showIf: (a) => a.schedule === 'once' },
      { key: 'time', label: 'Abfahrt', kind: 'time', half: true },
      { key: 'timeBack', label: 'Rückfahrt (optional)', kind: 'time', half: true },
      { key: 'seats', label: 'Freie Plätze', kind: 'stepper', min: 1, max: 7, half: true, showIf: (_, i) => i === 'offer' },
    ],
    cta: { offer: 'Platz anfragen', search: 'Mitnehmen' },
    quickReplies: ['Ist noch ein Platz frei?', 'Wo wäre der Treffpunkt?', 'Ginge auch etwas später?'],
    defaults: { schedule: 'regular', days: ['mo', 'di', 'mi', 'do', 'fr'], seats: 2, time: '07:00' },
  },
  {
    id: 'housing',
    label: 'Wohnen',
    short: 'Wohnen',
    icon: 'house-door',
    hint: 'Wohnung, Zimmer, Stellplatz',
    intents: {
      offer: { label: 'Ich vermiete', hint: 'oder suche Nachfolge', badge: 'Biete' },
      search: { label: 'Ich suche', hint: 'Wohnung, Zimmer, Stellplatz', badge: 'Gesuch' },
    },
    priceModes: ['fixed', 'negotiable', 'none'],
    priceUnit: 'month',
    media: 'recommended',
    titlePlaceholder: { offer: 'z. B. Helles WG-Zimmer nahe Werk Nord', search: 'z. B. 2-Zimmer-Wohnung in Ulm gesucht' },
    descriptionPlaceholder: 'Lage, Nebenkosten, Besonderheiten. Für wen passt es?',
    fields: [
      { key: 'kind', label: 'Was?', kind: 'select', options: opts('WG-Zimmer', 'Wohnung', 'Haus', 'Stellplatz', 'Ferienwohnung'), required: true, half: true },
      { key: 'availableFrom', label: 'Ab wann?', kind: 'date', half: true },
      { key: 'area', label: 'Fläche', kind: 'number', suffix: 'm²', half: true },
      { key: 'rooms', label: 'Zimmer', kind: 'number', half: true, showIf: (a) => a.kind !== 'Stellplatz' && a.kind !== 'WG-Zimmer' },
      { key: 'furnished', label: 'Möbliert', kind: 'toggle', showIf: (a) => a.kind !== 'Stellplatz' },
    ],
    cta: { offer: 'Besichtigung anfragen', search: 'Ich weiß was' },
    quickReplies: ['Ist es noch frei?', 'Wann kann ich es ansehen?', 'Ab wann ist der Einzug möglich?'],
  },
  {
    id: 'help',
    label: 'Helfen',
    short: 'Helfen',
    icon: 'life-preserver',
    hint: 'Nachhilfe, Umzug, Babysitten',
    intents: {
      offer: { label: 'Ich biete Hilfe', hint: 'zeig, was du kannst', badge: 'Biete Hilfe' },
      search: { label: 'Ich brauche Hilfe', hint: 'frag einfach', badge: 'Hilfe gesucht' },
    },
    priceModes: ['fixed', 'negotiable', 'free', 'swap'],
    priceUnit: 'hour',
    media: 'optional',
    titlePlaceholder: { offer: 'z. B. Mathe-Nachhilfe bis Klasse 10', search: 'z. B. Zwei starke Arme für Umzug am Samstag' },
    descriptionPlaceholder: 'Worum geht es, wie lange dauert es, was gibt es dafür?',
    fields: [
      { key: 'field', label: 'Thema', kind: 'select', options: opts('Nachhilfe', 'Kinder', 'Umzug & Handwerk', 'Tiere', 'Technik', 'Garten', 'Anderes'), half: true },
      { key: 'when', label: 'Wann?', kind: 'text', placeholder: 'z. B. Sa, 12.12. ab 9 Uhr', half: true },
    ],
    cta: { offer: 'Hilfe anfragen', search: 'Ich helfe' },
    quickReplies: ['Da kann ich helfen!', 'Wie lange wird es dauern?', 'Wann genau?'],
  },
  {
    id: 'meetup',
    label: 'Gemeinsam',
    short: 'Gemeinsam',
    icon: 'people',
    hint: 'Sport, Stammtisch, Konzert',
    intents: {
      offer: { label: 'Ich lade ein', hint: 'wer kommt mit?', badge: 'Einladung' },
      search: { label: 'Ich suche Leute', hint: 'für ein Hobby oder Team', badge: 'Leute gesucht' },
    },
    priceModes: ['none', 'fixed', 'free'],
    priceUnit: 'total',
    media: 'optional',
    titlePlaceholder: { offer: 'z. B. Feierabend-Lauf am Lech', search: 'z. B. Vierte Person für Doppelkopf' },
    descriptionPlaceholder: 'Was habt ihr vor, wer darf mit, was muss man mitbringen?',
    fields: [
      { key: 'date', label: 'Datum', kind: 'date', half: true },
      { key: 'time', label: 'Uhrzeit', kind: 'time', half: true },
      { key: 'place', label: 'Treffpunkt', kind: 'text', placeholder: 'z. B. Haupteingang', half: true },
      { key: 'maxPeople', label: 'Plätze', kind: 'stepper', min: 2, max: 40, half: true },
    ],
    cta: { offer: 'Ich bin dabei', search: 'Ich bin dabei' },
    quickReplies: ['Ich bin dabei!', 'Kann ich jemanden mitbringen?', 'Was soll ich mitbringen?'],
    defaults: { maxPeople: 8 },
  },
  {
    id: 'lostfound',
    label: 'Fundbüro',
    short: 'Fundbüro',
    icon: 'key',
    hint: 'verloren oder gefunden',
    intents: {
      offer: { label: 'Ich habe etwas gefunden', hint: 'wem gehört das?', badge: 'Gefunden' },
      search: { label: 'Ich habe etwas verloren', hint: 'wer hat es gesehen?', badge: 'Verloren' },
    },
    priceModes: ['none'],
    priceUnit: 'total',
    media: 'optional',
    titlePlaceholder: { offer: 'z. B. Schlüsselbund mit blauem Anhänger', search: 'z. B. Graue Mütze in der Kantine vergessen' },
    descriptionPlaceholder: 'Beschreibe es, aber behalte ein Merkmal für dich, damit sich nur die richtige Person meldet.',
    fields: [
      { key: 'place', label: 'Wo?', kind: 'text', placeholder: 'z. B. Kantine, Ebene 0', half: true },
      { key: 'date', label: 'Wann?', kind: 'date', half: true },
    ],
    cta: { offer: 'Das ist meins', search: 'Ich hab’s gefunden' },
    quickReplies: ['Das könnte meins sein!', 'Wo kann ich es abholen?', 'Ich habe es gesehen.'],
  },
  {
    id: 'note',
    label: 'Aushang',
    short: 'Aushang',
    icon: 'pin-angle',
    hint: 'alles, was sonst nirgends passt',
    intents: {
      offer: { label: 'Ich biete', hint: 'teile etwas', badge: 'Aushang' },
      search: { label: 'Ich suche', hint: 'frag in die Runde', badge: 'Frage' },
    },
    priceModes: ['none', 'free', 'fixed', 'negotiable', 'swap'],
    priceUnit: 'total',
    media: 'optional',
    titlePlaceholder: { offer: 'Was möchtest du loswerden?', search: 'Was möchtest du wissen oder finden?' },
    descriptionPlaceholder: 'Schreib einfach drauflos.',
    fields: [],
    cta: { offer: 'Nachricht schreiben', search: 'Antworten' },
    quickReplies: ['Spannend, erzähl mehr!', 'Da bin ich dabei.', 'Ich kenne da jemanden.'],
  },
]

const byId = new Map(listingTypes.map((t) => [t.id, t]))

export function typeDef(id: ListingTypeId): ListingTypeDef {
  const def = byId.get(id)
  if (!def) throw new Error(`Unbekannter Bereich: ${id}`)
  return def
}

/** Sichtbare Felder für den aktuellen Formularstand. */
export function visibleFields(id: ListingTypeId, attributes: Attributes, intent: Intent): FieldDef[] {
  return typeDef(id).fields.filter((f) => !f.showIf || f.showIf(attributes, intent))
}

/** Attribut lesbar ausgeben, z. B. für die Detailtabelle. */
export function formatAttribute(field: FieldDef, value: Attributes[string]): string {
  if (value === undefined || value === '' || (Array.isArray(value) && !value.length)) return ''
  if (field.kind === 'toggle') return value ? 'Ja' : 'Nein'
  if (field.kind === 'weekdays' && Array.isArray(value)) return value.map((v) => WEEKDAYS.find((w) => w.value === v)?.label ?? v).join(', ')
  if (field.kind === 'date') return new Date(String(value)).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long' })
  if (field.kind === 'time') return `${value} Uhr`
  if (field.kind === 'segmented') return field.options?.find((o) => o.value === value)?.label ?? String(value)
  if (Array.isArray(value)) return value.join(', ')
  return field.suffix ? `${value} ${field.suffix}` : String(value)
}
