<script setup lang="ts">
import { ref, watch } from 'vue'
import { useUi, type ConfirmOptions } from '@/stores/ui'
import AppButton from './AppButton.vue'
import AppOverlay from './AppOverlay.vue'

const ui = useUi()
/** Letzten Inhalt behalten, damit er beim Ausblenden nicht verschwindet. */
const last = ref<ConfirmOptions>()
watch(
  () => ui.confirmState,
  (s) => s && (last.value = s),
)
</script>

<template>
  <AppOverlay :open="!!ui.confirmState" :title="last?.title" :width="440" @close="ui.confirmState?.resolve(false)">
    <p style="color: var(--ink-2)">{{ last?.text }}</p>
    <template #footer>
      <AppButton variant="secondary" @click="ui.confirmState?.resolve(false)">Abbrechen</AppButton>
      <AppButton :variant="last?.danger ? 'danger' : 'primary'" @click="ui.confirmState?.resolve(true)">{{ last?.confirmLabel }}</AppButton>
    </template>
  </AppOverlay>
</template>
