# White-Label: ein neuer Arbeitgeber

Alles, was sich je Arbeitgeber unterscheidet, steht in einer JSON-Datei. Kein eigener Build nötig: Das Backend liefert sie in `GET /bootstrap`.

## Vorgehen

1. Demo öffnen, oben rechts auf das Profil, **Branding-Studio**.
2. Farben, Logo, Name und Texte einstellen. Die Seite bleibt daneben bedienbar.
3. **Konfiguration** lädt die fertige JSON-Datei herunter.
4. Datei nach `tenants/` legen oder ins Backend übernehmen.

## Felder

| Feld | Bedeutung |
| --- | --- |
| `id` | Kürzel, klein und ohne Leerzeichen |
| `company`, `portalName` | Firmenname, Name des Portals neben dem Logo |
| `logo.src` | URL oder data-URI. **SVG bevorzugt**, sonst PNG mit transparentem Grund |
| `logo.height` | Höhe in Pixeln, üblich 28 bis 36 |
| `brand.primary` | CI-Hauptfarbe |
| `brand.accent` | Zweitfarbe, nur für kleine Signale |
| `brand.tone` | `tinted` tönt helle Flächen in der Hauptfarbe. `neutral` hält sie grau, passend für rote oder graue Marken wie REWE. |
| `brand.strictColors` | `true` verwendet die Hauptfarbe unverändert, auch bei zu wenig Kontrast |
| `shape` | `sharp`, `soft`, `round`: Rundung aller Ecken |
| `header` | `light` weiß, `brand` in Hauptfarbe. Bei `brand` muss das Logo darauf lesbar sein. |
| `copy` | Überschrift und Text der Startseite |
| `locations` | Standorte, Auswahl beim Inserieren und Filtern |
| `listingTypes` | Welche Bereiche es gibt und in welcher Reihenfolge |
| `features` | `priceOffers` Preisvorschläge, `rideBoard` Abfahrtstafel, `follow` Personen folgen, `store` Vorteilswelt, `banners` Werbebanner |
| `links` | Vorteilswelt (`portal`: Ziel aller Knöpfe „Zur Vorteilswelt“, leer = keine Knöpfe), Impressum, Datenschutz, Nutzungsbedingungen, Barrierefreiheit |

## Wie aus zwei Farben ein Design wird

`src/lib/theme.ts` rechnet in OKLCH, einem Farbraum, der Helligkeit so misst, wie Menschen sie sehen. Aus der Hauptfarbe entstehen Flächen, Linien, Texttöne und die dunkle Abfahrtstafel.

Reicht der Kontrast nicht, wird nur für Knöpfe und Text nachgedunkelt. Beispiel: Das Blau `#1C87B8` erreicht mit weißer Schrift 4,0 zu 1, gefordert sind 4,5. Knöpfe bekommen deshalb `#077EAE`. Sehr helle Farben wie Gelb behalten ihren Ton und bekommen dunkle Schrift. `tests/theme.test.ts` prüft das für elf schwierige Farben.

## Was bewusst nicht anpassbar ist

Schrift, Abstände, Anordnung und Bewegung. So bleibt jedes Portal gut bedienbar, und Verbesserungen kommen bei allen an.
