import { defineStore } from 'pinia'

export interface ResourceLimit {
  type: number
  typeName: string
  max: number
  account: string
}

const LIMIT_LABELS: Record<string, { label: string; icon: string }> = {
  '0': { label: 'Instâncias (VM)', icon: 'i-lucide-monitor' },
  '1': { label: 'IPs Públicos', icon: 'i-lucide-globe' },
  '2': { label: 'Volumes', icon: 'i-lucide-hard-drive' },
  '3': { label: 'Snapshots', icon: 'i-lucide-camera' },
  '4': { label: 'Templates', icon: 'i-lucide-file-code' },
  '5': { label: 'Grupos de Segurança', icon: 'i-lucide-shield' },
  '6': { label: 'Redes', icon: 'i-lucide-network' },
  '7': { label: 'VPCs', icon: 'i-lucide-layers' },
  '8': { label: 'CPU (GHz)', icon: 'i-lucide-cpu' },
  '9': { label: 'Memória (GB)', icon: 'i-lucide-database' },
  '10': { label: 'Load Balancers', icon: 'i-lucide-shuffle' },
  '11': { label: 'Regras de Firewall', icon: 'i-lucide-flame' },
  '12': { label: 'Port Forwarding', icon: 'i-lucide-arrow-right-left' },
  '13': { label: 'VPNs', icon: 'i-lucide-wifi' },
  '14': { label: 'Armazenamento Primário (GB)', icon: 'i-lucide-database' },
  '15': { label: 'Armazenamento Secundário (GB)', icon: 'i-lucide-archive' }
}

interface LimitsState {
  limits: ResourceLimit[]
  loading: boolean
  error: string
}

export const useLimitsStore = defineStore('limits', {
  state: (): LimitsState => ({
    limits: [],
    loading: false,
    error: ''
  }),

  actions: {
    getApiBase(): string {
      const config = useRuntimeConfig()
      const base = (config.public as Record<string, unknown>).apiBase
      return (base !== undefined && base !== null && base !== '') ? base as string : '/api/backend'
    },

    async fetchLimits() {
      this.loading = true
      this.error = ''
      try {
        const auth = useAuthStore()
        const res = await $fetch<{ count: number; items: ResourceLimit[] }>(`${this.getApiBase()}/limits`, {
          headers: auth.getHeaders(),
          credentials: 'include'
        })
        this.limits = res.items || []
      } catch (e: unknown) {
        this.error = (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao carregar limites'
        this.limits = []
      } finally {
        this.loading = false
      }
    }
  },

  getters: {
    limitInfo: (state) => (type: number) => {
      return LIMIT_LABELS[String(type)] || { label: `Tipo ${type}`, icon: 'i-lucide-help-circle' }
    },
    activeLimits: (state) => state.limits.filter(l => l.max >= 0)
  }
})
