<template>
  <div class="card-sk" aria-hidden="true">
    <div class="skeleton" style="aspect-ratio: 4/3; border-radius: 0" />
    <div class="card-sk__b"><div class="skeleton" style="width: 38%; height: 22px" /><div class="skeleton" style="width: 88%" /><div class="skeleton" style="width: 56%" /></div>
  </div>
</template>

<style>
.card-sk { border-radius: var(--r-l); overflow: hidden; background: var(--surface); box-shadow: 0 0 0 1px var(--line); }
.card-sk__b { display: grid; gap: 10px; padding: 18px; }
.card-sk__b .skeleton { height: 16px; }
</style>
