/**
 * Wie useQuery, aber seitenweise für lange Listen: `more()` holt nur die nächste Seite und hängt sie an.
 * Beim Zurückkommen wird in einem Rutsch so viel geladen, wie vorher zu sehen war. Sonst passt die Scrollposition nicht.
 */
import { computed, ref, shallowRef, watch } from 'vue'
import type { Page } from '@/types'

interface State {
  items: unknown[]
  total: number
  /** Zuletzt geladene Seite */
  page: number
}

const cache = new Map<string, State>()
const MAX_REFRESH_PAGES = 8

/** Kommt oben eine neue Anzeige dazu, verschieben sich die Seiten: Doppelte weglassen. */
function append<T extends { id: string }>(items: T[], more: T[]): T[] {
  const seen = new Set(items.map((i) => i.id))
  return [...items, ...more.filter((i) => !seen.has(i.id))]
}

export function usePagedQuery<T extends { id: string }>(key: () => string, fetchPage: (page: number, pageSize: number) => Promise<Page<T>>, pageSize = 24) {
  const data = shallowRef<{ items: T[]; total: number; page: number }>()
  const loading = ref(false)
  const loadingMore = ref(false)
  const done = computed(() => Boolean(data.value && data.value.page * pageSize >= data.value.total))
  let token = 0

  function put(k: string, next: NonNullable<typeof data.value>) {
    cache.set(k, next)
    data.value = next
  }

  async function refresh() {
    const k = key()
    const mine = ++token
    const old = cache.get(k)
    const pages = Math.min(MAX_REFRESH_PAGES, old?.page ?? 1)
    loading.value = true
    loadingMore.value = false
    try {
      const res = await fetchPage(1, pages * pageSize)
      if (mine !== token) return
      // Sehr lange Listen: Was hinter den aufgefrischten Seiten lag, bleibt stehen.
      const tail = old && old.page > pages ? append(res.items, (old.items as T[]).slice(pages * pageSize)) : res.items
      put(k, { items: tail, total: res.total, page: Math.max(pages, old?.page ?? 1) })
    } finally {
      if (mine === token) loading.value = false
    }
  }

  async function more() {
    const now = data.value
    if (!now || done.value || loading.value || loadingMore.value) return
    const k = key()
    const mine = token
    loadingMore.value = true
    try {
      const res = await fetchPage(now.page + 1, pageSize)
      if (mine !== token) return
      put(k, { items: append(now.items, res.items), total: res.total, page: now.page + 1 })
    } finally {
      if (mine === token) loadingMore.value = false
    }
  }

  watch(
    key,
    (k) => {
      const hit = cache.get(k)
      if (hit) data.value = hit as NonNullable<typeof data.value>
      void refresh().catch(() => undefined)
    },
    { immediate: true },
  )

  return { data, loading, done, more: () => more().catch(() => undefined) }
}
