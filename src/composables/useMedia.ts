import { onScopeDispose, ref } from 'vue'

export function useMedia(query: string) {
  const mq = window.matchMedia(query)
  const matches = ref(mq.matches)
  const on = (e: MediaQueryListEvent) => (matches.value = e.matches)
  mq.addEventListener('change', on)
  onScopeDispose(() => mq.removeEventListener('change', on))
  return matches
}

/** Muss zu --bp-mobile in tokens.css passen. */
export const useIsMobile = () => useMedia('(max-width: 760px)')
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
