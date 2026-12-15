<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white">Atividades</h1>
        <p class="text-slate-500 dark:text-slate-400 mt-1">Registro de eventos e ações do projeto</p>
      </div>
      <UButton @click="activitiesStore.fetchEvents()" icon="i-lucide-refresh" variant="outline">
        Atualizar
      </UButton>
    </div>

    <div v-if="activitiesStore.loading" class="card p-12 flex justify-center">
      <UIcon name="i-lucide-loader-2" class="w-8 h-8 text-unifique-blue animate-spin" />
    </div>

    <div v-else-if="activitiesStore.error" class="card p-6 text-red-500 text-sm">
      {{ activitiesStore.error }}
    </div>

    <div v-else-if="activitiesStore.events.length === 0" class="card p-12 text-center text-slate-400">
      <UIcon name="i-lucide-activity" class="w-12 h-12 mx-auto mb-4 opacity-30" />
      <p class="text-lg">Nenhum evento encontrado</p>
      <p class="text-sm mt-1">Os eventos serão exibidos aqui à medida que ações forem realizadas</p>
    </div>

    <div v-else class="card overflow-hidden">
      <table class="w-full text-left">
        <thead class="bg-slate-50 dark:bg-slate-800/50">
          <tr class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            <th class="px-6 py-3">Data/Hora</th>
            <th class="px-6 py-3">Tipo</th>
            <th class="px-6 py-3">Descrição</th>
            <th class="px-6 py-3">Recurso</th>
            <th class="px-6 py-3">Usuário</th>
            <th class="px-6 py-3">Status</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200 dark:divide-slate-700">
          <tr v-for="evt in activitiesStore.events" :key="evt.id" class="hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <td class="px-6 py-4 text-xs font-mono text-slate-500">{{ evt.created }}</td>
            <td class="px-6 py-4">
              <span class="inline-flex items-center px-2 py-1 rounded text-xs font-medium" :class="levelClass(evt.level)">
                {{ evt.type }}
              </span>
            </td>
            <td class="px-6 py-4 text-sm text-slate-700 dark:text-slate-300">{{ sanitizeName(evt.description) }}</td>
            <td class="px-6 py-4 text-sm text-slate-600">{{ sanitizeName(evt.resourceName || evt.resourceType) }}</td>
            <td class="px-6 py-4 text-sm text-slate-600">{{ sanitizeName(evt.username) }}</td>
            <td class="px-6 py-4">
              <span class="inline-flex items-center px-2 py-1 rounded text-xs font-medium" :class="stateClass(evt.state)">
                {{ evt.state }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useActivitiesStore } from '~/stores/activities'
import { sanitizeName } from '~/composables/useSanitize'

definePageMeta({
  middleware: ['auth'],
  layout: 'console'
})

const activitiesStore = useActivitiesStore()

const levelClass = (level: string) => {
  const map: Record<string, string> = {
    INFO: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
    WARN: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300',
    ERROR: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
  }
  return map[level] || 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
}

const stateClass = (state: string) => {
  const map: Record<string, string> = {
    Completed: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300',
    Failed: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
  }
  return map[state] || 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
}

onMounted(() => {
  activitiesStore.fetchEvents()
})
</script>
