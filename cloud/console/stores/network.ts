import { defineStore } from 'pinia'

export interface VPC {
  id: string
  name: string
  cidr: string
  state: 'Enabled' | 'Disabled'
  vpcName: string
  zone: string
}

export interface FirewallRule {
  id: string
  name: string
  protocol: 'TCP' | 'UDP' | 'ICMP'
  port: string
  sourceCidr: string
  destCidr: string
  state: 'Active' | 'Inactive'
}

export interface LoadBalancer {
  id: string
  name: string
  description: string
  publicIp: string
  publicPort: string
  privatePort: string
  algorithm: string
  state: string
  zoneId: string
}

export interface VPCOffering {
  id: string
  name: string
  displayText: string
  state: string
}

interface NetworkState {
  vpcs: VPC[]
  firewallRules: FirewallRule[]
  loadBalancers: LoadBalancer[]
  vpcOfferings: VPCOffering[]
  loading: boolean
  error: string
}

export const useNetworkStore = defineStore('network', {
  state: (): NetworkState => ({
    vpcs: [],
    firewallRules: [],
    loadBalancers: [],
    vpcOfferings: [],
    loading: false,
    error: ''
  }),

  actions: {
    getApiBase(): string {
      const config = useRuntimeConfig()
      const base = (config.public as Record<string, unknown>).apiBase
      return (base !== undefined && base !== null && base !== '') ? base as string : '/api/backend'
    },

    async fetchVPCs() {
      this.loading = true
      this.error = ''
      try {
        const auth = useAuthStore()
        const res = await $fetch<{ count: number; items: VPC[] }>(`${this.getApiBase()}/network/vpcs`, {
          headers: auth.getHeaders(),
          credentials: 'include'
        })
        this.vpcs = res.items || []
      } catch (e: unknown) {
        this.error = (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao carregar VPCs'
        this.vpcs = []
      } finally {
        this.loading = false
      }
    },

    async fetchFirewallRules() {
      this.loading = true
      try {
        const auth = useAuthStore()
        const res = await $fetch<{ count: number; items: FirewallRule[] }>(`${this.getApiBase()}/network/firewall`, {
          headers: auth.getHeaders(),
          credentials: 'include'
        })
        this.firewallRules = res.items || []
      } catch (e: unknown) {
        this.error = (e as { data?: { error?: string } })?.data?.error || 'Erro ao carregar regras de firewall'
        this.firewallRules = []
      } finally {
        this.loading = false
      }
    },

    async fetchLoadBalancers() {
      this.loading = true
      this.error = ''
      try {
        const auth = useAuthStore()
        const res = await $fetch<{ count: number; items: LoadBalancer[] }>(`${this.getApiBase()}/network/loadbalancers`, {
          headers: auth.getHeaders(),
          credentials: 'include'
        })
        this.loadBalancers = res.items || []
      } catch (e: unknown) {
        this.error = (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao carregar load balancers'
        this.loadBalancers = []
      } finally {
        this.loading = false
      }
    },

    async fetchVPCOfferings() {
      try {
        const auth = useAuthStore()
        const res = await $fetch<{ count: number; items: VPCOffering[] }>(`${this.getApiBase()}/network/vpcofferings`, {
          headers: auth.getHeaders(),
          credentials: 'include'
        })
        this.vpcOfferings = res.items || []
      } catch {
        this.vpcOfferings = []
      }
    },

    async createVPC(name: string, displayText: string, cidr: string, zoneId: string, vpcOfferingId: string): Promise<{ id: string; name: string }> {
      const auth = useAuthStore()
      return $fetch<{ id: string; name: string }>(`${this.getApiBase()}/network/vpcs`, {
        method: 'POST',
        headers: auth.getHeaders(),
        credentials: 'include',
        body: { name, displayText, cidr, zoneId, vpcOfferingId }
      })
    },

    async createNetwork(name: string, displayText: string, zoneId: string, networkOfferingId: string, vpcId?: string, gateway?: string, netmask?: string): Promise<{ id: string; name: string }> {
      const auth = useAuthStore()
      return $fetch<{ id: string; name: string }>(`${this.getApiBase()}/network/networks`, {
        method: 'POST',
        headers: auth.getHeaders(),
        credentials: 'include',
        body: { name, displayText, zoneId, networkOfferingId, vpcId, gateway, netmask }
      })
    },

    async createFirewallRule(protocol: string, startPort: number, endPort: number, cidrList: string): Promise<{ id: string; name: string }> {
      const auth = useAuthStore()
      return $fetch<{ id: string; name: string }>(`${this.getApiBase()}/network/firewall`, {
        method: 'POST',
        headers: auth.getHeaders(),
        credentials: 'include',
        body: { protocol, startPort, endPort, cidrList }
      })
    },

    async fetchAll() {
      await Promise.all([this.fetchVPCs(), this.fetchFirewallRules()])
    }
  }
})
