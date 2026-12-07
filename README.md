# Marktplatz

Interne Kleinanzeigen für Mitarbeitende, als White-Label für jeden Arbeitgeber.
Vue 3, TypeScript, Vite. Läuft ohne Backend mit Demodaten.

## Ansehen, ohne etwas zu installieren

**[Online-Vorschau öffnen](https://dinosbs.github.io/marktplatz/)**

Oder ohne Internet: [Vorschau/Marktplatz-Vorschau.html](Vorschau/Marktplatz-Vorschau.html) herunterladen („Download raw file“) und per Doppelklick in Chrome oder Edge öffnen. Alle Inhalte sind Demodaten und bleiben im eigenen Browser.

## Starten

Voraussetzung: Node.js 24 LTS (mindestens 22.22).

```bash
npm ci
npm run dev          # http://localhost:5199
```

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Entwickeln mit Demodaten |
| `npm run build` | Typprüfung und Produktions-Build nach `dist/` |
| `npm run build:demo` | Eine einzelne HTML-Datei nach `dist-demo/`, startet per Doppelklick |
| `npm test` | Unit-Tests: Farbkontraste, Satzerkennung, REST-Vertrag |
| `npm run icons -- name` | Weitere Symbole aus Bootstrap Icons aufnehmen |

Beispiel-Arbeitgeber ansehen: `/?tenant=rewe`, `/?tenant=nordwerk`, `/?tenant=solana`, `/?tenant=lindental`.
Alle Bausteine auf einen Blick: `/styleguide`.

## Einstieg in den Code

1. [docs/01-architektur.md](docs/01-architektur.md): Aufbau, Ordner, wichtigste Entscheidungen
2. [docs/02-backend-anbindung.md](docs/02-backend-anbindung.md): vom Demo-Modus zum echten Betrieb
3. [docs/03-white-label.md](docs/03-white-label.md): neuen Arbeitgeber anlegen
4. [docs/04-design-und-bewegung.md](docs/04-design-und-bewegung.md): Regeln für Gestaltung und Animation
5. [docs/openapi.yaml](docs/openapi.yaml): REST-Schnittstelle

## Was wo ändern?

| Ich möchte … | Datei |
| --- | --- |
| einen neuen Bereich (z. B. „Ehrenamt“) | `src/config/listing-types.ts` |
| Kategorien ändern | `src/config/categories.ts` |
| einen Arbeitgeber anlegen | `tenants/<id>.json` |
| Farben, Radien, Schriften | `src/lib/theme.ts`, `src/styles/tokens.css` |
| Bewegungen | `src/styles/motion.css` |
| die Satzerkennung verbessern | `src/lib/suggest.ts` |
| das Backend anschließen | `src/api/http.ts` |
| Spielregeln und FAQ | `src/views/HelpView.vue` |
