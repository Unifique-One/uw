<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-slate-800 dark:text-slate-100">Configurações da Conta</h1>
        <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Gerencie suas credenciais e chaves SSH</p>
      </div>
    </div>

<div class="card dark:bg-slate-800 dark:border-slate-700 p-6">
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <UIcon name="i-lucide-key" class="w-5 h-5" />
          Chaves SSH
        </h2>
        <UButton @click="showAddKeyModal = true" size="sm" class="btn-primary">
          <UIcon name="i-lucide-plus" class="w-4 h-4 mr-2" />
          Adicionar Chave
        </UButton>
      </div>

      <div v-if="sshLoading" class="flex justify-center py-8">
        <UIcon name="i-lucide-loader-2" class="w-6 h-6 text-unifique-blue animate-spin" />
      </div>

      <div v-else-if="sshError" class="text-red-500 text-xs py-4">
        {{ sshError }}
      </div>

      <div v-else-if="sshKeys.length === 0" class="text-center py-8 text-slate-500 dark:text-slate-400">
        <UIcon name="i-lucide-key-round" class="w-12 h-12 mx-auto mb-3 opacity-30" />
        <p class="text-sm">Nenhuma chave SSH cadastrada</p>
      </div>

      <div v-else class="space-y-3">
        <div v-for="key in sshKeys" :key="key.name" class="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
          <div class="flex-1">
            <p class="font-semibold text-sm text-slate-800 dark:text-slate-100">{{ sanitizeName(key.name) }}</p>
            <p class="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1">{{ sanitizeName(key.fingerprint) }}</p>
          </div>
          <button @click="deleteKey(key.name)" class="text-red-500 hover:text-red-600 p-2">
            <UIcon name="i-lucide-trash-2" class="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>

    <UModal v-model="showAddKeyModal">
      <div class="p-6 bg-white dark:bg-slate-800">
        <h3 class="text-lg font-bold text-unifique-blue dark:text-unifique-green mb-4">Adicionar Chave SSH</h3>
        <div class="space-y-4">
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Nome da Chave</label>
            <UInput v-model="newKey.name" placeholder="Ex: Meu Laptop" size="lg" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Chave Pública SSH</label>
            <UTextarea v-model="newKey.publicKey" placeholder="ssh-rsa AAAAB3NzaC1yc2E..." rows="4" />
          </div>
          <div class="flex gap-3 pt-2">
            <UButton class="flex-1 btn-primary" @click="addKey" :loading="addingKey">
              Adicionar Chave
            </UButton>
            <UButton color="gray" variant="outline" @click="showAddKeyModal = false">
              Cancelar
            </UButton>
          </div>
        </div>
      </div>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { sanitizeName } from '~/composables/useSanitize'

definePageMeta({
  middleware: ['auth'],
  layout: 'console'
})

const authStore = useAuthStore()

const sshKeys = ref<any[]>([])
const sshLoading = ref(true)
const sshError = ref('')
const showAddKeyModal = ref(false)
const addingKey = ref(false)
const newKey = ref({ name: '', publicKey: '' })

function getApiBase(): string {
  const config = useRuntimeConfig()
  return (config.public as Record<string, unknown>).apiBase as string || 'http://localhost:8081'
}

async function fetchSSHKeys() {
  sshLoading.value = true
  sshError.value = ''
  try {
    const res = await $fetch<{ count: number; items: any[] }>(`${getApiBase()}/api/ssh-keys`, {
      credentials: 'include'
    })
    sshKeys.value = res.items || []
  } catch (e: unknown) {
    sshError.value = (e as { data?: { error?: string } })?.data?.error || 'Erro ao carregar chaves SSH'
    sshKeys.value = []
  } finally {
    sshLoading.value = false
  }
}

const toast = useToast()

const addKey = async () => {
  if (!newKey.value.name || !newKey.value.publicKey) {
    toast.add({ title: 'Erro', description: 'Preencha todos os campos', icon: 'i-lucide-alert-circle', color: 'red' })
    return
  }
  addingKey.value = true
  try {
    await $fetch(`${getApiBase()}/api/ssh-keys`, {
      method: 'POST',
      credentials: 'include',
      body: { name: newKey.value.name, publicKey: newKey.value.publicKey }
    })
    newKey.value = { name: '', publicKey: '' }
    showAddKeyModal.value = false
    await fetchSSHKeys()
    toast.add({ title: 'Chave adicionada', description: `Chave SSH "${newKey.value.name}" adicionada com sucesso`, icon: 'i-lucide-check-circle', color: 'green' })
  } catch (e: unknown) {
    toast.add({ title: 'Erro', description: (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao adicionar chave', icon: 'i-lucide-alert-circle', color: 'red' })
  } finally {
    addingKey.value = false
  }
}

const deleteKey = async (name: string) => {
  try {
    await $fetch(`${getApiBase()}/api/ssh-keys/${encodeURIComponent(name)}`, {
      method: 'DELETE',
      credentials: 'include'
    })
    await fetchSSHKeys()
    toast.add({ title: 'Chave removida', description: `Chave SSH "${name}" removida com sucesso`, icon: 'i-lucide-check-circle', color: 'green' })
  } catch (e: unknown) {
    toast.add({ title: 'Erro', description: (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao remover chave', icon: 'i-lucide-alert-circle', color: 'red' })
  }
}

onMounted(() => {
  fetchSSHKeys()
})
</script>
