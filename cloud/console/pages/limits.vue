<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-white">Limites do Projeto</h1>
        <p class="text-slate-500 dark:text-slate-400 mt-1">Recursos e cotas disponíveis para o projeto</p>
      </div>
      <UButton @click="limitsStore.fetchLimits()" icon="i-lucide-refresh" variant="outline">
        Atualizar
      </UButton>
    </div>

    <div v-if="limitsStore.loading" class="card p-12 flex justify-center">
      <UIcon name="i-lucide-loader-2" class="w-8 h-8 text-unifique-blue animate-spin" />
    </div>

    <div v-else-if="limitsStore.error" class="card p-6 text-red-500 text-sm">
      {{ limitsStore.error }}
    </div>

    <div v-else-if="limitsStore.limits.length === 0" class="card p-12 text-center text-slate-400">
      <UIcon name="i-lucide-gauge" class="w-12 h-12 mx-auto mb-4 opacity-30" />
      <p class="text-lg">Nenhum limite encontrado</p>
      <p class="text-sm mt-1">Os limites de recursos serão exibidos aqui</p>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <div v-for="limit in limitsStore.limits" :key="limit.type" class="card p-6">
        <div class="flex items-center gap-3 mb-4">
          <div class="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg">
            <UIcon :name="limitsStore.limitInfo(limit.type)?.icon || 'i-lucide-help-circle'" class="w-5 h-5 text-unifique-blue" />
          </div>
          <div>
            <h4 class="font-bold text-slate-700 dark:text-slate-200 text-sm">{{ limitsStore.limitInfo(limit.type)?.label || `Tipo ${limit.type}` }}</h4>
            <p class="text-xs text-slate-400">{{ sanitizeName(limit.account) }}</p>
          </div>
        </div>
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-slate-500">Limite máximo</span>
          <span class="text-lg font-black text-unifique-blue dark:text-unifique-green">{{ limit.max === -1 ? '∞' : limit.max }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useLimitsStore } from '~/stores/limits'
import { sanitizeName } from '~/composables/useSanitize'

definePageMeta({
  middleware: ['auth'],
  layout: 'console'
})

const limitsStore = useLimitsStore()

onMounted(() => {
  limitsStore.fetchLimits()
})
</script>
