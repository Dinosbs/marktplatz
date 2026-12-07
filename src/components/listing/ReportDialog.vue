<script setup lang="ts">
import { ref } from 'vue'
import { api } from '@/api'
import AppButton from '@/components/base/AppButton.vue'
import AppOverlay from '@/components/base/AppOverlay.vue'
import { useUi } from '@/stores/ui'

const props = defineProps<{ open: boolean; listingId: string }>()
const emit = defineEmits<{ close: [] }>()
const ui = useUi()
const reasons = ['Gehört nicht auf den Marktplatz', 'Beleidigend oder anstößig', 'Betrugsverdacht', 'Firmeneigentum', 'Doppelt eingestellt', 'Etwas anderes']
const reason = ref('')
const text = ref('')
const busy = ref(false)

async function send() {
  busy.value = true
  await api.reportListing(props.listingId, reason.value, text.value)
  busy.value = false
  emit('close')
  ui.toast('Danke. Das Moderationsteam schaut sich die Anzeige an.', { icon: 'shield-check' })
  reason.value = text.value = ''
}
</script>

<template>
  <AppOverlay :open="open" title="Anzeige melden" :width="480" @close="emit('close')">
    <div class="report">
      <p class="muted">Deine Meldung ist vertraulich. Die inserierende Person erfährt nicht, wer gemeldet hat.</p>
      <label v-for="r in reasons" :key="r" class="report__opt"><input v-model="reason" type="radio" name="reason" :value="r" />{{ r }}</label>
      <label class="field"><span class="field__label">Möchtest du etwas ergänzen?</span><textarea v-model="text" class="input" rows="2" style="min-height: 80px" /></label>
    </div>
    <template #footer>
      <AppButton variant="secondary" @click="emit('close')">Abbrechen</AppButton>
      <AppButton :disabled="!reason" :loading="busy" @click="send">Melden</AppButton>
    </template>
  </AppOverlay>
</template>

<style>
.report { display: grid; gap: 6px; }
.report .muted { margin-bottom: 10px; }
.report__opt { display: flex; align-items: center; gap: 14px; min-height: 48px; padding: 8px 14px; margin-inline: -14px; border-radius: var(--r-s); cursor: pointer; transition: background var(--t-fast); }
.report__opt:hover { background: var(--brand-softer); }
.report__opt input { width: 20px; height: 20px; margin: 0; accent-color: var(--brand-solid); }
.report .field { margin-top: 12px; }
</style>
