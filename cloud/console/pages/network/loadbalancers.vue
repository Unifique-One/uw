<template>
  <div class="space-y-4">
    <div class="flex justify-between items-center mb-6">
      <div class="flex space-x-2">
        <button @click="handleCreateLB" class="btn-primary px-4 py-2 rounded-lg text-xs flex items-center space-x-2">
          <UIcon name="i-lucide-plus" class="w-4 h-4" />
          <span>Novo LB</span>
        </button>
      </div>
    </div>

    <div v-if="networkStore.loading" class="card p-12 flex justify-center">
      <UIcon name="i-lucide-loader-2" class="w-8 h-8 text-unifique-blue animate-spin" />
    </div>

    <div v-else-if="networkStore.error" class="card p-6 text-red-500 text-sm">
      {{ networkStore.error }}
    </div>

    <div v-else-if="networkStore.loadBalancers.length === 0" class="card p-12 text-center text-slate-400 text-sm">
      <UIcon name="i-lucide-globe" class="w-12 h-12 mx-auto mb-3 opacity-30" />
      <p>Nenhum load balancer encontrado.</p>
    </div>

    <div v-else class="card overflow-hidden">
      <table class="w-full text-left">
        <thead class="bg-slate-50 border-b border-slate-100">
          <tr class="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            <th class="px-6 py-4">Nome</th>
            <th class="px-6 py-4">IP Público</th>
            <th class="px-6 py-4">Portas</th>
            <th class="px-6 py-4">Algoritmo</th>
            <th class="px-6 py-4">Status</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50">
          <tr v-for="lb in networkStore.loadBalancers" :key="lb.id" class="hover:bg-slate-50/50 group transition">
            <td class="px-6 py-4">
              <div class="flex items-center space-x-3">
                <div class="w-8 h-8 rounded flex items-center justify-center bg-blue-100 text-blue-600">
                  <UIcon name="i-lucide-globe" class="w-4 h-4" />
                </div>
                <div>
                  <p class="text-sm font-bold text-unifique-blue leading-tight">{{ sanitizeName(lb.name) }}</p>
                  <p class="text-[10px] font-mono text-slate-400">{{ lb.id }}</p>
                </div>
              </div>
            </td>
            <td class="px-6 py-4">
              <span class="text-xs font-mono font-bold text-slate-600">{{ lb.publicIp || '---' }}</span>
            </td>
            <td class="px-6 py-4">
              <span class="text-xs font-bold text-slate-600">{{ lb.publicPort || '---' }} → {{ lb.privatePort || '---' }}</span>
            </td>
            <td class="px-6 py-4">
              <span class="text-xs font-bold text-slate-600">{{ lb.algorithm }}</span>
            </td>
            <td class="px-6 py-4">
              <span :class="['status-badge', lb.state === 'Active' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500']">
                {{ lb.state }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { sanitizeName } from '~/composables/useSanitize'

definePageMeta({
  middleware: ['auth'],
  layout: 'console'
})

const networkStore = useNetworkStore()

const handleCreateLB = () => {
  const toast = useToast()
  toast.add({ title: 'Novo Load Balancer', description: 'Funcionalidade em desenvolvimento', icon: 'i-lucide-clock', color: 'blue' })
}

onMounted(() => {
  networkStore.fetchLoadBalancers()
})
</script>
