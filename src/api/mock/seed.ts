/** Demodaten. Alle Personen sind erfunden. Zeitangaben sind relativ, damit die Demo nie alt wirkt. */
import type { AppNotification, Attributes, Conversation, Intent, Listing, ListingStatus, ListingTypeId, Price, SavedSearch, User } from '@/types'

const ago = (hours: number) => new Date(Date.now() - hours * 3600_000).toISOString()
const inDays = (d: number) => new Date(Date.now() + d * 86400_000).toISOString().slice(0, 10)
const imgs = (name: string, n = 3) => Array.from({ length: n }, (_, i) => `demo:${name}-${i + 1}`)

export const ME = 'u-me'

export const users: User[] = [
  { id: ME, firstName: 'Alex', lastName: 'Sommer', department: 'Marketing', locationId: 'l1', memberSince: '2023-03-01', email: 'alex.sommer@beispiel.de', phone: '', about: 'Meist im 3. Stock zu finden. Übergabe gern in der Mittagspause.', responseHint: 'antwortet meist am selben Tag' },
  { id: 'u1', firstName: 'Miriam', lastName: 'Kaya', department: 'Personal', locationId: 'l1', memberSince: '2019-05-12', about: 'Räumt gerade die Wohnung aus.', responseHint: 'antwortet meist innerhalb einer Stunde' },
  { id: 'u2', firstName: 'Jonas', lastName: 'Huber', department: 'IT-Service', locationId: 'l2', memberSince: '2021-09-01', responseHint: 'antwortet meist am selben Tag' },
  { id: 'u3', firstName: 'Beate', lastName: 'Lindner', department: 'Buchhaltung', locationId: 'l1', memberSince: '2014-02-17', responseHint: 'antwortet meist am selben Tag' },
  { id: 'u4', firstName: 'Tarek', lastName: 'Aziz', department: 'Logistik', locationId: 'l3', memberSince: '2020-11-03', responseHint: 'antwortet meist innerhalb einer Stunde' },
  { id: 'u5', firstName: 'Sophie', lastName: 'Brandt', department: 'Vertrieb', locationId: 'l2', memberSince: '2022-06-20', responseHint: 'antwortet meist am nächsten Tag' },
  { id: 'u6', firstName: 'Paul', lastName: 'Nowak', department: 'Produktion', locationId: 'l3', memberSince: '2017-08-01', responseHint: 'antwortet meist am selben Tag' },
  { id: 'u7', firstName: 'Elif', lastName: 'Demir', department: 'Produktdesign', locationId: 'l1', memberSince: '2024-01-15', responseHint: 'antwortet meist innerhalb einer Stunde' },
  { id: 'u8', firstName: 'Georg', lastName: 'Wimmer', department: 'Haustechnik', locationId: 'l1', memberSince: '2009-04-01', responseHint: 'am besten anrufen' },
  { id: 'u9', firstName: 'Lena', lastName: 'Fuchs', department: 'Ausbildung', locationId: 'l2', memberSince: '2026-09-01', responseHint: 'antwortet meist innerhalb einer Stunde' },
]

interface Seed {
  t: ListingTypeId
  i?: Intent
  title: string
  d: string
  c?: string
  tags?: string[]
  p: Price
  img?: string[]
  a?: Attributes
  o: string
  l?: string
  h: number
  s?: ListingStatus
  v?: number
  f?: number
  m?: number
  part?: string[]
}

const vb = (amount: number): Price => ({ mode: 'negotiable', amount, unit: 'total' })
const fix = (amount: number, unit: Price['unit'] = 'total'): Price => ({ mode: 'fixed', amount, unit })
const free: Price = { mode: 'free', unit: 'total' }
const none: Price = { mode: 'none' }
const site = { handover: ['Am Standort'] }

