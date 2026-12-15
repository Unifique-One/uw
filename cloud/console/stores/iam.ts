import { defineStore } from 'pinia'

interface IAMUser {
  id: string
  name: string
  email: string
  role: string
  status: string
  lastLogin: string
  roleClass: string
  statusClass: string
}

interface IAMRole {
  id: string
  name: string
  description: string
  permissions: string[]
}

interface IAMAccount {
  id: string
  name: string
  email: string
  domain: string
  state: string
  vmCount: number
  ipCount: number
  volumeCount: number
}

interface IAMState {
  users: IAMUser[]
  roles: IAMRole[]
  accounts: IAMAccount[]
  loading: boolean
  saving: boolean
  savingRole: boolean
  savingAccount: boolean
  error: string
  showCreateModal: boolean
  showEditModal: boolean
  showCreateRoleModal: boolean
  showCreateAccountModal: boolean
  editingUser: IAMUser | null
  formUser: { name: string; email: string; role: string; password: string }
  formRole: { name: string; description: string; permissions: string[] }
  formAccount: { name: string; email: string; domain: string }
  roleOptions: string[]
  availablePermissions: string[]
}

export const useIAMStore = defineStore('iam', {
  state: (): IAMState => ({
    users: [],
    roles: [
      { id: '1', name: 'Project Admin', description: 'Full access to project resources', permissions: ['compute.read', 'compute.write', 'storage.read', 'storage.write', 'network.read', 'network.write', 'iam.read', 'iam.write'] },
      { id: '2', name: 'Developer', description: 'Can manage compute and storage resources', permissions: ['compute.read', 'compute.write', 'storage.read', 'storage.write', 'network.read'] },
      { id: '3', name: 'Viewer', description: 'Read-only access to project resources', permissions: ['compute.read', 'storage.read', 'network.read'] }
    ],
    accounts: [],
    loading: false,
    saving: false,
    savingRole: false,
    savingAccount: false,
    error: '',
    showCreateModal: false,
    showEditModal: false,
    showCreateRoleModal: false,
    showCreateAccountModal: false,
    editingUser: null,
    formUser: { name: '', email: '', role: '', password: '' },
    formRole: { name: '', description: '', permissions: [] },
    formAccount: { name: '', email: '', domain: 'ROOT' },
    roleOptions: ['Project Admin', 'Developer', 'Viewer'],
    availablePermissions: [
      'compute.read', 'compute.write',
      'storage.read', 'storage.write',
      'network.read', 'network.write',
      'iam.read', 'iam.write',
      'finops.read'
    ]
  }),

  actions: {
    getApiBase(): string {
      const config = useRuntimeConfig()
      const base = (config.public as Record<string, unknown>).apiBase
      return (base !== undefined && base !== null && base !== '') ? base as string : '/api/backend'
    },

    async fetchUsers(projectId: string) {
      this.loading = true
      this.error = ''
      try {
        const auth = useAuthStore()
        const res = await $fetch<any>(`${this.getApiBase()}/iam/users`, {
          headers: auth.getHeaders(),
          credentials: 'include'
        })
        const list = res.items || res.results || []
        this.users = list.map((u: any) => {
          const name = u.name || u.username || u.email || 'Usuário'
          const role = u.is_superuser ? 'Admin' : (u.groups?.[0]?.name || u.role || 'Viewer')
          const status = (u.is_active === false || u.status === 'disabled') ? 'Inactive' : 'Active'
          return {
            id: String(u.pk ?? u.id ?? u.username ?? ''),
            name,
            email: u.email || '',
            role,
            status,
            lastLogin: u.last_login ? new Date(u.last_login).toLocaleString('pt-BR') : '-',
            roleClass: role === 'Admin' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
              : role === 'Developer' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
            statusClass: status === 'Active'
              ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
              : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300'
          } as IAMUser
        })
      } catch (e: unknown) {
        this.error = (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao carregar usuários'
        this.users = []
      } finally {
        this.loading = false
      }
    },

    async fetchRoles(projectId: string) {
      this.loading = true
      try {
        const auth = useAuthStore()
        const res = await $fetch<any>(`${this.getApiBase()}/iam/groups`, {
          headers: auth.getHeaders(),
          credentials: 'include'
        })
        const list = res.items || res.results || []
        if (list.length) {
          this.roles = list.map((g: any) => ({
            id: String(g.pk ?? g.id ?? g.name),
            name: g.name,
            description: g.attributes?.description || 'Grupo do IDP',
            permissions: g.attributes?.permissions || []
          }))
        }
      } catch {
        // keep default roles
      } finally {
        this.loading = false
      }
    },

    async fetchAccounts(projectId: string) {
      this.loading = true
      this.error = ''
      try {
        const auth = useAuthStore()
        // contas = tenants/grupos do IDP
        const res = await $fetch<any>(`${this.getApiBase()}/iam/groups`, {
          headers: auth.getHeaders(),
          credentials: 'include'
        })
        const list = res.items || res.results || []
        this.accounts = list.filter((g:any)=>String(g.name||'').startsWith('tenant-') || !String(g.name||'').startsWith('authentik')).map((g:any) => ({
          id: String(g.pk ?? g.id ?? g.name),
          name: g.name,
          email: '-',
          domain: g.name,
          state: 'enabled',
          vmCount: 0, ipCount: 0, volumeCount: 0
        }))
      } catch (e: unknown) {
        this.error = (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao carregar contas'
        this.accounts = []
      } finally {
        this.loading = false
      }
    },

    async saveUser() {
      this.saving = true
      try {
        const auth = useAuthStore()
        await $fetch(`${this.getApiBase()}/iam/users`, {
          method: 'POST',
          headers: auth.getHeaders(),
          credentials: 'include',
          body: this.formUser
        })
        this.closeModal()
        await this.fetchUsers('')
      } catch (e: unknown) {
        this.error = (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao salvar usuário'
      } finally {
        this.saving = false
      }
    },

    async saveRole() {
      this.savingRole = true
      try {
        const auth = useAuthStore()
        await $fetch(`${this.getApiBase()}/iam/roles`, {
          method: 'POST',
          headers: auth.getHeaders(),
          credentials: 'include',
          body: this.formRole
        })
        this.closeRoleModal()
        await this.fetchRoles('')
      } catch (e: unknown) {
        this.error = (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao salvar role'
      } finally {
        this.savingRole = false
      }
    },

    async saveAccount() {
      this.savingAccount = true
      try {
        const auth = useAuthStore()
        await $fetch(`${this.getApiBase()}/iam/accounts`, {
          method: 'POST',
          headers: auth.getHeaders(),
          credentials: 'include',
          body: this.formAccount
        })
        this.closeAccountModal()
        await this.fetchAccounts('')
      } catch (e: unknown) {
        this.error = (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao criar conta'
      } finally {
        this.savingAccount = false
      }
    },

    closeModal() {
      this.showCreateModal = false
      this.showEditModal = false
      this.editingUser = null
      this.formUser = { name: '', email: '', role: '', password: '' }
    },

    closeRoleModal() {
      this.showCreateRoleModal = false
      this.formRole = { name: '', description: '', permissions: [] }
    },

    closeAccountModal() {
      this.showCreateAccountModal = false
      this.formAccount = { name: '', email: '', domain: 'ROOT' }
    }
  },

  getters: {
    activeUsers: (state) => state.users.filter(u => u.status === 'Active' || u.status === 'enabled'),
    totalAccounts: (state) => state.accounts.length
  }
})
