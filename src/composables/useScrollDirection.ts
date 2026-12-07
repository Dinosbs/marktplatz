/** Kopfzeile: schrumpft beim Scrollen, Navigation verschwindet abwärts und kommt aufwärts zurück. */
import { onBeforeUnmount, onMounted, ref } from 'vue'

export function useScrollDirection() {
  const scrolled = ref(false)
  const hidden = ref(false)
  let last = 0

  function onScroll() {
    const y = window.scrollY
    scrolled.value = y > 12
    if (Math.abs(y - last) < 8) return
    hidden.value = y > last && y > 160
    last = y
  }

  onMounted(() => window.addEventListener('scroll', onScroll, { passive: true }))
  onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))
  return { scrolled, hidden }
}
