# Design und Bewegung

Lebendig anzusehen unter `/styleguide`.

## Leitidee: das Schwarze Brett

Der Marktplatz ist das Brett in der Teeküche, nur besser. Daraus folgt:

- **Ein Satz genügt.** „Suche Mitfahrgelegenheit von Augsburg nach Ulm, Freitag 15 Uhr“ füllt das Formular aus. Niemand muss zuerst eine Kategorie finden.
- **Die Karte richtet sich nach dem Inhalt.** Mit Foto eine Bildkarte, Mitfahrten eine Abfahrtstafel, alles andere ein Zettel. Graue Bildplatzhalter gibt es nicht.
- **Veröffentlichen fühlt sich nach Anpinnen an.** Die Karte fällt aufs Brett, die Nadel sitzt.

## Aus dem Vorteilsportal übernommen

Barlow Semi Condensed, die Farbwelt, runde Navigationsknöpfe, die getönte Suchleiste, Fähnchen an der linken Bildkante, der runde Aktionsknopf auf Karten, Bootstrap Icons.

## Inhalte aus dem Online-Shop

Anzeigen kommen aus dem Kollegium, Deals aus dem Shop. Das darf man nie verwechseln:

- Überschriften nennen immer die **Vorteilswelt**, die Zeile darunter den Online-Shop.
- Shop-Karten haben kein Gesicht und kein Herz, dafür Marke, Rabatt und einen Pfeil nach draußen. Zwischen Anzeigen tragen sie ein weißes Fähnchen.
- Banner stehen ab 1400 px Fensterbreite links und rechts und sind mit „Werbung“ gekennzeichnet. Auf Laptops und Tablets erscheinen sie als Querformat auf der Startseite, auf dem Handy gar nicht.
- Beim Inserieren, in den Nachrichten und in den Einstellungen gibt es keine Werbung.

## Farbe

| Variable | Einsatz |
| --- | --- |
| `--brand-solid` | Knöpfe, aktive Navigation. Eine Hauptaktion je Ansicht. |
| `--brand-text` | Preise und Links |
| `--brand-soft` | Bühne der Startseite, Gesuche |
| `--brand-deep` | Nur Mitfahrten, damit man sie sofort erkennt |
| `--accent` | Nur „Zu verschenken“ und Pinnnadeln |

## Bewegung

Bewegung zeigt, woher etwas kommt und wohin es geht. Sie wartet nie auf sich selbst.

| Kurve | Einsatz | Dauer |
| --- | --- | --- |
| `--ease-out` | Hereinkommen | 320 bis 560 ms |
| `--ease-spring` | Hover, Overlays, Reiter | 320 bis 460 ms |
| `--ease-bounce` | Belohnung: Herz, Pin, Häkchen | 420 bis 820 ms |
| `--ease-in` | Verschwinden, immer kürzer als Erscheinen | 110 bis 230 ms |

| Wo | Was passiert |
| --- | --- |
| Karte → Anzeige | Das Bild fliegt in die Detailseite und zurück (`router/index.ts`) |
| Karte, Hover | Hebt sich, Nachrichtenknopf erscheint, Mausbewegung blättert durch die Fotos |
| Merken | Herz springt, Toast mit „Ansehen“ |
| Filtern | Sichtbare Karten gleiten an ihren Platz, neue blenden ein (`ListingGrid.vue`) |
| Satz eingeben | Erkannte Angaben ploppen als Chips auf |
| Overlay | Dialog wächst, Schublade kommt von rechts. Am Handy ein Blatt von unten, das man wegwischt. |
| Mitfahrt | Das Auto fährt von Start nach Ziel |
| Veröffentlichen | Zettel fällt, Nadel sitzt |
| Kopfzeile | Bereichsleiste weicht beim Runterscrollen, kommt beim Hochscrollen zurück |

Regeln: nur `transform` und `opacity` animieren. Ausnahmen sind kleine Flächen wie Aufklapper. `prefers-reduced-motion` muss immer funktionieren.

## Sprache

Du, kurz, freundlich. Knöpfe sagen, was passiert („Platz anfragen“, nicht „Absenden“). Leere Seiten bieten einen nächsten Schritt an. Fehler erklären, was man tun kann.
