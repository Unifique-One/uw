<template>
  <div class="space-y-4">
    <div class="flex justify-between items-center mb-6">
      <div class="flex space-x-2">
        <button @click="showCreateModal = true" class="btn-primary px-4 py-2 rounded-lg text-xs flex items-center space-x-2">
          <UIcon name="i-lucide-plus" class="w-4 h-4" />
          <span>Nova Instância</span>
        </button>
        <button @click="openGroupsModal" class="bg-white border border-slate-200 px-4 py-2 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center space-x-2">
          <UIcon name="i-lucide-users" class="w-3.5 h-3.5" />
          <span>Grupos de Instâncias</span>
        </button>
      </div>
      <div class="flex items-center space-x-2 bg-white rounded-lg border border-slate-200 p-1">
        <button @click="viewMode = 'list'" class="p-1.5 rounded" :class="viewMode === 'list' ? 'bg-slate-100 text-unifique-blue' : 'text-slate-400 hover:bg-slate-50'">
          <UIcon name="i-lucide-list" class="w-4 h-4" />
        </button>
        <button @click="viewMode = 'grid'" class="p-1.5 rounded" :class="viewMode === 'grid' ? 'bg-slate-100 text-unifique-blue' : 'text-slate-400 hover:bg-slate-50'">
          <UIcon name="i-lucide-grid" class="w-4 h-4" />
        </button>
      </div>
    </div>

    <div v-if="computeStore.loading" class="card p-12 flex justify-center">
      <UIcon name="i-lucide-loader-2" class="w-8 h-8 text-unifique-blue animate-spin" />
    </div>

    <div v-else-if="computeStore.error" class="card p-6 text-red-500 text-sm">
      {{ computeStore.error }}
    </div>

    <div v-else class="card overflow-hidden">
      <table class="w-full text-left">
        <thead class="bg-slate-50 border-b border-slate-100">
          <tr class="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            <th class="px-6 py-4">Nome / Hostname</th>
            <th class="px-6 py-4">Status</th>
            <th class="px-6 py-4">IP & Network</th>
            <th class="px-6 py-4">Compute Offering</th>
            <th class="px-6 py-4 text-right">Lifecycle</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-50">
          <tr v-for="vm in computeStore.instances" :key="vm.id" class="hover:bg-slate-50/50 group transition">
            <td class="px-6 py-4">
              <div class="flex items-center space-x-3">
                <div :class="['w-8 h-8 rounded flex items-center justify-center', vm.state === 'Running' ? 'bg-green-100 text-green-600' : 'bg-slate-200 text-slate-400']">
                  <UIcon :name="vm.os === 'linux' ? 'i-lucide-terminal' : 'i-lucide-monitor'" class="w-4 h-4" />
                </div>
                <div>
                  <p class="text-sm font-bold text-unifique-blue leading-tight">{{ vm.name }}</p>
                  <p class="text-[10px] font-mono text-slate-400">{{ vm.id.slice(0, 12) }}...</p>
                </div>
              </div>
            </td>
            <td class="px-6 py-4">
              <span :class="['status-badge', vm.state === 'Running' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700']">
                {{ vm.state }}
              </span>
            </td>
            <td class="px-6 py-4">
              <p class="text-xs font-black text-slate-600">{{ vm.ip || '---' }}</p>
              <p class="text-[10px] text-slate-400 uppercase">{{ vm.vpc }}</p>
            </td>
            <td class="px-6 py-4">
              <div class="flex flex-col">
                <span class="text-xs font-bold text-slate-700">{{ vm.offering }}</span>
                <span class="text-[9px] text-slate-400 uppercase tracking-tighter">{{ vm.cpu }} vCPU | {{ Math.round(vm.ram / 1024) }}GB RAM</span>
              </div>
            </td>
            <td class="px-6 py-4 text-right">
              <div class="flex justify-end space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button @click="handlePowerAction(vm)" class="p-2 text-slate-400 hover:text-unifique-blue transition" :title="vm.state === 'Running' ? 'Parar VM' : 'Iniciar VM'">
                  <UIcon name="i-lucide-power" class="w-4 h-4" />
                </button>
                <button @click="handleResize(vm)" class="p-2 text-slate-400 hover:text-unifique-blue transition" title="Redimensionar VM">
                  <UIcon name="i-lucide-maximize" class="w-4 h-4" />
                </button>
                <button @click="handleResetPassword(vm)" class="p-2 text-slate-400 hover:text-unifique-blue transition" title="Resetar Senha">
                  <UIcon name="i-lucide-key" class="w-4 h-4" />
                </button>
                <button @click="handleDelete(vm)" class="p-2 text-slate-400 hover:text-red-500 transition" title="Destruir VM">
                  <UIcon name="i-lucide-trash-2" class="w-4 h-4" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Create Instance Modal -->
    <UModal v-model="showCreateModal">
      <div class="p-6 bg-white dark:bg-slate-800 max-h-[80vh] overflow-y-auto">
        <h3 class="text-lg font-bold text-unifique-blue dark:text-unifique-green mb-4 flex items-center gap-2">
          <UIcon name="i-lucide-plus" class="w-5 h-5" />
          Nova Instância
        </h3>
        <div class="space-y-4">
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Nome da Instância</label>
            <input v-model="createForm.name" type="text" placeholder="Ex: web-server-01" class="w-full p-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Zona</label>
            <select v-model="createForm.zoneId" @change="onZoneChange" class="w-full p-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-sm">
              <option value="" disabled>Selecione a zona...</option>
              <option v-for="z in computeStore.zones" :key="z.id" :value="z.id">{{ z.name }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Imagem / Sistema Operacional</label>
            <div v-if="osGroups.length === 0 && !computeStore.loading" class="text-xs text-slate-400 italic p-2">Nenhum template disponível. Selecione uma zona primeiro.</div>
            <div v-else class="grid grid-cols-3 gap-2">
              <div v-for="group in osGroups" :key="group.family" @click="createForm.templateId = group.templates[0]?.id || ''" class="border rounded-xl p-3 cursor-pointer transition-all text-center" :class="createForm.templateId && group.templates.some(t => t.id === createForm.templateId) ? 'border-unifique-blue bg-unifique-blue/5 ring-1 ring-unifique-blue' : 'border-slate-200 dark:border-slate-600 hover:border-unifique-blue hover:bg-slate-50 dark:hover:bg-slate-700'">
                <UIcon :name="group.icon" class="w-6 h-6 mx-auto mb-1" />
                <p class="text-[10px] font-bold text-slate-700 dark:text-slate-200 truncate">{{ group.family }}</p>
                <p class="text-[8px] text-slate-400">{{ group.templates.length }} versão{{ group.templates.length > 1 ? 'ões' : '' }}</p>
              </div>
            </div>
            <div v-if="createForm.templateId" class="mt-2">
              <select v-model="createForm.templateId" class="w-full p-1.5 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-[10px]">
                <option v-for="t in filteredTemplates" :key="t.id" :value="t.id">{{ sanitizeName(t.name) }}</option>
              </select>
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Compute Offering</label>
            <select v-model="createForm.serviceOfferingId" class="w-full p-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-sm">
              <option value="" disabled>Selecione o offering...</option>
              <option v-for="o in computeStore.offerings" :key="o.id" :value="o.id">{{ o.name }} ({{ o.cpuNumber }} vCPU, {{ (o.memory / 1024).toFixed(0) }}GB RAM)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Rede (opcional)</label>
            <select v-model="createForm.networkIds" class="w-full p-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-sm">
              <option value="">Automática (padrão)</option>
              <option v-for="n in filteredNetworks" :key="n.id" :value="n.id">{{ n.name }} ({{ n.cidr || n.type }})</option>
            </select>
          </div>
          <div v-if="createError" class="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
            <p class="text-xs text-red-800 dark:text-red-200">{{ createError }}</p>
          </div>
          <div v-if="createResult" class="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3">
            <p class="text-xs text-green-800 dark:text-green-200">
              <UIcon name="i-lucide-check-circle" class="w-4 h-4 inline mr-1" />
              Instância <strong>{{ createResult.name }}</strong> criada com sucesso!
              <span v-if="createResult.ip">IP: {{ createResult.ip }}</span>
            </p>
          </div>
        </div>
        <div class="flex gap-3 mt-6">
          <UButton v-if="!createResult" class="flex-1 btn-primary" @click="executeCreate" :loading="createLoading">
            Criar Instância
          </UButton>
          <UButton v-else class="flex-1 btn-primary" @click="closeCreateModal">
            Concluído
          </UButton>
          <UButton v-if="!createResult" color="gray" variant="outline" @click="closeCreateModal">
            Cancelar
          </UButton>
        </div>
      </div>
    </UModal>

    <!-- Power Action Modal -->
    <UModal v-model="showPowerModal">
      <div class="p-6 bg-white dark:bg-slate-800">
        <h3 class="text-lg font-bold text-unifique-blue dark:text-unifique-green mb-4 flex items-center gap-2">
          <UIcon name="i-lucide-power" class="w-5 h-5" />
          {{ powerAction === 'start' ? 'Iniciar' : powerAction === 'stop' ? 'Parar' : 'Reiniciar' }} VM
        </h3>
        <p class="text-sm text-slate-600 dark:text-slate-300 mb-4">
          Tem certeza que deseja <strong>{{ powerAction === 'start' ? 'iniciar' : powerAction === 'stop' ? 'parar' : 'reiniciar' }}</strong> a VM
          <strong class="text-unifique-blue dark:text-unifique-green">{{ selectedVM?.name }}</strong>?
        </p>
        <div v-if="powerAction === 'stop'" class="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3 mb-4">
          <p class="text-xs text-amber-800 dark:text-amber-200">
            <UIcon name="i-lucide-alert-triangle" class="w-4 h-4 inline mr-1" />
            Certifique-se de que não há processos críticos em execução antes de parar a VM.
          </p>
        </div>
        <div class="flex gap-3">
          <UButton class="flex-1 btn-primary" @click="executePowerAction" :loading="powerLoading">
            Confirmar
          </UButton>
          <UButton color="gray" variant="outline" @click="showPowerModal = false">
            Cancelar
          </UButton>
        </div>
      </div>
    </UModal>

    <!-- Resize Modal -->
    <UModal v-model="showResizeModal">
      <div class="p-6 bg-white dark:bg-slate-800">
        <h3 class="text-lg font-bold text-unifique-blue dark:text-unifique-green mb-4 flex items-center gap-2">
          <UIcon name="i-lucide-maximize" class="w-5 h-5" />
          Redimensionar VM
        </h3>
        <p class="text-sm text-slate-600 dark:text-slate-300 mb-4">
          VM: <strong class="text-unifique-blue dark:text-unifique-green">{{ selectedVM?.name }}</strong>
        </p>
        <div class="space-y-4">
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Novo Compute Offering</label>
            <select v-model="selectedOfferingId" class="w-full p-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-sm">
              <option value="" disabled>Selecione um offering...</option>
              <option v-for="off in computeStore.offerings" :key="off.id" :value="off.id">
                {{ off.name }} ({{ off.cpuNumber }} vCPU, {{ (off.memory / 1024).toFixed(0) }}GB RAM)
              </option>
            </select>
          </div>
          <div class="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
            <p class="text-xs text-blue-800 dark:text-blue-200">
              <UIcon name="i-lucide-info" class="w-4 h-4 inline mr-1" />
              A VM será reiniciada automaticamente após o redimensionamento.
            </p>
          </div>
        </div>
        <div class="flex gap-3 mt-6">
          <UButton class="flex-1 btn-primary" @click="executeResize" :loading="resizeLoading">
            Redimensionar
          </UButton>
          <UButton color="gray" variant="outline" @click="showResizeModal = false">
            Cancelar
          </UButton>
        </div>
      </div>
    </UModal>

    <!-- Reset Password Modal -->
    <UModal v-model="showPasswordModal">
      <div class="p-6 bg-white dark:bg-slate-800">
        <h3 class="text-lg font-bold text-unifique-blue dark:text-unifique-green mb-4 flex items-center gap-2">
          <UIcon name="i-lucide-key" class="w-5 h-5" />
          Resetar Senha da VM
        </h3>
        <p class="text-sm text-slate-600 dark:text-slate-300 mb-4">
          VM: <strong class="text-unifique-blue dark:text-unifique-green">{{ selectedVM?.name }}</strong>
        </p>
        <div class="space-y-4">
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Nova Senha</label>
            <div class="flex gap-2">
              <input v-model="newPassword" type="text" readonly class="flex-1 p-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-slate-50 dark:bg-slate-700 font-mono text-sm" />
              <button @click="copyPassword" class="px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg transition" title="Copiar senha">
                <UIcon name="i-lucide-copy" class="w-4 h-4" />
              </button>
            </div>
          </div>
          <div class="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
            <p class="text-xs text-red-800 dark:text-red-200">
              <UIcon name="i-lucide-alert-circle" class="w-4 h-4 inline mr-1" />
              Copie esta senha agora! Ela não será exibida novamente.
            </p>
          </div>
        </div>
        <div class="flex gap-3 mt-6">
          <UButton class="flex-1 btn-primary" @click="showPasswordModal = false">
            Entendi, Copiei a Senha
          </UButton>
        </div>
      </div>
    </UModal>

    <!-- Instance Groups Modal -->
    <UModal v-model="showGroupsModal">
      <div class="p-6 bg-white dark:bg-slate-800 max-h-[80vh] overflow-y-auto">
        <div class="flex justify-between items-center mb-6">
          <h3 class="text-lg font-bold text-unifique-blue dark:text-unifique-green flex items-center gap-2">
            <UIcon name="i-lucide-users" class="w-5 h-5" />
            Grupos de Instâncias
          </h3>
        </div>

        <div v-if="groupsLoading" class="flex justify-center py-8">
          <UIcon name="i-lucide-loader-2" class="w-8 h-8 text-unifique-blue animate-spin" />
        </div>

        <div v-else-if="groups.length === 0" class="card p-12 text-center text-slate-400 text-sm">
          <UIcon name="i-lucide-users" class="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p class="text-base font-bold text-slate-500 dark:text-slate-300 mb-1">Nenhum grupo encontrado</p>
          <p class="text-xs mb-4">Crie grupos para organizar suas instâncias.</p>
        </div>

        <div v-else class="space-y-4">
          <div v-for="group in groups" :key="group" class="card p-4">
            <div class="flex justify-between items-start mb-3">
              <div class="flex items-center gap-3">
                <div class="p-2 bg-unifique-blue/10 dark:bg-unifique-green/10 rounded-xl text-unifique-blue dark:text-unifique-green">
                  <UIcon name="i-lucide-users" class="w-5 h-5" />
                </div>
                <div>
                  <h4 class="font-bold text-unifique-blue dark:text-slate-100">{{ group }}</h4>
                  <p class="text-[10px] text-slate-400">
                    {{ computeStore.instances.filter(v => v.group === group).length }} instância{{ computeStore.instances.filter(v => v.group === group).length !== 1 ? 's' : '' }}
                  </p>
                </div>
              </div>
            </div>
            <div v-if="computeStore.instances.filter(v => v.group === group).length > 0" class="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
              <div v-for="vm in computeStore.instances.filter(v => v.group === group)" :key="vm.id" class="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg flex items-center gap-2">
                <UIcon :name="vm.os === 'linux' ? 'i-lucide-terminal' : 'i-lucide-monitor'" class="w-3.5 h-3.5 text-slate-400" />
                <span class="font-medium text-slate-700 dark:text-slate-300 truncate">{{ vm.name }}</span>
                <span :class="['status-badge text-[8px]', vm.state === 'Running' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500']">{{ vm.state }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="flex gap-3 mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
          <UButton class="flex-1 bg-unifique-green hover:bg-[#95ba33] text-unifique-blue font-bold py-2.5" @click="showGroupsModal = false">
            Fechar
          </UButton>
        </div>
      </div>
    </UModal>

  </div>
</template>

<script setup lang="ts">
definePageMeta({
  middleware: ['auth'],
  layout: 'console'
})

const computeStore = useComputeStore()
const viewMode = ref<'list' | 'grid'>('list')
const showPowerModal = ref(false)
const showResizeModal = ref(false)
const showPasswordModal = ref(false)
const showCreateModal = ref(false)
const showGroupsModal = ref(false)
const groups = ref<string[]>([])
const groupsLoading = ref(false)
const selectedVM = ref<any>(null)
const powerAction = ref<'start' | 'stop' | 'reboot'>('stop')
const newPassword = ref('')
const powerLoading = ref(false)
const resizeLoading = ref(false)
const selectedOfferingId = ref('')
const createLoading = ref(false)
const createError = ref('')
const createResult = ref<{ id: string; name: string; state: string; ip: string } | null>(null)
const createForm = ref({
  name: '',
  serviceOfferingId: '',
  templateId: '',
  zoneId: '',
  networkIds: ''
})

const filteredTemplates = computed(() =>
  computeStore.templates.filter(t => !createForm.value.zoneId || t.zoneId === createForm.value.zoneId)
)

const filteredNetworks = computed(() =>
  computeStore.networks.filter(n => !createForm.value.zoneId || n.zoneId === createForm.value.zoneId)
)

import { sanitizeName } from '~/composables/useSanitize'

const osIconMap: Record<string, { icon: string; family: string }> = {
  'rocky linux': { icon: 'i-lucide-hard-drive', family: 'Rocky Linux' },
  'rocky': { icon: 'i-lucide-hard-drive', family: 'Rocky Linux' },
  'centos': { icon: 'i-lucide-hard-drive', family: 'CentOS' },
  'ubuntu': { icon: 'i-lucide-hard-drive', family: 'Ubuntu' },
  'debian': { icon: 'i-lucide-hard-drive', family: 'Debian' },
  'red hat': { icon: 'i-lucide-hard-drive', family: 'Red Hat' },
  'fedora': { icon: 'i-lucide-hard-drive', family: 'Fedora' },
  'suse': { icon: 'i-lucide-hard-drive', family: 'SUSE' },
  'opensuse': { icon: 'i-lucide-hard-drive', family: 'openSUSE' },
  'almalinux': { icon: 'i-lucide-hard-drive', family: 'AlmaLinux' },
  'alma': { icon: 'i-lucide-hard-drive', family: 'AlmaLinux' },
  'freebsd': { icon: 'i-lucide-terminal', family: 'FreeBSD' },
  'windows': { icon: 'i-lucide-monitor', family: 'Windows' },
  'coreos': { icon: 'i-lucide-hard-drive', family: 'CoreOS' },
  'flatcar': { icon: 'i-lucide-hard-drive', family: 'Flatcar' },
  'vyos': { icon: 'i-lucide-router', family: 'VyOS' },
  'routeros': { icon: 'i-lucide-router', family: 'RouterOS' },
  'pfsense': { icon: 'i-lucide-shield', family: 'pfSense' },
  'opnsense': { icon: 'i-lucide-shield', family: 'OPNsense' },
  'alpine': { icon: 'i-lucide-mountain', family: 'Alpine' },
  'arch': { icon: 'i-lucide-archive', family: 'Arch' },
  'gentoo': { icon: 'i-lucide-hard-drive', family: 'Gentoo' },
  'nixos': { icon: 'i-lucide-package', family: 'NixOS' },
  'proxmox': { icon: 'i-lucide-server', family: 'Proxmox' },
  'xcp-ng': { icon: 'i-lucide-server', family: 'XCP-ng' }
}

function detectOsFamily(osType: string): { icon: string; family: string } {
  const lower = osType.toLowerCase().replace(/[^a-z0-9 ]/g, '')
  for (const [key, val] of Object.entries(osIconMap)) {
    if (lower.includes(key)) return val
  }
  return { icon: 'i-lucide-hard-drive', family: sanitizeName(osType) || 'Linux' }
}

const osGroups = computed(() => {
  const groups = new Map<string, { icon: string; family: string; templates: typeof computeStore.templates }>()
  for (const t of filteredTemplates.value) {
    const { icon, family } = detectOsFamily(t.osType)
    if (!groups.has(family)) groups.set(family, { icon, family, templates: [] })
    groups.get(family)!.templates.push(t)
  }
  return Array.from(groups.values())
})

onMounted(() => {
  computeStore.fetchInstances()
  computeStore.fetchServiceOfferings()
  computeStore.fetchTemplates()
  computeStore.fetchZones()
  computeStore.fetchNetworks()
})

function onZoneChange() {
  createForm.value.templateId = ''
  createForm.value.networkIds = ''
}

function closeCreateModal() {
  showCreateModal.value = false
  createResult.value = null
  createError.value = ''
  createForm.value = { name: '', serviceOfferingId: '', templateId: '', zoneId: '', networkIds: '' }
}

async function openGroupsModal() {
  groupsLoading.value = true
  try {
    groups.value = await computeStore.fetchGroups()
  } catch (e: unknown) {
    const toast = useToast()
    toast.add({ title: 'Erro', description: (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao carregar grupos', icon: 'i-lucide-alert-circle', color: 'red' })
  } finally {
    groupsLoading.value = false
  }
  showGroupsModal.value = true
}

async function executeCreate() {
  createError.value = ''
  createResult.value = null
  if (!createForm.value.serviceOfferingId || !createForm.value.templateId || !createForm.value.zoneId) {
    createError.value = 'Preencha todos os campos obrigatórios.'
    return
  }
  createLoading.value = true
  try {
    const result = await computeStore.deployInstance({
      name: createForm.value.name,
      serviceOfferingId: createForm.value.serviceOfferingId,
      templateId: createForm.value.templateId,
      zoneId: createForm.value.zoneId,
      networkIds: createForm.value.networkIds || undefined
    })
    createResult.value = result
  } catch (e: unknown) {
    createError.value = (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao criar instância'
  } finally {
    createLoading.value = false
  }
}

const handlePowerAction = (vm: any) => {
  selectedVM.value = vm
  powerAction.value = vm.state === 'Running' ? 'stop' : 'start'
  showPowerModal.value = true
}

const executePowerAction = async () => {
  if (!selectedVM.value) return
  powerLoading.value = true
  try {
    if (powerAction.value === 'start') {
      await computeStore.startInstance(selectedVM.value.id)
    } else if (powerAction.value === 'stop') {
      await computeStore.stopInstance(selectedVM.value.id)
    }
  } catch (e: unknown) {
    const toast = useToast()
    toast.add({ title: 'Erro', description: (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao executar ação', icon: 'i-lucide-alert-circle', color: 'red' })
  } finally {
    powerLoading.value = false
    showPowerModal.value = false
  }
}

const handleResize = (vm: any) => {
  selectedVM.value = vm
  selectedOfferingId.value = ''
  showResizeModal.value = true
}

const executeResize = async () => {
  if (!selectedVM.value || !selectedOfferingId.value) return
  resizeLoading.value = true
  try {
    await computeStore.resizeInstance(selectedVM.value.id, selectedOfferingId.value)
    showResizeModal.value = false
  } catch (e: unknown) {
    const toast = useToast()
    toast.add({ title: 'Erro', description: (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao redimensionar VM', icon: 'i-lucide-alert-circle', color: 'red' })
  } finally {
    resizeLoading.value = false
  }
}

const handleResetPassword = async (vm: any) => {
  selectedVM.value = vm
  newPassword.value = ''
  showPasswordModal.value = true
  try {
    newPassword.value = await computeStore.resetPassword(vm.id)
  } catch (e: unknown) {
    const toast = useToast()
    toast.add({ title: 'Erro', description: (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao resetar senha', icon: 'i-lucide-alert-circle', color: 'red' })
    showPasswordModal.value = false
  }
}

const copyPassword = () => {
  navigator.clipboard.writeText(newPassword.value)
}

const showComingSoon = (feature: string) => {
  const toast = useToast()
  toast.add({ title: feature, description: 'Funcionalidade em desenvolvimento', icon: 'i-lucide-clock', color: 'blue' })
}

const handleDelete = async (vm: any) => {
  selectedVM.value = vm
  const toast = useToast()
  try {
    await computeStore.destroyInstance(vm.id)
    toast.add({ title: 'VM destruída', description: `A VM "${vm.name}" foi destruída com sucesso`, icon: 'i-lucide-check-circle', color: 'green' })
  } catch (e: unknown) {
    toast.add({ title: 'Erro', description: (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao destruir VM', icon: 'i-lucide-alert-circle', color: 'red' })
  }
}
</script>
