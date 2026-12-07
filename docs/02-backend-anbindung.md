# Backend anbinden

## In vier Schritten

1. Endpunkte nach [openapi.yaml](openapi.yaml) bereitstellen. `GET /bootstrap` zuerst, ohne ihn startet die Oberfläche nicht.
2. Zum Entwickeln `.env.local` anlegen:
   ```
   VITE_API_MODE=http
   DEV_API_TARGET=https://test.example.net
   ```
   `npm run dev` leitet `/api` dann dorthin weiter.
3. Für den Betrieb in `.env.production`:
   ```
   VITE_API_MODE=http
   VITE_API_BASE=/api/v1
   VITE_SHOW_STUDIO=false
   ```
   Mit `VITE_SHOW_STUDIO=false` verschwinden Branding-Studio und Styleguide, und die Demodaten fallen aus dem Build.
4. Webserver: unbekannte Pfade auf `index.html` leiten (Single-Page-App).

Empfohlene Reihenfolge der Endpunkte: `bootstrap`, `listings` lesen, `users`, `listings` schreiben und `images`, `conversations`, dann der Rest.

## Anmeldung

Vorgesehen ist die bestehende Session des Vorteilsportals. Die Oberfläche schickt Cookies mit (`credentials: 'include'`) und hat bewusst keine eigene Anmeldeseite.

- Cookie mit `HttpOnly`, `Secure`, `SameSite=Lax`. Auf einer Subdomain muss es für die gemeinsame Domain gelten.
- Schreibende Aufrufe brauchen CSRF-Schutz. Falls ihr einen Token-Header nutzt, gehört er in `request()` in `src/api/http.ts`.
- Antwort 401: Die Umleitung zur Anmeldung ist noch einzubauen, ebenfalls in `request()`.

## Regeln, die der Server durchsetzen muss

Die Oberfläche blendet Unerlaubtes nur aus. Verbindlich prüft der Server:

| Regel | |
| --- | --- |
| Mandantentrennung | Jede Abfrage auf den Arbeitgeber der angemeldeten Person begrenzen |
| Besitz | Nur eigene Anzeigen ändern und löschen |
| Unterhaltungen | Nur Beteiligte lesen und schreiben |
| Preisvorschlag | Nur die Person, der die Anzeige gehört, nimmt an oder lehnt ab |
| Geschützte Felder | `ownerId`, `views`, `favoriteCount`, `messageCount` nie vom Client übernehmen |
| Fotos | Neu kodieren, EXIF entfernen, Größe begrenzen |
| Ablauf | Nach 60 Tagen auf `closed` setzen, vorher erinnern |
| Missbrauch | Nachrichten und Uploads pro Person begrenzen |

Texte gibt Vue immer maskiert aus, `v-html` wird nur für die mitgelieferten Symbole verwendet.

## Live-Nachrichten

`GET /events` liefert Server-Sent Events, je Ereignis ein JSON:

```json
{ "kind": "message", "conversation": { "id": "c1", "listingId": "1001", "partnerId": "u7", "messages": [], "unread": 1 } }
```

`kind` ist `message` oder `typing` (die andere Person schreibt gerade).

Wer lieber WebSockets nutzt, ersetzt nur `subscribe()` in `src/api/http.ts`.

## Vorteilswelt: Inhalte aus dem Online-Shop

| Wo | Was | Endpunkt |
| --- | --- | --- |
| Startseite | Regal „Interessantes aus der Vorteilswelt“ | `GET /store/items` |
| Anzeige | Regal „Passend dazu aus der Vorteilswelt“ | `GET /store/items?type=&category=&q=` |
| Suche | Eine Shop-Karte nach fünf Anzeigen, danach nach jeweils elf weiteren. Ohne Treffer ein Regal. | wie oben |
| Links und rechts | Werbebanner des Dashboards | `GET /store/banners` |

Fehlt ein Endpunkt, bleibt die Stelle einfach leer. Beides lässt sich je Arbeitgeber abschalten (`features.store`, `features.banners`). Die Beispielinhalte in `src/api/mock/store.ts` stammen aus dem Dashboard des Vorteilsportals.

## URL-Parameter der Suche

Gespeicherte Suchen enthalten diese Schlüssel. Für „Bescheid geben“ muss der Server sie auswerten:

| URL | Feld in `GET /listings` | URL | Feld in `GET /listings` |
| --- | --- | --- | --- |
| `q` | `q` | `ort` | `locationIds` |
| `typ` | `types` | `zustand` | `condition` |
| `art` | `intent` | `tage` | `days` |
| `kat` | `category` | `gratis=1` | `freeOnly` |
| `von`, `bis` | `priceMin`, `priceMax` | `bild=1` | `withImage` |

## Damit es schnell bleibt

Die Oberfläche ist auf wenig Datenverkehr gebaut. Vier Dinge muss der Server beitragen:

| | |
| --- | --- |
| Fotos | Wichtigster Punkt. Karten laden `bild.jpg?w=640`, kleine Vorschauen `?w=320`. Der Bilddienst sollte dafür verkleinerte Fassungen liefern. Ohne sie lädt eine Trefferseite statt rund 1 MB schnell 8 MB. Andere Schreibweise oder signierte Adressen: `imageUrl()` in `src/lib/images.ts` anpassen. |
| Auslieferung | Brotli oder gzip für HTML, CSS, JS, SVG, JSON. HTTP/2. |
| Browser-Cache | `/assets/*`: `Cache-Control: public, max-age=31536000, immutable` (Dateinamen enthalten eine Prüfsumme). `index.html`: `no-cache`. |
| Antwortzeit | Vor `GET /bootstrap` erscheint nichts. Ziel: unter 200 ms. |

Die Trefferliste lädt seitenweise (`page`, `pageSize`), Personen kommen gesammelt über `GET /users?ids=…`.

## Datenbank: Vorschlag

| Tabelle | Wichtige Spalten |
| --- | --- |
| `tenant` | id, config (JSON) |
| `user` | id, tenant_id, Stammdaten aus dem Portal, about, location_id, preferences (JSON) |
| `listing` | id, tenant_id, owner_id, type, intent, title, description, category, price_mode, price_amount, price_unit, attributes (JSON), tags, location_id, status, created_at, expires_at, views |
| `listing_image` | listing_id, position, url |
| `favorite`, `follow`, `participation` | je zwei Schlüssel |
| `saved_search` | user_id, label, query (JSON), notify, last_seen_at |
| `conversation` | id, listing_id, buyer_id, read_at je Seite |
| `message` | conversation_id, sender_id, text, offer_amount, offer_state, sent_at |
| `report` | listing_id, reporter_id, reason, text, handled_at |

Index auf `listing (tenant_id, status, created_at)`, Volltextindex auf Titel, Beschreibung und Schlagworte.
