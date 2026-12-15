<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center mb-6">
      <div class="flex space-x-2">
        <button @click="showCreateVPCModal = true" class="btn-primary px-4 py-2 rounded-lg text-xs flex items-center space-x-2">
          <UIcon name="i-lucide-plus" class="w-4 h-4" />
          <span>Nova VPC</span>
        </button>
        <button @click="showCreateNetworkModal = true" class="bg-white border border-slate-200 px-4 py-2 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-50">
          Nova Rede
        </button>
      </div>
    </div>

    <UModal v-model="showCreateVPCModal">
      <div class="p-6 bg-white dark:bg-[#141824]">
        <h3 class="text-lg font-bold text-unifique-blue dark:text-unifique-green mb-4">Nova VPC</h3>
        <form @submit.prevent="handleCreateVPC" class="space-y-4">
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Nome</label>
            <UInput v-model="vpcForm.name" required placeholder="minha-vpc" size="lg" />
          </div>
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Zona</label>
            <USelect v-model="vpcForm.zoneId" :options="zoneOptions" size="lg" />
          </div>
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Tipo de VPC</label>
            <USelect v-model="vpcForm.vpcOfferingId" :options="vpcOfferingOptions" size="lg" />
          </div>
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">CIDR</label>
            <UInput v-model="vpcForm.cidr" required placeholder="10.1.0.0/16" size="lg" />
          </div>
          <div class="flex space-x-3 pt-2">
            <UButton type="submit" class="flex-1 bg-unifique-green hover:bg-[#95ba33] text-unifique-blue font-bold py-2.5" :loading="creatingVPC">
              Criar VPC
            </UButton>
            <UButton type="button" color="gray" variant="outline" class="px-6" @click="showCreateVPCModal = false">Cancelar</UButton>
          </div>
        </form>
      </div>
    </UModal>

    <UModal v-model="showCreateNetworkModal">
      <div class="p-6 bg-white dark:bg-[#141824]">
        <h3 class="text-lg font-bold text-unifique-blue dark:text-unifique-green mb-4">Nova Rede</h3>
        <form @submit.prevent="handleCreateNetwork" class="space-y-4">
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Nome</label>
            <UInput v-model="networkForm.name" required placeholder="minha-rede" size="lg" />
          </div>
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Gateway</label>
            <UInput v-model="networkForm.gateway" placeholder="10.1.1.1" size="lg" />
          </div>
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Netmask</label>
            <UInput v-model="networkForm.netmask" placeholder="255.255.255.0" size="lg" />
          </div>
          <div class="flex space-x-3 pt-2">
            <UButton type="submit" class="flex-1 bg-unifique-green hover:bg-[#95ba33] text-unifique-blue font-bold py-2.5" :loading="creatingNetwork">
              Criar Rede
            </UButton>
            <UButton type="button" color="gray" variant="outline" class="px-6" @click="showCreateNetworkModal = false">Cancelar</UButton>
          </div>
        </form>
      </div>
    </UModal>

    <div v-if="networkStore.loading" class="card p-12 flex justify-center">
      <UIcon name="i-lucide-loader-2" class="w-8 h-8 text-unifique-blue animate-spin" />
    </div>

    <div v-else-if="networkStore.error" class="card p-6 text-red-500 text-sm">
      {{ networkStore.error }}
    </div>

    <div v-else-if="networkStore.vpcs.length === 0" class="card p-12 text-center text-slate-400 text-sm">
      Nenhuma VPC encontrada.
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div v-for="vpc in networkStore.vpcs" :key="vpc.id" class="card p-6 group hover:border-unifique-blue transition-all">
        <div class="flex justify-between items-start mb-6">
          <div class="flex items-center space-x-3">
            <div class="p-3 bg-slate-50 rounded-xl text-unifique-blue group-hover:bg-unifique-blue group-hover:text-white transition-colors">
              <UIcon name="i-lucide-network" class="w-6 h-6" />
            </div>
            <div>
              <h4 class="text-lg font-black text-unifique-blue">{{ sanitizeName(vpc.name) }}</h4>
              <p class="text-[10px] font-mono text-slate-400">{{ vpc.id.slice(0, 12) }}...</p>
            </div>
          </div>
          <span :class="['status-badge', vpc.state === 'Enabled' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-400']">
            {{ vpc.state }}
          </span>
        </div>

        <div class="space-y-3 mb-6">
          <div class="flex justify-between text-xs">
            <span class="text-slate-500 font-bold">Display</span>
            <span class="font-bold text-unifique-blue">{{ sanitizeName(vpc.vpcName) }}</span>
          </div>
          <div class="flex justify-between text-xs">
            <span class="text-slate-500 font-bold">Zone</span>
            <span class="font-bold text-slate-700">{{ sanitizeName(vpc.zone || '---') }}</span>
          </div>
          <div class="flex justify-between text-xs">
            text-xs">
            <span class="text-slate-500 font-bold">Display</span>
            <span class="font-bold text-unifique-blue">{{ sanitizeName(vpc.vpcName) }}</span>
          </div>
        </div>

        <div class="pt-4 border-t border-slate-100 flex justify-between items-center">
          <button class="text-[10px] font-black uppercase text-unifique-blue hover:text-unifique-green transition">Ver Detalhes</button>
          <div class="flex space-x-2">
            <button @click="handleVPCSettings(vpc)" class="p-1.5 text-slate-400 hover:text-unifique-blue transition">
              <UIcon name="i-lucide-settings" class="w-3.5 h-3.5" />
            </button>
            <button @click="handleDeleteVPC(vpc)" class="p-1.5 text-slate-400 hover:text-red-500 transition">
              <UIcon name="i-lucide-trash" class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useNetworkStore } from '~/stores/network'