const seeds: Seed[] = [
  { t: 'item', title: 'Trekkingrad 28 Zoll, frisch gewartet', d: 'Rahmenhöhe 54 cm, 24 Gänge, neue Bremsbeläge und Kette. Fährt sich wunderbar, ich bin nur aufs E-Bike umgestiegen.\n\nGepäckträger und Licht sind dran. Probefahrt jederzeit auf dem Firmenparkplatz möglich.', c: 'mobility', tags: ['Fahrrad', '54 cm'], p: vb(240), img: imgs('bike'), a: { condition: 'Gut', handover: ['Am Standort', 'Abholung'] }, o: 'u2', h: 1, v: 48, f: 6, m: 2 },
  { t: 'ride', title: 'Mitfahrt', d: 'Ich fahre jeden Morgen über die A8. Treffpunkt ist der Park-and-Ride an der Auffahrt Augsburg-West. Kaffee im Auto erlaubt, Krümel nicht.', p: fix(4, 'trip'), a: { from: 'Augsburg', to: 'München', schedule: 'regular', days: ['mo', 'di', 'mi', 'do'], time: '06:40', timeBack: '16:15', seats: 2 }, o: 'u5', l: 'l2', h: 2, v: 31, f: 4, m: 3 },
  { t: 'help', i: 'search', title: 'Wer hilft mir am Samstag, ein Klavier in den 2. Stock zu tragen?', d: 'Es ist ein kleines Klavier, versprochen. Wir sind schon zu dritt, brauchen aber noch zwei kräftige Menschen. Danach gibt es Pizza und ewige Dankbarkeit.', tags: ['Umzug', 'Samstag'], p: { mode: 'swap', unit: 'hour' }, a: { field: 'Umzug & Handwerk', when: 'Samstag ab 10 Uhr' }, o: 'u7', h: 3, v: 57, f: 2, m: 4 },
  { t: 'item', title: 'Monstera sucht neues Fensterbrett', d: 'Sie ist mir über den Kopf gewachsen, wörtlich. Etwa 1,20 m hoch, gesund, mag es hell. Topf gehört dazu.', c: 'home', tags: ['Pflanze'], p: free, img: imgs('plant'), a: { condition: 'Gut', ...site }, o: 'u1', h: 4, v: 92, f: 14, m: 5 },
  { t: 'item', title: 'Espressomaschine mit Siebträger', d: 'Drei Jahre alt, regelmäßig entkalkt, kommt mit Tamper und zwei Tassen. Wir haben jetzt einen Vollautomaten und vermissen sie schon.', c: 'home', tags: ['Kaffee'], p: vb(180), img: imgs('espresso'), a: { condition: 'Gut', ...site }, o: 'u3', h: 6, v: 74, f: 11, m: 3 },
  { t: 'meetup', title: 'Feierabend-Lauf am Lech', d: 'Lockere 7 km, niemand wird abgehängt. Wir treffen uns am Haupteingang, Umkleiden und Duschen sind im Erdgeschoss.', tags: ['Laufen'], p: none, a: { date: inDays(3), time: '17:30', place: 'Haupteingang', maxPeople: 12 }, o: 'u7', h: 7, v: 63, f: 8, m: 1, part: ['u7', 'u1', 'u9', 'u2', 'u4'] },
  { t: 'item', title: 'Rodelschlitten mit Kissen, zwei Kinder passen drauf', d: 'Pünktlich zum ersten Schnee. Davos-Bauweise, Kufen frisch gewachst.', c: 'sport', tags: ['Winter', 'Kinder'], p: fix(35), img: imgs('sled'), a: { condition: 'Gut', ...site }, o: 'u6', l: 'l3', h: 8, v: 39, f: 9, m: 2 },
  { t: 'housing', title: 'WG-Zimmer, 18 m², zehn Minuten zum Werk', d: 'Wir sind zu zweit (beide aus der Firma) und suchen die dritte Person. Große Wohnküche, Balkon nach Süden, Waschmaschine vorhanden. Frei ab Januar.', tags: ['WG', 'möbliert'], p: fix(460, 'month'), img: ['demo:room-1', 'demo:room-3', 'demo:chair-1'], a: { kind: 'WG-Zimmer', availableFrom: inDays(26), area: 18, furnished: true }, o: 'u9', l: 'l2', h: 10, v: 110, f: 12, m: 6 },
  { t: 'note', i: 'search', title: 'Kennt jemand einen guten Zahnarzt in der Nähe vom Büro?', d: 'Am liebsten jemand, der auch vor 8 Uhr Termine hat. Danke euch!', tags: ['Empfehlung'], p: none, o: 'u4', l: 'l3', h: 11, v: 44, f: 1, m: 3 },
  { t: 'item', title: '2-Sitzer-Sofa in Terrakotta', d: 'Zwei Jahre alt, Nichtraucherhaushalt, ohne Haustiere. Maße 190 × 90 cm. Bezug ist abnehmbar und frisch gereinigt.', c: 'home', tags: ['Möbel'], p: vb(320), img: imgs('sofa'), a: { condition: 'Wie neu', handover: ['Abholung'] }, o: 'u1', h: 13, v: 128, f: 17, m: 4 },
  { t: 'lostfound', title: 'Schlüsselbund mit blauem Anhänger', d: 'Lag heute Morgen am Kaffeeautomaten in Ebene 2. Liegt jetzt bei mir in der Haustechnik.', p: none, img: imgs('keys', 2), a: { place: 'Kaffeeautomat, Ebene 2', date: inDays(0) }, o: 'u8', h: 5, v: 81, f: 0, m: 1 },
  { t: 'ride', i: 'search', title: 'Mitfahrt', d: 'Ich habe Freitag bis 15 Uhr Schulung und möchte danach nach Ulm. Beteilige mich gern am Sprit.', p: fix(8, 'trip'), a: { from: 'Augsburg', to: 'Ulm', schedule: 'once', date: inDays(4), time: '15:15' }, o: 'u9', h: 9, v: 22, f: 1, m: 1 },
  { t: 'item', title: '27-Zoll-Monitor mit USB-C', d: '4K, höhenverstellbar, lädt den Laptop gleich mit. Kein Pixelfehler. Originalkarton vorhanden.', c: 'tech', tags: ['Homeoffice'], p: fix(165), img: imgs('monitor'), a: { condition: 'Wie neu', ...site }, o: 'u2', l: 'l2', h: 16, v: 97, f: 13, m: 6, s: 'reserved' },
  { t: 'help', title: 'Mathe-Nachhilfe bis Klasse 10', d: 'Ich erkläre gern und geduldig, auch kurz vor der Schulaufgabe. Online oder nach Feierabend im Besprechungsraum.', tags: ['Schule'], p: fix(15, 'hour'), a: { field: 'Nachhilfe', when: 'Di und Do ab 17 Uhr' }, o: 'u9', l: 'l2', h: 20, v: 36, f: 5, m: 2 },
  { t: 'item', title: 'Plattenspieler mit Holzgehäuse', d: 'Riemenantrieb, neue Nadel. Eine Platte gibt es als Starthilfe dazu.', c: 'media', tags: ['Vinyl'], p: vb(110), img: imgs('record'), a: { condition: 'Gut', ...site }, o: 'u7', h: 22, v: 58, f: 10, m: 1 },
  { t: 'ride', title: 'Mitfahrt', d: 'Frühschicht. Ich fahre pünktlich los und komme pünktlich an.', p: fix(3, 'trip'), a: { from: 'Friedberg', to: 'Werk Gersthofen', schedule: 'regular', days: ['mo', 'di', 'mi', 'do', 'fr'], time: '05:20', timeBack: '14:10', seats: 3 }, o: 'u6', l: 'l3', h: 25, v: 29, f: 3, m: 1 },
  { t: 'item', title: 'Umzugskartons, 20 Stück', d: 'Einmal benutzt, flach zusammengelegt. Klebeband ist auch noch da.', c: 'home', p: free, img: imgs('boxes'), a: { condition: 'Gebraucht', ...site }, o: 'u4', l: 'l3', h: 27, v: 66, f: 7, m: 3 },
  { t: 'item', title: 'Laufrad aus Holz', d: 'Hat zwei Kinder glücklich gemacht und ist bereit für das dritte. Sattel in drei Höhen.', c: 'kids', p: fix(25), img: imgs('laufrad'), a: { condition: 'Gebraucht', ...site }, o: 'u3', h: 30, v: 52, f: 6, m: 1 },
  { t: 'item', i: 'search', title: 'Suche Dachbox für eine Woche Skiurlaub', d: 'Vom 2. bis 9. Januar, passend für einen Kombi. Zahle gern eine kleine Leihgebühr oder bringe Bergkäse mit.', c: 'mobility', tags: ['leihen'], p: vb(40), o: 'u5', l: 'l2', h: 18, v: 41, f: 1, m: 2 },
  { t: 'item', title: 'Over-Ear-Kopfhörer, Leder', d: 'Wenig benutzt, weil das Großraumbüro jetzt ruhiger ist. Inklusive Kabel und Etui.', c: 'tech', p: fix(70), img: imgs('headphones'), a: { condition: 'Wie neu', handover: ['Am Standort', 'Versand'] }, o: 'u7', h: 34, v: 61, f: 9, m: 2 },
  { t: 'meetup', i: 'search', title: 'Vierte Person für Doppelkopf gesucht', d: 'Jeden zweiten Mittwoch nach Feierabend in der Cafeteria. Regeln erklären wir gern.', tags: ['Karten'], p: none, a: { date: inDays(9), time: '18:00', place: 'Cafeteria', maxPeople: 4 }, o: 'u3', h: 36, v: 33, f: 2, m: 0, part: ['u3', 'u8', 'u6'] },
  { t: 'item', title: 'Sessel im dänischen Stil', d: 'Nussbaumgestell, Polster in Waldgrün. Ein kleiner Kratzer an der linken Lehne.', c: 'home', tags: ['Möbel'], p: vb(140), img: imgs('chair'), a: { condition: 'Gut', handover: ['Abholung'] }, o: 'u5', l: 'l2', h: 40, v: 88, f: 15, m: 2 },
  { t: 'item', title: 'Winterreifen auf Alufelgen, 205/55 R16', d: 'Zwei Winter gefahren, 6 mm Profil, DOT 2423. Passt auf Golf und Octavia.', c: 'mobility', tags: ['Reifen'], p: vb(280), img: imgs('tyres'), a: { condition: 'Gut', handover: ['Am Standort', 'Abholung'] }, o: 'u4', l: 'l3', h: 44, v: 71, f: 5, m: 2 },
  { t: 'housing', title: 'Tiefgaragenplatz am Hauptbahnhof', d: 'Gut für alle, die mit dem Zug pendeln. Breiter Platz, auch für größere Autos.', p: fix(85, 'month'), a: { kind: 'Stellplatz', availableFrom: inDays(24) }, o: 'u1', h: 47, v: 40, f: 3, m: 1 },
  { t: 'item', title: 'Zwei-Personen-Zelt mit Laterne', d: 'Dreimal aufgebaut, immer trocken geblieben.', c: 'sport', tags: ['Camping'], p: fix(60), img: imgs('tent'), a: { condition: 'Wie neu', ...site }, o: 'u2', l: 'l2', h: 52, v: 45, f: 6, m: 0 },
  { t: 'item', title: 'Akustikgitarre mit Ständer', d: 'Für Einsteiger ideal. Saiten sind neu, der Ehrgeiz leider aufgebraucht.', c: 'media', p: fix(90), img: imgs('guitar'), a: { condition: 'Gut', ...site }, o: 'u9', l: 'l2', h: 56, v: 49, f: 7, m: 1 },
  { t: 'help', i: 'search', title: 'Wer füttert über Weihnachten unsere Katze?', d: 'Vom 23. bis 28. Dezember, einmal am Tag. Sie heißt Bohne und ist unkompliziert. Wir wohnen in der Innenstadt.', tags: ['Tiere'], p: fix(10), a: { field: 'Tiere', when: '23. bis 28. Dezember' }, o: 'u3', h: 12, v: 54, f: 3, m: 2 },
  { t: 'item', title: 'Analogkamera mit 50-mm-Objektiv', d: 'Voll funktionsfähig, Lederriemen inklusive. Ein Film liegt bei.', c: 'tech', p: vb(130), img: imgs('camera'), a: { condition: 'Gut', ...site }, o: 'u7', h: 62, v: 67, f: 12, m: 3 },
  { t: 'item', title: 'Bausteine, rund 4 kg', d: 'Gewaschen und sortiert (naja, fast).', c: 'kids', p: fix(30), img: imgs('blocks'), a: { condition: 'Gebraucht', ...site }, o: 'u1', h: 70, v: 38, f: 4, m: 1 },
  { t: 'item', title: 'Romane und Krimis, kleiner Stapel', d: 'Sechs Bücher, alle gelesen und gemocht. Wer sie nimmt, darf mir eins zurückempfehlen.', c: 'media', p: free, img: imgs('books'), a: { condition: 'Gut', ...site }, o: 'u3', h: 15, v: 35, f: 5, m: 1 },
  { t: 'item', title: 'Koffer, Handgepäckmaß', d: 'Hartschale mit vier Rollen. Ich verleihe ihn auch für ein Wochenende.', c: 'fashion', p: fix(40), img: imgs('suitcase'), a: { condition: 'Gut', ...site }, o: 'u5', l: 'l2', h: 80, v: 42, f: 3, m: 0 },
  { t: 'item', title: 'Höhenverstellbarer Schreibtisch, 150 cm', d: 'Elektrisch, leiser Motor, Platte in Esche.', c: 'home', tags: ['Homeoffice'], p: vb(260), img: imgs('desk'), a: { condition: 'Wie neu', handover: ['Abholung'] }, o: 'u2', l: 'l2', h: 90, v: 101, f: 16, m: 4 },
  { t: 'item', title: 'Longboard mit Helm', d: 'Kaum gefahren. Mutprobe verloren.', c: 'sport', p: fix(55), img: imgs('longboard'), a: { condition: 'Wie neu', ...site }, o: 'u9', l: 'l2', h: 96, v: 30, f: 4, m: 0 },
  { t: 'item', title: 'Bogenlampe in Messing', d: 'Macht jedes Wohnzimmer schöner. 1,80 m hoch, LED-Birne inklusive.', c: 'home', p: vb(75), img: imgs('lamp'), a: { condition: 'Gut', handover: ['Abholung'] }, o: 'u1', h: 100, v: 59, f: 8, m: 1 },
  { t: 'ride', title: 'Mitfahrt', d: 'Dienstreise zur Messe. Ich fahre Dienstag hin und Donnerstag zurück.', p: { mode: 'free', unit: 'trip' }, a: { from: 'Augsburg', to: 'Messe Stuttgart', schedule: 'once', date: inDays(8), time: '08:00', timeBack: '17:00', seats: 3 }, o: 'u5', h: 33, v: 27, f: 2, m: 1 },
  { t: 'ride', title: 'Mitfahrt', d: 'Ruhige Fahrt mit Podcast. Abfahrt am Bahnhof Landsberg.', p: fix(4, 'trip'), a: { from: 'Landsberg', to: 'Augsburg Zentrale', schedule: 'regular', days: ['mo', 'mi', 'fr'], time: '07:10', timeBack: '16:45', seats: 1 }, o: 'u3', h: 49, v: 18, f: 1, m: 0 },
  { t: 'note', title: 'Plätzchenteller in der Küche, Ebene 3', d: 'Zu viel gebacken. Vanillekipferl und Spitzbuben, solange der Vorrat reicht.', tags: ['Essen', 'heute'], p: free, o: 'u1', h: 2.5, v: 133, f: 21, m: 2 },
  { t: 'meetup', title: 'Spieleabend mit Punsch', d: 'Wir bringen Brettspiele mit, du bringst gute Laune.', tags: ['Spiele'], p: none, a: { date: inDays(10), time: '17:00', place: 'Pausenraum München', maxPeople: 16 }, o: 'u2', l: 'l2', h: 28, v: 70, f: 9, m: 0, part: ['u2', 'u5', 'u9', 'u4', 'u6', 'u1', 'u7'] },
  { t: 'item', title: 'Hanteln, Kettlebell und Matte', d: 'Komplettes Set, 2 × 8 kg und 12 kg.', c: 'sport', p: fix(50), img: imgs('dumbbells'), a: { condition: 'Gut', ...site }, o: 'u6', l: 'l3', h: 120, v: 47, f: 5, m: 1 },

  // Eigene Anzeigen von Alex
  { t: 'item', title: 'Küchenmaschine in Kirschrot', d: 'Läuft einwandfrei, war ein Doppelgeschenk. Inklusive Rührschüssel und drei Aufsätzen.', c: 'home', p: vb(150), img: imgs('mixer'), a: { condition: 'Wie neu', ...site }, o: ME, h: 26, v: 86, f: 9, m: 3 },
  { t: 'ride', title: 'Mitfahrt', d: 'Ich pendle zweimal die Woche und habe Platz.', p: fix(4, 'trip'), a: { from: 'Augsburg Göggingen', to: 'München', schedule: 'regular', days: ['di', 'do'], time: '07:00', timeBack: '17:00', seats: 2 }, o: ME, h: 60, v: 34, f: 2, m: 1 },
  { t: 'item', title: 'Beistelltisch, rund', d: 'Entwurf', c: 'home', p: vb(30), o: ME, h: 72, s: 'draft', v: 0 },
  { t: 'item', title: 'Kinderhochstuhl', d: 'Verkauft', c: 'kids', p: fix(30), img: ['demo:chair-2'], a: { condition: 'Gut' }, o: ME, h: 400, s: 'closed', v: 120, f: 8, m: 5 },
]

