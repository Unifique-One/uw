import { defineStore } from 'pinia'
import type { ComputedRef } from 'vue'

interface ServerlessFunction {
  name: string
  namespace: string
  version: string
  publish: boolean
  annotations: Array<{ key: string; value: unknown }>
  parameters: Array<{ key: string; value: unknown }>
  limits: { timeout: number; memory: number; logsize: number }
  exec: { kind: string; code?: string; binary?: boolean }
}

interface ServerlessState {
  functions: ServerlessFunction[]
  loading: boolean
  error: string
}

export const useServerlessStore = defineStore('serverless', {
  state: (): ServerlessState => ({
    functions: [],
    loading: false,
    error: ''
  }),

  actions: {
    getApiBase(): string {
      return ''
    },

    async fetchFunctions() {
      this.loading = true
      this.error = ''
      try {
        const data = await $fetch<any>(`/api/backend/serverless/functions`, {
          credentials: 'include'
        })
        this.functions = Array.isArray(data) ? data : (data.items || [])
      } catch (e: unknown) {
        this.error = (e as { data?: { error?: string } })?.data?.error || 'Erro ao carregar funções'
        this.functions = []
      } finally {
        this.loading = false
      }
    },

    async invokeFunction(name: string, payload: Record<string, unknown> = {}) {
      try {
        return await $fetch(`/api/serverless/functions/${name}/invoke`, {
          method: 'POST',
          body: payload,
          credentials: 'include'
        })
      } catch (e: unknown) {
        throw new Error((e as { data?: { error?: string } })?.data?.error || 'Erro ao invocar função')
      }
    },

    async getFunction(name: string) {
      try {
        return await $fetch<ServerlessFunction>(`/api/serverless/functions/${name}`, {
          credentials: 'include'
        })
      } catch (e: unknown) {
        throw new Error((e as { data?: { error?: string } })?.data?.error || 'Erro ao carregar função')
      }
    },

    async deleteFunction(name: string) {
      try {
        await $fetch(`/api/serverless/functions/${name}`, {
          method: 'DELETE',
          credentials: 'include'
        })
        this.functions = this.functions.filter(f => f.name !== name)
      } catch (e: unknown) {
        throw new Error((e as { data?: { error?: string } })?.data?.error || 'Erro ao excluir função')
      }
    }
  },

  getters: {
    publishedFunctions(state): ServerlessFunction[] {
      return state.functions.filter(f => f.publish)
    },
    getAnnotation(state): (fn: ServerlessFunction, key: string) => unknown {
      return (fn: ServerlessFunction, key: string) => {
        const ann = fn.annotations?.find(a => a.key === key)
        return ann?.value
      }
    }
  }
})

export type { ServerlessFunction }
