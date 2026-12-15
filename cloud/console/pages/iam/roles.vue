<script setup lang="ts">
import { sanitizeName } from '~/composables/useSanitize'

definePageMeta({
  middleware: ['auth'],
  layout: 'console'
})

const projectStore = useProjectStore()
const iamStore = useIAMStore()

const handleEditRole = (role: any) => {
  const toast = useToast()
  toast.add({ title: 'Editar Role', description: `Editar role "${role.name}" - Em breve`, icon: 'i-lucide-clock', color: 'blue' })
}

onMounted(() => {
  if (projectStore.currentProject) {
    iamStore.fetchRoles(projectStore.currentProject.id)
  }
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white">Roles & Permissões</h1>
        <p class="text-slate-500 dark:text-slate-400 mt-1">Defina roles e permissões para o projeto</p>
      </div>
      <UButton @click="iamStore.showCreateRoleModal = true" icon="i-lucide-plus">
        Nova Role
      </UButton>
    </div>

    <div class="card overflow-hidden">
      <div v-if="iamStore.loading" class="p-12 flex justify-center">
        <UIcon name="i-lucide-loader-2" class="w-8 h-8 text-unifique-blue animate-spin" />
      </div>

      <div v-else class="divide-y divide-slate-200 dark:divide-slate-700">
        <div v-for="role in iamStore.roles" :key="role.id" class="p-6 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between">
          <div class="flex items-center gap-4">
            <div class="w-12 h-12 rounded-lg bg-unifique-blue/10 flex items-center justify-center">
              <UIcon name="i-lucide-shield-check" class="w-6 h-6 text-unifique-blue" />
            </div>
            <div>
              <h3 class="font-bold text-slate-900 dark:text-white">{{ sanitizeName(role.name) }}</h3>
              <p class="text-sm text-slate-500 dark:text-slate-400">{{ sanitizeName(role.description) }}</p>
              <div class="flex flex-wrap gap-2 mt-2">
                <span v-for="perm in role.permissions" :key="perm" class="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {{ sanitizeName(perm) }}
                </span>
              </div>
            </div>
          </div>
          <button @click="handleEditRole(role)" class="p-2 text-slate-400 hover:text-unifique-blue transition" title="Editar">
            <UIcon name="i-lucide-edit-2" class="w-4 h-4" />
          </button>
        </div>

        <div v-if="iamStore.roles.length === 0" class="p-12 text-center text-slate-400">
          <UIcon name="i-lucide-shield" class="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p class="text-lg">Nenhuma role definida</p>
          <p class="text-sm mt-1">Crie roles para controlar permissões</p>
        </div>
      </div>
    </div>

    <!-- Create Role Modal -->
    <UModal v-model="iamStore.showCreateRoleModal">
      <div class="p-6 bg-white dark:bg-slate-800 max-w-md">
        <h3 class="text-lg font-bold text-unifique-blue dark:text-unifique-green mb-4">Nova Role</h3>
        <form @submit.prevent="iamStore.saveRole" class="space-y-4">
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Nome da Role</label>
            <UInput v-model="iamStore.formRole.name" required placeholder="Ex: Project Admin" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Descrição</label>
            <UTextarea v-model="iamStore.formRole.description" rows="2" placeholder="Descrição da role" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Permissões</label>
            <div class="space-y-2 max-h-60 overflow-y-auto">
              <label v-for="perm in iamStore.availablePermissions" :key="perm" class="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" v-model="iamStore.formRole.permissions" :value="perm" class="rounded border-slate-300 text-unifique-green focus:ring-unifique-green" />
                <span class="text-sm text-slate-700 dark:text-slate-300">{{ perm }}</span>
              </label>
            </div>
          </div>
          <div class="flex gap-3 pt-4">
            <UButton type="submit" class="flex-1 bg-unifique-green hover:bg-[#95ba33] text-unifique-blue font-bold" :loading="iamStore.savingRole">
              Criar Role
            </UButton>
            <UButton type="button" @click="iamStore.closeRoleModal" variant="outline">
              Cancelar
            </UButton>
          </div>
        </form>
      </div>
    </UModal>
  </div>
</template>