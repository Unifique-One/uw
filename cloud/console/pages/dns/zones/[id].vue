<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div class="flex items-center space-x-3">
        <button @click="goBack" class="p-2 text-slate-400 hover:text-unifique-blue transition">
          <UIcon name="i-lucide-arrow-left" class="w-5 h-5" />
        </button>
        <div>
          <h3 class="text-xl font-black text-unifique-blue dark:text-unifique-green uppercase tracking-tight">Registros DNS</h3>
          <p class="text-xs text-slate-500 dark:text-slate-400">{{ currentZoneName }} ({{ dnsStore.records.length }} registros)</p>
        </div>
      </div>
      <button @click="openCreateModal" class="btn-primary px-4 py-2 rounded-lg text-xs flex items-center space-x-2">
        <UIcon name="i-lucide-plus" class="w-4 h-4" />
        <span>Novo Registro</span>
      </button>
    </div>

    <!-- Create Record Modal -->
    <UModal v-model="showCreateModal">
      <div class="p-6 bg-white dark:bg-[#141824]">
        <h3 class="text-lg font-bold text-unifique-blue dark:text-unifique-green mb-4">Novo Registro DNS</h3>
        <form @submit.prevent="handleCreateRecord" class="space-y-4">
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Nome</label>
            <div class="flex items-center gap-1">
              <UInput v-model="recordForm.name" placeholder="www" class="flex-1" size="lg" />
              <span class="text-xs text-slate-400">.{{ currentZoneName }}</span>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Tipo</label>
              <USelect v-model="recordForm.type" :options="recordTypeOptions" size="lg" />
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">TTL</label>
              <UInput v-model.number="recordForm.ttl" type="number" placeholder="3600" size="lg" />
            </div>
          </div>
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Valor</label>
            <UTextarea v-model="recordForm.content" rows="2" :placeholder="recordForm.type === 'A' ? '192.168.1.1' : 'valor'" class="font-mono" />
          </div>
          <div class="flex space-x-3 pt-2">
            <UButton type="submit" class="flex-1 bg-unifique-green hover:bg-[#95ba33] text-unifique-blue font-bold py-2.5" :loading="creating">
              Criar Registro
            </UButton>
            <UButton type="button" color="gray" variant="outline" class="px-6" @click="showCreateModal = false">Cancelar</UButton>
          </div>
        </form>
      </div>
    </UModal>

    <!-- Edit Record Modal -->
    <UModal v-model="showEditModal">
      <div class="p-6 bg-white dark:bg-[#141824]">
        <h3 class="text-lg font-bold text-unifique-blue dark:text-unifique-green mb-4">Editar Registro DNS</h3>
        <form @submit.prevent="handleUpdateRecord" class="space-y-4">
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Nome</label>
            <div class="flex items-center gap-1">
              <UInput v-model="editForm.name" class="flex-1" size="lg" disabled />
              <span class="text-xs text-slate-400">.{{ currentZoneName }}</span>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Tipo</label>
              <USelect v-model="editForm.type" :options="recordTypeOptions" size="lg" />
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">TTL</label>
              <UInput v-model.number="editForm.ttl" type="number" size="lg" />
            </div>
          </div>
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Valor</label>
            <UTextarea v-model="editForm.content" rows="2" class="font-mono" />
          </div>
          <div class="flex space-x-3 pt-2">
            <UButton type="submit" class="flex-1 bg-unifique-green hover:bg-[#95ba33] text-unifique-blue font-bold py-2.5" :loading="updating">
              Salvar Alterações
            </UButton>
            <UButton type="button" color="gray" variant="outline" class="px-6" @click="showEditModal = false">Cancelar</UButton>
          </div>
        </form>
      </div>
    </UModal>

    <!-- Loading -->
    <div v-if="dnsStore.loading && dnsStore.records.length === 0" class="card p-12 flex justify-center">
      <UIcon name="i-lucide-loader-2" class="w-8 h-8 text-unifique-blue animate-spin" />
    </div>

    <!-- Error -->
    <div v-else-if="dnsStore.error" class="card p-6 text-red-500 text-sm">
      {{ dnsStore.error }}
    </div>

    <!-- Empty -->
    <div v-else-if="dnsStore.records.length === 0" class="card p-12 text-center text-slate-400 text-sm">
      <UIcon name="i-lucide-file-text" class="w-12 h-12 mx-auto mb-3 opacity-30" />
      <p class="text-base font-bold text-slate-600 dark:text-slate-300 mb-2">Nenhum registro</p>
      <p class="max-w-md mx-auto">Adicione registros DNS a esta zona para começar.</p>
    </div>

    <!-- Records List -->
    <div v-else class="space-y-2">
      <div v-for="(rrset, idx) in dnsStore.records" :key="idx" class="card p-4 border-l-4" :class="rrset.type === 'SOA' ? 'border-l-amber-400' : 'border-l-unifique-green'">
        <div class="flex items-center justify-between mb-2">
          <div class="flex items-center gap-3 flex-wrap">
            <span class="text-xs font-mono font-bold text-slate-700 dark:text-slate-200">{{ sanitizeName(rrset.name) }}</span>
            <span class="text-[9px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 uppercase">{{ rrset.type }}</span>
            <span class="text-[10px] text-slate-400 font-mono">TTL {{ rrset.ttl }}</span>
          </div>
          <div v-if="rrset.type !== 'SOA'" class="flex gap-1">
            <button @click="openEditModal(rrset)" class="p-1 text-slate-400 hover:text-unifique-blue transition" title="Editar">
              <UIcon name="i-lucide-pencil" class="w-3.5 h-3.5" />
            </button>
            <button @click="confirmDeleteRecord(rrset)" class="p-1 text-slate-400 hover:text-red-500 transition" title="Excluir">
              <UIcon name="i-lucide-trash-2" class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div v-for="(rec, ri) in rrset.records" :key="ri" class="text-xs font-mono text-slate-600 dark:text-slate-400 ml-2">
          {{ sanitizeName(rec.content) }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useDNSStore, type DNSRRSet } from '~/stores/dns'
