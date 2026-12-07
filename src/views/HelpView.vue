<script setup lang="ts">
import AppButton from '@/components/base/AppButton.vue'
import AppIcon from '@/components/base/AppIcon.vue'

const rules = [
  { icon: 'person-check' as const, title: 'Nur unter uns', text: 'Anzeigen und Nachrichten sehen nur Beschäftigte. Bitte leite sie nicht nach außen weiter.' },
  { icon: 'building' as const, title: 'Kein Firmeneigentum', text: 'Was dem Unternehmen gehört, geht über den offiziellen Weg und nicht über das Brett.' },
  { icon: 'cash-coin' as const, title: 'Privat bleibt privat', text: 'Kein Gewerbe, keine Werbung. Bezahlt wird untereinander, das Portal wickelt nichts ab.' },
  { icon: 'emoji-smile' as const, title: 'Freundlich bleiben', text: 'Du triffst die Leute morgen in der Kantine. Verbindlich antworten, pünktlich abholen.' },
]
const faq = [
  ['Was darf ich einstellen?', 'Fast alles, was Kolleginnen und Kollegen interessieren könnte: Möbel, Mitfahrten, Wohnungen, Nachhilfe, Lauftreffs, Fundsachen. Passt nichts davon, nimm den Aushang. Nicht erlaubt sind Waffen, Tabak, Alkohol, Medikamente, Tiere und alles, was gegen Gesetze oder die Hausordnung verstößt.'],
  ['Wie lange bleibt meine Anzeige online?', '60 Tage. Kurz vorher erinnern wir dich, dann kannst du sie mit einem Klick verlängern oder beenden.'],
  ['Wie funktioniert eine Mitfahrt?', 'Gib Start, Ziel und Abfahrtszeit an. Deine Fahrt erscheint auf der Abfahrtstafel. Wer mitmöchte, schreibt dir, alles Weitere klärt ihr direkt.'],
  ['Wie bezahle ich?', 'Direkt bei der Übergabe, bar oder wie ihr es vereinbart. Das Portal ist nur das Schwarze Brett.'],
  ['Wer sieht meine Daten?', 'Andere Beschäftigte sehen Name, Abteilung und Standort. Deine private Adresse oder Telefonnummer sieht niemand, außer du schreibst sie selbst in eine Nachricht.'],
  ['Mir ist eine Anzeige aufgefallen, die nicht hierher gehört.', 'Öffne die Anzeige und tippe auf „Melden“. Das Moderationsteam schaut sie sich an, deine Meldung bleibt vertraulich.'],
]
</script>

<template>
  <div class="wrap helpv">
    <div class="page-head"><h1>So läuft’s am Brett</h1></div>
    <ul class="helpv__rules">
      <li v-for="(r, i) in rules" :key="r.title" class="rise" :style="{ '--i': i }"><AppIcon :name="r.icon" /><h2>{{ r.title }}</h2><p>{{ r.text }}</p></li>
    </ul>
    <h2 class="helpv__h">Häufige Fragen</h2>
    <div class="faq">
      <details v-for="[q, a] in faq" :key="q" name="faq"><summary>{{ q }}<AppIcon name="plus-lg" /></summary><p>{{ a }}</p></details>
    </div>
    <div class="helpv__cta"><p>Bereit?</p><AppButton size="l" icon="plus-lg" to="/inserieren">Anzeige aufgeben</AppButton></div>
  </div>
</template>

<style>
.helpv { max-width: calc(980px + 2 * var(--gutter)); }
.helpv__rules { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(24px, 4vw, 48px); padding: clamp(24px, 4vw, 48px); border-radius: var(--r-xl); background: var(--brand-deep); color: #fff; }
.helpv__rules li { display: grid; grid-template-columns: 44px 1fr; gap: 2px 8px; }
.helpv__rules .icon { grid-row: span 2; font-size: 24px; margin-top: 3px; color: var(--brand-on-deep); }
.helpv__rules h2 { font-size: 24px; }
.helpv__rules p { color: rgb(255 255 255 / 0.82); text-wrap: pretty; }
.helpv__h { font-size: var(--fs-2xl); margin-block: var(--s-12) var(--s-3); }
.faq { interpolate-size: allow-keywords; }
.faq details { border-bottom: 1px solid var(--line); }
.faq summary { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 20px 4px; font: 600 21px/1.3 var(--font-display); cursor: pointer; list-style: none; transition: color var(--t-fast); }
.faq summary::-webkit-details-marker { display: none; }
.faq summary:hover { color: var(--brand-text); }
.faq summary .icon { flex: none; font-size: 17px; color: var(--brand-text); transition: transform 460ms var(--ease-spring); }
.faq details[open] summary .icon { transform: rotate(135deg); }
.faq details::details-content { block-size: 0; overflow: clip; opacity: 0; transition: block-size 380ms var(--ease-out), opacity 260ms, content-visibility 380ms allow-discrete; }
.faq details[open]::details-content { block-size: auto; opacity: 1; }
.faq p { padding: 0 60px 24px 4px; color: var(--ink-2); max-width: 68ch; font-size: 18px; }
.helpv__cta { display: flex; flex-wrap: wrap; align-items: center; gap: 20px; margin-top: var(--s-12); }
.helpv__cta p { font: 600 28px/1 var(--font-display); }
@media (max-width: 760px) {
  .helpv__rules { grid-template-columns: 1fr; }
  .faq summary { font-size: 19px; padding-block: 16px; }
  .faq p { padding-right: 16px; font-size: 17px; }
}
</style>
