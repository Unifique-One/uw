import { defineStore } from 'pinia'

export interface Zone {
  id: string
  name: string
  networkType: string
  securityGroupsEnabled: boolean
}

interface InfraState {
  zones: Zone[]
  loading: boolean
  error: string
}

export const useInfraStore = defineStore('infra', {
  state: (): InfraState => ({
    zones: [],
    loading: false,
    error: ''
  }),

  actions: {
    getApiBase(): string {
      const config = useRuntimeConfig()
      const base = (config.public as Record<string, unknown>).apiBase
      return (base !== undefined && base !== null && base !== '') ? base as string : '/api/backend'
    },

    async fetchZones() {
      this.loading = true
      this.error = ''
      try {
        const auth = useAuthStore()
        const res = await $fetch<{ count: number; items: Zone[] }>(`${this.getApiBase()}/infra/zones`, {
          headers: auth.getHeaders()
        })
        this.zones = res.items || []
      } catch (e: unknown) {
        this.error = (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao carregar zonas'
        this.zones = []
      } finally {
        this.loading = false
      }
    }
  },

  getters: {
    zoneCount: (state) => state.zones.length
  }
})
