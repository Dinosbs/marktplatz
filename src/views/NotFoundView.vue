<script setup lang="ts">
import AppButton from '@/components/base/AppButton.vue'
import EmptyState from '@/components/base/EmptyState.vue'
</script>

<template>
  <div class="wrap"><EmptyState icon="pin-angle" title="Hier hängt nichts" text="Die Seite gibt es nicht oder nicht mehr."><AppButton to="/">Zur Startseite</AppButton></EmptyState></div>
</template>
