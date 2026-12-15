import { defineStore } from 'pinia'

interface UsageRecord {
  Usageid: string
  Usagetype: number
  Name: string
  Account: string
  Project: string
  Projectid: string
  Startdate: string
  Enddate: string
  Rawusage: string
  Description: string
}

export interface UsageRecordDisplay {
  id: string
  type: string
  name: string
  account: string
  project: string
  startDate: string
  endDate: string
  usage: string
  description: string
  cost: number
}

interface FinOpsState {
  usage: UsageRecord[]
  loading: boolean
  error: string
  exporting: boolean
}

function usageTypeLabel(t: number): string {
  const labels: Record<number, string> = {
    1: 'VM Running', 2: 'IP', 3: 'Network', 4: 'Volume',
    5: 'Template', 6: 'Snapshot', 7: 'Security Group',
    8: 'Load Balancer', 9: 'Port Forwarding', 10: 'VPN',
    11: 'DNS', 12: 'Storage'
  }
  return labels[t] || `Tipo ${t}`
}

function usageTypeCost(usagetype: number, rawusage: string): number {
  const val = parseFloat(rawusage) || 0
  const rates: Record<number, number> = {
    1: 0.05, 2: 0.02, 3: 0.01, 4: 0.005,
    8: 0.03, 12: 0.001
  }
  const rate = rates[usagetype] || 0.01
  return val * rate
}

export const useFinOpsStore = defineStore('finops', {
  state: (): FinOpsState => ({
    usage: [],
    loading: false,
    error: '',
    exporting: false
  }),

  actions: {
    getApiBase(): string {
      const config = useRuntimeConfig()
      const base = (config.public as Record<string, unknown>).apiBase
      return (base !== undefined && base !== null && base !== '') ? base as string : '/api/backend'
    },

    async fetchUsage(opts?: { startDate?: string; endDate?: string }) {
      this.loading = true
      this.error = ''
      try {
        const auth = useAuthStore()
        const params = new URLSearchParams()
        if (opts?.startDate) params.set('startdate', opts.startDate)
        if (opts?.endDate) params.set('enddate', opts.endDate)
        const query = params.toString()
        const url = `${this.getApiBase()}/finops/usage${query ? '?' + query : ''}`
        const res = await $fetch<{ count: number; items: UsageRecord[] }>(url, {
          headers: auth.getHeaders(),
          credentials: 'include'
        })
        this.usage = res.items || []
      } catch (e: unknown) {
        this.error = (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao carregar registros de uso'
        this.usage = []
      } finally {
        this.loading = false
      }
    },

    async exportUsage() {
      this.exporting = true
      try {
        const rows = this.usage.map(u => ({
          id: u.Usageid,
          type: u.Usagetype,
          name: u.Name || '',
          account: u.Account,
          project: u.Project || '',
          start: u.Startdate,
          end: u.Enddate,
          raw: u.Rawusage,
          desc: u.Description
        }))
        const header = 'ID,Tipo,Nome,Conta,Projeto,Inicio,Fim,Uso Bruto,Descricao\n'
        const csv = header + rows.map(r =>
          `"${r.id}","${r.type}","${r.name.replace(/"/g, '""')}","${r.account}","${r.project.replace(/"/g, '""')}","${r.start}","${r.end}","${r.raw}","${r.desc.replace(/"/g, '""')}"`
        ).join('\n')
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = `usage-${new Date().toISOString().split('T')[0]}.csv`
        link.click()
        URL.revokeObjectURL(link.href)
      } finally {
        this.exporting = false
      }
    }
  },

  getters: {
    totalRecords: (state) => state.usage.length,

    usageRecords: (state): UsageRecordDisplay[] => state.usage.map(u => ({
      id: u.Usageid,
      type: usageTypeLabel(u.Usagetype),
      name: u.Name || '',
      account: u.Account,
      project: u.Project || '',
      startDate: u.Startdate,
      endDate: u.Enddate,
      usage: u.Rawusage,
      description: u.Description,
      cost: usageTypeCost(u.Usagetype, u.Rawusage)
    })),

    totalCost: (state): number => {
      let total = 0
      for (const u of state.usage) {
        total += usageTypeCost(u.Usagetype, u.Rawusage)
      }
      return total
    }
  }
})
