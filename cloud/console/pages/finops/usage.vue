<script setup lang="ts">
import { sanitizeName } from '~/composables/useSanitize'

definePageMeta({
  middleware: ['auth'],
  layout: 'console'
})

const finopsStore = useFinOpsStore()
const projectStore = useProjectStore()

const [startDate, endDate] = useState(() => ({
  start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  end: new Date().toISOString().split('T')[0]
}))

onMounted(() => {
  if (projectStore.currentProject) {
    finopsStore.fetchUsage({ startDate, endDate })
  }
})

const fetchData = () => {
  if (projectStore.currentProject) {
    finopsStore.fetchUsage({ startDate, endDate })
  }
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value)
}

const usageTypeLabels: Record<number, string> = {
  1: 'Running VM',
  2: 'Allocated VM',
  3: 'IP Address',
  4: 'Network',
  5: 'Disk I/O',
  6: 'Volume',
  7: 'Template',
  8: 'ISO',
  9: 'Snapshot',
  10: 'Load Balancer',
  11: 'Port Forwarding',
  12: 'VPN User',
  13: 'Secondary Storage',
  14: 'Network (Bytes Sent)',
  15: 'Network (Bytes Received)'
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white">Detalhe de Uso</h1>
        <p class="text-slate-500 dark:text-slate-400 mt-1">Registros de uso do Cloud para o projeto</p>
      </div>
      <div class="flex flex-wrap gap-3 items-center">
        <div class="flex items-center gap-2">
          <label class="text-xs font-medium text-slate-500 dark:text-slate-400">Início:</label>
          <UInput v-model="startDate" type="date" size="sm" class="w-40" />
        </div>
        <div class="flex items-center gap-2">
          <label class="text-xs font-medium text-slate-500 dark:text-slate-400">Fim:</label>
          <UInput v-model="endDate" type="date" size="sm" class="w-40" />
        </div>
        <UButton @click="fetchData" :loading="finopsStore.loading" icon="i-lucide-refresh-cw" variant="outline">
          Filtrar
        </UButton>
        <UButton @click="finopsStore.exportUsage" :loading="finopsStore.exporting" icon="i-lucide-download" variant="outline">
          Exportar CSV
        </UButton>
      </div>
    </div>

    <div class="card overflow-hidden">
      <div v-if="finopsStore.loading" class="p-12 flex justify-center">
        <UIcon name="i-lucide-loader-2" class="w-8 h-8 text-unifique-blue animate-spin" />
      </div>

      <div v-else-if="finopsStore.usage.length === 0" class="p-12 text-center text-slate-400">
        <UIcon name="i-lucide-database" class="w-12 h-12 mx-auto mb-4 opacity-30" />
        <p class="text-lg">Nenhum registro de uso encontrado</p>
        <p class="text-sm mt-1">Ajuste o período ou verifique se há recursos ativos</p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left">
          <thead class="bg-slate-50 dark:bg-slate-800/50 sticky top-0 z-10">
            <tr class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <th class="px-6 py-3">Tipo de Uso</th>
              <th class="px-6 py-3">Recurso</th>
              <th class="px-6 py-3">Conta</th>
              <th class="px-6 py-3">Projeto</th>
              <th class="px-6 py-3">Período</th>
              <th class="px-6 py-3 text-right">Uso Bruto</th>
              <th class="px-6 py-3">Descrição</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200 dark:divide-slate-700">
            <tr v-for="u in finopsStore.usage" :key="u.Usageid" class="hover:bg-slate-50 dark:hover:bg-slate-800/50">
              <td class="px-6 py-4">
                <span class="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                  {{ sanitizeName(usageTypeLabels[u.Usagetype] || `Tipo ${u.Usagetype}`) }}
                </span>
              </td>
              <td class="px-6 py-4">
                <div>
                  <p class="font-medium text-slate-900 dark:text-white">{{ sanitizeName(u.Name || 'N/A') }}</p>
                  <p class="text-xs text-slate-400 font-mono">{{ u.Usageid.slice(0, 12) }}...</p>
                </div>
              </td>
              <td class="px-6 py-4 text-slate-600 dark:text-slate-300">{{ sanitizeName(u.Account) }}</td>
              <td class="px-6 py-4 text-slate-600 dark:text-slate-300">{{ sanitizeName(u.Project || '—') }}</td>
              <td class="px-6 py-4 text-slate-600 dark:text-slate-300 text-xs">
                {{ u.Startdate }} → {{ u.Enddate }}
              </td>
              <td class="px-6 py-4 text-right font-mono text-slate-900 dark:text-white">{{ u.Rawusage }}</td>
              <td class="px-6 py-4 text-slate-500 dark:text-slate-400 text-sm max-w-xs truncate">{{ sanitizeName(u.Description) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="finopsStore.usage.length > 0" class="p-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
        <p class="text-sm text-slate-500 dark:text-slate-400">
          {{ finopsStore.usage.length }} registros
        </p>
      </div>
    </div>
  </div>
</template>