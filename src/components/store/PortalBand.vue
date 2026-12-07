<script setup lang="ts">
/** Abschluss jeder Seite: Wer hier nichts findet, landet mit einem Klick in der Vorteilswelt. */
import AppIcon from '@/components/base/AppIcon.vue'
import PortalButton from './PortalButton.vue'
</script>

<template>
  <section class="pband" aria-labelledby="pband-title">
    <AppIcon name="bag" class="pband__deco" />
    <div class="pband__text">
      <h2 id="pband-title">Lieber neu statt gebraucht?</h2>
      <p>In der Vorteilswelt gibt es Rabatte nur für Mitarbeitende: auf Reisen, Technik, Mode und vieles mehr.</p>
    </div>
    <PortalButton size="l" arrow />
  </section>
</template>

<style>
.pband { position: relative; display: flex; align-items: center; justify-content: space-between; gap: var(--s-5) var(--s-10); overflow: hidden; padding: clamp(26px, 3.2vw, 44px) clamp(22px, 4vw, 56px); border-radius: var(--r-xl); background: var(--brand-deep); color: #fff; }
.pband h2 { font-size: var(--fs-2xl); color: inherit; }
.pband p { margin-top: 6px; max-width: 54ch; color: rgb(255 255 255 / 0.8); text-wrap: pretty; }
.pband > * { position: relative; }
.pband .portal-btn { flex: none; }
.pband .pband__deco { position: absolute; right: 22%; top: 50%; font-size: 260px; color: #fff; opacity: 0.05; transform: translateY(-46%) rotate(-12deg); transition: transform 900ms var(--ease-out); pointer-events: none; }
.pband:hover .pband__deco { transform: translateY(-52%) rotate(-4deg); }
@media (max-width: 760px) {
  .pband { flex-direction: column; align-items: stretch; }
  .pband .pband__deco { right: -40px; top: 34%; }
}
</style>
