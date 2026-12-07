<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router'
import PortalBand from '@/components/store/PortalBand.vue'
import { useSession } from '@/stores/session'
const session = useSession()
const route = useRoute()
const legal = [
  ['imprint', 'Impressum'],
  ['privacy', 'Datenschutz'],
  ['terms', 'Nutzungsbedingungen'],
  ['accessibility', 'Barrierefreiheit'],
] as const
</script>

<template>
  <div v-if="session.tenant.links.portal && !route.meta.focus" class="wrap ftr__band"><PortalBand /></div>
  <footer class="ftr">
    <div class="wrap ftr__row">
      <p>{{ session.tenant.portalName }} für Mitarbeitende von {{ session.tenant.company }}</p>
      <nav aria-label="Rechtliches">
        <RouterLink to="/hilfe">Hilfe & Spielregeln</RouterLink>
        <a v-for="[key, label] in legal" :key="key" :href="session.tenant.links[key] || '#'">{{ label }}</a>
      </nav>
    </div>
  </footer>
</template>

<style>
.ftr { margin-top: var(--s-20); border-top: 1px solid var(--line); color: var(--ink-3); font-size: 15px; }
.ftr__row { display: flex; flex-wrap: wrap; justify-content: space-between; gap: var(--s-3) var(--s-8); padding-block: var(--s-8); }
.ftr nav { display: flex; flex-wrap: wrap; gap: 6px var(--s-6); }
.ftr a { transition: color var(--t-fast); }
.ftr a:hover { color: var(--brand-text); text-decoration: underline; text-underline-offset: 3px; }
.ftr__band { margin-top: var(--s-20); }
.ftr__band + .ftr { margin-top: var(--s-12); }
</style>
