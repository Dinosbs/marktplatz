<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { api } from '@/api'
import AppAvatar from '@/components/base/AppAvatar.vue'
import AppButton from '@/components/base/AppButton.vue'
import AppIcon from '@/components/base/AppIcon.vue'
import AppSelect from '@/components/base/AppSelect.vue'
import AppToggle from '@/components/base/AppToggle.vue'
import { fullName } from '@/lib/format'
import { useSession } from '@/stores/session'
import { useUi } from '@/stores/ui'

const session = useSession()
const ui = useUi()
const form = reactive({ about: session.me.about ?? '', locationId: session.me.locationId, phone: session.me.phone ?? '' })
const prefs = reactive({ mailMessages: true, mailSearches: true, mailDigest: false, ...session.me.preferences })
const busy = ref(false)
const dirty = computed(() => form.about !== (session.me.about ?? '') || form.locationId !== session.me.locationId || form.phone !== (session.me.phone ?? ''))

async function save() {
  busy.value = true
  session.me = await api.updateMe({ ...form })
  busy.value = false
  ui.toast('Profil gespeichert', { icon: 'check-circle-fill' })
}
/** Schalter wirken sofort, ohne Speichern-Knopf. */
async function savePrefs() {
  session.me = await api.updateMe({ preferences: { ...prefs } })
}
</script>

<template>
  <div class="wrap settings">
    <div class="page-head"><h1>Einstellungen</h1></div>
    <form class="panel settings__box" @submit.prevent="save">
      <div class="settings__me"><AppAvatar :user="session.me" :size="64" /><div><strong>{{ fullName(session.me) }}</strong><p class="muted">{{ session.me.department }}</p></div></div>
      <p class="settings__sso"><AppIcon name="building" />Name und Abteilung kommen aus dem Firmenkonto und lassen sich hier nicht ändern.</p>
      <label class="field"><span class="field__label">Über dich</span><textarea v-model="form.about" class="input" rows="3" maxlength="240" style="min-height: 96px" placeholder="Womit bist du am Brett unterwegs?" /></label>
      <div class="fgrid">
        <div class="field"><span class="field__label">Dein Standort</span><AppSelect v-model="form.locationId" label="Dein Standort" :options="session.tenant.locations.map((l) => ({ value: l.id, label: l.name }))" /></div>
        <label class="field"><span class="field__label">Durchwahl (freiwillig)</span><input v-model="form.phone" class="input" inputmode="tel" maxlength="24" /></label>
      </div>
      <div class="settings__foot"><AppButton type="submit" :disabled="!dirty" :loading="busy">Speichern</AppButton></div>
    </form>

    <section class="panel settings__box" @change="savePrefs">
      <h2>E-Mails an dich</h2>
      <AppToggle v-model="prefs.mailMessages" label="Neue Nachrichten" hint="Wenn du länger als 10 Minuten nicht online bist" />
      <AppToggle v-model="prefs.mailSearches" label="Treffer zu gespeicherten Suchen" hint="Einmal am Tag gesammelt" />
      <AppToggle v-model="prefs.mailDigest" label="Wochenrückblick" hint="Freitags: was diese Woche neu am Brett hing" />
    </section>
  </div>
</template>

<style>
.settings { max-width: calc(760px + 2 * var(--gutter)); display: grid; gap: var(--s-5); }
.settings .page-head { padding-bottom: 0; }
.settings__box { display: grid; gap: var(--s-5); padding: clamp(20px, 3vw, 32px); }
.settings__box h2 { font-size: 24px; }
.settings__me { display: flex; align-items: center; gap: 18px; }
.settings__me strong { font: 600 24px/1.2 var(--font-display); }
.settings__sso { display: flex; gap: 12px; padding: 13px 18px; border-radius: var(--r-m); background: var(--surface-2); color: var(--ink-2); font-size: 15px; }
.settings__sso .icon { margin-top: 3px; flex: none; }
.settings__foot { display: flex; justify-content: flex-end; }
</style>
