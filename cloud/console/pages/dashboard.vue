<template>
  <div class="space-y-6">
    <!-- Stats Cards -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
      <div v-for="stat in mainStats" :key="stat.label" class="card p-5 border-l-4" :style="{ borderColor: stat.color }">
        <div class="flex justify-between items-start">
          <div>
            <p class="text-[10px] font-bold text-slate-400 uppercase mb-1">{{ stat.label }}</p>
            <h3 class="text-2xl font-black text-unifique-blue">{{ stat.value }}</h3>
          </div>
          <div class="p-2 bg-slate-50 rounded-lg text-slate-400">
            <UIcon :name="stat.icon" class="w-5 h-5" />
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Instances List -->
      <div class="lg:col-span-2 card p-6">
        <div class="flex items-center justify-between mb-6">
          <h4 class="font-bold text-slate-700 flex items-center uppercase text-xs tracking-widest">
            <UIcon name="i-lucide-server" class="w-4 h-4 mr-2 text-unifique-green" />
            Instâncias
          </h4>
          <span class="api-tag">Máquinas Virtuais</span>
        </div>
        <div v-if="computeStore.loading" class="flex justify-center py-8">
          <UIcon name="i-lucide-loader-2" class="w-6 h-6 text-unifique-blue animate-spin" />
        </div>
        <div v-else-if="computeStore.error" class="text-red-500 text-xs py-4">
          {{ computeStore.error }}
        </div>
        <div v-else-if="computeStore.instances.length === 0" class="text-slate-400 text-xs py-4 text-center">
          Nenhuma instância encontrada.
        </div>
        <div v-else class="space-y-2">
          <div v-for="vm in computeStore.instances.slice(0, 5)" :key="vm.id" class="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100">
            <div class="flex items-center space-x-3">
              <div :class="['w-7 h-7 rounded flex items-center justify-center', vm.state === 'Running' ? 'bg-green-100 text-green-600' : 'bg-slate-200 text-slate-400']">
                <UIcon name="i-lucide-terminal" class="w-3.5 h-3.5" />
              </div>
              <div>
                <p class="text-xs font-bold text-slate-700">{{ vm.name }}</p>
                <p class="text-[9px] text-slate-400">{{ vm.ip || '---' }}</p>
              </div>
            </div>
            <span :class="['text-[9px] font-bold px-1.5 py-0.5 rounded', vm.state === 'Running' ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-400']">
              {{ vm.state }}
            </span>
          </div>
        </div>
      </div>

      <!-- Recent Volumes -->
      <div class="card p-6">
        <div class="flex items-center justify-between mb-6">
          <h4 class="font-bold text-slate-700 uppercase text-xs tracking-widest">Volumes</h4>
          <span class="api-tag">Volumes</span>
        </div>
        <div v-if="storageStore.loading" class="flex justify-center py-8">
          <UIcon name="i-lucide-loader-2" class="w-6 h-6 text-unifique-blue animate-spin" />
        </div>
        <div v-else-if="storageStore.volumes.length === 0" class="text-slate-400 text-xs py-4 text-center">
          Nenhum volume encontrado.
        </div>
        <div v-else class="space-y-3">
          <div v-for="vol in storageStore.volumes.slice(0, 4)" :key="vol.id" class="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100">
            <div class="flex items-center space-x-3">
              <div class="text-unifique-blue">
                <UIcon name="i-lucide-hard-drive" class="w-4 h-4" />
              </div>
              <div>
                <p class="text-[10px] font-bold text-slate-700">{{ vol.name }}</p>
                <p class="text-[9px] text-slate-400">{{ vol.size }}GB {{ vol.type }}</p>
              </div>
            </div>
            <span :class="['text-[9px] font-bold px-1.5 py-0.5 rounded', vol.state === 'InUse' ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-400']">
              {{ vol.state }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  middleware: ['auth'],
  layout: 'console'
})

const computeStore = useComputeStore()
const storageStore = useStorageStore()

onMounted(() => {
  computeStore.fetchInstances()
  storageStore.fetchVolumes()
})

const mainStats = computed(() => [
  { label: 'Total Instâncias', value: String(computeStore.totalInstances), color: '#a6ce39', icon: 'i-lucide-server' },
  { label: 'Running', value: String(computeStore.runningCount), color: '#004b93', icon: 'i-lucide-activity' },
  { label: 'Volumes', value: String(storageStore.volumes.length), color: '#6366f1', icon: 'i-lucide-hard-drive' },
  { label: 'Storage (Volumes)', value: formatSize(storageStore.volumes.reduce((acc, v) => acc + v.size, 0)), color: '#f59e0b', icon: 'i-lucide-database' }
])

function formatSize(totalGB: number): string {
  if (totalGB >= 1000) return (totalGB / 1000).toFixed(1) + ' TB'
  return totalGB + ' GB'
}
</script>
