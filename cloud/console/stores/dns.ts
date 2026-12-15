import { defineStore } from 'pinia'

export interface DNSZone {
  id: string
  name: string
  type: string
  kind: string
  dnssec: boolean
  serial: number
  notified: boolean
  last_check: number
}

export interface DNSRRSet {
  name: string
  type: string
  ttl: number
  records: DNSRecord[]
}

export interface DNSRecord {
  content: string
  disabled: boolean
  name?: string
  type?: string
  ttl?: number
}

interface DNSState {
  zones: DNSZone[]
  currentZone: string | null
  records: DNSRRSet[]
  loading: boolean
  error: string
}

export const useDNSStore = defineStore('dns', {
  state: (): DNSState => ({
    zones: [],
    currentZone: null,
    records: [],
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
        const res = await $fetch<{ count: number; items: DNSZone[] }>(`${this.getApiBase()}/dns/zones`, {
          headers: auth.getHeaders(),
          credentials: 'include'
        })
        this.zones = res.items || []
      } catch (e: unknown) {
        this.error = (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao carregar zonas DNS'
        this.zones = []
      } finally {
        this.loading = false
      }
    },

    async createZone(name: string, kind: string, nameservers?: string[]): Promise<DNSZone> {
      const auth = useAuthStore()
      return $fetch<DNSZone>(`${this.getApiBase()}/dns/zones`, {
        method: 'POST',
        headers: auth.getHeaders(),
        credentials: 'include',
        body: { name, kind, nameservers }
      })
    },

    async deleteZone(id: string) {
      const auth = useAuthStore()
      await $fetch(`${this.getApiBase()}/dns/zones/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: auth.getHeaders(),
        credentials: 'include'
      })
    },

    async fetchRecords(zoneId: string) {
      this.loading = true
      this.error = ''
      this.currentZone = zoneId
      try {
        const auth = useAuthStore()
        const res = await $fetch<{ zone: string; count: number; items: DNSRRSet[] }>(`${this.getApiBase()}/dns/zones/${encodeURIComponent(zoneId)}/records`, {
          headers: auth.getHeaders(),
          credentials: 'include'
        })
        this.records = res.items || []
      } catch (e: unknown) {
        this.error = (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao carregar registros'
        this.records = []
      } finally {
        this.loading = false
      }
    },

    async createRecord(zoneId: string, name: string, type: string, content: string, ttl?: number) {
      const auth = useAuthStore()
      await $fetch(`${this.getApiBase()}/dns/zones/${encodeURIComponent(zoneId)}/records`, {
        method: 'POST',
        headers: auth.getHeaders(),
        credentials: 'include',
        body: { name, type, content, ttl }
      })
    },

    async deleteRecord(zoneId: string, recordName: string, recordType: string) {
      const auth = useAuthStore()
      await $fetch(`${this.getApiBase()}/dns/zones/${encodeURIComponent(zoneId)}/records/${encodeURIComponent(recordName)}?type=${recordType}`, {
        method: 'DELETE',
        headers: auth.getHeaders(),
        credentials: 'include'
      })
    },

    async updateRecord(zoneId: string, recordName: string, type: string, content: string, ttl?: number) {
      const auth = useAuthStore()
      await $fetch(`${this.getApiBase()}/dns/zones/${encodeURIComponent(zoneId)}/records/${encodeURIComponent(recordName)}`, {
        method: 'PUT',
        headers: auth.getHeaders(),
        credentials: 'include',
        body: { name: recordName, type, content, ttl }
      })
    }
  },

  getters: {
    zoneCount: (state) => state.zones.length
  }
})
