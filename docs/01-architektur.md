# Architektur

## Grundidee

```
Seiten (views)  →  Bausteine (components)  →  Stores (Pinia)
                                                  ↓
                                      api (contract.ts)
                                      ↙               ↘
                              mock (Demodaten)     http (REST)
```

Die Oberfläche kennt nur das Interface `MarketplaceApi` in `src/api/contract.ts`. Ob dahinter Demodaten oder ein Server stehen, entscheidet `VITE_API_MODE`.

## Passt das zum Vorteilsportal?

Ja, soweit am ausgelieferten HTML erkennbar: Dort laufen Vue 3, Vue Router, Bootstrap 5.3, Bootstrap Icons und Swiper. Der Quellcode des Portals lag nicht vor, bitte prüfen.

| Weg | Wann | Was zu tun ist |
| --- | --- | --- |
| **Eigene Anwendung** unter Pfad oder Subdomain (empfohlen) | Normalfall. Beide Seiten lassen sich unabhängig veröffentlichen. | Bei einem Unterpfad in `vite.config.ts` `base: '/marktplatz/'` setzen. Der Router übernimmt ihn. |
| Ins Portal einbauen | Wenn Kopf und Navigation des Portals stehen bleiben sollen | `src` übernehmen, Routen eintragen, `AppHeader` und `AppFooter` weglassen. Globale Stile in `src/styles/base.css` mit Bootstrap abgleichen. |

Von einem iframe raten wir ab: Zurück-Taste, Overlays und Handy-Ansicht leiden darunter.

## Ordner

| Ordner | Inhalt |
| --- | --- |
| `src/views` | Eine Datei je Seite |
| `src/components/base` | Knöpfe, Felder, Overlays. Kennen keine Fachlichkeit. |
| `src/components/listing` | Karte, Raster, Galerie, Filter, Abfahrtstafel |
| `src/components/store` | Vorteilswelt: Shop-Karte, Regal, Werbebanner |
| `src/components/create` | Assistent zum Inserieren |
| `src/components/layout` | Kopf, Fuß, Suche, Branding-Studio |
| `src/config` | Bereiche und Kategorien |
| `src/lib` | Reine Funktionen: Farben, Formate, Satzerkennung |
| `src/stores` | `session` (Person, Mandant, Merkliste), `ui` (Toasts, Dialoge) |
| `tenants` | Ein JSON je Arbeitgeber |

## Entscheidungen

**Bereiche sind Konfiguration.** Formular, Detailseite und Attributtabelle lesen aus `config/listing-types.ts`. Ein neuer Bereich braucht einen Eintrag dort, die ID in `types/index.ts` und die Freischaltung in `tenant.listingTypes`. In der Datenbank reicht für die Zusatzangaben eine JSON-Spalte `attributes`.

**Die URL ist der Zustand der Suche.** Filter stehen in der Adresszeile. Damit sind Suchen teilbar, die Zurück-Taste funktioniert, und eine gespeicherte Suche ist nur ein Satz URL-Parameter.

**Kein UI-Framework.** Bootstrap und Vuetify hätten das Aussehen vorgegeben, das modernisiert werden sollte. Das CSS liegt in den Komponenten, Klassen sind nach Baustein benannt (`.card__price`). Werte kommen aus CSS-Variablen.

**Native Browserfunktionen statt Bibliotheken.** Overlays sind `<dialog>`, Seitenübergänge nutzen die View Transitions API, Galerien CSS Scroll Snap. Laufzeitabhängigkeiten sind nur Vue, Vue Router, Pinia, Schrift und Symbole.

**Pixel statt rem.** Das Vorteilsportal setzt `html { font-size: 10px }`. Mit px sieht der Marktplatz auch eingebettet richtig aus.

**Sofort reagieren.** `useQuery` und `usePagedQuery` zeigen beim Zurückgehen den letzten Stand und aktualisieren im Hintergrund. Merken und Nachrichten erscheinen sofort, bei Fehlern wird zurückgerollt.

## Browser

| Browser | Stand |
| --- | --- |
| Chrome, Edge ab 111 | alles, in Chrome getestet |
| Safari ab 18, Firefox ab 128 | Funktionen sollten vollständig sein, einzelne Animationen entfallen. **Noch nicht getestet.** |

## Barrierefreiheit

Alle Hauptseiten wurden automatisch mit axe gegen WCAG 2.2 AA geprüft. Tastatur: `/` öffnet die Suche, Pfeiltasten bedienen Listen und Galerien, ESC schließt. `prefers-reduced-motion` schaltet Bewegung ab. Ein Test mit Screenreader steht noch aus.
