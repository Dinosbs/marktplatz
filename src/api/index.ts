import { backend } from '#backend'
import type { MarketplaceApi } from './contract'

/**
 * Einziger Zugang der Oberfläche zu Daten. VITE_API_MODE entscheidet beim Bauen, welche Datei hinter
 * `#backend` steckt (vite.config.ts): http.ts oder mock/. So gehen im Echtbetrieb keine Demodaten mit raus.
 */
export const api: MarketplaceApi = backend
