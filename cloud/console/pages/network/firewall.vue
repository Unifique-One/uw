<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center mb-6">
      <div class="flex space-x-2">
        <button @click="showCreateModal = true" class="btn-primary px-4 py-2 rounded-lg text-xs flex items-center space-x-2">
          <UIcon name="i-lucide-plus" class="w-4 h-4" />
          <span>Nova Regra</span>
        </button>
      </div>
    </div>

    <UModal v-model="showCreateModal">
      <div class="p-6 bg-white dark:bg-[#141824]">
        <h3 class="text-lg font-bold text-unifique-blue dark:text-unifique-green mb-4">Nova Regra de Firewall</h3>
        <form @submit.prevent="handleCreateRule" class="space-y-4">
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Protocolo</label>
            <USelect v-model="ruleForm.protocol" :options="protocolOptions" size="lg" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Porta Início</label>
              <UInput v-model.number="ruleForm.startPort" type="number" min="1" max="65535" placeholder="80" size="lg" />
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Porta Fim</label>
              <UInput v-model.number="ruleForm.endPort" type="number" min="1" max="65535" placeholder="80" size="lg" />
            </div>
          </div>
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">CIDR de Origem</label>
            <UInput v-model="ruleForm.cidrList" placeholder="0.0.0.0/0" size="lg" />
          </div>
          <div class="flex space-x-3 pt-2">
            <UButton type="submit" class="flex-1 bg-unifique-green hover:bg-[#95ba33] text-unifique-blue font-bold py-2.5" :loading="creating">
              Criar Regra
            </UButton>
            <UButton type="button" color="gray" variant="outline" class="px-6" @click="showCreateModal = false">Cancelar</UButton>
          </div>
        </form>
      </div>
    </UModal>

    <div class="card overflow-hidden">
      <table class="w-full text-left">
        <thead class="bg-slate-50 border-b border-slate-100">
          <tr class="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            <th class="px-6 py-4">Nome da Regra</th>
            <th class="px-6 py-4">Protocolo</th>
            <th class="px-6 py-4">Porta</th>
            <th class="px-6 py-4">Source CIDR</th>
            <th class="px-6 py-4">Dest CIDR</th>
            <th class="px-6 py-4">Status</th>
            <th class="px-6 py-4 text-right">Ações</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50">
          <tr v-for="rule in firewallRules" :key="rule.id" class="hover:bg-slate-50/50 group transition">
            <td class="px-6 py-4">
              <p class="text-sm font-bold text-unifique-blue">{{ sanitizeName(rule.name) }}</p>
              <p class="text-[10px] font-mono text-slate-400">{{ rule.id.slice(0, 12) }}...</p>
            </td>
            <td class="px-6 py-4">
              <span class="status-badge bg-blue-100 text-blue-700">{{ rule.protocol }}</span>
            </td>
            <td class="px-6 py-4">
              <span class="text-xs font-mono font-bold text-slate-700">{{ rule.port || 'ALL' }}</span>
            </td>
            <td class="px-6 py-4">
              <span class="text-xs font-mono text-slate-600">{{ rule.sourceCidr }}</span>
            </td>
            <td class="px-6 py-4">
              <span class="text-xs font-mono text-slate-600">{{ rule.destCidr }}</span>
            </td>
            <td class="px-6 py-4">
              <span :class="['status-badge', rule.state === 'Active' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-400']">
                {{ rule.state }}
              </span>
            </td>
            <td class="px-6 py-4 text-right">
              <div class="flex justify-end space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button @click="handleEditRule(rule)" class="p-2 text-slate-400 hover:text-unifique-blue">
                  <UIcon name="i-lucide-edit" class="w-4 h-4" />
                </button>
                <button @click="handleDeleteRule(rule)" class="p-2 text-slate-400 hover:text-red-500">
                  <UIcon name="i-lucide-trash-2" class="w-4 h-4" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useNetworkStore } from '~/stores/network'
import { sanitizeName } from '~/composables/useSanitize'

definePageMeta({
  middleware: ['auth'],
  layout: 'console'
})

const networkStore = useNetworkStore()
const firewallRules = computed(() => networkStore.firewallRules)

const showCreateModal = ref(false)
const creating = ref(false)
const ruleForm = reactive({
  protocol: 'TCP',
  startPort: 80,
  endPort: 80,
  cidrList: '0.0.0.0/0'
})
const protocolOptions = [
  { label: 'TCP', value: 'TCP' },
  { label: 'UDP', value: 'UDP' },
  { label: 'ICMP', value: 'ICMP' }
]

async function handleCreateRule() {
  creating.value = true
  try {
    await networkStore.createFirewallRule(ruleForm.protocol, ruleForm.startPort, ruleForm.endPort, ruleForm.cidrList)
    showCreateModal.value = false
    await networkStore.fetchFirewallRules()
    const toast = useToast()
    toast.add({ title: 'Regra criada', description: 'Regra de firewall criada com sucesso', icon: 'i-lucide-check-circle', color: 'green' })
  } catch {
    const toast = useToast()
    toast.add({ title: 'Erro', description: 'Erro ao criar regra de firewall', icon: 'i-lucide-alert-circle', color: 'red' })
  } finally {
    creating.value = false
  }
}

const handleEditRule = (rule: any) => {
  const toast = useToast()
  toast.add({ title: 'Editar Regra', description: 'Funcionalidade em desenvolvimento', icon: 'i-lucide-clock', color: 'blue' })
}

const handleDeleteRule = (rule: any) => {
  const toast = useToast()
  toast.add({ title: 'Excluir Regra', description: 'Funcionalidade em desenvolvimento', icon: 'i-lucide-clock', color: 'blue' })
}

onMounted(() => {
  networkStore.fetchFirewallRules()
})
</script>
