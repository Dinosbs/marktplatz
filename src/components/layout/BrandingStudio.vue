<script setup lang="ts">
/**
 * Branding-Studio: zeigt live, wie ein Arbeitgeber seinen Marktplatz anpasst, und exportiert
 * die fertige Mandanten-Konfiguration als JSON. Nur sichtbar mit VITE_SHOW_STUDIO=true.
 */
import { computed } from 'vue'
import { demoTenants, resetDemo, storeDemoTenant } from '@/api/mock'
import AppButton from '@/components/base/AppButton.vue'
import AppIcon from '@/components/base/AppIcon.vue'
import AppOverlay from '@/components/base/AppOverlay.vue'
import AppTabs from '@/components/base/AppTabs.vue'
import AppToggle from '@/components/base/AppToggle.vue'
import { contrast, deriveTheme } from '@/lib/theme'
import { useSession } from '@/stores/session'
import { useUi } from '@/stores/ui'
import type { Tenant } from '@/types'

const session = useSession()
const ui = useUi()
const t = computed(() => session.tenant)
const report = computed(() => deriveTheme(t.value.brand, t.value.shape).report)
const swatches = ['--brand-solid', '--brand-text', '--brand-soft', '--brand-line', '--brand-deep', '--accent', '--ink']

function patch(p: Partial<Tenant>) {
  const next = { ...t.value, ...p }
  session.setTenant(next)
  storeDemoTenant(next)
}
const shape = computed({ get: () => t.value.shape, set: (v) => patch({ shape: v }) })
const tone = computed({ get: () => t.value.brand.tone ?? 'tinted', set: (v) => patch({ brand: { ...t.value.brand, tone: v } }) })
const feature = (key: 'store' | 'banners') => computed({ get: () => t.value.features[key], set: (v) => patch({ features: { ...t.value.features, [key]: v } }) })
const store = feature('store')
const banners = feature('banners')
const header = computed({ get: () => t.value.header, set: (v) => patch({ header: v }) })

function setColor(key: 'primary' | 'accent', e: Event) {
  const v = (e.target as HTMLInputElement).value
  if (/^#[0-9a-f]{6}$/i.test(v)) patch({ brand: { ...t.value.brand, [key]: v } })
}
function setText(key: 'portalName' | 'company', e: Event) {
  patch({ [key]: (e.target as HTMLInputElement).value })
}
function setHero(e: Event) {
  patch({ copy: { ...t.value.copy, heroTitle: (e.target as HTMLInputElement).value } })
}
function setLogo(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  const r = new FileReader()
  r.onload = () => patch({ logo: { ...t.value.logo, src: String(r.result), alt: t.value.company } })
  r.readAsDataURL(file)
}
function download() {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(t.value, null, 2)], { type: 'application/json' }))
  a.download = `${t.value.id}.json`
  a.click()
  URL.revokeObjectURL(a.href)
}
</script>

