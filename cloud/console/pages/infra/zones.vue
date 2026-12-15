<template>
  <div class="space-y-6">
    <div class="card p-6">
      <div class="flex items-center justify-between mb-8">
        <h3 class="text-sm font-black text-slate-700 uppercase tracking-widest">Arquitetura de Zonas</h3>
        <button class="btn-primary px-4 py-2 rounded-lg text-xs" @click="infraStore.fetchZones()">Atualizar Zonas</button>
      </div>

      <div v-if="infraStore.loading" class="flex justify-center py-12">
        <UIcon name="i-lucide-loader-2" class="w-8 h-8 text-unifique-blue animate-spin" />
      </div>

      <div v-else-if="infraStore.error" class="text-red-500 text-sm py-8 text-center">
        {{ infraStore.error }}
      </div>

      <div v-else-if="infraStore.zones.length === 0" class="text-slate-400 text-sm py-8 text-center">
        Nenhuma zona encontrada.
      </div>

      <div v-else class="space-y-8">
        <div v-for="zone in infraStore.zones" :key="zone.id" class="border rounded-xl p-6 bg-slate-50/50">
          <div class="flex items-center justify-between mb-6">
            <div class="flex items-center space-x-3">
              <div class="w-10 h-10 bg-white rounded-lg flex items-center justify-center shadow-sm text-unifique-blue">
                <UIcon name="i-lucide-map-pin" class="w-5 h-5" />
              </div>
              <div>
                <h4 class="font-black text-unifique-blue uppercase leading-none">{{ sanitizeName(zone.name) }}</h4>
                <p class="text-[10px] text-slate-400 font-bold mt-1">ID: {{ zone.id }}</p>
              </div>
            </div>
            <span class="status-badge bg-green-100 text-green-700">Online</span>
          </div>

          <div class="text-xs text-slate-500 space-y-1">
            <p><strong>Network Type:</strong> {{ sanitizeName(zone.networkType || '---') }}</p>
            <p><strong>Security Groups:</strong> {{ zone.securityGroupsEnabled ? 'Habilitado' : 'Desabilitado' }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { sanitizeName } from '~/composables/useSanitize'

definePageMeta({
  middleware: ['auth'],
  layout: 'console'
})

const infraStore = useInfraStore()

onMounted(() => {
  infraStore.fetchZones()
})
</script>
