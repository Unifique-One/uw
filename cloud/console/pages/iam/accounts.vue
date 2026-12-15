<script setup lang="ts">
import { sanitizeName } from '~/composables/useSanitize'

definePageMeta({
  middleware: ['auth'],
  layout: 'console'
})

const projectStore = useProjectStore()
const iamStore = useIAMStore()

const handleEditAccount = (acc: any) => {
  const toast = useToast()
  toast.add({ title: 'Editar Conta', description: `Editar conta "${acc.name}" - Em breve`, icon: 'i-lucide-clock', color: 'blue' })
}

onMounted(() => {
  if (projectStore.currentProject) {
    iamStore.fetchAccounts(projectStore.currentProject.id)
  }
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white">Contas</h1>
        <p class="text-slate-500 dark:text-slate-400 mt-1">Gerencie contas do Cloud para o projeto</p>
      </div>
      <UButton @click="iamStore.showCreateAccountModal = true" icon="i-lucide-plus">
        Nova Conta
      </UButton>
    </div>

    <div class="card overflow-hidden">
      <div v-if="iamStore.loading" class="p-12 flex justify-center">
        <UIcon name="i-lucide-loader-2" class="w-8 h-8 text-unifique-blue animate-spin" />
      </div>

      <div v-else-if="iamStore.accounts.length === 0" class="p-12 text-center text-slate-400">
        <UIcon name="i-lucide-building" class="w-12 h-12 mx-auto mb-4 opacity-30" />
        <p class="text-lg">Nenhuma conta encontrada</p>
        <p class="text-sm mt-1">Crie contas para organizar seus recursos</p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left">
          <thead class="bg-slate-50 dark:bg-slate-800/50">
            <tr class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <th class="px-6 py-3">Conta</th>
              <th class="px-6 py-3">Domínio</th>
              <th class="px-6 py-3">Status</th>
              <th class="px-6 py-3 text-right">VMs</th>
              <th class="px-6 py-3 text-right">IPs</th>
              <th class="px-6 py-3 text-right">Volumes</th>
              <th class="px-6 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200 dark:divide-slate-700">
            <tr v-for="acc in iamStore.accounts" :key="acc.id" class="hover:bg-slate-50 dark:hover:bg-slate-800/50">
              <td class="px-6 py-4">
                <div class="flex items-center gap-3">
                  <div class="w-8 h-8 rounded-full bg-unifique-blue/10 flex items-center justify-center">
                    <span class="text-xs font-bold text-unifique-blue">{{ acc.name?.charAt(0)?.toUpperCase() || 'A' }}</span>
                  </div>
                  <div>
                    <span class="font-medium text-slate-900 dark:text-white">{{ sanitizeName(acc.name) }}</span>
                    <p v-if="acc.email" class="text-xs text-slate-400">{{ acc.email }}</p>
                  </div>
                </div>
              </td>
              <td class="px-6 py-4 text-slate-600 dark:text-slate-300 text-sm">{{ acc.domain }}</td>
              <td class="px-6 py-4">
                <span class="inline-flex items-center px-2 py-1 rounded text-xs font-medium" :class="acc.state === 'active' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300'">
                  <span class="w-1.5 h-1.5 rounded-full mr-1.5" :class="acc.state === 'active' ? 'bg-green-500' : 'bg-yellow-500'"></span>
                  {{ acc.state === 'active' ? 'Ativo' : acc.state }}
                </span>
              </td>
              <td class="px-6 py-4 text-right font-mono text-slate-900 dark:text-white">{{ acc.vmCount || 0 }}</td>
              <td class="px-6 py-4 text-right font-mono text-slate-900 dark:text-white">{{ acc.ipCount || 0 }}</td>
              <td class="px-6 py-4 text-right font-mono text-slate-900 dark:text-white">{{ acc.volumeCount || 0 }}</td>
              <td class="px-6 py-4 text-right">
                <button @click="handleEditAccount(acc)" class="p-2 text-slate-400 hover:text-unifique-blue transition" title="Editar">
                  <UIcon name="i-lucide-edit-2" class="w-4 h-4" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Create Account Modal -->
    <UModal v-model="iamStore.showCreateAccountModal">
      <div class="p-6 bg-white dark:bg-slate-800 max-w-md">
        <h3 class="text-lg font-bold text-unifique-blue dark:text-unifique-green mb-4">Nova Conta</h3>
        <form @submit.prevent="iamStore.saveAccount" class="space-y-4">
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Nome da Conta</label>
            <UInput v-model="iamStore.formAccount.name" required placeholder="Ex: time-dev" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Email</label>
            <UInput v-model="iamStore.formAccount.email" type="email" placeholder="email@exemplo.com" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Domínio Cloud</label>
            <UInput v-model="iamStore.formAccount.domain" value="ROOT" disabled />
            <p class="text-xs text-slate-400 mt-1">Contas são sempre criadas no domínio ROOT</p>
          </div>
          <div class="flex gap-3 pt-4">
            <UButton type="submit" class="flex-1 bg-unifique-green hover:bg-[#95ba33] text-unifique-blue font-bold" :loading="iamStore.savingAccount">
              Criar Conta
            </UButton>
            <UButton type="button" @click="iamStore.closeAccountModal" variant="outline">
              Cancelar
            </UButton>
          </div>
        </form>
      </div>
    </UModal>
  </div>
</template>