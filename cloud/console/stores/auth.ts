import { defineStore } from 'pinia'

interface User {
  id: string
  username: string
  email: string
  role: 'admin' | 'operator' | 'developer' | 'viewer'
}

interface AuthState {
  isAuthenticated: boolean
  user: User | null
  token: string
  loginError: string
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => {
    const savedUser = typeof localStorage !== 'undefined' ? localStorage.getItem('console_user') : null
    return {
      isAuthenticated: !!savedUser,
      user: savedUser ? {
        id: savedUser,
        username: savedUser,
        email: `${savedUser}@unifique.cloud`,
        role: 'admin'
      } as User : null,
      token: savedUser ? 'cookie' : '',
      loginError: ''
    }
  },

  actions: {
    getApiBase(): string {
      const config = useRuntimeConfig()
      const base = (config.public as Record<string, unknown>).apiBase
      return (base !== undefined && base !== null && base !== '') ? base as string : ''
    },

    async login(username: string, password: string, authType: string = 'cloud') {
      this.loginError = ''
      try {
        const res = await $fetch<{ token: string; username: string }>(`${this.getApiBase()}/api/login`, {
          method: 'POST',
          body: { username, password },
          credentials: 'include'
        })
        this.token = res.token
        this.isAuthenticated = true
        this.user = {
          id: res.username,
          username: res.username,
          email: `${res.username}@unifique.cloud`,
          role: 'admin'
        }
        localStorage.setItem('console_user', res.username)
      } catch (e: unknown) {
        this.token = ''
        const msg = (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Falha na autenticação'
        throw new Error(msg)
      }
    },

    async checkSession() {
      const savedUser = localStorage.getItem('console_user')
      if (!savedUser) {
        this.isAuthenticated = false
        this.user = null
        this.token = ''
        return
      }
      try {
        // Sessão real do IDP (same-origin). 200 => logado; 401/403 => deslogado de verdade.
        const me = await $fetch<any>('/api/v3/core/users/me/', {
          credentials: 'include'
        })
        const u = me?.user || me
        const username = u?.username || u?.email || savedUser
        this.isAuthenticated = true
        this.token = this.token || 'session'
        this.user = {
          id: String(u?.pk || username),
          username,
          email: u?.email || `${username}@unifique.cloud`,
          role: 'admin'
        }
        localStorage.setItem('console_user', username)
      } catch (e: any) {
        const status = e?.response?.status ?? e?.status
        if (status === 401 || status === 403) {
          // IDP confirmou que a sessão expirou/invalidou
          this.clearSession()
        } else {
          // Erro transitório / IDP indisponível: mantém sessão local (não desloga o usuário)
          this.isAuthenticated = true
          this.token = this.token || 'session'
          this.user = this.user || { id: savedUser, username: savedUser, email: `${savedUser}@unifique.cloud`, role: 'admin' as const }
        }
      }
    },

    async logout() {
      try {
        await $fetch(`${this.getApiBase()}/api/logout`, {
          method: 'POST',
          credentials: 'include'
        })
      } catch { /* ignore */ }
      this.clearSession()
    },

    clearSession() {
      this.isAuthenticated = false
      this.user = null
      this.token = ''
      localStorage.removeItem('console_user')
    },

    getHeaders(): Record<string, string> {
      if (this.token && this.token !== 'cookie') {
        return { 'X-Session-Token': this.token }
      }
      return {}
    },

    // MFA TOTP
    async setupMFA(): Promise<{ secretCode: string }> {
      const res = await $fetch<{ userId: string; username: string; secretCode: string }>(`${this.getApiBase()}/api/mfa/setup`, {
        method: 'POST',
        headers: this.getHeaders(),
        credentials: 'include'
      })
      return { secretCode: res.secretCode }
    },

    async verifyMFA(code: string): Promise<boolean> {
      const res = await $fetch<{ valid: boolean }>(`${this.getApiBase()}/api/mfa/verify`, {
        method: 'POST',
        headers: this.getHeaders(),
        credentials: 'include',
        body: { code }
      })
      return res.valid
    },

    async disableMFA() {
      await $fetch(`${this.getApiBase()}/api/mfa/disable`, {
        method: 'POST',
        headers: this.getHeaders(),
        credentials: 'include'
      })
    }
  },

  getters: {
    currentUser: (state) => state.user,
    isAdmin: (state) => state.user?.role === 'admin',
    userInitials: (state) => {
      const username = state.user?.username || ''
      return username.charAt(0).toUpperCase() || '?'
    }
  }
})
