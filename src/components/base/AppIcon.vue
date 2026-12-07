<script setup lang="ts">
import { icons, type IconName } from './icons'
defineProps<{ name: IconName }>()
</script>

<template>
  <!-- v-html ist hier sicher: statische SVG-Dateien aus bootstrap-icons -->
  <span class="icon" aria-hidden="true" v-html="icons[name]" />
</template>

<style>
.icon {
  display: inline-flex;
  flex: none;
  width: 1em;
  height: 1em;
  font-size: 1.15em;
  line-height: 1;
}
.icon > svg {
  width: 100%;
  height: 100%;
}
</style>
