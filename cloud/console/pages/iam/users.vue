<script setup lang="ts">
import { sanitizeName } from '~/composables/useSanitize'

definePageMeta({
  middleware: ['auth'],
  layout: 'console'
})

const projectStore = useProjectStore()
const iamStore = useIAMStore()

onMounted(() => {
  if (projectStore.currentProject) {
    iamStore.fetchUsers(projectStore.currentProject.id)
  }
})

const createUser = () => {
  iamStore.showCreateModal = true
}

const editUser = (user: any) => {
  iamStore.editingUser = { ...user }
  iamStore.showEditModal = true
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white">Usuários</h1>
        <p class="text-slate-500 dark:text-slate-400 mt-1">Gerencie usuários do projeto {{ projectStore.currentProject?.name }}</p>
      </div>
      <UButton @click="createUser" icon="i-lucide-plus">
        Novo Usuário
      </UButton>
    </div>

    <div class="card overflow-hidden">
      <div v-if="iamStore.loading" class="p-12 flex justify-center">
        <UIcon name="i-lucide-loader-2" class="w-8 h-8 text-unifique-blue animate-spin" />
      </div>

      <div v-else-if="iamStore.users.length === 0" class="p-12 text-center text-slate-400">
        <UIcon name="i-lucide-users" class="w-12 h-12 mx-auto mb-4 opacity-30" />
        <p class="text-lg">Nenhum usuário encontrado</p>
        <p class="text-sm mt-1">Clique em "Novo Usuário" para adicionar</p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left">
          <thead class="bg-slate-50 dark:bg-slate-800/50">
            <tr class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <th class="px-6 py-3">Usuário</th>
              <th class="px-6 py-3">Email</th>
              <th class="px-6 py-3">Role</th>
              <th class="px-6 py-3">Status</th>
              <th class="px-6 py-3">Último Acesso</th>
              <th class="px-6 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200 dark:divide-slate-700">
            <tr v-for="user in iamStore.users" :key="user.id" class="hover:bg-slate-50 dark:hover:bg-slate-800/50">
              <td class="px-6 py-4">
                <div class="flex items-center gap-3">
                  <div class="w-8 h-8 rounded-full bg-unifique-green/10 flex items-center justify-center">
                    <span class="text-xs font-bold text-unifique-green">{{ user.name?.charAt(0).toUpperCase() || 'U' }}</span>
                  </div>
                  <span class="font-medium text-slate-900 dark:text-white">{{ sanitizeName(user.name) }}</span>
                </div>
              </td>
              <td class="px-6 py-4 text-slate-600 dark:text-slate-300">{{ user.email }}</td>
              <td class="px-6 py-4">
                <span class="inline-flex items-center px-2 py-1 rounded text-xs font-medium" :class="user.roleClass">
                  {{ user.role }}
                </span>
              </td>
              <td class="px-6 py-4">
                <span class="inline-flex items-center px-2 py-1 rounded text-xs font-medium" :class="user.statusClass">
                  {{ user.status }}
                </span>
              </td>
              <td class="px-6 py-4 text-slate-500 dark:text-slate-400 text-sm">{{ user.lastLogin }}</td>
              <td class="px-6 py-4 text-right">
                <div class="flex items-center justify-end gap-2">
                  <button @click="editUser(user)" class="p-2 text-slate-400 hover:text-unifique-blue transition" title="Editar">
                    <UIcon name="i-lucide-edit-2" class="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Create/Edit User Modal -->
    <UModal v-model="iamStore.showCreateModal">
      <div class="p-6 bg-white dark:bg-slate-800">
        <h3 class="text-lg font-bold text-unifique-blue dark:text-unifique-green mb-4">{{ iamStore.editingUser ? 'Editar Usuário' : 'Novo Usuário' }}</h3>
        <form @submit.prevent="iamStore.saveUser" class="space-y-4">
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Nome</label>
            <UInput v-model="iamStore.formUser.name" required placeholder="Nome do usuário" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Email</label>
            <UInput v-model="iamStore.formUser.email" type="email" required placeholder="usuario@exemplo.com" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Role</label>
            <USelect v-model="iamStore.formUser.role" :options="iamStore.roleOptions" placeholder="Selecione a role" required />
          </div>
          <div v-if="!iamStore.editingUser">
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Senha Inicial</label>
            <UInput v-model="iamStore.formUser.password" type="password" required placeholder="Senha temporária" />
          </div>
          <div class="flex gap-3 pt-4">
            <UButton type="submit" class="flex-1 bg-unifique-green hover:bg-[#95ba33] text-unifique-blue font-bold" :loading="iamStore.saving">
              {{ iamStore.editingUser ? 'Salvar Alterações' : 'Criar Usuário' }}
            </UButton>
            <UButton type="button" @click="iamStore.closeModal" variant="outline">
              Cancelar
            </UButton>
          </div>
        </form>
      </div>
    </UModal>
  </div>
</template>