import { defineStore } from 'pinia'

export interface VMInstance {
  id: string
  name: string
  state: string
  ip: string
  vpc: string
  offering: string
  cpu: number
  ram: number
  created: string
  os: 'linux' | 'windows'
  zoneId: string
  group: string
}

export interface Template {
  id: string
  name: string
  displayText: string
  osType: string
  size: number
  zoneId: string
  zoneName: string
  status: string
  isReady: boolean
}

export interface ServiceOffering {
  id: string
  name: string
  displayText: string
  cpuNumber: number
  cpuSpeed: number
  memory: number
  provisioningType: string
}

export interface Zone {
  id: string
  name: string
  networkType: string
  securityGroupsEnabled: boolean
}

export interface Network {
  id: string
  name: string
  displayText: string
  zoneId: string
  zoneName: string
  vpcId: string
  type: string
  cidr: string
  state: string
}

export interface DiskOffering {
  id: string
  name: string
  displayText: string
  diskSize: number
  tags: string
}

interface ComputeState {
  instances: VMInstance[]
  offerings: ServiceOffering[]
  templates: Template[]
  zones: Zone[]
  networks: Network[]
  diskOfferings: DiskOffering[]
  loading: boolean
  error: string
}

export const useComputeStore = defineStore('compute', {
  state: (): ComputeState => ({
    instances: [],
    offerings: [],
    templates: [],
    zones: [],
    networks: [],
    diskOfferings: [],
    loading: false,
    error: ''
  }),

  actions: {
    getApiBase(): string {
      const config = useRuntimeConfig()
      const base = (config.public as Record<string, unknown>).apiBase
      return (base !== undefined && base !== null && base !== '') ? base as string : '/api/backend'
    },

    async fetchInstances() {
      this.loading = true
      this.error = ''
      try {
        const auth = useAuthStore()
        const res = await $fetch<{ count: number; items: VMInstance[] }>(`${this.getApiBase()}/compute/instances`, {
          headers: auth.getHeaders(),
          credentials: 'include'
        })
        this.instances = res.items || []
      } catch (e: unknown) {
        this.error = (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao carregar instâncias'
        this.instances = []
      } finally {
        this.loading = false
      }
    },

    async startInstance(id: string) {
      const auth = useAuthStore()
      await $fetch(`${this.getApiBase()}/compute/start/${id}`, {
        method: 'POST',
        headers: auth.getHeaders(),
        credentials: 'include'
      })
      await this.fetchInstances()
    },

    async stopInstance(id: string) {
      const auth = useAuthStore()
      await $fetch(`${this.getApiBase()}/compute/stop/${id}`, {
        method: 'POST',
        headers: auth.getHeaders(),
        credentials: 'include'
      })
      await this.fetchInstances()
    },

    async rebootInstance(id: string) {
      const auth = useAuthStore()
      await $fetch(`${this.getApiBase()}/compute/reboot/${id}`, {
        method: 'POST',
        headers: auth.getHeaders(),
        credentials: 'include'
      })
      await this.fetchInstances()
    },

    async destroyInstance(id: string) {
      const auth = useAuthStore()
      await $fetch(`${this.getApiBase()}/compute/destroy/${id}`, {
        method: 'POST',
        headers: auth.getHeaders(),
        credentials: 'include'
      })
      await this.fetchInstances()
    },

    async fetchServiceOfferings() {
      const auth = useAuthStore()
      const res = await $fetch<{ count: number; items: ServiceOffering[] }>(`${this.getApiBase()}/compute/serviceofferings`, {
        headers: auth.getHeaders(),
        credentials: 'include'
      })
      this.offerings = res.items || []
    },

    async fetchTemplates() {
      this.loading = true
      this.error = ''
      try {
        const auth = useAuthStore()
        const res = await $fetch<{ count: number; items: Template[] }>(`${this.getApiBase()}/compute/templates`, {
          headers: auth.getHeaders(),
          credentials: 'include'
        })
        this.templates = res.items || []
      } catch (e: unknown) {
        this.error = (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao carregar templates'
        this.templates = []
      } finally {
        this.loading = false
      }
    },

    async fetchZones() {
      const auth = useAuthStore()
      const res = await $fetch<{ count: number; items: Zone[] }>(`${this.getApiBase()}/infra/zones`, {
        headers: auth.getHeaders(),
        credentials: 'include'
      })
      this.zones = res.items || []
    },

    async fetchNetworks() {
      const auth = useAuthStore()
      const res = await $fetch<{ count: number; items: Network[] }>(`${this.getApiBase()}/network/networks`, {
        headers: auth.getHeaders(),
        credentials: 'include'
      })
      this.networks = res.items || []
    },

    async fetchDiskOfferings() {
      const auth = useAuthStore()
      const res = await $fetch<{ count: number; items: DiskOffering[] }>(`${this.getApiBase()}/compute/diskofferings`, {
        headers: auth.getHeaders(),
        credentials: 'include'
      })
      this.diskOfferings = res.items || []
    },

    async deployInstance(params: {
      name: string
      serviceOfferingId: string
      templateId: string
      zoneId: string
      networkIds?: string
      keyPair?: string
      group?: string
    }) {
      const auth = useAuthStore()
      const res = await $fetch<{ id: string; name: string; state: string; ip: string; zoneId: string }>(`${this.getApiBase()}/compute/deploy`, {
        method: 'POST',
        headers: auth.getHeaders(),
        credentials: 'include',
        body: params
      })
      await this.fetchInstances()
      return res
    },

    async resizeInstance(id: string, serviceOfferingId: string) {
      const auth = useAuthStore()
      await $fetch(`${this.getApiBase()}/compute/resize/${id}`, {
        method: 'POST',
        headers: auth.getHeaders(),
        credentials: 'include',
        body: { serviceOfferingId }
      })
      await this.fetchInstances()
    },

    async resetPassword(id: string) {
      const auth = useAuthStore()
      const res = await $fetch<{ password: string }>(`${this.getApiBase()}/compute/resetpassword/${id}`, {
        method: 'POST',
        headers: auth.getHeaders(),
        credentials: 'include'
      })
      return res.password
    },

    async fetchGroups() {
      const auth = useAuthStore()
      const res = await $fetch<{ count: number; items: string[] }>(`${this.getApiBase()}/compute/groups`, {
        headers: auth.getHeaders(),
        credentials: 'include'
      })
      return res.items || []
    },

    async updateInstanceGroup(id: string, group: string) {
      const auth = useAuthStore()
      await $fetch(`${this.getApiBase()}/compute/instances/group/${id}`, {
        method: 'PUT',
        headers: auth.getHeaders(),
        credentials: 'include',
        body: { group }
      })
      await this.fetchInstances()
    }
  },

  getters: {
    runningInstances: (state) => state.instances.filter(i => i.state === 'Running'),
    totalInstances: (state) => state.instances.length,
    runningCount: (state) => state.instances.filter(i => i.state === 'Running').length
  }
})