import { sanitizeName } from '~/composables/useSanitize'

definePageMeta({
  middleware: ['auth'],
  layout: 'console'
})

const dnsStore = useDNSStore()
const projectStore = useProjectStore()
const router = useRouter()
const route = useRoute()

const zoneId = computed(() => decodeURIComponent(route.params.id as string))
const currentZoneName = ref('')

function goBack() {
  const pid = projectStore.currentProject?.id
  if (pid) {
    router.push(`/p/${pid}/dns/zones`)
  } else {
    router.push('/dns/zones')
  }
}

// Create record
const showCreateModal = ref(false)
const creating = ref(false)
const recordForm = reactive({ name: '', type: 'A', content: '', ttl: 3600 })

const recordTypeOptions = [
  { label: 'A (IPv4)', value: 'A' },
  { label: 'AAAA (IPv6)', value: 'AAAA' },
  { label: 'CNAME (Alias)', value: 'CNAME' },
  { label: 'MX (Mail)', value: 'MX' },
  { label: 'TXT (Texto)', value: 'TXT' },
  { label: 'NS (Nameserver)', value: 'NS' },
  { label: 'SRV (Serviço)', value: 'SRV' },
  { label: 'PTR (Reverse)', value: 'PTR' }
]

function openCreateModal() {
  recordForm.name = ''
  recordForm.type = 'A'
  recordForm.content = ''
  recordForm.ttl = 3600
  showCreateModal.value = true
}

async function handleCreateRecord() {
  creating.value = true
  try {
    await dnsStore.createRecord(zoneId.value, recordForm.name, recordForm.type, recordForm.content, recordForm.ttl)
    showCreateModal.value = false
    await dnsStore.fetchRecords(zoneId.value)
    const toast = useToast()
    toast.add({ title: 'Registro criado', description: 'Registro DNS criado com sucesso', icon: 'i-lucide-check-circle', color: 'green' })
  } catch {
    const toast = useToast()
    toast.add({ title: 'Erro', description: 'Erro ao criar registro DNS', icon: 'i-lucide-alert-circle', color: 'red' })
  } finally {
    creating.value = false
  }
}

// Update record
const showEditModal = ref(false)
const updating = ref(false)
const editForm = reactive({ name: '', type: 'A', content: '', ttl: 3600 })
let editingRRSet: DNSRRSet | null = null

function openEditModal(rrset: DNSRRSet) {
  editingRRSet = rrset
  editForm.name = rrset.name.endsWith('.') ? rrset.name.slice(0, -1) : rrset.name
  editForm.type = rrset.type
  editForm.ttl = rrset.ttl
  editForm.content = rrset.records.map(r => r.content).join('\n')
  showEditModal.value = true
}

async function handleUpdateRecord() {
  if (!editingRRSet) return
  updating.value = true
  try {
    await dnsStore.updateRecord(zoneId.value, editForm.name, editForm.type, editForm.content, editForm.ttl)
    showEditModal.value = false
    await dnsStore.fetchRecords(zoneId.value)
  } catch {
    const toast = useToast()
    toast.add({ title: 'Erro', description: 'Erro ao atualizar registro DNS', icon: 'i-lucide-alert-circle', color: 'red' })
  } finally {
    updating.value = false
  }
}

// Delete record
async function confirmDeleteRecord(rrset: DNSRRSet) {
  const toast = useToast()
  try {
    await dnsStore.deleteRecord(zoneId.value, rrset.name, rrset.type)
    await dnsStore.fetchRecords(zoneId.value)
    toast.add({ title: 'Registro excluído', description: `Registro ${rrset.name} tipo ${rrset.type} excluído`, icon: 'i-lucide-check-circle', color: 'green' })
  } catch {
    toast.add({ title: 'Erro', description: 'Erro ao excluir registro DNS', icon: 'i-lucide-alert-circle', color: 'red' })
  }
}

onMounted(() => {
  currentZoneName.value = zoneId.value
  dnsStore.fetchRecords(zoneId.value)
})
</script>
