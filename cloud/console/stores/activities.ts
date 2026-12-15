import { defineStore } from 'pinia'

export interface ActivityEvent {
  id: string
  created: string
  type: string
  level: string
  description: string
  resourceName?: string
  resourceType?: string
  username?: string
  state?: string
}

interface ActivitiesState {
  events: ActivityEvent[]
  loading: boolean
  error: string
}

export const useActivitiesStore = defineStore('activities', {
  state: (): ActivitiesState => ({
    events: [],
    loading: false,
    error: ''
  }),
  actions: {
    getApiBase(): string {
      const config = useRuntimeConfig()
      const base = (config.public as Record<string, unknown>).apiBase
      return (base !== undefined && base !== null && base !== '') ? base as string : '/api/backend'
    },
    async fetchEvents() {
      this.loading = true
      this.error = ''
      try {
        const res = await $fetch<any>(`${this.getApiBase()}/activities`, { credentials: 'include' })
        this.events = res.items || res.events || []
      } catch (e: any) {
        this.error = e?.data?.error || e?.message || 'Erro ao carregar atividades'
        this.events = []
      } finally {
        this.loading = false
      }
    }
  }
})
