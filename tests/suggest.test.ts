import { describe, expect, it } from 'vitest'
import { suggestFromText } from '@/lib/suggest'

describe('„Ein Satz genügt“', () => {
  it.each([
    ['Suche Mitfahrgelegenheit von Augsburg nach Ulm', 'ride', 'search'],
    ['Ich fahre jeden Montag von Friedberg nach München', 'ride', 'offer'],
    ['Verkaufe Kinderfahrrad für 60 € VB', 'item', 'offer'],
    ['Verschenke Umzugskartons', 'item', 'offer'],
    ['Suche 2-Zimmer-Wohnung in Augsburg', 'housing', 'search'],
    ['Biete Nachhilfe in Englisch', 'help', 'offer'],
    ['Wer spielt Donnerstag um 18 Uhr Badminton?', 'meetup', 'offer'],
    ['Schlüsselbund in der Kantine gefunden', 'lostfound', 'offer'],
    ['Graue Mütze verloren', 'lostfound', 'search'],
    ['Danke an alle, die gestern geholfen haben', 'note', 'offer'],
  ])('%s', (text, type, intent) => {
    const s = suggestFromText(text)
    expect(s.type).toBe(type)
    expect(s.intent).toBe(intent)
  })

  it('liest Strecke, Tag und Uhrzeit', () => {
    const { attributes: a } = suggestFromText('Suche Mitfahrgelegenheit von Augsburg nach Ulm, Freitag 15 Uhr')
    expect(a).toMatchObject({ from: 'Augsburg', to: 'Ulm', days: ['fr'], time: '15:00' })
  })

  it('liest Preise', () => {
    expect(suggestFromText('Verkaufe Sofa für 120 € VB').price).toMatchObject({ mode: 'negotiable', amount: 120 })
    expect(suggestFromText('Verkaufe Sofa, 80 Euro').price).toMatchObject({ mode: 'fixed', amount: 80 })
    expect(suggestFromText('Sofa zu verschenken').price.mode).toBe('free')
  })

  it('räumt den Titel auf', () => {
    expect(suggestFromText('Verkaufe mein Kinderfahrrad für 60 € VB').title).toBe('Kinderfahrrad')
  })
})