import { useComputeStore } from '~/stores/compute'
import { sanitizeName } from '~/composables/useSanitize'

definePageMeta({
  middleware: ['auth'],
  layout: 'console'
})

const networkStore = useNetworkStore()
const computeStore = useComputeStore()

const showCreateVPCModal = ref(false)
const showCreateNetworkModal = ref(false)
const creatingVPC = ref(false)
const creatingNetwork = ref(false)
const vpcForm = reactive({ name: '', cidr: '', zoneId: '', vpcOfferingId: '' })
const networkForm = reactive({ name: '', gateway: '', netmask: '' })

const zoneOptions = computed(() => [
  { label: 'Selecione a zona...', value: '' },
  ...computeStore.zones.map(z => ({ label: z.name, value: z.id }))
])

const vpcOfferingOptions = computed(() => [
  { label: 'Selecione o tipo...', value: '' },
  ...(networkStore.vpcOfferings || []).map(o => ({ label: `${o.name} - ${o.displayText}`, value: o.id }))
])

async function handleCreateVPC() {
  const toast = useToast()
  if (!vpcForm.zoneId) { toast.add({ title: 'Erro', description: 'Selecione uma zona', icon: 'i-lucide-alert-circle', color: 'red' }); return }
  if (!vpcForm.vpcOfferingId) { toast.add({ title: 'Erro', description: 'Selecione um tipo de VPC', icon: 'i-lucide-alert-circle', color: 'red' }); return }
  creatingVPC.value = true
  try {
    await networkStore.createVPC(vpcForm.name, vpcForm.name, vpcForm.cidr, vpcForm.zoneId, vpcForm.vpcOfferingId)
    showCreateVPCModal.value = false
    vpcForm.name = ''
    vpcForm.cidr = ''
    vpcForm.zoneId = ''
    vpcForm.vpcOfferingId = ''
    await networkStore.fetchVPCs()
    toast.add({ title: 'VPC criada', description: `VPC "${vpcForm.name}" criada com sucesso`, icon: 'i-lucide-check-circle', color: 'green' })
  } catch (e: unknown) {
    toast.add({ title: 'Erro', description: (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao criar VPC', icon: 'i-lucide-alert-circle', color: 'red' })
  } finally {
    creatingVPC.value = false
  }
}

async function handleCreateNetwork() {
  const toast = useToast()
  if (!vpcForm.zoneId) { toast.add({ title: 'Erro', description: 'Selecione uma zona primeiro', icon: 'i-lucide-alert-circle', color: 'red' }); return }
  creatingNetwork.value = true
  try {
    await networkStore.createNetwork(networkForm.name, networkForm.name, vpcForm.zoneId, '', undefined, networkForm.gateway || undefined, networkForm.netmask || undefined)
    showCreateNetworkModal.value = false
    networkForm.name = ''
    networkForm.gateway = ''
    networkForm.netmask = ''
    await networkStore.fetchVPCs()
    toast.add({ title: 'Rede criada', description: `Rede "${networkForm.name}" criada com sucesso`, icon: 'i-lucide-check-circle', color: 'green' })
  } catch {
    toast.add({ title: 'Erro', description: 'Erro ao criar rede', icon: 'i-lucide-alert-circle', color: 'red' })
  } finally {
    creatingNetwork.value = false
  }
}

const handleVPCSettings = (vpc: any) => {
  const toast = useToast()
  toast.add({ title: 'Configurações VPC', description: `Configurações da VPC "${vpc.name}" - Em breve`, icon: 'i-lucide-clock', color: 'blue' })
}

const handleDeleteVPC = (vpc: any) => {
  const toast = useToast()
  toast.add({ title: 'Excluir VPC', description: 'Funcionalidade em desenvolvimento', icon: 'i-lucide-clock', color: 'blue' })
}

onMounted(() => {
  networkStore.fetchVPCs()
  computeStore.fetchZones()
  networkStore.fetchVPCOfferings()
})
</script>