<template>
  <AppOverlay :open="ui.studioOpen" kind="drawer" beside :width="400" title="Branding-Studio" @close="ui.studioOpen = false">
    <div class="studio">
      <section>
        <h3>Beispiel-Arbeitgeber</h3>
        <div class="studio__presets">
          <button v-for="d in demoTenants" :key="d.id" type="button" :class="['preset', { on: d.id === t.id }]" @click="patch(d)">
            <img :src="d.logo.src" :alt="d.company" /><span><i :style="{ background: d.brand.primary }" /><i :style="{ background: d.brand.accent }" /></span>
          </button>
        </div>
      </section>

      <section class="studio__grid">
        <label class="field"><span class="field__label">Hauptfarbe</span><span class="color"><input type="color" :value="t.brand.primary" @input="setColor('primary', $event)" /><input class="input num" :value="t.brand.primary" aria-label="Hauptfarbe als Hex" @change="setColor('primary', $event)" /></span></label>
        <label class="field"><span class="field__label">Akzentfarbe</span><span class="color"><input type="color" :value="t.brand.accent" @input="setColor('accent', $event)" /><input class="input num" :value="t.brand.accent" aria-label="Akzentfarbe als Hex" @change="setColor('accent', $event)" /></span></label>
      </section>

      <div class="studio__ramp" aria-hidden="true"><i v-for="s in swatches" :key="s" :style="{ background: `var(${s})` }" /></div>

      <p :class="['studio__check', { ok: !report.adjusted }]">
        <AppIcon :name="report.adjusted ? 'info-circle' : 'check-circle-fill'" />
        <span v-if="report.adjusted">Weiß auf {{ t.brand.primary }} erreicht nur {{ report.primaryOnWhite.toFixed(1) }}:1. Für Buttons wird automatisch {{ report.solid }} ({{ contrast(report.solid, '#ffffff').toFixed(1) }}:1) verwendet.</span>
        <span v-else>Kontrast passt. Schrift auf der Hauptfarbe erreicht {{ contrast(report.solid, report.onBrand).toFixed(1) }}:1.</span>
      </p>

      <section class="field"><span class="field__label">Logo oben links</span>
        <label class="studio__logo"><img :src="t.logo.src" alt="" /><span><AppIcon name="upload" />Logo ersetzen</span><input type="file" accept="image/svg+xml,image/png,image/jpeg" class="sr" @change="setLogo" /></label>
      </section>

      <label class="field"><span class="field__label">Name des Portals</span><input class="input" :value="t.portalName" @input="setText('portalName', $event)" /></label>
      <label class="field"><span class="field__label">Begrüßungszeile</span><input class="input" :value="t.copy.heroTitle" @input="setHero" /></label>

      <section class="field"><span class="field__label">Flächen</span><AppTabs v-model="tone" pill block label="Flächen" :tabs="[{ value: 'tinted', label: 'Getönt' }, { value: 'neutral', label: 'Neutral' }]" /></section>
      <section class="field"><span class="field__label">Ecken</span><AppTabs v-model="shape" pill block label="Ecken" :tabs="[{ value: 'sharp', label: 'Kantig' }, { value: 'soft', label: 'Weich' }, { value: 'round', label: 'Rund' }]" /></section>
      <section class="field"><span class="field__label">Kopfzeile</span><AppTabs v-model="header" pill block label="Kopfzeile" :tabs="[{ value: 'light', label: 'Weiß' }, { value: 'brand', label: 'Markenfarbe' }]" /></section>
      <section class="studio__toggles"><AppToggle v-model="store" label="Vorteilswelt" hint="Deals und Produkte aus dem Online-Shop" /><AppToggle v-model="banners" label="Werbebanner" hint="Links und rechts neben dem Inhalt" /></section>
    </div>
    <template #footer>
      <AppButton variant="ghost" icon="arrow-counterclockwise" @click="resetDemo">Zurücksetzen</AppButton>
      <AppButton icon="download" @click="download">Konfiguration</AppButton>
    </template>
  </AppOverlay>
</template>

<style>
.studio { display: grid; gap: var(--s-6); }
.studio h3 { font: 500 15px/1.3 var(--font-body); margin-bottom: 8px; }
.studio__presets { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.preset { display: grid; gap: 14px; align-content: space-between; height: 92px; padding: 14px; border-radius: var(--r-m); box-shadow: inset 0 0 0 1.5px var(--line); transition: box-shadow var(--t-fast), transform 320ms var(--ease-spring); }
.preset:hover { box-shadow: inset 0 0 0 1.5px var(--ink-3); transform: translateY(-2px); }
.preset.on { box-shadow: inset 0 0 0 2.5px var(--brand-solid); }
.preset img { height: 26px; max-width: 130px; object-fit: contain; object-position: left; }
.preset span { display: flex; gap: 5px; }
.preset i { width: 22px; height: 12px; border-radius: 6px; }
.studio__grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.color { display: flex; }
.color input[type='color'] { width: 54px; height: 50px; padding: 0; border: 0; border-radius: var(--r-s) 0 0 var(--r-s); cursor: pointer; background: none; }
.color input[type='color']::-webkit-color-swatch-wrapper { padding: 0; }
.color input[type='color']::-webkit-color-swatch { border: 0; border-radius: var(--r-s) 0 0 var(--r-s); }
.color .input { border-radius: 0 var(--r-s) var(--r-s) 0; border-left: 0; padding-inline: 12px; min-width: 0; }
.studio__ramp { display: flex; height: 40px; border-radius: var(--r-s); overflow: hidden; margin-block: -8px; }
.studio__ramp i { flex: 1; transition: background 420ms; }
.studio__check { display: flex; gap: 12px; padding: 14px 16px; border-radius: var(--r-m); background: var(--surface-2); font-size: 15px; line-height: 1.45; }
.studio__check .icon { margin-top: 2px; }
.studio__check.ok .icon { color: var(--success); }
.studio__toggles { display: grid; gap: 16px; padding-top: var(--s-5); border-top: 1px solid var(--line); }
.studio__logo { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 18px; border-radius: var(--r-m); border: 1.5px dashed var(--line-strong); cursor: pointer; transition: border-color var(--t-fast), background var(--t-fast); }
.studio__logo:hover { border-color: var(--brand); background: var(--brand-softer); }
.studio__logo img { height: 32px; max-width: 150px; object-fit: contain; }
.studio__logo span { display: flex; align-items: center; gap: 8px; font-weight: 500; color: var(--brand-text); }
</style>
