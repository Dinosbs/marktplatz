<script setup lang="ts">
/** Fotos: Dateien wählen oder hineinziehen, umsortieren, Titelbild bestimmen. */
import { ref } from 'vue'
import { api } from '@/api'
import AppIcon from '@/components/base/AppIcon.vue'
import { imageUrl } from '@/lib/images'
import { useUi } from '@/stores/ui'

const props = withDefaults(defineProps<{ max?: number; recommended?: boolean }>(), { max: 20 })
const model = defineModel<string[]>({ required: true })
const ui = useUi()
const over = ref(false)
const pending = ref(0)
const picker = ref<HTMLInputElement>()
const dragged = ref<string>()

async function add(files: FileList | File[]) {
  const free = props.max - model.value.length
  const list = [...files].filter((f) => f.type.startsWith('image/'))
  if (list.length > free) ui.toast(`Mehr als ${props.max} Fotos gehen nicht.`)
  for (const f of list.slice(0, free)) {
    pending.value++
    try {
      const url = await api.uploadImage(f)
      model.value = [...model.value, url]
    } catch {
      ui.toast(`„${f.name}“ ließ sich nicht öffnen. Bitte JPG, PNG oder WebP nehmen.`, { tone: 'danger' })
    } finally {
      pending.value--
    }
  }
}
function onPick(e: Event) {
  const el = e.target as HTMLInputElement
  if (el.files) void add(el.files)
  el.value = ''
}
function onDrop(e: DragEvent) {
  over.value = false
  if (e.dataTransfer?.files.length) void add(e.dataTransfer.files)
}
function move(src: string, to: number) {
  const rest = model.value.filter((x) => x !== src)
  rest.splice(to, 0, src)
  model.value = rest
}
function dragOver(target: string) {
  if (dragged.value && dragged.value !== target) move(dragged.value, model.value.indexOf(target))
}
</script>

<template>
  <div :class="['photos', { 'photos--over': over, 'photos--filled': model.length || pending }]" @dragover.prevent="over = !dragged" @dragleave.self="over = false" @drop.prevent="onDrop">
    <input ref="picker" type="file" accept="image/*" multiple hidden @change="onPick" />
    <button v-if="!model.length && !pending" type="button" class="photos__zone" @click="picker?.click()">
      <span class="photos__pics" aria-hidden="true"><i /><i /><i><AppIcon name="camera" /></i></span>
      <strong>{{ over ? 'Loslassen' : 'Fotos hinzufügen' }}</strong>
      <span class="muted">{{ recommended ? 'Hierher ziehen oder auswählen. Mit Foto meldet sich eher jemand.' : 'Freiwillig. Hierher ziehen oder auswählen.' }}</span>
    </button>
    <TransitionGroup v-else name="flip" tag="ul" class="photos__grid">
      <li v-for="(src, i) in model" :key="src" draggable="true" :class="{ dragging: dragged === src }" @dragstart="dragged = src" @dragend="dragged = undefined" @dragenter="dragOver(src)" @dragover.prevent>
        <img :src="imageUrl(src)" :alt="`Foto ${i + 1}`" />
        <span v-if="i === 0" class="photos__main">Titelbild</span>
        <button v-else type="button" class="photos__main photos__main--set" @click="move(src, 0)">Als Titelbild</button>
        <button type="button" class="photos__x" :aria-label="`Foto ${i + 1} entfernen`" @click="model = model.filter((x) => x !== src)"><AppIcon name="x-lg" /></button>
      </li>
      <li v-for="n in pending" :key="`p${n}`" class="skeleton" />
      <li v-if="model.length < max" key="add"><button type="button" class="photos__add" aria-label="Weitere Fotos hinzufügen" @click="picker?.click()"><AppIcon name="plus-lg" /></button></li>
    </TransitionGroup>
  </div>
</template>

<style>
.photos { border-radius: var(--r-l); transition: box-shadow var(--t-base); }
.photos--over { box-shadow: 0 0 0 3px var(--brand); }
.photos__zone { display: grid; justify-items: center; gap: 4px; width: 100%; padding: 34px 20px 30px; border-radius: var(--r-l); background: var(--surface-2); text-align: center; transition: background var(--t-base); }
.photos__zone:hover,
.photos--over .photos__zone { background: var(--brand-soft); }
.photos__zone strong { font: 600 21px/1.3 var(--font-display); }
.photos__pics { position: relative; width: 110px; height: 78px; margin-bottom: 10px; }
.photos__pics i { position: absolute; left: 19px; top: 6px; display: grid; place-items: center; width: 72px; height: 62px; border-radius: var(--r-s); background: var(--surface); box-shadow: var(--shadow-1), 0 0 0 1px var(--line); color: var(--brand-text); font-size: 23px; transition: transform 460ms var(--ease-spring); }
.photos__pics i:nth-child(1) { transform: rotate(-9deg) translateX(-9px); }
.photos__pics i:nth-child(2) { transform: rotate(7deg) translateX(9px); }
.photos__zone:hover i:nth-child(1),
.photos--over i:nth-child(1) { transform: rotate(-17deg) translate(-24px, 2px); }
.photos__zone:hover i:nth-child(2),
.photos--over i:nth-child(2) { transform: rotate(15deg) translate(24px, 2px); }
.photos__zone:hover i:nth-child(3),
.photos--over i:nth-child(3) { transform: translateY(-7px); }
.photos__grid { position: relative; display: grid; grid-template-columns: repeat(auto-fill, minmax(132px, 1fr)); gap: 10px; }
.photos__grid li { position: relative; aspect-ratio: 4 / 3; border-radius: var(--r-m); overflow: hidden; background: var(--surface-2); cursor: grab; }
.photos__grid li.dragging { opacity: 0.35; }
.photos__grid img { width: 100%; height: 100%; object-fit: cover; pointer-events: none; }
.photos__main { position: absolute; left: 0; bottom: 10px; padding: 3px 11px; border-radius: 0 var(--r-xs) var(--r-xs) 0; background: var(--brand-solid); color: var(--on-brand); font: 600 14px/1.4 var(--font-display); }
.photos__main--set { background: rgb(12 18 22 / 0.72); color: #fff; opacity: 0; transform: translateX(-12px); transition: opacity var(--t-fast), transform 320ms var(--ease-spring); }
.photos__grid li:hover .photos__main--set,
.photos__main--set:focus-visible { opacity: 1; transform: none; }
.photos__x { position: absolute; right: 7px; top: 7px; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; background: rgb(12 18 22 / 0.66); color: #fff; font-size: 12px; transition: background var(--t-fast), transform 320ms var(--ease-spring); }
.photos__x:hover { background: var(--danger); transform: scale(1.1); }
.photos__add { display: grid; place-items: center; width: 100%; height: 100%; font-size: 24px; color: var(--brand-text); transition: background var(--t-fast); }
.photos__add:hover { background: var(--brand-soft); }
@media (hover: none) {
  .photos__main--set { opacity: 1; transform: none; }
}
</style>