export const listings: Listing[] = seeds.map((s, n) => ({
  id: String(1001 + n),
  type: s.t,
  intent: s.i ?? 'offer',
  title: s.title,
  description: s.d,
  category: s.c,
  tags: s.tags ?? [],
  price: s.p,
  images: s.img ?? [],
  attributes: s.a ?? {},
  locationId: s.l ?? 'l1',
  ownerId: s.o,
  status: s.s ?? 'active',
  createdAt: ago(s.h),
  expiresAt: new Date(Date.now() + (60 * 24 - s.h) * 3600_000).toISOString(),
  views: s.v ?? 20,
  favoriteCount: s.f ?? 0,
  messageCount: s.m ?? 0,
  participantIds: s.part,
}))

const idOf = (title: string) => listings.find((l) => l.title.startsWith(title))!.id

export const favorites = [idOf('2-Sitzer'), idOf('Plattenspieler'), idOf('Feierabend')]
export const follows = ['u1']

export const conversations: Conversation[] = [
  {
    id: 'c1',
    listingId: idOf('Küchenmaschine'),
    partnerId: 'u3',
    unread: 1,
    messages: [
      { id: 'm1', senderId: 'u3', text: 'Hallo Alex, ist die Küchenmaschine noch da?', sentAt: ago(5) },
      { id: 'm2', senderId: ME, text: 'Ja, ist sie! Du kannst sie gern im 3. Stock anschauen.', sentAt: ago(4.5) },
      { id: 'm3', senderId: 'u3', text: 'Super. Was hältst du von diesem Preis?', sentAt: ago(0.4), offer: { amount: 130, state: 'open' } },
    ],
  },
  {
    id: 'c2',
    listingId: idOf('2-Sitzer'),
    partnerId: 'u1',
    unread: 0,
    messages: [
      { id: 'm4', senderId: ME, text: 'Hi Miriam, passt das Sofa durch eine 80er-Tür?', sentAt: ago(28) },
      { id: 'm5', senderId: 'u1', text: 'Ja, die Füße lassen sich abschrauben. Dann geht es locker.', sentAt: ago(27.5) },
      { id: 'm6', senderId: ME, text: 'Perfekt, ich messe heute Abend nach und melde mich.', sentAt: ago(27) },
    ],
  },
  {
    id: 'c3',
    listingId: idOf('Feierabend'),
    partnerId: 'u7',
    unread: 1,
    messages: [{ id: 'm7', senderId: 'u7', text: 'Schön, dass du am Donnerstag mitläufst! Wir starten pünktlich um halb sechs.', sentAt: ago(2) }],
  },
]

export const savedSearches: SavedSearch[] = [
  { id: 's1', label: 'Mitfahren nach München', query: { typ: 'ride', q: 'München' }, notify: true, createdAt: ago(200), newHits: 1 },
  { id: 's2', label: 'Haus & Garten unter 100 €', query: { typ: 'item', kat: 'home', bis: '100' }, notify: false, createdAt: ago(500), newHits: 0 },
]

export const notifications: AppNotification[] = [
  { id: 'n1', icon: 'cash-coin', text: 'Beate Lindner bietet 130 € für deine Küchenmaschine.', link: '/nachrichten/c1', at: ago(0.4), read: false },
  { id: 'n2', icon: 'bookmark-check', text: 'Neuer Treffer für „Mitfahren nach München“.', link: '/anzeigen?typ=ride&q=München', at: ago(2), read: false },
  { id: 'n3', icon: 'heart', text: 'Deine Küchenmaschine wurde heute dreimal gemerkt.', link: '/meine-anzeigen', at: ago(8), read: true },
]
