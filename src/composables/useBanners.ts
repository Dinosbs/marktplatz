/** Werbebanner des Vorteilsportals. Einmal geladen, überall genutzt. */
import { computed } from 'vue'
import { api } from '@/api'
import { useSession } from '@/stores/session'
import { useQuery } from './useQuery'

export function useBanners() {
  const session = useSession()
  const { data } = useQuery('banners', () => api.getBanners())
  return computed(() => (session.tenant.features.banners ? (data.value ?? []) : []))
}
