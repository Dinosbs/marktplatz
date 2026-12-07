/**
 * Kleiner Datencache (stale-while-revalidate): Beim Zurückgehen ist die Seite sofort da,
 * im Hintergrund wird aktualisiert. Nur so klappen Scrollposition und Bild-Übergang.
 */
import { ref, shallowRef, toValue, watch, type MaybeRefOrGetter } from 'vue'

const cache = new Map<string, unknown>()

export function useQuery<T>(key: MaybeRefOrGetter<string>, fetcher: () => Promise<T>) {
  const data = shallowRef<T | undefined>()
  const loading = ref(false)
  const error = ref<Error | null>(null)
  let token = 0

  async function refresh() {
    const k = toValue(key)
    const mine = ++token
    loading.value = true
    error.value = null
    try {
      const res = await fetcher()
      cache.set(k, res)
      if (mine === token) data.value = res
    } catch (e) {
      if (mine === token) error.value = e as Error
    } finally {
      if (mine === token) loading.value = false
    }
  }

  watch(
    () => toValue(key),
    (k) => {
      const hit = cache.get(k) as T | undefined
      if (hit !== undefined) data.value = hit
      void refresh()
    },
    { immediate: true },
  )

  return { data, loading, error, refresh }
}

export const primeCache = (key: string, value: unknown) => void cache.set(key, value)
export const clearCache = () => cache.clear()
