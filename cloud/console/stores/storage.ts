import { defineStore } from 'pinia'

export interface S3Bucket {
  name: string
  zone: string
  objects: string
  size: number
  region: string
  createdAt: string
}

export interface Volume {
  id: string
  name: string
  size: number
  type: 'SSD' | 'HDD' | 'Hybrid'
  state: string
  vmId?: string
  vmName?: string
}

interface StorageState {
  buckets: S3Bucket[]
  volumes: Volume[]
  loading: boolean
  error: string
}

export const useStorageStore = defineStore('storage', {
  state: (): StorageState => ({
    buckets: [],
    volumes: [],
    loading: false,
    error: ''
  }),

  actions: {
    getApiBase(): string {
      const config = useRuntimeConfig()
      const base = (config.public as Record<string, unknown>).apiBase
      return (base !== undefined && base !== null && base !== '') ? base as string : '/api/backend'
    },

    async fetchVolumes() {
      this.loading = true
      this.error = ''
      try {
        const auth = useAuthStore()
        const res = await $fetch<{ count: number; items: Volume[] }>(`${this.getApiBase()}/storage/volumes`, {
          headers: auth.getHeaders(),
          credentials: 'include'
        })
        this.volumes = res.items || []
      } catch (e: unknown) {
        this.error = (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao carregar volumes'
        this.volumes = []
      } finally {
        this.loading = false
      }
    },

    async createVolume(name: string, diskOfferingId: string, zoneId: string): Promise<{ id: string; name: string }> {
      const auth = useAuthStore()
      return $fetch<{ id: string; name: string }>(`${this.getApiBase()}/storage/volumes`, {
        method: 'POST',
        headers: auth.getHeaders(),
        credentials: 'include',
        body: { name, diskOfferingId, zoneId }
      })
    },

    async fetchBuckets() {
      this.loading = true
      this.error = ''
      try {
        const auth = useAuthStore()
        const res = await $fetch<{ count: number; items: S3Bucket[] }>(`${this.getApiBase()}/storage/buckets`, {
          headers: auth.getHeaders(),
          credentials: 'include'
        })
        this.buckets = res.items || []
      } catch (e: unknown) {
        this.error = (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao carregar buckets'
        this.buckets = []
      } finally {
        this.loading = false
      }
    }
  },

  getters: {
    totalS3Usage: (state) => state.buckets.reduce((acc, b) => acc + b.size, 0),
    attachedVolumes: (state) => state.volumes.filter(v => v.state === 'InUse')
  }
})
