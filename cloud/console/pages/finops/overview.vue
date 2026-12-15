<script setup lang="ts">
import { sanitizeName } from '~/composables/useSanitize'

definePageMeta({
  middleware: ['auth'],
  layout: 'console'
})

const finopsStore = useFinOpsStore()
const projectStore = useProjectStore()

onMounted(() => {
  if (projectStore.currentProject) {
    const end = new Date().toISOString().split('T')[0]
    const start = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    finopsStore.fetchUsage({ startDate: start, endDate: end })
  }
})

const totalRawUsage = computed(() => {
  return finopsStore.usage.reduce((acc, u) => acc + parseFloat(u.Rawusage || '0'), 0)
})

const usageByType = computed(() => {
  const map: Record<number, number> = {}
  finopsStore.usage.forEach(u => {
    map[u.Usagetype] = (map[u.Usagetype] || 0) + parseFloat(u.Rawusage || '0')
  })
  return Object.entries(map).map(([type, total]) => ({
    type: Number(type),
    label: usageTypeLabels[Number(type)] || `Tipo ${type}`,
    total
  })).sort((a, b) => b.total - a.total)
})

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
    <div>
      <h1 class="text-2xl font-bold text-slate-900 dark:text-white">Visão de Custos</h1>
      <p class="text-slate-500 dark:text-slate-400 mt-1">Resumo de uso dos últimos 30 dias para {{ projectStore.currentProject?.name }}</p>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div class="card p-6">
        <div class="flex items-center gap-3 mb-2">
          <div class="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
            <UIcon name="i-lucide-clock" class="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Uso Bruto Total</p>
        </div>
        <p class="text-3xl font-bold text-slate-900 dark:text-white">{{ totalRawUsage.toFixed(2) }}</p>
        <p class="text-xs text-slate-400 mt-1">horas de recurso</p>
      </div>

      <div class="card p-6">
        <div class="flex items-center gap-3 mb-2">
          <div class="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
            <UIcon name="i-lucide-database" class="w-5 h-5 text-green-600 dark:text-green-400" />
          </div>
          <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Registros</p>
        </div>
        <p class="text-3xl font-bold text-slate-900 dark:text-white">{{ finopsStore.totalRecords }}</p>
        <p class="text-xs text-slate-400 mt-1">registros de uso</p>
      </div>

      <div class="card p-6">
        <div class="flex items-center gap-3 mb-2">
          <div class="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
            <UIcon name="i-lucide-bar-chart-3" class="w-5 h-5 text-purple-600 dark:text-purple-400" />
          </div>
          <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Tipos de Recurso</p>
        </div>
        <p class="text-3xl font-bold text-slate-900 dark:text-white">{{ usageByType.length }}</p>
        <p class="text-xs text-slate-400 mt-1">categorias distintas</p>
      </div>
    </div>

    <div class="card p-6">
      <h2 class="text-lg font-bold text-slate-900 dark:text-white mb-4">Distribuição por Tipo de Uso</h2>
      <div v-if="finopsStore.loading" class="flex justify-center py-8">
        <UIcon name="i-lucide-loader-2" class="w-6 h-6 text-unifique-blue animate-spin" />
      </div>
      <div v-else-if="usageByType.length === 0" class="text-center py-8 text-slate-400">
        Nenhum dado de uso disponível
      </div>
      <div v-else class="space-y-3">
        <div v-for="item in usageByType" :key="item.type" class="flex items-center gap-4">
          <div class="w-48 shrink-0">
            <span class="text-sm font-medium text-slate-700 dark:text-slate-300">{{ item.label }}</span>
          </div>
          <div class="flex-1">
            <div class="h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                class="h-full bg-unifique-green rounded-full transition-all duration-500"
                :style="{ width: (item.total / usageByType[0].total) * 100 + '%' }"
              ></div>
            </div>
          </div>
          <div class="w-24 text-right">
            <span class="text-sm font-mono text-slate-900 dark:text-white">{{ item.total.toFixed(2) }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="card overflow-hidden">
      <div class="p-4 border-b border-slate-200 dark:border-slate-700">
        <h2 class="font-bold text-slate-900 dark:text-white">Últimos Registros</h2>
      </div>
      <div v-if="finopsStore.usage.length === 0" class="p-8 text-center text-slate-400">
        Nenhum registro encontrado
      </div>
      <table v-else class="w-full text-left">
        <thead class="bg-slate-50 dark:bg-slate-800/50">
          <tr class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            <th class="px-4 py-2">Tipo</th>
            <th class="px-4 py-2">Recurso</th>
            <th class="px-4 py-2">Uso</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200 dark:divide-slate-700">
          <tr v-for="u in finopsStore.usage.slice(0, 10)" :key="u.Usageid" class="hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <td class="px-4 py-2 text-xs">{{ sanitizeName(usageTypeLabels[u.Usagetype] || `Tipo ${u.Usagetype}`) }}</td>
            <td class="px-4 py-2 text-sm text-slate-600">{{ sanitizeName(u.Name || 'N/A') }}</td>
            <td class="px-4 py-2 text-right font-mono text-sm">{{ u.Rawusage }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>