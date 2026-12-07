/**
 * Beispielinhalte aus dem Online-Shop (Vorteilswelt) und die Werbebanner des Dashboards.
 * Im Echtbetrieb liefert beides der Shop: GET /store/items und GET /store/banners.
 */
import type { Banner, StoreItem } from '@/types'

const OFFER = 'https://incent.vorteile.net/de/offer/'
const PRODUCT = 'https://incent.vorteile.net/de/shop/catalog/product/'

/** `for`: Kategorien und Bereiche, zu denen der Vorschlag passt. `words`: Wörter im Titel einer Anzeige. */
type Seed = StoreItem & { for: string[]; words?: string[] }

const deal = (key: string, offer: number, brand: string, title: string, badge: string, fits: string[], words?: string[]): Seed => ({
  id: `deal-${offer}`, kind: 'deal', brand, title, badge: badge.replace(/^(bis zu|über) /, ''), badgePrefix: /^(bis zu|über) /.exec(badge)?.[1], image: `demo:store-${key}`, logo: `demo:store-${key}-logo`, url: OFFER + offer, for: fits, words,
})
const product = (key: string, slug: string, brand: string, title: string, price: number, oldPrice: number | undefined, fits: string[], words?: string[]): Seed => ({
  id: `product-${key}`, kind: 'product', brand, title, price, oldPrice, priceFrom: oldPrice === undefined, badge: oldPrice ? `-${Math.round((1 - price / oldPrice) * 100)} %` : undefined,
  image: `demo:store-${key}`, url: PRODUCT + slug, for: fits, words,
})

export const storeItems: Seed[] = [
  deal('deuter', 11931, 'deuter', 'Freiheit mit deuter', 'bis zu 20 %', ['sport', 'fashion', 'meetup'], ['rucksack', 'zelt', 'wandern', 'camping']),
  product('massage', 'akku_massage_gun_mg_79_sensitive---4211125102180', 'BEURER', 'Akku-Massage-Gun „MG 79“ Sensitive', 34.95, 69.99, ['sport', 'meetup'], ['hantel', 'lauf', 'sport']),
  deal('sharkninja', 10517, 'SharkNinja', 'Premium Haushalts- und Küchengeräte', '10 % extra', ['home', 'housing'], ['küche', 'kaffee', 'espresso', 'mixer', 'sauger']),
  product('wetter', 'wetterstation_ws_540b_schwarz---5706751045325', 'DENVER', 'Wetterstation „WS-540B“, schwarz', 26.95, 49.95, ['home', 'tech'], ['garten']),
  deal('travelite', 9902, 'travelite', 'Premium Koffer', 'bis zu 40 %', ['fashion'], ['koffer', 'reise', 'urlaub']),
  product('airtag', 'airtag_2_gen_4er_pack---195950667523', 'APPLE', 'AirTag 2. Gen, 4er-Pack', 100.95, 119, ['tech', 'lostfound', 'mobility'], ['schlüssel', 'gefunden', 'verloren']),
  deal('vanmoof', 11928, 'VanMoof', 'Fahr VanMoof. Beweg dich anders.', '150 € Gutschein', ['mobility', 'ride'], ['rad', 'fahrrad', 'e-bike']),
  product('rewe', 'rewe_de---bYTbAZ4BU7RueKGGstbo', 'REWE', 'Geschenkgutschein', 5, undefined, ['tickets', 'other', 'note', 'help']),
  deal('redbull', 11934, 'EHC Red Bull München', 'Spitzen-Eishockey im SAP Garden', '15 %', ['tickets', 'meetup'], ['ticket', 'karten', 'spiel']),
  product('shopper', 'tragetasche_shopper_e1_leo_macchiato---4012013735653', 'REISENTHEL', 'Tragetasche „Shopper e1“', 22.95, 32.95, ['fashion']),
  deal('centerparcs', 10796, 'Center Parcs', 'Familienspaß bei Center Parcs', 'bis zu 30 %', ['kids', 'games', 'sport'], ['kinder', 'familie', 'ferien']),
  product('candle', 'duftkerze_gracious---8717612640600', 'JANZEN', 'Duftkerze „Gracious“', 15.95, 23.95, ['home']),
  deal('lenovo', 11211, 'Lenovo', 'Top Lenovo Geräte für jeden Bedarf', 'über 7 %', ['tech', 'games'], ['monitor', 'laptop', 'tablet']),
  product('rituals', 'geschenkset_the_ritual_of_hammam_s---8719134221381', 'RITUALS', 'Geschenkset „The Ritual of Hammam“', 19.95, 25.9, ['tickets', 'other', 'note']),
  deal('solakon', 11109, 'SOLAKON', 'Solarstrom selbst erzeugen und Stromkosten senken', 'bis zu 40 %', ['home', 'housing'], ['balkon', 'wohnung']),
  product('steamer', 'dampfgl_tter_sth3000_20---8710103970828', 'PHILIPS', 'Dampfglätter „STH3000/20“', 46.95, 49.99, ['home', 'fashion']),
  deal('posterxxl', 5707, 'posterXXL', 'Gestalte Fotoprodukte und spare', 'bis zu 60 %', ['media', 'kids', 'home'], ['kamera', 'foto', 'bild']),
  deal('meinauto', 7352, 'MeinAuto.de', 'Angebot des Monats: CUPRA Raval', '197,64 €', ['mobility', 'ride'], ['auto', 'reifen']),
  deal('tink', 11068, 'tink', 'Smart Home: tinkmas bei tink', 'bis zu 53 %', ['tech', 'housing'], ['lampe', 'lautsprecher']),
  deal('skechers', 11945, 'Skechers', 'Lifestyle- und Performance-Schuhe', 'bis zu 25 %', ['fashion', 'sport'], ['schuhe', 'lauf']),
]

export const banners: Banner[] = [
  { id: 'b-left', side: 'left', image: 'demo:banner-versand', focus: '50% 20%', background: '#020a24', title: 'Gratis Versand', text: 'Jetzt im Online-Shop sichern.', cta: 'Jetzt sichern', url: `${OFFER}11930` },
  { id: 'b-right', side: 'right', image: 'demo:banner-app', focus: '50% 39%', background: '#0f4c81', title: 'Gewinne einen VW Tiguan', text: 'Vorteile.net App laden, Push aktivieren, einloggen. Abbildung ähnlich, es gelten die Teilnahmebedingungen.', cta: 'App laden', url: 'https://app.vorteile.net/' },
]
