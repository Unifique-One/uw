<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center mb-6">
      <div class="flex space-x-2">
        <button @click="showCreateModal = true" class="btn-primary px-4 py-2 rounded-lg text-xs flex items-center space-x-2">
          <UIcon name="i-lucide-plus" class="w-4 h-4" />
          <span>Novo Volume</span>
        </button>
      </div>
    </div>

    <UModal v-model="showCreateModal">
      <div class="p-6 bg-white dark:bg-[#141824]">
        <h3 class="text-lg font-bold text-unifique-blue dark:text-unifique-green mb-4">Novo Volume</h3>
        <form @submit.prevent="handleCreateVolume" class="space-y-4">
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Nome</label>
            <UInput v-model="volumeForm.name" required placeholder="meu-volume" size="lg" />
          </div>
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Tamanho (GB)</label>
            <UInput v-model.number="volumeForm.size" required type="number" min="1" placeholder="10" size="lg" />
          </div>
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Zona</label>
            <USelect v-model="volumeForm.zoneId" :options="zoneOptions" size="lg" />
          </div>
          <div class="flex space-x-3 pt-2">
            <UButton type="submit" class="flex-1 bg-unifique-green hover:bg-[#95ba33] text-unifique-blue font-bold py-2.5" :loading="creating">
              Criar Volume
            </UButton>
            <UButton type="button" color="gray" variant="outline" class="px-6" @click="showCreateModal = false">Cancelar</UButton>
          </div>
        </form>
      </div>
    </UModal>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div v-for="volume in volumes" :key="volume.id" class="card p-6 group hover:border-unifique-blue transition-all">
        <div class="flex justify-between items-start mb-6">
          <div class="p-3 bg-slate-50 rounded-xl text-unifique-blue group-hover:bg-unifique-blue group-hover:text-white transition-colors">
            <UIcon name="i-lucide-hard-drive" class="w-6 h-6" />
          </div>
          <span :class="['status-badge', volume.state === 'InUse' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-400']">
            {{ volume.state }}
          </span>
        </div>

        <h4 class="text-lg font-black text-unifique-blue mb-1">{{ sanitizeName(volume.name) }}</h4>
        <p class="text-[10px] font-mono text-slate-400 mb-4">{{ volume.id.slice(0, 12) }}...</p>

        <div class="space-y-3 mb-6">
          <div class="flex justify-between text-xs">
            <span class="text-slate-500 font-bold">Tamanho</span>
            <span class="font-black text-unifique-blue">{{ volume.size }} GB</span>
          </div>
          <div class="flex justify-between text-xs">
            <span class="text-slate-500 font-bold">Tipo</span>
            <span class="font-bold text-slate-700">{{ volume.type }}</span>
          </div>
          <div v-if="volume.vmName" class="flex justify-between text-xs">
            <span class="text-slate-500 font-bold">Anexado a</span>
            <span class="font-bold text-slate-700">{{ sanitizeName(volume.vmName) }}</span>
          </div>
        </div>

        <div class="pt-4 border-t border-slate-100 flex justify-between items-center">
          <button @click="handleAttachDetach(volume)" class="text-[10px] font-black uppercase text-unifique-blue hover:text-unifique-green transition">
            {{ volume.state === 'InUse' ? 'Detach' : 'Attach' }}
          </button>
          <div class="flex space-x-2">
            <button @click="handleCopyVolume(volume)" class="p-1.5 text-slate-400 hover:text-unifique-blue transition">
              <UIcon name="i-lucide-copy" class="w-3.5 h-3.5" />
            </button>
            <button @click="handleDeleteVolume(volume)" class="p-1.5 text-slate-400 hover:text-red-500 transition">
              <UIcon name="i-lucide-trash" class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useStorageStore } from '~/stores/storage'
import { useComputeStore } from '~/stores/compute'
import { sanitizeName } from '~/composables/useSanitize'

definePageMeta({
  middleware: ['auth'],
  layout: 'console'
})

const storageStore = useStorageStore()
const computeStore = useComputeStore()
const volumes = computed(() => storageStore.volumes)
const diskOfferings = computed(() => computeStore.offerings)
const zones = computed(() => computeStore.zones)

const zoneOptions = computed(() => [
  { label: 'Selecione...', value: '' },
  ...zones.value.map(z => ({ label: z.name, value: z.id }))
])

const showCreateModal = ref(false)
const creating = ref(false)
const volumeForm = reactive({
  name: '',
  size: 10,
  diskOfferingId: '',
  zoneId: ''
})

async function handleCreateVolume() {
  creating.value = true
  try {
    await storageStore.createVolume(volumeForm.name, volumeForm.diskOfferingId, volumeForm.zoneId)
    showCreateModal.value = false
    volumeForm.name = ''
    volumeForm.size = 10
    volumeForm.zoneId = ''
    await storageStore.fetchVolumes()
    const toast = useToast()
    toast.add({ title: 'Volume criado', description: `Volume "${volumeForm.name}" criado com sucesso`, icon: 'i-lucide-check-circle', color: 'green' })
  } catch {
    const toast = useToast()
    toast.add({ title: 'Erro', description: 'Erro ao criar volume', icon: 'i-lucide-alert-circle', color: 'red' })
  } finally {
    creating.value = false
  }
}

const handleAttachDetach = (volume: any) => {
  const toast = useToast()
  toast.add({ title: volume.state === 'InUse' ? 'Detach' : 'Attach', description: 'Funcionalidade em desenvolvimento', icon: 'i-lucide-clock', color: 'blue' })
}

const handleCopyVolume = (volume: any) => {
  const toast = useToast()
  toast.add({ title: 'Copiar Volume', description: 'Funcionalidade em desenvolvimento', icon: 'i-lucide-clock', color: 'blue' })
}

const handleDeleteVolume = async (volume: any) => {
  const toast = useToast()
  try {
    toast.add({ title: 'Excluir Volume', description: 'Funcionalidade em desenvolvimento', icon: 'i-lucide-clock', color: 'blue' })
  } catch {
    toast.add({ title: 'Erro', description: 'Erro ao excluir volume', icon: 'i-lucide-alert-circle', color: 'red' })
  }
}

onMounted(() => {
  storageStore.fetchVolumes()
  computeStore.fetchOfferings()
  computeStore.fetchZones()
})
</script>
