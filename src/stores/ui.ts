/** Globale Oberflächenzustände: Toasts, Rückfragen, Overlays. */
import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import type { IconName } from '@/components/base/icons'
import type { Listing } from '@/types'

export interface Toast {
  id: number
  text: string
  icon?: IconName
  tone?: 'neutral' | 'danger'
  action?: { label: string; to?: string; run?: () => void }
}

export interface ConfirmOptions {
  title: string
  text: string
  confirmLabel: string
  danger?: boolean
}

let nextId = 1

export const useUi = defineStore('ui', () => {
  const toasts = ref<Toast[]>([])
  const searchOpen = ref(false)
  const studioOpen = ref(false)
  /** Offenes Kontaktformular zu einer Anzeige. */
  const contact = shallowRef<{ listing: Listing; mode: 'message' | 'offer' } | null>(null)
  const confirmState = shallowRef<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null)

  function dismiss(id: number) {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  function toast(text: string, opts: Omit<Toast, 'id' | 'text'> = {}) {
    const id = nextId++
    toasts.value = [...toasts.value.slice(-2), { id, text, ...opts }]
    setTimeout(() => dismiss(id), opts.action ? 6000 : 3500)
  }

  function confirm(options: ConfirmOptions): Promise<boolean> {
    return new Promise((resolve) => {
      confirmState.value = {
        ...options,
        resolve: (ok) => {
          confirmState.value = null
          resolve(ok)
        },
      }
    })
  }

  return { toasts, toast, dismiss, searchOpen, studioOpen, contact, confirmState, confirm }
})
