import { defineStore } from 'pinia'

export interface Project {
  id: string
  name: string
  description?: string
  status: 'active' | 'suspended' | 'terminated'
  accountId: string
  domain: string
  resourceCount?: number
}

interface ProjectState {
  currentProject: Project | null
  projects: Project[]
  loading: boolean
  error: string
}

export const useProjectStore = defineStore('project', {
  state: (): ProjectState => ({
    currentProject: null,
    projects: [],
    loading: false,
    error: ''
  }),

  actions: {
    getApiBase(): string {
      const config = useRuntimeConfig()
      const base = (config.public as Record<string, unknown>).apiBase
      return (base !== undefined && base !== null && base !== '') ? base as string : '/api/backend'
    },

    setCurrentProject(project: Project) {
      this.currentProject = project
    },

    async fetchProjects() {
      this.loading = true
      this.error = ''
      try {
        const auth = useAuthStore()
        const res = await $fetch<any>(`${this.getApiBase()}/projects`, {
          headers: auth.getHeaders()
        })
        this.projects = res.items || res.projects || []
      } catch (e: unknown) {
        this.error = (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao carregar projetos'
        this.projects = []
      } finally {
        this.loading = false
      }
    },

    async createProject(name: string, displayText: string) {
      const auth = useAuthStore()
      const res = await $fetch<any>(`${this.getApiBase()}/projects`, {
        method: 'POST',
        headers: auth.getHeaders(),
        body: { name, description: displayText, status: 'active' }
      })
      await this.fetchProjects()
      return res
    }
  }
})
